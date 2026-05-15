# Publish Changelog to WordPress

A GitHub Action that publishes a GitHub Release body to a WordPress Custom Post Type. The release-note summary becomes the post content; the categorized bullet list goes into an ACF WYSIWYG field. Idempotent on the post slug, so re-running for the same release updates the existing post instead of creating a duplicate.

Pairs with [action-generate-changelog](https://github.com/Digital-Gravy/action-generate-changelog), which produces the structured `summary + * **Category:** bullet` markdown this action expects.

## What it does

1. Resolves the release tag (input `release_tag`, or the most recently published release when set to `"latest"`).
2. If the tag is a `-dev-N` prerelease, skips and exits cleanly (no post created).
3. Fetches the release body from the GitHub API.
4. Refuses to publish if the body looks like a v1 fallback (`<details>` accordion) — surfaces an actionable error instead.
5. Splits the body into a summary section and a bullet list at the first `* **` line.
6. Renders both halves to HTML via GitHub's `/markdown` endpoint (GFM).
7. Writes the rendered preview to `$GITHUB_STEP_SUMMARY`.
8. Upserts a WordPress post (CPT configurable) keyed by slug:
   - post `content` ← rendered summary
   - ACF field (name configurable) ← rendered bullet list
   - `status` ← input (`publish` or `draft`)

## Usage

```yaml
- name: Publish changelog
  uses: Digital-Gravy/action-publish-changelog@v1
  with:
    release_tag: ${{ inputs.release_tag }}
    wp_url: https://example.com
    wp_username: ${{ secrets.WP_USERNAME }}
    wp_app_password: ${{ secrets.WP_APP_PASSWORD }}
```

Defaults: `cpt_slug: changelog`, `acf_field: changelog_list`, `post_status: publish`, `dry_run: false`.

## Inputs

| Input | Required | Default | Description |
| --- | --- | --- | --- |
| `release_tag` | No | `latest` | Tag to publish, or `latest` to resolve the most recent release. |
| `wp_url` | Yes | — | WordPress site URL, no trailing slash. |
| `wp_username` | Yes | — | WordPress user used for Basic auth. |
| `wp_app_password` | Yes | — | WordPress Application Password for that user. Treat as a secret. |
| `cpt_slug` | No | `changelog` | REST slug of the target CPT. Must be `show_in_rest: true`. |
| `acf_field` | No | `changelog_list` | ACF field name (slug, not label) to receive the rendered bullet list. |
| `post_status` | No | `publish` | `publish` or `draft`. |
| `dry_run` | No | `false` | When `true`, renders to step summary but skips the WordPress write. |
| `body_file` | No | — | Local markdown file to use instead of fetching the release body. Useful for smoke tests. |
| `github_token` | No | `${{ github.token }}` | Token for reading the release and calling `/markdown`. |

## Outputs

| Output | Description |
| --- | --- |
| `post_id` | ID of the WordPress post created or updated. Empty when dry-run or when the release was skipped. |
| `action_taken` | One of `created`, `updated`, `skipped`. |

## Idempotency

The post slug is derived from the tag by replacing `.` with `-` (e.g. `1.4.19` → `1-4-19`). The action queries `GET /wp/v2/<cpt>?slug=<slug>&status=any` first; if a post exists it issues a `POST` to `/wp/v2/<cpt>/<id>`, otherwise it creates. Re-running for the same tag updates in place.

## WordPress prerequisites

1. **CPT registered with `show_in_rest: true`** and the matching REST slug exposed (default expectation: `changelog`).
2. **Application Passwords enabled** (default on since WP 5.6).
3. **Bot user with these capabilities mapped to the CPT**:
   - `edit_posts`
   - `edit_others_posts`
   - `edit_published_posts`
   - `publish_posts`
   - `read`

   Administrator is fine. Editor is fine if the CPT uses the default `capability_type => 'post'`. If the CPT uses custom caps (`capability_type => 'changelog'` + `map_meta_cap => true`), the bot's role needs the CPT-specific equivalents (`edit_changelogs`, `edit_others_changelogs`, `edit_published_changelogs`, `publish_changelogs`).

4. **ACF Pro 5.11+** — for native REST support.
5. **ACF field group**:
   - `Show in REST API` enabled.
   - `Location` rule includes `Post Type` is equal to `<cpt_slug>`.
   - The field configured under `acf_field` must exist in this group.

### Verify before first run

```bash
curl -s -u "$WP_USERNAME:$WP_APP_PASSWORD" \
  "$WP_URL/wp-json/wp/v2/users/me?context=edit" \
  | jq '.capabilities | {edit_posts, edit_others_posts, edit_published_posts, publish_posts}'
```

All four → `true`.

## Expected body shape

The action assumes the release body matches what `action-generate-changelog` v2 emits:

```
Summary paragraph(s).

* **New:** text
* **Improvement:** text
* **Fix:** text
```

Everything before the first `* **` line becomes the post content. Everything from that line onward becomes the ACF field. Bodies without bullets are still accepted — they go entirely into the post content with an empty ACF field.

If the body starts with `<details>` (v1 fallback shape), the action fails fast and tells the operator to fix the release body. This is intentional: v1 fallback bodies imply something went wrong upstream in changelog generation, and rendering them into the customer-facing changelog page would be misleading.

## Dev prereleases

Tags matching `-dev-\d+$` are skipped silently. Use alpha / beta / rc prereleases when you do want to push to the changelog page.

## Development

```bash
npm install
npm test
npm run build   # bundles dist/index.js
```

Tests are unit tests over the pure functions and the HTTP-call wrappers (with an injected `fetch`). The action entrypoint (`src/index.ts`) is integration-validated by running the action against a real WordPress instance.

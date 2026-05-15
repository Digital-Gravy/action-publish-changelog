import * as core from '@actions/core';
import { appendFileSync, readFileSync } from 'node:fs';
import { fetchReleaseBody } from './lib/fetchReleaseBody';
import { isDevTag } from './lib/isDevTag';
import { isV1Fallback } from './lib/isV1Fallback';
import { publishPost } from './lib/publishPost';
import { renderMarkdown } from './lib/renderMarkdown';
import { resolveTag } from './lib/resolveTag';
import { splitChangelog } from './lib/splitChangelog';

async function run(): Promise<void> {
  try {
    const releaseTagInput = core.getInput('release_tag', { required: true });
    const wpUrl = core.getInput('wp_url', { required: true }).replace(/\/+$/, '');
    const wpUsername = core.getInput('wp_username', { required: true });
    const wpAppPassword = core.getInput('wp_app_password', { required: true });
    const cptSlug = core.getInput('cpt_slug') || 'changelog';
    const acfField = core.getInput('acf_field') || 'changelog_list';
    const postStatusInput = core.getInput('post_status') || 'publish';
    const postStatus: 'publish' | 'draft' = postStatusInput === 'draft' ? 'draft' : 'publish';
    const dryRun = core.getBooleanInput('dry_run');
    const bodyFile = core.getInput('body_file');
    const githubToken = core.getInput('github_token', { required: true });

    let tag: string;
    let body: string;
    if (bodyFile) {
      body = readFileSync(bodyFile, 'utf8');
      tag = releaseTagInput;
      core.info(`Using local body file: ${bodyFile} (tag: ${tag})`);
    } else {
      const repo = process.env.GITHUB_REPOSITORY;
      if (!repo) throw new Error('GITHUB_REPOSITORY env var is not set');
      tag = await resolveTag(releaseTagInput, repo, githubToken);
      core.info(`Resolved tag: ${tag}`);
      body = await fetchReleaseBody(tag, repo, githubToken);
    }

    if (isDevTag(tag)) {
      core.info('Dev prerelease — skipping changelog publish.');
      core.setOutput('post_id', '');
      core.setOutput('action_taken', 'skipped');
      return;
    }

    if (isV1Fallback(body)) {
      throw new Error(
        'Release body is v1 fallback HTML. LLM changelog failed at release time. ' +
          'Edit the GitHub release body manually then re-run.'
      );
    }

    const { summary, items } = splitChangelog(body);
    const [summaryHtml, itemsHtml] = await Promise.all([
      renderMarkdown(summary, githubToken),
      renderMarkdown(items, githubToken),
    ]);

    const summaryPath = process.env.GITHUB_STEP_SUMMARY;
    if (summaryPath) {
      appendFileSync(
        summaryPath,
        `### Changelog publish preview — ${tag}\n\n` +
          `**Post content (summary):**\n\n${summaryHtml}\n\n` +
          `**ACF \`${acfField}\`:**\n\n${itemsHtml}\n`
      );
    }

    if (dryRun) {
      core.info('Dry run — skipping WordPress publish.');
      core.setOutput('post_id', '');
      core.setOutput('action_taken', 'skipped');
      return;
    }

    const slug = tag.replace(/\./g, '-');
    const result = await publishPost({
      baseUrl: wpUrl,
      username: wpUsername,
      appPassword: wpAppPassword,
      cptSlug,
      acfField,
      tag,
      slug,
      summaryHtml,
      itemsHtml,
      status: postStatus,
    });
    core.info(`${result.action} post id=${result.id} (status: ${postStatus})`);
    core.setOutput('post_id', String(result.id));
    core.setOutput('action_taken', result.action);
  } catch (err) {
    core.setFailed(err instanceof Error ? err.message : String(err));
  }
}

run();

export type PublishPostParams = {
    baseUrl: string;
    username: string;
    appPassword: string;
    cptSlug: string;
    acfField: string;
    tag: string;
    slug: string;
    summaryHtml: string;
    itemsHtml: string;
    status?: 'publish' | 'draft';
    fetcher?: typeof fetch;
};
export type PublishPostResult = {
    action: 'created' | 'updated';
    id: number;
};
export declare function publishPost(params: PublishPostParams): Promise<PublishPostResult>;

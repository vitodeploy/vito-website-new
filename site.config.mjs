// Site-wide settings for the static build. Values can be overridden with
// environment variables at build time (e.g. SITE_URL=https://example.com).

const docsRepository = process.env.DOCS_REPOSITORY ?? 'https://github.com/vitodeploy/vito.git';
const docsBranch = process.env.DOCS_BRANCH ?? '4.x';
const docsPath = process.env.DOCS_PATH ?? 'docs';

export default {
    name: 'VitoDeploy',

    // Absolute base URL, used for llms.txt, the sitemap, and canonical links.
    siteUrl: (process.env.SITE_URL ?? 'https://vitodeploy.com').replace(/\/+$/, ''),

    docs: {
        // Where `npm run docs:sync` pulls the markdown from (sparse, docs/ only).
        repository: docsRepository,
        branch: docsBranch,
        path: docsPath,

        // The documented major versions, newest first. Each maps to
        // content/docs/<version>. The default version is served without a
        // version prefix (/docs/...), the others with one (/docs/3.x/...).
        versions: ['4.x', '3.x', '2.x', '1.x'],
        defaultVersion: process.env.DOCS_DEFAULT_VERSION ?? '4.x',

        // Optional display labels per version (falls back to "v{version}").
        versionLabels: {},

        // Base URL for "Edit this page on GitHub" links. Defaults to the same
        // repository, branch and path the docs are synced from.
        githubEditBase:
            process.env.DOCS_GITHUB_EDIT_BASE ??
            `${docsRepository.replace(/\.git$/, '')}/blob/${docsBranch}/${docsPath}`,
    },
};

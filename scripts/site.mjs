/**
 * Builds the full description of the static site from the content on disk:
 *
 *   - routes: URL path → page data ({ component, props, head }) that the React
 *     app renders (prerendered to HTML and also emitted as JSON for client-side
 *     navigation)
 *   - files:  extra static files (search indexes, raw markdown, llms.txt,
 *     sitemap, blog assets, redirects)
 *
 * Shared by the dev server and the production prerender so both behave the same.
 */
import config from '../site.config.mjs';
import { docsAvailable, loadBlog, loadDocs } from './content.mjs';

const { versions, defaultVersion, versionLabels } = config.docs;
const SITE_NAME = config.name;

/** URL path of the JSON data file for a route. */
export function dataPath(route) {
    return route === '/' ? '/page-data/index.json' : `/page-data${route}.json`;
}

function redirectHtml(to) {
    const escaped = to.replace(/"/g, '&quot;');

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Redirecting…</title>
<meta http-equiv="refresh" content="0; url=${escaped}">
<link rel="canonical" href="${escaped}">
<script>location.replace(${JSON.stringify(to)} + location.hash)</script>
</head>
<body><a href="${escaped}">Redirecting to ${escaped}</a></body>
</html>
`;
}

function llmsTxt(docs) {
    const lines = [
        '# VitoDeploy Documentation',
        '',
        '> Append `.md` to any documentation URL (or `/plain`) to get the raw Markdown source of that page.',
        '',
    ];

    for (const { version, navigation } of docs) {
        lines.push(`# Version ${version}${version === defaultVersion ? ' (default)' : ''}`, '');

        for (const section of navigation) {
            lines.push(`## ${section.title}`, '');

            for (const item of section.items) {
                lines.push(`- [${item.title}](${config.siteUrl}${item.href}.md)`);
            }

            lines.push('');
        }
    }

    return lines.join('\n').trimEnd() + '\n';
}

function sitemap(routes) {
    const urls = [...routes.keys()]
        .filter((r) => r !== '/404')
        .map((r) => `  <url><loc>${config.siteUrl}${r === '/' ? '/' : r}</loc></url>`)
        .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

export function buildSite() {
    if (!docsAvailable()) {
        throw new Error('No documentation found in content/docs. Run `npm run docs:sync` first.');
    }

    /** @type {Map<string, {component: string, props: object, head: object}>} */
    const routes = new Map();
    /** @type {Map<string, {content?: string, source?: string, type?: string}>} */
    const files = new Map();

    const description =
        'Free, open-source, and self-hosted server management tool. Deploy your applications without a hassle.';

    // Home.
    routes.set('/', {
        component: 'welcome',
        props: {},
        head: { title: `Self-Hosted Server Management Tool - ${SITE_NAME}`, description },
    });

    // Docs.
    const docs = loadDocs();

    for (const { version, navigation, pages, search, images } of docs) {
        for (const { page, prev, next } of pages) {
            routes.set(page.href, {
                component: 'docs/show',
                props: {
                    navigation,
                    page,
                    prev,
                    next,
                    version,
                    versions,
                    defaultVersion,
                    versionLabels,
                },
                head: {
                    title: `${page.title} — VitoDeploy Docs`,
                    alternate: `${page.href}.md`,
                },
            });

            files.set(`${page.href}.md`, { content: page.markdown, type: 'text/markdown; charset=utf-8' });
            files.set(`${page.href}/plain`, { content: page.markdown, type: 'text/markdown; charset=utf-8' });

            // The default version has no prefix, but the docs and the app link to /docs/<version>/<path>.
            if (version === defaultVersion) {
                files.set(`/docs/${version}/${page.path}.html`, { content: redirectHtml(page.href), type: 'text/html' });
            }
        }

        for (const image of images) {
            files.set(`/docs/${version}/images/${image.path}`, { source: image.source });
        }

        files.set(`/page-data/search/${version}.json`, {
            content: JSON.stringify(search),
            type: 'application/json',
        });

        // /docs/<version> → that version's landing page.
        const landing = pages.find((p) => p.page.path === 'getting-started/introduction') ?? pages[0];

        if (landing) {
            files.set(`/docs/${version}.html`, { content: redirectHtml(landing.page.href), type: 'text/html' });
        }

        if (landing && version === defaultVersion) {
            files.set('/docs.html', { content: redirectHtml(landing.page.href), type: 'text/html' });
        }
    }

    // Cloudflare Pages headers: serve the extensionless /plain files as markdown.
    files.set('/_headers', {
        content: ['/docs/*/plain', '  Content-Type: text/markdown; charset=utf-8', ''].join('\n'),
        type: 'text/plain',
    });

    files.set('/llms.txt', { content: llmsTxt(docs), type: 'text/plain; charset=utf-8' });

    // Blog.
    const posts = loadBlog();

    routes.set('/blog', {
        component: 'blog/index',
        props: {
            posts: posts.map(({ post }) => {
                const { markdown: _markdown, ...summary } = post;

                return summary;
            }),
        },
        head: {
            title: `Blog - ${SITE_NAME}`,
            description: 'Latest news, tutorials, and updates from VitoDeploy.',
        },
    });

    for (const { post, assets } of posts) {
        routes.set(`/blog/${post.slug}`, {
            component: 'blog/show',
            props: { post },
            head: { title: `${post.title} - ${SITE_NAME}`, description: post.excerpt },
        });

        for (const asset of assets) {
            files.set(`/blog/${post.slug}/assets/${asset.path}`, { source: asset.source });
        }
    }

    // Not found.
    routes.set('/404', {
        component: 'not-found',
        props: {},
        head: { title: `Page not found - ${SITE_NAME}` },
    });

    files.set('/sitemap.xml', { content: sitemap(routes), type: 'application/xml' });

    return { routes, files };
}

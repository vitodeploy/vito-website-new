import config from '../site.config.mjs';

const escapeHtml = (s) =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** JSON safe to embed inside a <script> tag. */
const safeJson = (value) =>
    JSON.stringify(value)
        .replace(/</g, '\\u003c')
        .replace(new RegExp(String.fromCharCode(0x2028), 'g'), '\\u2028')
        .replace(new RegExp(String.fromCharCode(0x2029), 'g'), '\\u2029');

function headTags(route, head) {
    const url = `${config.siteUrl}${route === '/' ? '/' : route}`;
    const image = `${config.siteUrl}/img/social-card.jpg`;
    const tags = [`<title>${escapeHtml(head.title)}</title>`];

    if (head.description) {
        tags.push(`<meta name="description" content="${escapeHtml(head.description)}">`);
    }

    if (route !== '/404') {
        tags.push(`<link rel="canonical" href="${escapeHtml(url)}">`);
        tags.push(`<meta property="og:url" content="${escapeHtml(url)}">`);
    }

    tags.push(
        `<meta property="og:type" content="website">`,
        `<meta property="og:site_name" content="${escapeHtml(config.name)}">`,
        `<meta property="og:title" content="${escapeHtml(head.title)}">`,
        `<meta property="og:image" content="${escapeHtml(image)}">`,
        `<meta name="twitter:card" content="summary_large_image">`,
    );

    if (head.description) {
        tags.push(`<meta property="og:description" content="${escapeHtml(head.description)}">`);
    }

    if (head.alternate) {
        tags.push(
            `<link rel="alternate" type="text/markdown" href="${escapeHtml(head.alternate)}" title="Markdown source">`,
        );
    }

    return tags.join('\n        ');
}

/**
 * Fill the HTML template for a route.
 *
 * @param {string} template  index.html (built or dev-transformed)
 * @param {string} route     URL path
 * @param {object} data      route data from buildSite()
 * @param {(page: object) => Promise<string>} render  SSR render function
 */
export async function renderPage(template, route, data, render) {
    const page = { ...data, url: route };
    const appHtml = await render(page);

    return template
        .replace('<!--app-head-->', headTags(route, data.head))
        .replace('<!--app-html-->', () => appHtml)
        .replace(
            '<!--app-data-->',
            () => `<script id="page-data" type="application/json">${safeJson(page)}</script>`,
        );
}

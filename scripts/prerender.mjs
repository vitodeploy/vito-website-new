/**
 * Prerender every route to static HTML. Runs after the client build (dist/)
 * and the SSR build (.ssr/), and writes the final site into dist/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './content.mjs';
import { renderPage } from './render.mjs';
import { buildSite, dataPath } from './site.mjs';

const DIST = path.join(ROOT, 'dist');
const SSR_ENTRY = path.join(ROOT, '.ssr', 'entry-server.js');

function write(urlPath, content) {
    const file = path.join(DIST, ...urlPath.split('/').filter(Boolean));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
}

function htmlPathFor(route) {
    if (route === '/') return '/index.html';
    if (route === '/404') return '/404.html';

    // Flat files (/docs/foo.html) are served at the clean URL (/docs/foo) by
    // Cloudflare Pages and most static hosts, without a trailing-slash redirect.
    return `${route}.html`;
}

const template = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const { render } = await import(pathToFileURL(SSR_ENTRY).href);
const { routes, files } = buildSite();

let count = 0;

for (const [route, data] of routes) {
    write(htmlPathFor(route), await renderPage(template, route, data, render));
    write(dataPath(route), JSON.stringify({ ...data, url: route }));
    count++;
}

for (const [urlPath, file] of files) {
    if (file.source) {
        const target = path.join(DIST, ...urlPath.split('/').filter(Boolean));
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.copyFileSync(file.source, target);
    } else {
        write(urlPath, file.content);
    }
}

// Keep GitHub Pages from running Jekyll (which would hide underscore paths).
write('/.nojekyll', '');

fs.rmSync(path.join(ROOT, '.ssr'), { recursive: true, force: true });

console.log(`Prerendered ${count} pages and ${files.size} static files into dist/.`);

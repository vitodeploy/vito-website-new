/**
 * Development server: Vite (HMR) plus on-the-fly rendering of the same routes
 * and files the production build emits, read live from content/.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createServer } from 'vite';
import { ROOT } from './content.mjs';
import { renderPage } from './render.mjs';
import { buildSite, dataPath } from './site.mjs';

const port = Number(process.env.PORT ?? 5173);

const vite = await createServer({
    root: ROOT,
    server: { middlewareMode: true },
    appType: 'custom',
});

const types = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
};

async function handle(req, res) {
    const url = new URL(req.url ?? '/', 'http://localhost');
    let pathname = decodeURIComponent(url.pathname);

    if (pathname.length > 1) pathname = pathname.replace(/\/+$/, '');

    // Rebuilt per request so edits under content/ show up on refresh.
    const { routes, files } = buildSite();

    const dataRoutes = new Map([...routes.keys()].map((r) => [dataPath(r), r]));

    if (dataRoutes.has(pathname)) {
        const route = dataRoutes.get(pathname);
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ ...routes.get(route), url: route }));

        return;
    }

    const file = files.get(pathname) ?? files.get(`${pathname}.html`);

    if (file) {
        if (file.source) {
            res.setHeader('Content-Type', types[path.extname(file.source).toLowerCase()] ?? 'application/octet-stream');
            fs.createReadStream(file.source).pipe(res);
        } else {
            res.setHeader('Content-Type', file.type ?? 'text/plain');
            res.end(file.content);
        }

        return;
    }

    const route = routes.has(pathname) ? pathname : '/404';
    const raw = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const template = (await vite.transformIndexHtml(url.pathname, raw)).replace('</head>', '<link rel="stylesheet" href="/src/app.css" /></head>');
    const { render } = await vite.ssrLoadModule('/src/entry-server.tsx');
    const html = await renderPage(template, route, routes.get(route), render);

    res.statusCode = route === '/404' ? 404 : 200;
    res.setHeader('Content-Type', 'text/html');
    res.end(html);
}

http.createServer((req, res) => {
    vite.middlewares(req, res, async () => {
        try {
            await handle(req, res);
        } catch (e) {
            vite.ssrFixStacktrace(e);
            console.error(e);
            res.statusCode = 500;
            res.end(String(e?.stack ?? e));
        }
    });
}).listen(port, () => {
    console.log(`Dev server running at http://localhost:${port}`);
});

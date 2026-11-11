/**
 * Serve dist/ like a typical static host: /foo → /foo/index.html, unknown
 * paths → 404.html.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { ROOT } from './content.mjs';

const DIST = path.join(ROOT, 'dist');
const port = Number(process.env.PORT ?? 4173);

const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.md': 'text/markdown; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.xml': 'application/xml',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.ico': 'image/x-icon',
    '.webp': 'image/webp',
};

const isFile = (p) => fs.existsSync(p) && fs.statSync(p).isFile();

http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    const base = path.join(DIST, path.normalize(pathname).replace(/^(\.\.[/\\])+/, ''));

    if (!base.startsWith(DIST)) {
        res.statusCode = 403;
        res.end();

        return;
    }

    const candidates = [base, `${base}.html`, path.join(base, 'index.html')];
    let file = candidates.find(isFile);
    let status = 200;

    if (!file) {
        file = path.join(DIST, '404.html');
        status = 404;
    }

    const ext = path.extname(file);
    const type = types[ext] ?? (path.basename(file) === 'plain' ? types['.md'] : 'application/octet-stream');

    res.writeHead(status, { 'Content-Type': type });
    fs.createReadStream(file).pipe(res);
}).listen(port, () => {
    console.log(`Previewing dist/ at http://localhost:${port}`);
});

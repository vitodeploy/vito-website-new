/**
 * Pull the documentation from the VitoDeploy repository into content/docs
 * using a shallow, blobless, sparse clone of just the docs/ directory. The new
 * tree is built in a temp directory and swapped into place.
 *
 *   node scripts/sync-docs.mjs              always sync
 *   node scripts/sync-docs.mjs --if-missing only sync when content/docs is empty
 */
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import config from '../site.config.mjs';
import { DOCS_ROOT } from './content.mjs';

const { repository, branch, path: docsPath } = config.docs;

if (process.argv.includes('--if-missing') && fs.existsSync(DOCS_ROOT) && fs.readdirSync(DOCS_ROOT).length > 0) {
    process.exit(0);
}

const suffix = crypto.randomBytes(4).toString('hex');
const temp = `${DOCS_ROOT}-${suffix}.tmp`;
const previous = `${DOCS_ROOT}-${suffix}.old`;

const git = (args, cwd) => execFileSync('git', args, { cwd, stdio: ['ignore', 'inherit', 'inherit'] });

try {
    console.log(`Cloning ${repository} (${branch}, sparse: ${docsPath}/)...`);
    git(['clone', '--depth', '1', '--branch', branch, '--filter=blob:none', '--sparse', repository, temp], path.dirname(temp));
    git(['sparse-checkout', 'set', docsPath], temp);

    const source = path.join(temp, docsPath);

    if (!fs.existsSync(source)) {
        throw new Error(`Docs directory '${docsPath}/' not found in repository.`);
    }

    if (fs.existsSync(DOCS_ROOT)) {
        fs.renameSync(DOCS_ROOT, previous);
    }

    fs.renameSync(source, DOCS_ROOT);
    fs.rmSync(previous, { recursive: true, force: true });

    const count = fs.readdirSync(DOCS_ROOT, { recursive: true }).filter((f) => String(f).endsWith('.md')).length;
    console.log(`Synced ${count} markdown file(s) to content/docs.`);
} finally {
    fs.rmSync(temp, { recursive: true, force: true });
}

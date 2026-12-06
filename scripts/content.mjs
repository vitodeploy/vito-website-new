/**
 * Reads the docs and blog content from disk and turns it into the data the
 * site renders: navigation, pages, search indexes, and blog posts.
 *
 * Port of the Laravel app's DocsRepository and BlogRepository.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import config from '../site.config.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DOCS_ROOT = path.join(ROOT, 'content', 'docs');
export const BLOG_ROOT = path.join(ROOT, 'content', 'blog');

const isFile = (p) => fs.existsSync(p) && fs.statSync(p).isFile();
const isDir = (p) => fs.existsSync(p) && fs.statSync(p).isDirectory();
const read = (p) => fs.readFileSync(p, 'utf8');

function headline(value) {
    return String(value)
        .replace(/[-_.]+/g, ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
}

/* -------------------------------------------------------------------------- */
/* Docs                                                                        */
/* -------------------------------------------------------------------------- */

const { versions, defaultVersion } = config.docs;

export function docsHref(version, docPath) {
    return version === defaultVersion ? `/docs/${docPath}` : `/docs/${version}/${docPath}`;
}

function versionRoot(version) {
    return path.join(DOCS_ROOT, version);
}

function docFile(version, docPath) {
    return path.join(versionRoot(version), ...docPath.split('/')) + '.md';
}

function sanitizePath(p) {
    const trimmed = p.replace(/^\/+|\/+$/g, '');

    if (trimmed === '') {
        return null;
    }

    const segments = trimmed.split('/');

    return segments.every((s) => /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/i.test(s)) ? segments : null;
}

function extractTitle(markdown) {
    for (const line of markdown.split(/\r?\n/)) {
        const m = line.match(/^#\s+(.+?)\s*$/);

        if (m) {
            return m[1].trim();
        }
    }

    return null;
}

function normalizeLink(link) {
    let l = link.trim().replace(/[#?].*$/, '');
    l = l.replace(/^[./]+/, '');

    if (!l.toLowerCase().endsWith('.md')) {
        return null;
    }

    const segments = sanitizePath(l.slice(0, -3));

    return segments ? segments.join('/') : null;
}

function navItem(version, docPath, title) {
    const segments = docPath.split('/');

    return {
        version,
        path: docPath,
        slug: segments[segments.length - 1],
        title,
        href: docsHref(version, docPath),
    };
}

/** Parse the README's `## Section` headers and `| [Title](path.md) |` rows. */
function parseReadme(version, markdown) {
    const sections = [];
    let current = null;

    for (const line of markdown.split(/\r?\n/)) {
        const heading = line.match(/^##\s+(.+?)\s*$/);

        if (heading) {
            if (current) {
                sections.push(current);
            }

            current = { title: heading[1].trim(), items: [] };
            continue;
        }

        const row = current && line.trim().match(/^\|\s*\[([^\]]+)\]\(([^)]+\.md)\)/);

        if (row) {
            const docPath = normalizeLink(row[2]);

            if (docPath) {
                current.items.push(navItem(version, docPath, row[1].trim()));
            }
        }
    }

    if (current) {
        sections.push(current);
    }

    return sections;
}

/** Fallback: one section per top-level folder, plus "Other" for root pages. */
function scanFilesystem(version) {
    const root = versionRoot(version);

    if (!isDir(root)) {
        return [];
    }

    const entries = fs.readdirSync(root, { withFileTypes: true });
    const rootItems = [];
    const sections = [];

    for (const entry of entries) {
        if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
            const slug = entry.name.slice(0, -3);

            if (slug.toLowerCase() === 'readme') {
                continue;
            }

            const md = read(path.join(root, entry.name));
            rootItems.push(navItem(version, slug, extractTitle(md) ?? headline(slug)));
        }
    }

    for (const entry of entries) {
        if (!entry.isDirectory()) {
            continue;
        }

        const items = fs
            .readdirSync(path.join(root, entry.name))
            .filter((f) => f.toLowerCase().endsWith('.md'))
            .map((f) => {
                const slug = f.slice(0, -3);
                const md = read(path.join(root, entry.name, f));

                return navItem(version, `${entry.name}/${slug}`, extractTitle(md) ?? headline(slug));
            })
            .sort((a, b) => a.title.localeCompare(b.title));

        if (items.length > 0) {
            sections.push({ title: headline(entry.name), items });
        }
    }

    sections.sort((a, b) => a.title.localeCompare(b.title));

    if (rootItems.length > 0) {
        sections.push({ title: 'Other', items: rootItems });
    }

    return sections;
}

function buildNavigation(version) {
    const readme = path.join(versionRoot(version), 'README.md');
    const sections = isFile(readme) ? parseReadme(version, read(readme)) : scanFilesystem(version);

    return sections
        .map((s) => ({ ...s, items: s.items.filter((i) => isFile(docFile(version, i.path))) }))
        .filter((s) => s.items.length > 0);
}

/** Reduce markdown to searchable plain text. */
function plainText(markdown) {
    let text = markdown.replace(/```[\s\S]*?```/g, ' ');
    text = text.replace(/`[^`]*`/g, ' ');
    text = text.replace(/:::[a-z]*/g, ' ');
    text = text.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ');
    text = text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
    text = text.replace(/<[^>]+>/g, ' ');
    text = text.replace(/[#>*_~|`-]+/g, ' ');
    text = text.replace(/\s+/g, ' ');

    return Array.from(text.trim()).slice(0, 4000).join('').trim();
}

/** Every markdown page in a version (excluding README), as doc paths. */
function allDocPaths(version) {
    const root = versionRoot(version);
    const out = [];

    const walk = (dir, prefix) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            if (entry.isDirectory()) {
                walk(path.join(dir, entry.name), [...prefix, entry.name]);
            } else if (entry.name.toLowerCase().endsWith('.md')) {
                const docPath = [...prefix, entry.name.slice(0, -3)].join('/');

                if (docPath.toLowerCase() !== 'readme' && sanitizePath(docPath)) {
                    out.push(docPath);
                }
            }
        }
    };

    if (isDir(root)) {
        walk(root, []);
    }

    return out.sort();
}

function loadPage(version, docPath) {
    const markdown = read(docFile(version, docPath));
    const segments = docPath.split('/');

    return {
        version,
        path: docPath,
        title: extractTitle(markdown) ?? headline(segments[segments.length - 1]),
        markdown,
        href: docsHref(version, docPath),
        editUrl: `${config.docs.githubEditBase.replace(/\/+$/, '')}/${version}/${docPath}.md`,
    };
}

export function docsAvailable() {
    return versions.some((v) => isDir(versionRoot(v)));
}

const IMAGE_FILE = /\.(?:webp|png|jpg)$/i;

/** Image files under a version's images/ directory, with their served path. */
function docImages(version) {
    const dir = path.join(versionRoot(version), 'images');

    if (!isDir(dir)) {
        return [];
    }

    return fs
        .readdirSync(dir, { recursive: true })
        .map(String)
        .filter((f) => IMAGE_FILE.test(f))
        .map((f) => ({ source: path.join(dir, f), path: f.split(path.sep).join('/') }));
}

/**
 * Load every version: navigation, all pages (with prev/next), and the search
 * index.
 */
export function loadDocs() {
    const result = [];

    for (const version of versions) {
        const navigation = buildNavigation(version);
        const flat = navigation.flatMap((s) => s.items);

        const pages = allDocPaths(version).map((docPath) => {
            const page = loadPage(version, docPath);
            const index = flat.findIndex((i) => i.path === docPath);

            return {
                page,
                prev: index > 0 ? flat[index - 1] : null,
                next: index !== -1 && index < flat.length - 1 ? flat[index + 1] : null,
            };
        });

        const search = navigation.flatMap((section) =>
            section.items.map((item) => ({
                version,
                path: item.path,
                title: item.title,
                sectionTitle: section.title,
                href: item.href,
                content: plainText(read(docFile(version, item.path))),
            })),
        );

        result.push({ version, navigation, pages, search, images: docImages(version) });
    }

    return result;
}

/* -------------------------------------------------------------------------- */
/* Blog                                                                        */
/* -------------------------------------------------------------------------- */

function frontMatter(raw) {
    const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n)?([\s\S]*)$/);

    return m ? [YAML.parse(m[1]) ?? {}, m[2]] : [{}, raw];
}

function stripTags(s) {
    return s.replace(/<[^>]*>/g, '');
}

function limit(s, n) {
    const chars = Array.from(s);

    return chars.length <= n ? s : chars.slice(0, n).join('').trimEnd() + '...';
}

function excerpt(content) {
    let cleaned = content.replace(/^import\s+.*$/gm, '');
    cleaned = cleaned.replace(/\{\/\*\s*truncate\s*\*\/\}/g, '');
    cleaned = cleaned.replace(/<!--\s*truncate\s*-->/g, '');

    for (let line of cleaned.trim().split(/\r?\n/)) {
        line = line.trim();

        if (line !== '' && !line.startsWith('#') && !line.startsWith('<') && !line.startsWith('import')) {
            return limit(stripTags(line), 200);
        }
    }

    return '';
}

function cleanMarkdown(content) {
    let c = content.replace(/\{\/\*\s*truncate\s*\*\/\}/g, '');
    c = c.replace(/<!--\s*truncate\s*-->/g, '');
    c = c.replace(/^import\s+.*$/gm, '');
    c = c.replace(/<div className="image image-dark">[\s\S]*?<\/div>/g, '');
    c = c.replace(/<div className="image[^"]*">([\s\S]*?)<\/div>/g, '$1');

    return c.trim();
}

function readingTime(content) {
    const words = Math.max(1, (stripTags(content).match(/[A-Za-z'-]+/g) ?? []).length);

    return `${Math.max(1, Math.ceil(words / 200))} min read`;
}

function loadAuthors() {
    const file = path.join(BLOG_ROOT, 'authors.yml');

    if (!isFile(file)) {
        return {};
    }

    const parsed = YAML.parse(read(file)) ?? {};

    return Object.fromEntries(
        Object.entries(parsed).map(([id, a]) => [
            id,
            {
                name: String(a?.name ?? ''),
                title: String(a?.title ?? ''),
                url: String(a?.url ?? ''),
                image_url: String(a?.image_url ?? ''),
            },
        ]),
    );
}

function parsePost(raw, date, folderSlug, authors, dir) {
    const [data, content] = frontMatter(raw);
    const slug = String(data.slug ?? folderSlug);

    const postAuthors = [].concat(data.authors ?? []).map((id) => authors[id]).filter(Boolean);

    // Rewrite relative image paths (./foo.png) to the post's static asset folder.
    const markdown = content.replace(
        /!\[([^\]]*)\]\(\.\/([^)]+)\)/g,
        (_, alt, file) => `![${alt}](/blog/${slug}/assets/${file})`,
    );

    // Co-located assets (directory posts only).
    const assets = [];

    if (dir) {
        const walk = (d, prefix) => {
            for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
                const rel = prefix ? `${prefix}/${entry.name}` : entry.name;

                if (entry.isDirectory()) {
                    walk(path.join(d, entry.name), rel);
                } else if (!/\.mdx?$/i.test(entry.name) && entry.name !== '.DS_Store') {
                    assets.push({ source: path.join(d, entry.name), path: rel });
                }
            }
        };
        walk(dir, '');
    }

    return {
        post: {
            slug,
            title: String(data.title ?? headline(slug)),
            date,
            authors: postAuthors,
            tags: [].concat(data.tags ?? []).map(String),
            excerpt: excerpt(content),
            markdown: cleanMarkdown(markdown),
            readingTime: readingTime(content),
        },
        assets,
    };
}

/** All posts, newest first, each with its co-located asset files. */
export function loadBlog() {
    if (!isDir(BLOG_ROOT)) {
        return [];
    }

    const authors = loadAuthors();
    const posts = [];

    for (const entry of fs.readdirSync(BLOG_ROOT, { withFileTypes: true })) {
        const full = path.join(BLOG_ROOT, entry.name);

        if (entry.isDirectory()) {
            const m = entry.name.match(/^(\d{4}-\d{2}-\d{2})-(.+)$/);
            const index = ['index.mdx', 'index.md'].find((f) => isFile(path.join(full, f)));

            if (m && index) {
                posts.push(parsePost(read(path.join(full, index)), m[1], m[2], authors, full));
            }
        } else {
            const m = entry.name.match(/^(\d{4}-\d{2}-\d{2})-(.+)\.mdx?$/);

            if (m) {
                posts.push(parsePost(read(full), m[1], m[2], authors, null));
            }
        }
    }

    return posts.sort((a, b) => b.post.date.localeCompare(a.post.date));
}

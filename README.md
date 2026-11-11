# VitoDeploy website (static)

A fully static build of vitodeploy.com: the landing page, versioned docs (with search) and the blog. Built with Vite, React and Tailwind. Every route is prerendered to HTML and hydrated in the browser. Navigation happens client-side using per-page JSON.

## Commands

```sh
npm install
npm run dev         # dev server with HMR (content is re-read on every request)
npm run build       # static site → dist/
npm run preview     # serve dist/ like a static host
npm run docs:sync   # pull the latest docs from github.com/vitodeploy/vito into content/docs
```

`npm run build` syncs the docs first if `content/docs` is empty. Settings are in `site.config.mjs`: versions, default version, and repository. They can be overridden with env vars, e.g. `SITE_URL=https://vitodeploy.com npm run build`.

## Content

- `content/docs/<version>/`: markdown synced from the main repo. Each version's `README.md` defines the sidebar.
- `content/blog/`: posts written as `YYYY-MM-DD-slug.md(x)` or `YYYY-MM-DD-slug/index.md(x)` (with co-located images), plus `authors.yml`.

## Output (`dist/`)

| Path | What |
| --- | --- |
| `/`, `/blog`, `/blog/<slug>` | prerendered pages |
| `/docs/<path>`, `/docs/<version>/<path>` | docs pages (the default version has no version prefix) |
| `/docs`, `/docs/<version>` | redirect to the introduction page |
| `/docs/<path>.md`, `/docs/<path>/plain` | raw markdown of a docs page |
| `/llms.txt`, `/sitemap.xml`, `/404.html` | |
| `/page-data/**.json` | page data for client-side navigation |
| `/page-data/search/<version>.json` | search index, loaded the first time search is opened |

Pages are written as flat files (`/docs/foo.html` is served at `/docs/foo`), and `_headers` sets the content type for the `/plain` files. This matches Cloudflare Pages. Any other static host works if it serves `foo.html` for `/foo` and uses `404.html` for unknown paths.

## Deploying (Cloudflare)

Works as either a Worker with static assets (`wrangler.jsonc`) or a Pages project:

- Build command: `npm run docs:sync && npm run build` (pulls fresh docs on every deploy)
- Worker deploy command: `npx wrangler deploy` / Pages output directory: `dist`
- Env: `SITE_URL=https://vitodeploy.com`
- The Worker name in the dashboard must match `name` in `wrangler.jsonc` (`vito-website-new`).

To redeploy when the docs change, create a deploy hook in Cloudflare Pages and have the vito repo's CI `POST` to it.

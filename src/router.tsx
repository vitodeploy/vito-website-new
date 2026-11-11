/**
 * A tiny client-side router for the prerendered static site, standing in for
 * Inertia: every route is prerendered to HTML, and its page data is also
 * published as JSON under /page-data/... Links fetch that JSON and swap the
 * page in place (keeping persistent layouts such as the docs sidebar mounted).
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from 'react';

export type PageHead = {
    title: string;
    description?: string;
    alternate?: string;
};

export type PageData = {
    component: string;
    props: Record<string, unknown>;
    head: PageHead;
    url: string;
};

type RouterValue = {
    page: PageData;
    navigate: (href: string, options?: { replace?: boolean }) => Promise<void>;
    prefetch: (href: string) => void;
};

const RouterContext = createContext<RouterValue | null>(null);

/** Normalize a pathname: no trailing slash (except root), no index.html. */
export function normalizePath(pathname: string): string {
    let p = pathname.replace(/\/index\.html$/, '/');

    if (p.length > 1) {
        p = p.replace(/\/+$/, '');
    }

    return p || '/';
}

export function dataUrl(pathname: string): string {
    const p = normalizePath(pathname);

    return p === '/' ? '/page-data/index.json' : `/page-data${p}.json`;
}

const cache = new Map<string, Promise<PageData>>();

function loadPage(pathname: string): Promise<PageData> {
    const key = normalizePath(pathname);
    let pending = cache.get(key);

    if (!pending) {
        pending = fetch(dataUrl(key)).then((res) => {
            if (!res.ok || !res.headers.get('content-type')?.includes('json')) {
                throw new Error(`No page data for ${key}`);
            }

            return res.json() as Promise<PageData>;
        });
        pending.catch(() => cache.delete(key));
        cache.set(key, pending);
    }

    return pending;
}

export function applyHead(head: PageHead): void {
    document.title = head.title;

    const setMeta = (name: string, content?: string) => {
        let el = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);

        if (!content) {
            el?.remove();

            return;
        }

        if (!el) {
            el = document.createElement('meta');
            el.name = name;
            document.head.appendChild(el);
        }

        el.content = content;
    };

    setMeta('description', head.description);

    let alt = document.head.querySelector<HTMLLinkElement>('link[rel="alternate"][type="text/markdown"]');

    if (!head.alternate) {
        alt?.remove();
    } else {
        if (!alt) {
            alt = document.createElement('link');
            alt.rel = 'alternate';
            alt.type = 'text/markdown';
            alt.title = 'Markdown source';
            document.head.appendChild(alt);
        }

        alt.href = head.alternate;
    }
}

function scrollToHash(hash: string): boolean {
    if (!hash || hash === '#') {
        return false;
    }

    const el = document.getElementById(decodeURIComponent(hash.slice(1)));

    if (el) {
        el.scrollIntoView();

        return true;
    }

    return false;
}

export function RouterProvider({
    initialPage,
    prepare,
    children,
}: {
    initialPage: PageData;
    /** Called with the next page's data before it is shown (e.g. to load its chunk). */
    prepare?: (page: PageData) => Promise<unknown>;
    children: ReactNode;
}) {
    const [page, setPage] = useState(initialPage);
    // Where to scroll once the new page has rendered.
    const pendingScroll = useRef<{ hash: string; y: number | null } | null>(null);

    useEffect(() => {
        cache.set(normalizePath(initialPage.url), Promise.resolve(initialPage));

        if ('scrollRestoration' in history) {
            history.scrollRestoration = 'manual';
        }
    }, [initialPage]);

    const show = useCallback(async (url: URL, mode: 'push' | 'replace' | 'pop', y: number | null = null) => {
        let next: PageData;

        try {
            next = await loadPage(url.pathname);
            await prepare?.(next);
        } catch {
            // Unknown route (or no data): let the browser/host handle it.
            window.location.assign(url.href);

            return;
        }

        if (mode !== 'pop') {
            // Remember where we were on the page we're leaving.
            history.replaceState({ ...history.state, scrollY: window.scrollY }, '');
            const state = { scrollY: 0 };
            const href = url.pathname + url.search + url.hash;

            if (mode === 'push') {
                history.pushState(state, '', href);
            } else {
                history.replaceState(state, '', href);
            }
        }

        pendingScroll.current = { hash: url.hash, y };
        applyHead(next.head);
        setPage({ ...next, url: url.pathname });
    }, [prepare]);

    // Apply scroll after the new page is committed.
    useEffect(() => {
        const target = pendingScroll.current;

        if (!target) {
            return;
        }

        pendingScroll.current = null;

        if (target.y !== null) {
            window.scrollTo(0, target.y);
        } else if (!scrollToHash(target.hash)) {
            window.scrollTo(0, 0);
        }
    }, [page]);

    useEffect(() => {
        const onPop = (e: PopStateEvent) => {
            const url = new URL(window.location.href);

            if (normalizePath(url.pathname) === normalizePath(page.url)) {
                if (!scrollToHash(url.hash) && typeof e.state?.scrollY === 'number') {
                    window.scrollTo(0, e.state.scrollY);
                }

                return;
            }

            void show(url, 'pop', typeof e.state?.scrollY === 'number' ? e.state.scrollY : null);
        };

        window.addEventListener('popstate', onPop);

        return () => window.removeEventListener('popstate', onPop);
    }, [page.url, show]);

    const navigate = useCallback(
        async (href: string, options?: { replace?: boolean }) => {
            const url = new URL(href, window.location.href);

            if (url.origin !== window.location.origin) {
                window.location.assign(url.href);

                return;
            }

            // Same page, only the hash differs: just jump to the anchor.
            if (normalizePath(url.pathname) === normalizePath(page.url) && url.hash) {
                history.pushState({ scrollY: window.scrollY }, '', url.hash);
                scrollToHash(url.hash);

                return;
            }

            await show(url, options?.replace ? 'replace' : 'push');
        },
        [page.url, show],
    );

    const prefetch = useCallback((href: string) => {
        try {
            const url = new URL(href, window.location.href);

            if (url.origin === window.location.origin) {
                loadPage(url.pathname).catch(() => {});
            }
        } catch {
            // ignore
        }
    }, []);

    return <RouterContext.Provider value={{ page, navigate, prefetch }}>{children}</RouterContext.Provider>;
}

function useRouter(): RouterValue {
    const value = useContext(RouterContext);

    if (!value) {
        throw new Error('useRouter must be used within <RouterProvider>');
    }

    return value;
}

/** Inertia-style accessor for the current page's URL and props. */
export function usePage<TProps = Record<string, unknown>>(): { url: string; props: TProps; component: string } {
    const { page } = useRouter();

    return { url: page.url, props: page.props as TProps, component: page.component };
}

export const router = {
    // Set by <RouterBridge>, so non-component code can navigate.
    visit: (href: string) => {
        window.location.assign(href);
    },
};

export function RouterBridge() {
    const { navigate } = useRouter();

    useEffect(() => {
        router.visit = (href: string) => void navigate(href);
    }, [navigate]);

    return null;
}

/** Whether a click should be left to the browser (new tab, download, …). */
function isModifiedEvent(e: MouseEvent<HTMLAnchorElement>): boolean {
    return e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;
}

export type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

export function Link({ href, onClick, onMouseEnter, target, children, ...props }: LinkProps) {
    const { navigate, prefetch } = useRouter();

    return (
        <a
            href={href}
            target={target}
            onMouseEnter={(e) => {
                onMouseEnter?.(e);
                prefetch(href);
            }}
            onClick={(e) => {
                onClick?.(e);

                if (e.defaultPrevented || isModifiedEvent(e) || (target && target !== '_self')) {
                    return;
                }

                e.preventDefault();
                void navigate(href);
            }}
            {...props}
        >
            {children}
        </a>
    );
}

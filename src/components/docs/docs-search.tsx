import { router } from '@/router';
import { FileText, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { DocsSearchEntry } from '@/types/docs';

type Result = {
    entry: DocsSearchEntry;
    snippet: string | null;
};

const MAX_RESULTS = 20;

// Search indexes are static JSON files (one per docs version), fetched the
// first time search is used and kept for the rest of the session.
const indexCache = new Map<string, Promise<DocsSearchEntry[]>>();

function loadIndex(version: string): Promise<DocsSearchEntry[]> {
    let pending = indexCache.get(version);

    if (!pending) {
        pending = fetch(`/page-data/search/${version}.json`).then((res) => {
            if (!res.ok) {
                throw new Error('Failed to load search index');
            }

            return res.json() as Promise<DocsSearchEntry[]>;
        });
        pending.catch(() => indexCache.delete(version));
        indexCache.set(version, pending);
    }

    return pending;
}

function useSearchIndex(version: string, enabled: boolean): DocsSearchEntry[] | null {
    const [loaded, setLoaded] = useState<{ version: string; entries: DocsSearchEntry[] } | null>(null);

    useEffect(() => {
        if (!enabled) {
            return;
        }

        let cancelled = false;

        loadIndex(version)
            .then((entries) => {
                if (!cancelled) {
                    setLoaded({ version, entries });
                }
            })
            .catch(() => {});

        return () => {
            cancelled = true;
        };
    }, [version, enabled]);

    return loaded?.version === version ? loaded.entries : null;
}

/** Build a short snippet of `content` around the first match of `query`. */
function makeSnippet(content: string, query: string): string | null {
    const idx = content.toLowerCase().indexOf(query.toLowerCase());

    if (idx === -1) {
        return null;
    }

    const start = Math.max(0, idx - 40);
    const end = Math.min(content.length, idx + query.length + 80);
    const prefix = start > 0 ? '…' : '';
    const suffix = end < content.length ? '…' : '';

    return `${prefix}${content.slice(start, end).trim()}${suffix}`;
}

function search(index: DocsSearchEntry[], query: string): Result[] {
    const q = query.trim().toLowerCase();

    if (q.length < 2) {
        return [];
    }

    const results: Result[] = [];

    for (const entry of index) {
        const titleMatch = entry.title.toLowerCase().includes(q);
        const sectionMatch = entry.sectionTitle.toLowerCase().includes(q);
        const contentIdx = entry.content.toLowerCase().indexOf(q);

        if (!titleMatch && !sectionMatch && contentIdx === -1) {
            continue;
        }

        results.push({
            entry,
            snippet: titleMatch ? null : makeSnippet(entry.content, q),
        });
    }

    results.sort((a, b) => {
        const at = a.entry.title.toLowerCase().includes(q) ? 0 : 1;
        const bt = b.entry.title.toLowerCase().includes(q) ? 0 : 1;

        return at - bt;
    });

    return results.slice(0, MAX_RESULTS);
}

export function DocsSearch({
    version,
    compact = false,
}: {
    version: string;
    compact?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(0);

    const index = useSearchIndex(version, open);
    const results = useMemo(() => search(index ?? [], query), [index, query]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setOpen((v) => !v);
            }
        };
        document.addEventListener('keydown', onKey);

        return () => document.removeEventListener('keydown', onKey);
    }, []);

    const onOpenChange = (next: boolean) => {
        setOpen(next);

        if (next) {
            setQuery('');
            setActive(0);
        }
    };

    const go = (href: string) => {
        setOpen(false);
        router.visit(href);
    };

    const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((i) => Math.min(i + 1, results.length - 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((i) => Math.max(i - 1, 0));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const hit = results[active];

            if (hit) {
                go(hit.entry.href);
            }
        }
    };

    const triggerRef = useRef<HTMLButtonElement>(null);

    return (
        <>
            <button
                ref={triggerRef}
                type="button"
                onClick={() => setOpen(true)}
                onMouseEnter={() => void loadIndex(version).catch(() => {})}
                onFocus={() => void loadIndex(version).catch(() => {})}
                className={cn(
                    'flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground transition-colors hover:border-indigo-400/60 hover:text-foreground',
                    compact ? 'size-9 justify-center p-0' : 'w-full',
                )}
                aria-label="Search docs"
            >
                <Search className="size-4 shrink-0" />
                {!compact && (
                    <>
                        <span className="flex-1 text-left">Search docs…</span>
                        <kbd className="hidden rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] sm:inline-block">
                            ⌘K
                        </kbd>
                    </>
                )}
            </button>

            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="top-[10%] max-w-xl translate-y-0 gap-0 overflow-hidden p-0">
                    <DialogTitle className="sr-only">Search docs</DialogTitle>

                    <div className="flex items-center gap-2 border-b border-border px-4">
                        <Search className="size-4 shrink-0 text-muted-foreground" />
                        <input
                            autoFocus
                            value={query}
                            onChange={(e) => {
                                setQuery(e.target.value);
                                setActive(0);
                            }}
                            onKeyDown={onInputKeyDown}
                            placeholder="Search documentation…"
                            className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                        />
                    </div>

                    <div className="max-h-[60vh] overflow-y-auto p-2">
                        {query.trim().length >= 2 && index === null && (
                            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                                Loading…
                            </p>
                        )}

                        {query.trim().length >= 2 && index !== null && results.length === 0 && (
                            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                                No results for “{query.trim()}”.
                            </p>
                        )}

                        {query.trim().length < 2 && (
                            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                                Type to search the documentation.
                            </p>
                        )}

                        {results.map((result, i) => (
                            <button
                                key={result.entry.href}
                                type="button"
                                onMouseEnter={() => setActive(i)}
                                onClick={() => go(result.entry.href)}
                                className={cn(
                                    'flex w-full items-start gap-3 rounded-md px-3 py-2 text-left transition-colors',
                                    i === active
                                        ? 'bg-accent text-accent-foreground'
                                        : 'hover:bg-muted',
                                )}
                            >
                                <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                                <span className="min-w-0">
                                    <span className="flex items-center gap-2">
                                        <span className="truncate text-sm font-medium">
                                            {result.entry.title}
                                        </span>
                                        <span className="shrink-0 text-xs text-muted-foreground">
                                            {result.entry.sectionTitle}
                                        </span>
                                    </span>
                                    {result.snippet && (
                                        <span className="mt-0.5 line-clamp-1 block text-xs text-muted-foreground">
                                            {result.snippet}
                                        </span>
                                    )}
                                </span>
                            </button>
                        ))}
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}

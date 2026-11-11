import { Link } from '@/router';
import { ArrowLeft, ArrowRight, Github } from 'lucide-react';
import type { ReactNode } from 'react';
import { Markdown } from '@/components/docs/markdown';
import DocsLayout from '@/components/docs/docs-layout';
import type { DocsNavItem, DocsPage } from '@/types/docs';

function DocsShow({
    page,
    prev,
    next,
    defaultVersion,
}: {
    page: DocsPage;
    prev: DocsNavItem | null;
    next: DocsNavItem | null;
    defaultVersion: string;
}) {
    return (
        <>

            <article className="max-w-3xl [&>h1:first-child]:mt-0">
                <Markdown
                    markdown={page.markdown}
                    page={{ version: page.version, path: page.path }}
                    defaultVersion={defaultVersion}
                />
            </article>

            <div className="mt-12 max-w-3xl border-t pt-6">
                <a
                    href={page.editUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                    <Github className="size-4" />
                    Edit this page on GitHub
                </a>
            </div>

            <nav className="mt-8 grid max-w-3xl gap-4 sm:grid-cols-2">
                {prev ? (
                    <Link
                        href={prev.href}
                        className="group flex flex-col rounded-lg border p-4 transition-colors hover:border-indigo-400/60 hover:bg-muted/40"
                    >
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <ArrowLeft className="size-3.5" />
                            Previous
                        </span>
                        <span className="mt-1 font-medium group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                            {prev.title}
                        </span>
                    </Link>
                ) : (
                    <span />
                )}

                {next && (
                    <Link
                        href={next.href}
                        className="group flex flex-col rounded-lg border p-4 text-right transition-colors hover:border-indigo-400/60 hover:bg-muted/40 sm:col-start-2"
                    >
                        <span className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
                            Next
                            <ArrowRight className="size-3.5" />
                        </span>
                        <span className="mt-1 font-medium group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                            {next.title}
                        </span>
                    </Link>
                )}
            </nav>
        </>
    );
}

// Persistent layout: Inertia keeps DocsLayout mounted across docs page visits,
// so the sidebar (and its scroll position) survives navigation.
DocsShow.layout = (page: ReactNode) => <DocsLayout>{page}</DocsLayout>;

export default DocsShow;

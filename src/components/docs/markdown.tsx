import { Link } from '@/router';
import { memo } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import ReactMarkdown from 'react-markdown';
import type { Components } from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import rehypeSlug from 'rehype-slug';
import remarkDirective from 'remark-directive';
import remarkGfm from 'remark-gfm';
import { cn } from '@/lib/utils';
import { Callout } from './callout';
import type { CalloutType } from './callout';
import { CodeBlock } from './code-block';
import { GenerateAppKey } from './generate-app-key';
import { remarkCallout } from './remark-callout';
import { remarkScreenshot } from './remark-screenshot';
import { Screenshot } from './screenshot';

const APP_KEY_SENTINEL = '[[GENERATE_APP_KEY]]';

/**
 * Rewrite links written relative to the markdown file so they resolve against
 * the live docs site, honoring the active version (default version is
 * unprefixed, others carry the /docs/<version>/ prefix):
 *   - `section/page.md`        → `/docs[/<version>]/section/page`
 *   - `./page.md` / `page.md`  → `/docs[/<version>]/<currentSection>/page`
 *   - `../foo.md`              → resolved against the current directory
 *   - `/docs/<default>/page`   → `/docs/page`
 *   - `#anchor`                → left as-is (in-page)
 *   - anything with a scheme   → left as-is (external)
 */
function resolveHref(
    href: string,
    page: { version: string; path: string },
    defaultVersion: string,
): string | null {
    if (
        !href ||
        href.startsWith('#') ||
        /^[a-z]+:/i.test(href) ||
        href.startsWith('//')
    ) {
        return null;
    }

    const defaultPrefix = `/docs/${defaultVersion}/`;

    if (href.startsWith(defaultPrefix)) {
        return `/docs/${href.slice(defaultPrefix.length)}`;
    }

    const [pathPart, hash] = href.split('#');

    if (!/\.md$/i.test(pathPart)) {
        return null;
    }

    const prefix =
        page.version === defaultVersion ? '/docs' : `/docs/${page.version}`;
    const resolved = resolvePath(page.path, pathPart.replace(/\.md$/i, ''));

    return `${prefix}/${resolved}${hash ? `#${hash}` : ''}`;
}

/**
 * Resolve a path written relative to a doc page against that page's directory
 * (e.g. page "servers/database" + "../images/x.webp" → "images/x.webp").
 */
function resolvePath(pagePath: string, target: string): string {
    const resolved = pagePath.split('/').slice(0, -1);

    for (const segment of target.split('/')) {
        if (segment === '.' || segment === '') {
            continue;
        }

        if (segment === '..') {
            resolved.pop();
            continue;
        }

        resolved.push(segment);
    }

    return resolved.join('/');
}

function buildComponents(
    page: { version: string; path: string },
    defaultVersion: string,
): Components {
    return {
        h1: ({ children, ...props }) => (
            <h1
                className="mt-8 scroll-mt-20 text-3xl font-bold tracking-tight first:mt-0"
                {...props}
            >
                {children}
            </h1>
        ),
        h2: ({ children, ...props }) => (
            <h2
                className="mt-10 scroll-mt-20 border-b pb-2 text-2xl font-semibold tracking-tight first:mt-0"
                {...props}
            >
                {children}
            </h2>
        ),
        h3: ({ children, ...props }) => (
            <h3
                className="mt-8 scroll-mt-20 text-xl font-semibold tracking-tight"
                {...props}
            >
                {children}
            </h3>
        ),
        h4: ({ children, ...props }) => (
            <h4
                className="mt-6 scroll-mt-20 text-lg font-semibold tracking-tight"
                {...props}
            >
                {children}
            </h4>
        ),
        p: ({ children }) => {
            // Render the APP_KEY widget where the sentinel appears.
            if (children === APP_KEY_SENTINEL) {
                return <GenerateAppKey />;
            }

            return (
                <p className="leading-7 [&:not(:first-child)]:mt-4">
                    {children}
                </p>
            );
        },
        a: ({ href, children, ...props }: ComponentPropsWithoutRef<'a'>) => {
            const resolved = resolveHref(href ?? '', page, defaultVersion);

            if (resolved) {
                return (
                    <Link
                        href={resolved}
                        className="text-primary underline underline-offset-4 hover:text-primary/80"
                    >
                        {children}
                    </Link>
                );
            }

            const external = href && /^[a-z]+:/i.test(href);

            return (
                <a
                    href={href}
                    className="text-primary underline underline-offset-4 hover:text-primary/80"
                    {...(external
                        ? { target: '_blank', rel: 'noopener noreferrer' }
                        : {})}
                    {...props}
                >
                    {children}
                </a>
            );
        },
        ul: (props) => (
            <ul className="my-4 ml-6 list-disc [&>li]:mt-2" {...props} />
        ),
        ol: (props) => (
            <ol className="my-4 ml-6 list-decimal [&>li]:mt-2" {...props} />
        ),
        li: (props) => <li className="leading-7" {...props} />,
        blockquote: (props) => (
            <blockquote
                className="mt-6 border-l-2 pl-6 text-muted-foreground italic"
                {...props}
            />
        ),
        hr: () => <hr className="my-8 border-border" />,
        table: (props) => (
            <div className="my-6 w-full overflow-x-auto">
                <table className="w-full border-collapse text-sm" {...props} />
            </div>
        ),
        th: (props) => (
            <th
                className="border bg-muted/50 px-4 py-2 text-left font-semibold"
                {...props}
            />
        ),
        td: (props) => <td className="border px-4 py-2 align-top" {...props} />,
        img: ({ alt, ...props }: ComponentPropsWithoutRef<'img'>) => (
            <img
                alt={alt ?? ''}
                className="my-4 rounded-lg border"
                loading="lazy"
                {...props}
            />
        ),
        strong: (props) => (
            <strong className="font-semibold text-foreground" {...props} />
        ),
        code: ({
            className,
            children,
            ...props
        }: ComponentPropsWithoutRef<'code'> & { className?: string }) => {
            const isBlock =
                /\blanguage-/.test(className ?? '') ||
                /\bhljs\b/.test(className ?? '');

            if (isBlock) {
                return (
                    <code className={cn('text-sm', className)} {...props}>
                        {children}
                    </code>
                );
            }

            return (
                <code className="relative rounded-md border border-border/60 bg-muted/70 px-[0.4rem] py-[0.15rem] font-mono text-[0.8125rem] text-foreground">
                    {children}
                </code>
            );
        },
        pre: ({ children, ...props }) => (
            <CodeBlock {...props}>{children}</CodeBlock>
        ),
        // Screenshots emitted by the remark-screenshot plugin as <picture>.
        picture: ({ node }) => {
            const props = (node?.properties ?? {}) as Record<string, unknown>;
            const url = (src: unknown) =>
                `/docs/${page.version}/${resolvePath(page.path, String(src))}`;

            return (
                <Screenshot
                    light={url(props.dataLight)}
                    dark={url(props.dataDark)}
                    alt={String(props.alt)}
                    width={Number(props.width)}
                    height={Number(props.height)}
                />
            );
        },
        // Callouts emitted by the remark-callout plugin as <div data-callout="...">.
        div: ({ node, children, ...props }) => {
            const calloutType = (
                node?.properties as { dataCallout?: string } | undefined
            )?.dataCallout;

            if (calloutType) {
                return (
                    <Callout type={calloutType as CalloutType}>
                        {children}
                    </Callout>
                );
            }

            return <div {...props}>{children}</div>;
        },
    };
}

function MarkdownImpl({
    markdown,
    page,
    defaultVersion,
    className,
}: {
    markdown: string;
    page: { version: string; path: string };
    defaultVersion: string;
    className?: string;
}) {
    // react-markdown won't execute JSX, so swap the one interactive marker the
    // docs use for a sentinel the paragraph renderer recognizes.
    const source = markdown.replace(/<GenerateAppKey\s*\/>/g, APP_KEY_SENTINEL);

    return (
        <div className={cn('docs-content', className)}>
            <ReactMarkdown
                remarkPlugins={[
                    remarkGfm,
                    remarkDirective,
                    remarkCallout,
                    remarkScreenshot,
                ]}
                rehypePlugins={[
                    rehypeSlug,
                    [rehypeHighlight, { detect: true, ignoreMissing: true }],
                ]}
                components={buildComponents(page, defaultVersion)}
            >
                {source}
            </ReactMarkdown>
        </div>
    );
}

export const Markdown = memo(MarkdownImpl);

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

export type TocEntry = {
    depth: number;
    text: string;
    id: string;
};

/**
 * Extract h2/h3 headings from raw markdown (h1 is the page title). Ids match
 * rehype-slug's GitHub-style slugging so the TOC anchors line up.
 */
export function extractHeadings(markdown: string): TocEntry[] {
    const headings: TocEntry[] = [];
    let inFence = false;

    for (const line of markdown.split('\n')) {
        if (/^```/.test(line.trim())) {
            inFence = !inFence;
            continue;
        }

        if (inFence) {
            continue;
        }

        const match = line.match(/^(#{2,3})\s+(.+?)\s*$/);

        if (!match) {
            continue;
        }

        const depth = match[1].length;
        const text = match[2]
            .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
            .replace(/`([^`]+)`/g, '$1')
            .replace(/\*\*([^*]+)\*\*/g, '$1')
            .replace(/\*([^*]+)\*/g, '$1')
            .trim();

        const id = text
            .toLowerCase()
            .replace(/[^a-z0-9\s-]/g, '')
            .replace(/\s+/g, '-')
            .replace(/-+/g, '-');

        headings.push({ depth, text, id });
    }

    return headings;
}

export function TableOfContents({ headings }: { headings: TocEntry[] }) {
    const [activeId, setActiveId] = useState('');

    useEffect(() => {
        if (headings.length === 0) {
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) {
                        setActiveId(entry.target.id);
                        break;
                    }
                }
            },
            { rootMargin: '-80px 0px -80% 0px', threshold: 0 },
        );

        const elements = headings
            .map((h) => document.getElementById(h.id))
            .filter((el): el is HTMLElement => el !== null);

        elements.forEach((el) => observer.observe(el));

        return () => observer.disconnect();
    }, [headings]);

    if (headings.length === 0) {
        return null;
    }

    return (
        <nav aria-label="Table of contents">
            <p className="mb-3 text-sm font-medium">On this page</p>
            <ul className="space-y-1.5 text-sm">
                {headings.map((heading) => (
                    <li key={heading.id}>
                        <a
                            href={`#${heading.id}`}
                            className={cn(
                                'block text-muted-foreground transition-colors hover:text-foreground',
                                heading.depth === 3 && 'pl-3',
                                activeId === heading.id &&
                                    'font-medium text-indigo-600 dark:text-indigo-400',
                            )}
                        >
                            {heading.text}
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    );
}

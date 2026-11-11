import { useCallback, useRef } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/utils';
import { CopyButton } from './copy-button';

const languageLabels: Record<string, string> = {
    sh: 'Shell',
    bash: 'Shell',
    zsh: 'Shell',
    shell: 'Shell',
    yaml: 'YAML',
    yml: 'YAML',
    json: 'JSON',
    js: 'JavaScript',
    javascript: 'JavaScript',
    ts: 'TypeScript',
    typescript: 'TypeScript',
    tsx: 'TSX',
    jsx: 'JSX',
    py: 'Python',
    python: 'Python',
    php: 'PHP',
    sql: 'SQL',
    css: 'CSS',
    html: 'HTML',
    xml: 'XML',
    md: 'Markdown',
    markdown: 'Markdown',
    dockerfile: 'Dockerfile',
    nginx: 'Nginx',
    ini: 'INI',
    toml: 'TOML',
    env: 'ENV',
    txt: 'Text',
    text: 'Text',
    plaintext: 'Text',
    diff: 'Diff',
};

/**
 * Derive the language from the highlight.js class react-markdown applies to the
 * inner <code> element (e.g. "language-sh hljs").
 */
function extractLanguage(children: React.ReactNode): string | undefined {
    let language: string | undefined;

    const child = Array.isArray(children) ? children[0] : children;

    if (
        child &&
        typeof child === 'object' &&
        'props' in child &&
        child.props &&
        typeof child.props === 'object' &&
        'className' in child.props &&
        typeof child.props.className === 'string'
    ) {
        const match = child.props.className.match(/language-(\w+)/);

        if (match) {
            language = match[1];
        }
    }

    return language;
}

export function CodeBlock({
    children,
    ...props
}: ComponentPropsWithoutRef<'pre'>) {
    const preRef = useRef<HTMLPreElement>(null);
    const language = extractLanguage(children);
    const label = language
        ? (languageLabels[language] ?? language.toUpperCase())
        : 'Code';

    const getCodeText = useCallback(() => {
        return preRef.current?.querySelector('code')?.textContent ?? '';
    }, []);

    return (
        <div className="group/code relative my-5">
            <div className="flex items-center justify-between rounded-t-lg border border-b-0 bg-zinc-50 px-3 py-1 dark:bg-zinc-900/80">
                <span className="text-xs font-medium text-muted-foreground/70 select-none">
                    {label}
                </span>
                <CopyButton getText={getCodeText} />
            </div>
            <pre
                ref={preRef}
                className={cn(
                    'overflow-x-auto rounded-b-lg border bg-white py-4 text-[0.8125rem] leading-relaxed dark:bg-zinc-950',
                )}
                {...props}
            >
                {children}
            </pre>
        </div>
    );
}

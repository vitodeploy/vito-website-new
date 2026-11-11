import { Link } from '@/router';
import { ChevronDown } from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { DocsNavSection } from '@/types/docs';

function versionLabel(
    version: string,
    labels: Record<string, string>,
    defaultVersion: string,
): string {
    const base = labels[version] ?? `v${version}`;

    return version === defaultVersion ? `${base} (latest)` : base;
}

/**
 * Build the introduction href for a version, honoring default-version
 * prefixing — used by the version switcher to jump between versions.
 */
function introHref(version: string, defaultVersion: string): string {
    return version === defaultVersion
        ? '/docs/getting-started/introduction'
        : `/docs/${version}/getting-started/introduction`;
}

export function DocsSidebar({
    navigation,
    activePath,
    version,
    versions,
    defaultVersion,
    versionLabels,
    onNavigate,
}: {
    navigation: DocsNavSection[];
    activePath: string;
    version: string;
    versions: string[];
    defaultVersion: string;
    versionLabels: Record<string, string>;
    onNavigate?: () => void;
}) {
    return (
        <div className="flex flex-col gap-6">
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <button
                        type="button"
                        className="flex h-9 w-full items-center justify-between rounded-md border px-3 text-sm font-medium transition-colors hover:bg-accent"
                    >
                        {versionLabel(version, versionLabels, defaultVersion)}
                        <ChevronDown className="size-3.5" />
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                    align="start"
                    className="w-[var(--radix-dropdown-menu-trigger-width)]"
                >
                    {versions.map((v) => (
                        <DropdownMenuItem key={v} asChild>
                            <Link
                                href={introHref(v, defaultVersion)}
                                className={cn(v === version && 'font-medium')}
                            >
                                {versionLabel(v, versionLabels, defaultVersion)}
                            </Link>
                        </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
            </DropdownMenu>

            <nav className="flex flex-col gap-6">
                {navigation.map((section) => (
                    <div key={section.title}>
                        <h3 className="mb-2 px-2 text-sm font-medium text-foreground">
                            {section.title}
                        </h3>
                        <ul className="ml-3 space-y-0.5 border-l pl-2">
                            {section.items.map((item) => {
                                const isActive = item.path === activePath;

                                return (
                                    <li key={item.href}>
                                        <Link
                                            href={item.href}
                                            onClick={onNavigate}
                                            className={cn(
                                                'block rounded-md px-2 py-1.5 text-sm transition-colors',
                                                isActive
                                                    ? 'bg-indigo-500/10 font-medium text-indigo-600 dark:text-indigo-400'
                                                    : 'text-muted-foreground hover:text-foreground',
                                            )}
                                        >
                                            {item.title}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
            </nav>
        </div>
    );
}

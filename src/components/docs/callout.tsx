import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type CalloutType = 'info' | 'tip' | 'warning' | 'danger';

const calloutConfig: Record<
    CalloutType,
    { border: string; bg: string; text: string }
> = {
    info: {
        border: 'border-blue-400/40 dark:border-blue-500/30',
        bg: 'bg-blue-50 dark:bg-blue-950/40',
        text: 'text-blue-900 dark:text-blue-200',
    },
    tip: {
        border: 'border-emerald-400/40 dark:border-emerald-500/30',
        bg: 'bg-emerald-50 dark:bg-emerald-950/40',
        text: 'text-emerald-900 dark:text-emerald-200',
    },
    warning: {
        border: 'border-amber-400/40 dark:border-amber-500/30',
        bg: 'bg-amber-50 dark:bg-amber-950/40',
        text: 'text-amber-900 dark:text-amber-200',
    },
    danger: {
        border: 'border-red-400/40 dark:border-red-500/30',
        bg: 'bg-red-50 dark:bg-red-950/40',
        text: 'text-red-900 dark:text-red-200',
    },
};

export function Callout({
    type = 'info',
    children,
}: {
    type?: CalloutType;
    children: ReactNode;
}) {
    const style = calloutConfig[type] ?? calloutConfig.info;

    return (
        <div
            className={cn(
                'my-5 rounded-lg border px-4 py-3 text-sm leading-relaxed [&>p]:mt-0 [&>p:not(:last-child)]:mb-2',
                style.border,
                style.bg,
                style.text,
            )}
        >
            {children}
        </div>
    );
}

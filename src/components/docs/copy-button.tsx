import { Check, Copy } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useClipboard } from '@/hooks/use-clipboard';
import { cn } from '@/lib/utils';

export function CopyButton({ getText }: { getText: () => string }) {
    const [, copy] = useClipboard();
    const [copied, setCopied] = useState(false);

    const handleCopy = useCallback(async () => {
        const text = getText();

        if (!text) {
            return;
        }

        const ok = await copy(text);

        if (ok) {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    }, [copy, getText]);

    return (
        <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? 'Copied' : 'Copy code'}
            className={cn(
                'flex size-8 cursor-pointer items-center justify-center rounded-md transition-all duration-200',
                'text-muted-foreground/70 hover:bg-muted hover:text-foreground',
                copied && 'text-green-500 hover:text-green-500',
            )}
        >
            {copied ? (
                <Check className="size-3.5" />
            ) : (
                <Copy className="size-3.5" />
            )}
        </button>
    );
}

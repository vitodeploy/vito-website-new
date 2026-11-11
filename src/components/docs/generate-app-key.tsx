import { useState } from 'react';

/**
 * Generates a Laravel-style base64 APP_KEY entirely in the browser. Rendered in
 * the docs where the markdown contains a `<GenerateAppKey />` marker.
 */
export function GenerateAppKey() {
    const [key, setKey] = useState<string | null>(null);

    function generate() {
        const randomBytes = new Uint8Array(32);
        crypto.getRandomValues(randomBytes);
        const base64String = `base64:${btoa(String.fromCharCode(...randomBytes))}`;
        setKey(base64String);
    }

    return (
        <div className="mt-2 flex flex-col gap-2">
            <button
                type="button"
                onClick={generate}
                className="inline-flex h-8 w-fit cursor-pointer items-center rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground transition duration-200 hover:bg-muted dark:border-input dark:bg-input/30 dark:hover:bg-input/50"
            >
                Generate a random APP_KEY
            </button>
            {key && (
                <code className="rounded-md border border-border/60 bg-muted/70 px-2 py-1 font-mono text-xs break-all text-foreground select-all">
                    {key}
                </code>
            )}
        </div>
    );
}

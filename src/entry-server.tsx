import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { App, resolvePage } from '@/app';
import type { PageData } from '@/router';

export async function render(page: PageData): Promise<string> {
    await resolvePage(page.component);

    return renderToString(
        <StrictMode>
            <App initialPage={page} />
        </StrictMode>,
    );
}

import './app.css';
import { StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { App, resolvePage } from '@/app';
import { initializeTheme } from '@/hooks/use-appearance';
import type { PageData } from '@/router';

initializeTheme();

const dataEl = document.getElementById('page-data');
const initialPage = JSON.parse(dataEl?.textContent ?? '{}') as PageData;

// Load the initial page's chunk before hydrating so the markup matches.
void resolvePage(initialPage.component).then(() => {
    hydrateRoot(
        document.getElementById('app')!,
        <StrictMode>
            <App initialPage={initialPage} />
        </StrictMode>,
    );
});

import type { ComponentType, ReactNode } from 'react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { RouterBridge, RouterProvider, usePage } from '@/router';
import type { PageData } from '@/router';

export type PageComponent = ComponentType<Record<string, unknown>> & {
    layout?: (page: ReactNode) => ReactNode;
};

type PageModule = { default: PageComponent };

// Each page is its own chunk; the one a route needs is loaded before render.
const pages: Record<string, () => Promise<PageModule>> = {
    welcome: () => import('@/pages/welcome') as Promise<PageModule>,
    'docs/show': () => import('@/pages/docs/show') as Promise<PageModule>,
    'blog/index': () => import('@/pages/blog/index') as Promise<PageModule>,
    'blog/show': () => import('@/pages/blog/show') as Promise<PageModule>,
    'not-found': () => import('@/pages/not-found') as Promise<PageModule>,
};

const resolved = new Map<string, PageComponent>();

/** Load (and memoize) the component for a page before rendering it. */
export async function resolvePage(name: string): Promise<PageComponent> {
    const cached = resolved.get(name);

    if (cached) {
        return cached;
    }

    const loader = pages[name] ?? pages['not-found'];
    const component = (await loader()).default;
    resolved.set(name, component);

    return component;
}

const preparePage = (page: PageData) => resolvePage(page.component);

function CurrentPage() {
    const { component, props } = usePage();
    const Component = resolved.get(component);

    if (!Component) {
        return null;
    }

    const element = <Component {...props} />;

    return <>{Component.layout ? Component.layout(element) : element}</>;
}

export function App({ initialPage }: { initialPage: PageData }) {
    return (
        <RouterProvider initialPage={initialPage} prepare={preparePage}>
            <RouterBridge />
            <TooltipProvider delayDuration={0}>
                <CurrentPage />
            </TooltipProvider>
        </RouterProvider>
    );
}

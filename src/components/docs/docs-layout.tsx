import { usePage } from '@/router';
import { Menu } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { DocsSearch } from '@/components/docs/docs-search';
import { DocsSidebar } from '@/components/docs/docs-sidebar';
import {
    extractHeadings,
    TableOfContents,
} from '@/components/docs/table-of-contents';
import { Footer } from '@/components/site/footer';
import { Navbar } from '@/components/site/navbar';
import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import type { DocsNavSection, DocsPage } from '@/types/docs';

type DocsPageProps = {
    navigation: DocsNavSection[];
    page: DocsPage;
    version: string;
    versions: string[];
    defaultVersion: string;
    versionLabels: Record<string, string>;
};

export default function DocsLayout({ children }: { children: ReactNode }) {
    // Read from shared page props rather than component props: as a persistent
    // layout, DocsLayout stays mounted across docs navigations (preserving
    // sidebar scroll), and Inertia updates these props in place.
    const {
        navigation,
        page,
        version,
        versions,
        defaultVersion,
        versionLabels,
    } = usePage<DocsPageProps>().props;

    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    const headings = useMemo(
        () => extractHeadings(page.markdown),
        [page.markdown],
    );

    const sidebar = (onNavigate?: () => void) => (
        <DocsSidebar
            navigation={navigation}
            activePath={page.path}
            version={version}
            versions={versions}
            defaultVersion={defaultVersion}
            versionLabels={versionLabels}
            onNavigate={onNavigate}
        />
    );

    return (
        <div className="flex min-h-screen flex-col bg-background text-foreground">
            <Navbar
                center={<DocsSearch version={version} />}
                leading={
                    <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
                        <SheetTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-9 lg:hidden"
                                aria-label="Open navigation"
                            >
                                <Menu className="size-5" />
                            </Button>
                        </SheetTrigger>
                        <SheetContent
                            side="left"
                            className="w-80 overflow-y-auto p-6"
                        >
                            <SheetHeader className="mb-4 p-0 text-left">
                                <SheetTitle>Documentation</SheetTitle>
                            </SheetHeader>
                            {sidebar(() => setMobileNavOpen(false))}
                        </SheetContent>
                    </Sheet>
                }
            />

            <div className="container mx-auto flex flex-1 items-start gap-8 px-4">
                <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-64 shrink-0 overflow-y-auto border-r py-6 pr-4 lg:block">
                    {sidebar()}
                </aside>

                <main className="min-w-0 flex-1 py-8">
                    <div className="mb-6 lg:hidden">
                        <DocsSearch version={version} />
                    </div>
                    {children}
                </main>

                {headings.length > 0 && (
                    <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-56 shrink-0 overflow-y-auto py-8 xl:block">
                        <TableOfContents headings={headings} />
                    </aside>
                )}
            </div>

            <Footer />
        </div>
    );
}

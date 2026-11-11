import {
    SiDiscord,
    SiGithub,
    SiX,
    SiYoutube,
} from '@icons-pack/react-simple-icons';
import { Link, usePage } from '@/router';
import { ExternalLink, Menu, Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';

const navLinks: { href: string; label: string }[] = [
    { href: '/docs/getting-started/introduction', label: 'Docs' },
    { href: '/blog', label: 'Blog' },
];

const socialLinks = [
    {
        href: 'https://github.com/vitodeploy/vito',
        icon: SiGithub,
        label: 'GitHub',
    },
    {
        href: 'https://discord.gg/uZeeHZZnm5',
        icon: SiDiscord,
        label: 'Discord',
    },
    { href: 'https://x.com/vitodeploy', icon: SiX, label: 'X' },
    {
        href: 'https://youtube.com/saeedvaziry',
        icon: SiYoutube,
        label: 'YouTube',
    },
];

function ThemeToggle() {
    const { resolvedAppearance, updateAppearance } = useAppearance();

    return (
        <Button
            variant="ghost"
            size="icon"
            className="size-9"
            onClick={() =>
                updateAppearance(
                    resolvedAppearance === 'dark' ? 'light' : 'dark',
                )
            }
            aria-label="Toggle theme"
        >
            <Sun className="size-4 scale-100 dark:scale-0" />
            <Moon className="absolute size-4 scale-0 dark:scale-100" />
        </Button>
    );
}

export function Navbar({
    transparent = false,
    center,
    leading,
}: {
    transparent?: boolean;
    center?: ReactNode;
    leading?: ReactNode;
}) {
    const { url } = usePage();
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        if (!transparent) {
            return;
        }

        const onScroll = () => setScrolled(window.scrollY > 0);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => window.removeEventListener('scroll', onScroll);
    }, [transparent]);

    const isActive = (href: string) =>
        url.startsWith(href.startsWith('/docs') ? '/docs' : href.split('?')[0]);

    return (
        <header
            className={cn(
                'top-0 z-50 w-full transition-colors',
                transparent ? 'fixed' : 'sticky',
                transparent && !scrolled
                    ? 'bg-transparent'
                    : 'border-b bg-background/80 backdrop-blur-sm',
            )}
        >
            <div className="relative container mx-auto flex h-14 items-center gap-4 px-4">
                {leading}

                <Link href="/" className="flex items-center gap-2">
                    <img
                        src="/img/logo.svg"
                        alt="VitoDeploy"
                        className="size-7 rounded"
                    />
                    <span className="font-semibold">VitoDeploy</span>
                </Link>

                <nav className="hidden items-center gap-1 md:flex">
                    {navLinks.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className={cn(
                                'flex items-center gap-2 px-3 py-2 text-sm transition-colors hover:text-foreground',
                                isActive(link.href)
                                    ? 'font-medium text-foreground'
                                    : 'text-muted-foreground',
                            )}
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>

                {center && (
                    <div className="pointer-events-none absolute inset-0 hidden items-center justify-center md:flex">
                        <div className="pointer-events-auto w-full max-w-[16rem]">
                            {center}
                        </div>
                    </div>
                )}

                <div className="ml-auto flex items-center gap-1">
                    <div className="hidden items-center md:flex">
                        {socialLinks.map((link) => (
                            <Button
                                key={link.label}
                                variant="ghost"
                                size="icon"
                                className="size-9"
                                asChild
                            >
                                <a
                                    href={link.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={link.label}
                                >
                                    <link.icon className="size-4" />
                                </a>
                            </Button>
                        ))}
                    </div>

                    <ThemeToggle />

                    <Sheet>
                        <SheetTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-9 md:hidden"
                                aria-label="Open menu"
                            >
                                <Menu className="size-5" />
                            </Button>
                        </SheetTrigger>
                        <SheetContent side="right" className="w-64 p-4">
                            <SheetHeader className="sr-only">
                                <SheetTitle>Menu</SheetTitle>
                            </SheetHeader>
                            <nav className="mt-8 flex flex-col gap-1.5">
                                {navLinks.map((link) => (
                                    <Link
                                        key={link.href}
                                        href={link.href}
                                        className={cn(
                                            'flex items-center gap-1 rounded-md px-3 py-2 text-sm transition-colors',
                                            isActive(link.href)
                                                ? 'bg-accent font-medium text-foreground'
                                                : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                                        )}
                                    >
                                        {link.label}
                                    </Link>
                                ))}
                                <div className="my-1.5 border-t" />
                                {socialLinks.map((link) => (
                                    <a
                                        key={link.label}
                                        href={link.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                                    >
                                        <link.icon className="size-4" />
                                        {link.label}
                                        <ExternalLink className="ml-auto size-3" />
                                    </a>
                                ))}
                            </nav>
                        </SheetContent>
                    </Sheet>
                </div>
            </div>
        </header>
    );
}

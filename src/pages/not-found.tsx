import { Footer } from '@/components/site/footer';
import { Navbar } from '@/components/site/navbar';
import { Button } from '@/components/ui/button';
import { Link } from '@/router';

export default function NotFound() {
    return (
        <div className="flex min-h-screen flex-col bg-background text-foreground">
            <Navbar />

            <main className="flex flex-1 items-center justify-center px-4 py-24">
                <div className="text-center">
                    <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
                        404
                    </p>
                    <h1 className="mt-2 text-3xl font-bold tracking-tight">
                        Page not found
                    </h1>
                    <p className="mt-3 text-muted-foreground">
                        The page you’re looking for doesn’t exist or has moved.
                    </p>
                    <div className="mt-8 flex justify-center gap-3">
                        <Button asChild>
                            <Link href="/">Go home</Link>
                        </Button>
                        <Button variant="outline" asChild>
                            <Link href="/docs/getting-started/introduction">
                                Read the docs
                            </Link>
                        </Button>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}

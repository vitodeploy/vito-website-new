import { Link } from '@/router';
import { ArrowLeft } from 'lucide-react';
import { Markdown } from '@/components/docs/markdown';
import { Footer } from '@/components/site/footer';
import { Navbar } from '@/components/site/navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { BlogPost } from '@/types/docs';

function formatDate(date: string): string {
    return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}

export default function BlogShow({ post }: { post: BlogPost }) {
    return (
        <>

            <div className="flex min-h-screen flex-col bg-background text-foreground">
                <Navbar />

                <main className="flex-1">
                    <article className="container mx-auto max-w-3xl px-4 py-12">
                        <Button
                            variant="ghost"
                            size="sm"
                            asChild
                            className="mb-6"
                        >
                            <Link href="/blog">
                                <ArrowLeft className="mr-2 size-4" />
                                Back to Blog
                            </Link>
                        </Button>

                        <header>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <time dateTime={post.date}>
                                    {formatDate(post.date)}
                                </time>
                                <span>·</span>
                                <span>{post.readingTime}</span>
                            </div>

                            <h1 className="mt-4 text-3xl font-bold tracking-tight md:text-4xl">
                                {post.title}
                            </h1>

                            <div className="mt-4 flex items-center gap-3">
                                {post.authors.map((author) => (
                                    <a
                                        key={author.name}
                                        href={author.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center gap-2 transition-opacity hover:opacity-80"
                                    >
                                        <img
                                            src={author.image_url}
                                            alt={author.name}
                                            className="size-8 rounded-full"
                                        />
                                        <div>
                                            <div className="text-sm font-medium">
                                                {author.name}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {author.title}
                                            </div>
                                        </div>
                                    </a>
                                ))}
                            </div>

                            {post.tags.length > 0 && (
                                <div className="mt-4 flex flex-wrap gap-1">
                                    {post.tags.map((tag) => (
                                        <Badge
                                            key={tag}
                                            variant="secondary"
                                            className="text-xs"
                                        >
                                            {tag}
                                        </Badge>
                                    ))}
                                </div>
                            )}
                        </header>

                        <div className="mt-10">
                            <Markdown
                                markdown={post.markdown}
                                page={{ version: '', path: post.slug }}
                                defaultVersion=""
                            />
                        </div>
                    </article>
                </main>

                <Footer />
            </div>
        </>
    );
}

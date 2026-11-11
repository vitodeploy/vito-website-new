export type DocsNavItem = {
    version: string;
    path: string;
    slug: string;
    title: string;
    href: string;
};

export type DocsNavSection = {
    title: string;
    items: DocsNavItem[];
};

export type DocsPage = {
    version: string;
    path: string;
    title: string;
    markdown: string;
    href: string;
    editUrl: string;
};

export type DocsSearchEntry = {
    version: string;
    path: string;
    title: string;
    sectionTitle: string;
    href: string;
    content: string;
};

export type BlogAuthor = {
    name: string;
    title: string;
    url: string;
    image_url: string;
};

export type BlogPostSummary = {
    slug: string;
    title: string;
    date: string;
    authors: BlogAuthor[];
    tags: string[];
    excerpt: string;
    readingTime: string;
};

export type BlogPost = BlogPostSummary & {
    markdown: string;
};

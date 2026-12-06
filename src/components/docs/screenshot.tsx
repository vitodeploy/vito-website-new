import {
    Dialog,
    DialogContent,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

type ScreenshotProps = {
    light: string;
    dark: string;
    alt: string;
    width: number;
    height: number;
};

/**
 * A documentation screenshot with light and dark variants. The `dark:` variant
 * picks the image for the site's theme, so server and client render the same
 * markup. Clicking it opens the image larger in a lightbox.
 */
export function Screenshot({ light, dark, alt, width, height }: ScreenshotProps) {
    const images = (className: string) => (
        <>
            <img
                src={light}
                alt={alt}
                width={width}
                height={height}
                loading="lazy"
                className={cn('block dark:hidden', className)}
            />
            <img
                src={dark}
                alt={alt}
                width={width}
                height={height}
                loading="lazy"
                className={cn('hidden dark:block', className)}
            />
        </>
    );

    return (
        <Dialog>
            <DialogTrigger asChild>
                <button
                    type="button"
                    className="my-4 block max-w-full cursor-zoom-in overflow-hidden rounded-lg border focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                    {images('h-auto max-w-full')}
                </button>
            </DialogTrigger>
            <DialogContent
                aria-describedby={undefined}
                className="w-max max-w-[calc(100vw-2rem)] gap-2 p-2 pt-10 sm:max-w-[calc(100vw-2rem)]"
            >
                {images(
                    'h-auto max-h-[calc(100vh-8rem)] w-auto max-w-full rounded-md',
                )}
                <DialogTitle className="px-1 pb-1 text-sm font-normal text-muted-foreground">
                    {alt}
                </DialogTitle>
            </DialogContent>
        </Dialog>
    );
}

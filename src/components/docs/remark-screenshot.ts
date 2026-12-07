import type { Root } from 'mdast';
import type { Plugin } from 'unified';
import { visit } from 'unist-util-visit';

const PICTURE =
    /^<picture>\s*<source\s([^>]*?)\s*\/>\s*<img\s([^>]*?)\s*\/>\s*<\/picture>$/;
const ATTRIBUTE = /([a-z-]+)="([^"]*)"/g;
const SAFE_PATH = /^[\w.-][\w./-]*$/;
const DIMENSION = /^\d+$/;

function attributes(tag: string): Record<string, string> {
    return Object.fromEntries(
        Array.from(tag.matchAll(ATTRIBUTE), ([, name, value]) => [
            name,
            value,
        ]),
    );
}

/**
 * Turn the screenshot embed the Vito docs use into a `picture` element the
 * markdown component map renders as a themed, zoomable screenshot:
 *
 *   <picture>
 *     <source media="(prefers-color-scheme: dark)" srcset="../images/x.dark.webp" />
 *     <img src="../images/x.light.webp" alt="…" width="1024" height="489" loading="lazy" />
 *   </picture>
 *
 * Only this exact shape with relative image paths is accepted; any other raw
 * HTML is left untouched.
 */
export const remarkScreenshot: Plugin<[], Root> = () => {
    return (tree) => {
        visit(tree, 'html', (node) => {
            const match = node.value.trim().match(PICTURE);

            if (!match) {
                return;
            }

            const source = attributes(match[1]);
            const img = attributes(match[2]);

            if (
                source.media !== '(prefers-color-scheme: dark)' ||
                !SAFE_PATH.test(source.srcset ?? '') ||
                !SAFE_PATH.test(img.src ?? '') ||
                !img.alt ||
                !DIMENSION.test(img.width ?? '') ||
                !DIMENSION.test(img.height ?? '')
            ) {
                return;
            }

            node.data = {
                hName: 'picture',
                hProperties: {
                    dataLight: img.src,
                    dataDark: source.srcset,
                    alt: img.alt,
                    width: img.width,
                    height: img.height,
                },
                hChildren: [],
            };
        });
    };
};

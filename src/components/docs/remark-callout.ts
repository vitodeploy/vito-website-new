import type { Root } from 'mdast';
import type { Plugin } from 'unified';
import type { Node } from 'unist';
import { visit } from 'unist-util-visit';

const CALLOUT_TYPES = new Set(['info', 'tip', 'warning', 'danger']);

type DirectiveNode = Node & {
    name?: string;
    data?: {
        hName?: string;
        hProperties?: Record<string, unknown>;
    };
};

/**
 * Transform `remark-directive` container directives into elements the markdown
 * component map renders as styled callouts:
 *
 *   :::warning
 *   Some content here
 *   :::
 *
 * becomes a `<div data-callout="warning">…</div>` node. Requires
 * `remark-directive` to run before this plugin.
 */
export const remarkCallout: Plugin<[], Root> = () => {
    return (tree) => {
        visit(tree, (node: Node) => {
            if (
                node.type !== 'containerDirective' &&
                node.type !== 'leafDirective' &&
                node.type !== 'textDirective'
            ) {
                return;
            }

            const directive = node as DirectiveNode;

            if (!directive.name || !CALLOUT_TYPES.has(directive.name)) {
                return;
            }

            const data = (directive.data ??= {});
            data.hName = 'div';
            data.hProperties = { 'data-callout': directive.name };
        });
    };
};

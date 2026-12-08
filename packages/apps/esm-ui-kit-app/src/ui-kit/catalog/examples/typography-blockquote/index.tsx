import type React from 'react';
import { TypographyBlockquote } from '@egen/ui-kit/components/examples/typography-blockquote';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  typography-blockquote — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'typography-blockquote',
  description: 'À documenter.',
  component: TypographyBlockquote as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TypographyBlockquote />',
  propsDoc: [],
};

export default entry;

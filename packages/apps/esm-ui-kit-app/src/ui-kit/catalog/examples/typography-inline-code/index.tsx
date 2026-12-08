import type React from 'react';
import { TypographyInlineCode } from '@egen/ui-kit/components/examples/typography-inline-code';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  typography-inline-code — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'typography-inline-code',
  description: 'À documenter.',
  component: TypographyInlineCode as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TypographyInlineCode />',
  propsDoc: [],
};

export default entry;

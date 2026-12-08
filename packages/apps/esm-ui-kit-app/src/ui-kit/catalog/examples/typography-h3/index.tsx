import type React from 'react';
import { TypographyH3 } from '@egen/ui-kit/components/examples/typography-h3';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  typography-h3 — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'typography-h3',
  description: 'À documenter.',
  component: TypographyH3 as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TypographyH3 />',
  propsDoc: [],
};

export default entry;

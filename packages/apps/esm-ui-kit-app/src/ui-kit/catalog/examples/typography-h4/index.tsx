import type React from 'react';
import { TypographyH4 } from '@egen/ui-kit/components/examples/typography-h4';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  typography-h4 — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'typography-h4',
  description: 'À documenter.',
  component: TypographyH4 as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TypographyH4 />',
  propsDoc: [],
};

export default entry;

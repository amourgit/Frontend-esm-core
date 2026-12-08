import type React from 'react';
import { TypographyH2 } from '@egen/ui-kit/components/examples/typography-h2';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  typography-h2 — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'typography-h2',
  description: 'À documenter.',
  component: TypographyH2 as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TypographyH2 />',
  propsDoc: [],
};

export default entry;

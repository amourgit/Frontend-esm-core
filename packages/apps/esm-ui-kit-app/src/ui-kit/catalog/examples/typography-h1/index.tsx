import type React from 'react';
import { TypographyH1 } from '@egen/ui-kit/components/examples/typography-h1';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  typography-h1 — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'typography-h1',
  description: 'À documenter.',
  component: TypographyH1 as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TypographyH1 />',
  propsDoc: [],
};

export default entry;

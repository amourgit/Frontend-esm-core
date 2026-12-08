import type React from 'react';
import { TypographyDemo } from '@egen/ui-kit/components/examples/typography-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  typography-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'typography-demo',
  description: 'À documenter.',
  component: TypographyDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TypographyDemo />',
  propsDoc: [],
};

export default entry;

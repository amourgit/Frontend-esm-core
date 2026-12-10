import type React from 'react';
import TypographyLarge from '../../../../demos/examples/typography-large';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  typography-large — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'typography-large',
  description: 'À documenter.',
  component: TypographyLarge as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TypographyLarge />',
  propsDoc: [],
};

export default entry;

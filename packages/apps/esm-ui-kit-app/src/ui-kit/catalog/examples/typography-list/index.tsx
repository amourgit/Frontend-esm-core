import type React from 'react';
import { TypographyList } from '@egen/ui-kit/components/examples/typography-list';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  typography-list — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'typography-list',
  description: 'À documenter.',
  component: TypographyList as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TypographyList />',
  propsDoc: [],
};

export default entry;

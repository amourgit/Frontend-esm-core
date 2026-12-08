import type React from 'react';
import { EmptyOutline } from '@egen/ui-kit/components/examples/empty-outline';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  empty-outline — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'empty-outline',
  description: 'À documenter.',
  component: EmptyOutline as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<EmptyOutline />',
  propsDoc: [],
};

export default entry;

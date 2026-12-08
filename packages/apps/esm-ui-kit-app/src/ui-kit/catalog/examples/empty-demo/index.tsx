import type React from 'react';
import { EmptyDemo } from '@egen/ui-kit/components/examples/empty-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  empty-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'empty-demo',
  description: 'À documenter.',
  component: EmptyDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<EmptyDemo />',
  propsDoc: [],
};

export default entry;

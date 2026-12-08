import type React from 'react';
import { CardDemo } from '@egen/ui-kit/components/examples/card-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  card-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'card-demo',
  description: 'À documenter.',
  component: CardDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<CardDemo />',
  propsDoc: [],
};

export default entry;

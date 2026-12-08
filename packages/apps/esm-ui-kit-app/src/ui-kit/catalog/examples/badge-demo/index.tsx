import type React from 'react';
import { BadgeDemo } from '@egen/ui-kit/components/examples/badge-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  badge-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'badge-demo',
  description: 'À documenter.',
  component: BadgeDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<BadgeDemo />',
  propsDoc: [],
};

export default entry;

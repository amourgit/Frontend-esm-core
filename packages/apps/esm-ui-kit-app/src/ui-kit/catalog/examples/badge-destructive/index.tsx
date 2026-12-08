import type React from 'react';
import { BadgeDestructive } from '@egen/ui-kit/components/examples/badge-destructive';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  badge-destructive — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'badge-destructive',
  description: 'À documenter.',
  component: BadgeDestructive as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<BadgeDestructive />',
  propsDoc: [],
};

export default entry;

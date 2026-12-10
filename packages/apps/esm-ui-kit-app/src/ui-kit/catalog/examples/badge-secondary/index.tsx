import type React from 'react';
import BadgeSecondary from '../../../../demos/examples/badge-secondary';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  badge-secondary — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'badge-secondary',
  description: 'À documenter.',
  component: BadgeSecondary as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<BadgeSecondary />',
  propsDoc: [],
};

export default entry;

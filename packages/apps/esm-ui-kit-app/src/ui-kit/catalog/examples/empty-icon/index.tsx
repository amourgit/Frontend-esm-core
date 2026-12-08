import type React from 'react';
import { EmptyIcon } from '@egen/ui-kit/components/examples/empty-icon';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  empty-icon — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'empty-icon',
  description: 'À documenter.',
  component: EmptyIcon as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<EmptyIcon />',
  propsDoc: [],
};

export default entry;

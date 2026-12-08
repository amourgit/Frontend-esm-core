import type React from 'react';
import { EmptyMuted } from '@egen/ui-kit/components/examples/empty-background';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  empty-background — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'empty-background',
  description: 'À documenter.',
  component: EmptyMuted as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<EmptyMuted />',
  propsDoc: [],
};

export default entry;

import type React from 'react';
import ButtonDestructive from '../../../../demos/examples/button-destructive';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-destructive — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-destructive',
  description: 'À documenter.',
  component: ButtonDestructive as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonDestructive />',
  propsDoc: [],
};

export default entry;

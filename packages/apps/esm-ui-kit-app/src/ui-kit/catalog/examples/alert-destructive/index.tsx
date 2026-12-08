import type React from 'react';
import { AlertDestructive } from '@egen/ui-kit/components/examples/alert-destructive';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  alert-destructive — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'alert-destructive',
  description: 'À documenter.',
  component: AlertDestructive as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<AlertDestructive />',
  propsDoc: [],
};

export default entry;

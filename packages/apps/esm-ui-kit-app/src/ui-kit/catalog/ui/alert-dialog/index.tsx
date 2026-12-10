import type React from 'react';
import { AlertDialog } from '@egen-civitas/ui-kit/components/ui/alert-dialog';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  alert-dialog — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'alert-dialog',
  description: 'À documenter.',
  component: AlertDialog as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<AlertDialog />',
  propsDoc: [],
};

export default entry;

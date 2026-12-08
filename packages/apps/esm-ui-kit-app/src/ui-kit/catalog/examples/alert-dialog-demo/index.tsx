import type React from 'react';
import { AlertDialogDemo } from '@egen/ui-kit/components/examples/alert-dialog-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  alert-dialog-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'alert-dialog-demo',
  description: 'À documenter.',
  component: AlertDialogDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<AlertDialogDemo />',
  propsDoc: [],
};

export default entry;

import type React from 'react';
import { DialogDemo } from '@egen/ui-kit/components/examples/dialog-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  dialog-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'dialog-demo',
  description: 'À documenter.',
  component: DialogDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<DialogDemo />',
  propsDoc: [],
};

export default entry;

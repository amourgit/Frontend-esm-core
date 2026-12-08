import type React from 'react';
import { CommandDialogDemo } from '@egen/ui-kit/components/examples/command-dialog';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  command-dialog — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'command-dialog',
  description: 'À documenter.',
  component: CommandDialogDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<CommandDialogDemo />',
  propsDoc: [],
};

export default entry;

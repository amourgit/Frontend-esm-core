import type React from 'react';
import { DialogCloseButton } from '@egen/ui-kit/components/examples/dialog-close-button';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  dialog-close-button — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'dialog-close-button',
  description: 'À documenter.',
  component: DialogCloseButton as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<DialogCloseButton />',
  propsDoc: [],
};

export default entry;

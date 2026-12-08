import type React from 'react';
import { ButtonGroupPopover } from '@egen/ui-kit/components/examples/button-group-popover';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-group-popover — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-group-popover',
  description: 'À documenter.',
  component: ButtonGroupPopover as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonGroupPopover />',
  propsDoc: [],
};

export default entry;

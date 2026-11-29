import type React from 'react';
import { PopoverDemo } from '@egen/ui-kit/src/components/autres/popover-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  popover-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  name: 'popover-demo',
  description: 'À documenter.',
  component: PopoverDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<PopoverDemo />',
  propsDoc: [],
};

export default entry;

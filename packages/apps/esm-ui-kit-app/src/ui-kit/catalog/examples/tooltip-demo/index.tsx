import type React from 'react';
import { TooltipDemo } from '@egen/ui-kit/components/examples/tooltip-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  tooltip-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'tooltip-demo',
  description: 'À documenter.',
  component: TooltipDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TooltipDemo />',
  propsDoc: [],
};

export default entry;

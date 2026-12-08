import type React from 'react';
import { CollapsibleDemo } from '@egen/ui-kit/components/examples/collapsible-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  collapsible-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'collapsible-demo',
  description: 'À documenter.',
  component: CollapsibleDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<CollapsibleDemo />',
  propsDoc: [],
};

export default entry;

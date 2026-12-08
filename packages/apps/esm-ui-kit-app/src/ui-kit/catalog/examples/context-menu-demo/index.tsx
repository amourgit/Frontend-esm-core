import type React from 'react';
import { ContextMenuDemo } from '@egen/ui-kit/components/examples/context-menu-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  context-menu-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'context-menu-demo',
  description: 'À documenter.',
  component: ContextMenuDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ContextMenuDemo />',
  propsDoc: [],
};

export default entry;

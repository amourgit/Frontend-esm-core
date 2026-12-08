import type React from 'react';
import { ResizableDemo } from '@egen/ui-kit/components/examples/resizable-demo-with-handle';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  resizable-demo-with-handle — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'resizable-demo-with-handle',
  description: 'À documenter.',
  component: ResizableDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ResizableDemo />',
  propsDoc: [],
};

export default entry;

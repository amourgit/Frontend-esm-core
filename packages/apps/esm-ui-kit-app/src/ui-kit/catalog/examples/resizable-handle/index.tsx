import type React from 'react';
import ResizableHandleDemo from '../../../../demos/examples/resizable-handle';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  resizable-handle — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'resizable-handle',
  description: 'À documenter.',
  component: ResizableHandleDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ResizableHandleDemo />',
  propsDoc: [],
};

export default entry;

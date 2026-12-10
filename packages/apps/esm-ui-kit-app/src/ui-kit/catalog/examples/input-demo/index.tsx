import type React from 'react';
import InputDemo from '../../../../demos/examples/input-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-demo',
  description: 'À documenter.',
  component: InputDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputDemo />',
  propsDoc: [],
};

export default entry;

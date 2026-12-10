import type React from 'react';
import SonnerDemo from '../../../../demos/examples/sonner-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  sonner-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'sonner-demo',
  description: 'À documenter.',
  component: SonnerDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SonnerDemo />',
  propsDoc: [],
};

export default entry;

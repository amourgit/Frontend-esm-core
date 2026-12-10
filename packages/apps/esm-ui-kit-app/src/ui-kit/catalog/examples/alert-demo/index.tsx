import type React from 'react';
import AlertDemo from '../../../../demos/examples/alert-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  alert-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'alert-demo',
  description: 'À documenter.',
  component: AlertDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<AlertDemo />',
  propsDoc: [],
};

export default entry;

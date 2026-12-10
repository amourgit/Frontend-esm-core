import type React from 'react';
import ButtonSecondary from '../../../../demos/examples/button-secondary';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-secondary — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-secondary',
  description: 'À documenter.',
  component: ButtonSecondary as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonSecondary />',
  propsDoc: [],
};

export default entry;

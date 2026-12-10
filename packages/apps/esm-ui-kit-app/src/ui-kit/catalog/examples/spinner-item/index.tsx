import type React from 'react';
import SpinnerItem from '../../../../demos/examples/spinner-item';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  spinner-item — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'spinner-item',
  description: 'À documenter.',
  component: SpinnerItem as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SpinnerItem />',
  propsDoc: [],
};

export default entry;

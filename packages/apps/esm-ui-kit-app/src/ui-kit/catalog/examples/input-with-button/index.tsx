import type React from 'react';
import InputWithButton from '../../../../demos/examples/input-with-button';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-with-button — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-with-button',
  description: 'À documenter.',
  component: InputWithButton as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputWithButton />',
  propsDoc: [],
};

export default entry;

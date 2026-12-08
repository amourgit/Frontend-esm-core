import type React from 'react';
import { InputGroupSpinner } from '@egen/ui-kit/components/examples/input-group-spinner';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-group-spinner — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-group-spinner',
  description: 'À documenter.',
  component: InputGroupSpinner as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputGroupSpinner />',
  propsDoc: [],
};

export default entry;

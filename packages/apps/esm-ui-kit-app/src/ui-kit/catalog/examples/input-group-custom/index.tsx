import type React from 'react';
import { InputGroupCustom } from '@egen/ui-kit/components/examples/input-group-custom';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-group-custom — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-group-custom',
  description: 'À documenter.',
  component: InputGroupCustom as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputGroupCustom />',
  propsDoc: [],
};

export default entry;

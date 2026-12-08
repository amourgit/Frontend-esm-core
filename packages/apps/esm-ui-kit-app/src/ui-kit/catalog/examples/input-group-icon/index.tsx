import type React from 'react';
import { InputGroupIcon } from '@egen/ui-kit/components/examples/input-group-icon';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-group-icon — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-group-icon',
  description: 'À documenter.',
  component: InputGroupIcon as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputGroupIcon />',
  propsDoc: [],
};

export default entry;

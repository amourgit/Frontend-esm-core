import type React from 'react';
import { InputDisabled } from '@egen/ui-kit/components/examples/input-disabled';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-disabled — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-disabled',
  description: 'À documenter.',
  component: InputDisabled as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputDisabled />',
  propsDoc: [],
};

export default entry;

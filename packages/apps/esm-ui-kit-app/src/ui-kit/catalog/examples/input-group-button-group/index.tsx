import type React from 'react';
import { InputGroupButtonGroup } from '@egen/ui-kit/components/examples/input-group-button-group';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-group-button-group — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-group-button-group',
  description: 'À documenter.',
  component: InputGroupButtonGroup as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputGroupButtonGroup />',
  propsDoc: [],
};

export default entry;

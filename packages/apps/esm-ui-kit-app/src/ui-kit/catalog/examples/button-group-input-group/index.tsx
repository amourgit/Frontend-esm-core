import type React from 'react';
import { ButtonGroupInputGroup } from '@egen/ui-kit/components/examples/button-group-input-group';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-group-input-group — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-group-input-group',
  description: 'À documenter.',
  component: ButtonGroupInputGroup as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonGroupInputGroup />',
  propsDoc: [],
};

export default entry;

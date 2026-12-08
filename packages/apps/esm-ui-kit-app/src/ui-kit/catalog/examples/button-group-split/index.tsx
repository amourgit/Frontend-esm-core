import type React from 'react';
import { ButtonGroupSplit } from '@egen/ui-kit/components/examples/button-group-split';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-group-split — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-group-split',
  description: 'À documenter.',
  component: ButtonGroupSplit as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonGroupSplit />',
  propsDoc: [],
};

export default entry;

import type React from 'react';
import { InputGroupButtonExample } from '@egen/ui-kit/components/examples/input-group-button';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-group-button — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-group-button',
  description: 'À documenter.',
  component: InputGroupButtonExample as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputGroupButtonExample />',
  propsDoc: [],
};

export default entry;

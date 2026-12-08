import type React from 'react';
import { InputGroupTextExample } from '@egen/ui-kit/components/examples/input-group-text';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-group-text — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-group-text',
  description: 'À documenter.',
  component: InputGroupTextExample as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputGroupTextExample />',
  propsDoc: [],
};

export default entry;

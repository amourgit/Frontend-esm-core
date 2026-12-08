import type React from 'react';
import { InputGroupLabel } from '@egen/ui-kit/components/examples/input-group-label';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-group-label — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-group-label',
  description: 'À documenter.',
  component: InputGroupLabel as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputGroupLabel />',
  propsDoc: [],
};

export default entry;

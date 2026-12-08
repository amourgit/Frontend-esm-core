import type React from 'react';
import { InputGroupTooltip } from '@egen/ui-kit/components/examples/input-group-tooltip';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-group-tooltip — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-group-tooltip',
  description: 'À documenter.',
  component: InputGroupTooltip as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputGroupTooltip />',
  propsDoc: [],
};

export default entry;

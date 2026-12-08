import type React from 'react';
import { InputWithLabel } from '@egen/ui-kit/components/examples/input-with-label';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-with-label — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-with-label',
  description: 'À documenter.',
  component: InputWithLabel as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputWithLabel />',
  propsDoc: [],
};

export default entry;

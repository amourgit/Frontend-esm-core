import type React from 'react';
import { InputWithText } from '@egen/ui-kit/components/examples/input-with-text';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-with-text — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-with-text',
  description: 'À documenter.',
  component: InputWithText as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputWithText />',
  propsDoc: [],
};

export default entry;

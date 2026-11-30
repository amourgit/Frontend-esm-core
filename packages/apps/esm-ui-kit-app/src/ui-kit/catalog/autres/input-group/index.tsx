import type React from 'react';
import { InputGroup } from '@egen/ui-kit/components/autres/input-group';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-group — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'input-group',
  description: 'À documenter.',
  component: InputGroup as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputGroup />',
  propsDoc: [],
};

export default entry;

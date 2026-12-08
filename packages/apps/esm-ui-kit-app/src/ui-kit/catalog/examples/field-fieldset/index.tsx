import type React from 'react';
import { FieldFieldset } from '@egen/ui-kit/components/examples/field-fieldset';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  field-fieldset — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'field-fieldset',
  description: 'À documenter.',
  component: FieldFieldset as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FieldFieldset />',
  propsDoc: [],
};

export default entry;

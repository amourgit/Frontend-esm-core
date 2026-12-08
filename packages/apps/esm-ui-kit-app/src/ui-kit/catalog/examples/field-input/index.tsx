import type React from 'react';
import { FieldInput } from '@egen/ui-kit/components/examples/field-input';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  field-input — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'field-input',
  description: 'À documenter.',
  component: FieldInput as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FieldInput />',
  propsDoc: [],
};

export default entry;

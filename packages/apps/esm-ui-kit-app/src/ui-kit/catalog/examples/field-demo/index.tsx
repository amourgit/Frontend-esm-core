import type React from 'react';
import { FieldDemo } from '@egen/ui-kit/components/examples/field-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  field-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'field-demo',
  description: 'À documenter.',
  component: FieldDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FieldDemo />',
  propsDoc: [],
};

export default entry;

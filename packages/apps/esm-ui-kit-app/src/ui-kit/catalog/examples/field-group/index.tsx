import type React from 'react';
import { FieldGroupExample } from '@egen/ui-kit/components/examples/field-group';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  field-group — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'field-group',
  description: 'À documenter.',
  component: FieldGroupExample as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FieldGroupExample />',
  propsDoc: [],
};

export default entry;

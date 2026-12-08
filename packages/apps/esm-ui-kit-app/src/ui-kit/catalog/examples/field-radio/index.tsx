import type React from 'react';
import { FieldRadio } from '@egen/ui-kit/components/examples/field-radio';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  field-radio — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'field-radio',
  description: 'À documenter.',
  component: FieldRadio as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FieldRadio />',
  propsDoc: [],
};

export default entry;

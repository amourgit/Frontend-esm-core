import type React from 'react';
import FieldTextarea from '../../../../demos/examples/field-textarea';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  field-textarea — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'field-textarea',
  description: 'À documenter.',
  component: FieldTextarea as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FieldTextarea />',
  propsDoc: [],
};

export default entry;

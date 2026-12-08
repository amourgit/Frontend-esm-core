import type React from 'react';
import { FieldSwitch } from '@egen/ui-kit/components/examples/field-switch';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  field-switch — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'field-switch',
  description: 'À documenter.',
  component: FieldSwitch as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FieldSwitch />',
  propsDoc: [],
};

export default entry;

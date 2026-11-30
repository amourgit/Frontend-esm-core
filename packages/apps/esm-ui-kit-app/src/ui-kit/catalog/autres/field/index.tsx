import type React from 'react';
import { Field } from '@egen/ui-kit/components/autres/field';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  field — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'field',
  description: 'À documenter.',
  component: Field as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Field />',
  propsDoc: [],
};

export default entry;

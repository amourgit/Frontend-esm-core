import type React from 'react';
import { CheckboxDemo } from '@egen/ui-kit/components/examples/checkbox-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  checkbox-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'checkbox-demo',
  description: 'À documenter.',
  component: CheckboxDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<CheckboxDemo />',
  propsDoc: [],
};

export default entry;

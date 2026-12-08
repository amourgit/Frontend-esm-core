import type React from 'react';
import { RadioGroupDemo } from '@egen/ui-kit/components/examples/radio-group-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  radio-group-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'radio-group-demo',
  description: 'À documenter.',
  component: RadioGroupDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<RadioGroupDemo />',
  propsDoc: [],
};

export default entry;

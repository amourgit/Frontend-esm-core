import type React from 'react';
import { SpinnerDemo } from '@egen/ui-kit/components/examples/spinner-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  spinner-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'spinner-demo',
  description: 'À documenter.',
  component: SpinnerDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SpinnerDemo />',
  propsDoc: [],
};

export default entry;

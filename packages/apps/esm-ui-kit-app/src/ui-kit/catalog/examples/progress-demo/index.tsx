import type React from 'react';
import { ProgressDemo } from '@egen/ui-kit/components/examples/progress-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  progress-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'progress-demo',
  description: 'À documenter.',
  component: ProgressDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ProgressDemo />',
  propsDoc: [],
};

export default entry;

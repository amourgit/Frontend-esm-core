import type React from 'react';
import { LabelDemo } from '@egen/ui-kit/components/examples/label-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  label-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'label-demo',
  description: 'À documenter.',
  component: LabelDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<LabelDemo />',
  propsDoc: [],
};

export default entry;

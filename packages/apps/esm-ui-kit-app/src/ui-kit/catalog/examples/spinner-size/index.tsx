import type React from 'react';
import { SpinnerSize } from '@egen/ui-kit/components/examples/spinner-size';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  spinner-size — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'spinner-size',
  description: 'À documenter.',
  component: SpinnerSize as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SpinnerSize />',
  propsDoc: [],
};

export default entry;

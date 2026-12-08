import type React from 'react';
import { SpinnerCustom } from '@egen/ui-kit/components/examples/spinner-custom';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  spinner-custom — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'spinner-custom',
  description: 'À documenter.',
  component: SpinnerCustom as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SpinnerCustom />',
  propsDoc: [],
};

export default entry;

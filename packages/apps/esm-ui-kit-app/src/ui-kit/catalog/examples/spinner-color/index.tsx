import type React from 'react';
import { SpinnerColor } from '@egen/ui-kit/components/examples/spinner-color';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  spinner-color — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'spinner-color',
  description: 'À documenter.',
  component: SpinnerColor as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SpinnerColor />',
  propsDoc: [],
};

export default entry;

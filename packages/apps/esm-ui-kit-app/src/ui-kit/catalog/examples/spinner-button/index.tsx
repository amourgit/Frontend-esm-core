import type React from 'react';
import { SpinnerButton } from '@egen/ui-kit/components/examples/spinner-button';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  spinner-button — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'spinner-button',
  description: 'À documenter.',
  component: SpinnerButton as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SpinnerButton />',
  propsDoc: [],
};

export default entry;

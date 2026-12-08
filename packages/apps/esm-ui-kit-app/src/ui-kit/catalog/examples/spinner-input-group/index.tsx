import type React from 'react';
import { SpinnerInputGroup } from '@egen/ui-kit/components/examples/spinner-input-group';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  spinner-input-group — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'spinner-input-group',
  description: 'À documenter.',
  component: SpinnerInputGroup as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SpinnerInputGroup />',
  propsDoc: [],
};

export default entry;

import type React from 'react';
import { SpinnerEmpty } from '@egen/ui-kit/components/examples/spinner-empty';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  spinner-empty — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'spinner-empty',
  description: 'À documenter.',
  component: SpinnerEmpty as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SpinnerEmpty />',
  propsDoc: [],
};

export default entry;

import type React from 'react';
import { SpinnerBasic } from '@egen/ui-kit/components/examples/spinner-basic';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  spinner-basic — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'spinner-basic',
  description: 'À documenter.',
  component: SpinnerBasic as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SpinnerBasic />',
  propsDoc: [],
};

export default entry;

import type React from 'react';
import { ButtonDefault } from '@egen/ui-kit/components/examples/button-default';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-default — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-default',
  description: 'À documenter.',
  component: ButtonDefault as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonDefault />',
  propsDoc: [],
};

export default entry;

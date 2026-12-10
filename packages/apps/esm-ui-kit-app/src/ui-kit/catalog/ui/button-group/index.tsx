import type React from 'react';
import { ButtonGroup } from '@egen-civitas/ui-kit/components/ui/button-group';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-group — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'button-group',
  description: 'À documenter.',
  component: ButtonGroup as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonGroup />',
  propsDoc: [],
};

export default entry;

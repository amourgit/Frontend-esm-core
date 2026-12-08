import type React from 'react';
import { EmptyInputGroup } from '@egen/ui-kit/components/examples/empty-input-group';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  empty-input-group — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'empty-input-group',
  description: 'À documenter.',
  component: EmptyInputGroup as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<EmptyInputGroup />',
  propsDoc: [],
};

export default entry;

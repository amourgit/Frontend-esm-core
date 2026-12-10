import type React from 'react';
import { Input } from '@egen-civitas/ui-kit/components/ui/input';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'input',
  description: 'À documenter.',
  component: Input as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Input />',
  propsDoc: [],
};

export default entry;

import type React from 'react';
import { Select } from '@egen-civitas/ui-kit/components/ui/select';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  select — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'select',
  description: 'À documenter.',
  component: Select as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Select />',
  propsDoc: [],
};

export default entry;

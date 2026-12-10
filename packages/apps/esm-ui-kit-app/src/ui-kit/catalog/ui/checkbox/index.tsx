import type React from 'react';
import { Checkbox } from '@egen-civitas/ui-kit/components/ui/checkbox';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  checkbox — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'checkbox',
  description: 'À documenter.',
  component: Checkbox as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Checkbox />',
  propsDoc: [],
};

export default entry;

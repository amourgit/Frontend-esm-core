import type React from 'react';
import { DropdownMenu } from '@egen-civitas/ui-kit/components/ui/dropdown-menu';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  dropdown-menu — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'dropdown-menu',
  description: 'À documenter.',
  component: DropdownMenu as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<DropdownMenu />',
  propsDoc: [],
};

export default entry;

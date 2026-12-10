import type React from 'react';
import { Popover } from '@egen-civitas/ui-kit/components/ui/popover';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  popover — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'popover',
  description: 'À documenter.',
  component: Popover as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Popover />',
  propsDoc: [],
};

export default entry;

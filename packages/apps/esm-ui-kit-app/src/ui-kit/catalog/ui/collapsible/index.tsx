import type React from 'react';
import { Collapsible } from '@egen-civitas/ui-kit/components/ui/collapsible';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  collapsible — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'collapsible',
  description: 'À documenter.',
  component: Collapsible as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Collapsible />',
  propsDoc: [],
};

export default entry;

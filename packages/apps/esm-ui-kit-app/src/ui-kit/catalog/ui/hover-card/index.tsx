import type React from 'react';
import { HoverCard } from '@egen-civitas/ui-kit/components/ui/hover-card';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  hover-card — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'hover-card',
  description: 'À documenter.',
  component: HoverCard as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<HoverCard />',
  propsDoc: [],
};

export default entry;

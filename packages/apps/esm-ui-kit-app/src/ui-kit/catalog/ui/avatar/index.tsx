import type React from 'react';
import { Avatar } from '@egen-civitas/ui-kit/components/ui/avatar';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  avatar — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'avatar',
  description: 'À documenter.',
  component: Avatar as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Avatar />',
  propsDoc: [],
};

export default entry;

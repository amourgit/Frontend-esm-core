import type React from 'react';
import { Toggle } from '@egen-civitas/ui-kit/components/ui/toggle';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  toggle — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'toggle',
  description: 'À documenter.',
  component: Toggle as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Toggle />',
  propsDoc: [],
};

export default entry;

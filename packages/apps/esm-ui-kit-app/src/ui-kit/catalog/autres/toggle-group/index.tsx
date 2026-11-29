import type React from 'react';
import { ToggleGroup } from '@egen/ui-kit/src/components/autres/toggle-group';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  toggle-group — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  name: 'toggle-group',
  description: 'À documenter.',
  component: ToggleGroup as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ToggleGroup />',
  propsDoc: [],
};

export default entry;

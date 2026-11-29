import type React from 'react';
import { ToggleDisabled } from '@egen/ui-kit/src/components/autres/toggle-disabled';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  toggle-disabled — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  name: 'toggle-disabled',
  description: 'À documenter.',
  component: ToggleDisabled as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ToggleDisabled />',
  propsDoc: [],
};

export default entry;

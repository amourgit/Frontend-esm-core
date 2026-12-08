import type React from 'react';
import { ToggleWithText } from '@egen/ui-kit/components/examples/toggle-with-text';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  toggle-with-text — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'toggle-with-text',
  description: 'À documenter.',
  component: ToggleWithText as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ToggleWithText />',
  propsDoc: [],
};

export default entry;

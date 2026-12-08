import type React from 'react';
import { ModeToggle } from '@egen/ui-kit/components/examples/mode-toggle';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  mode-toggle — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'mode-toggle',
  description: 'À documenter.',
  component: ModeToggle as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ModeToggle />',
  propsDoc: [],
};

export default entry;

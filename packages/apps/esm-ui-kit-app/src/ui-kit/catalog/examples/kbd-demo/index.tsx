import type React from 'react';
import { KbdDemo } from '@egen/ui-kit/components/examples/kbd-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  kbd-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'kbd-demo',
  description: 'À documenter.',
  component: KbdDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<KbdDemo />',
  propsDoc: [],
};

export default entry;

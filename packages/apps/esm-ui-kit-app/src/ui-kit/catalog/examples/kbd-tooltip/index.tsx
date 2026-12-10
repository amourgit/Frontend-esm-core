import type React from 'react';
import KbdTooltip from '../../../../demos/examples/kbd-tooltip';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  kbd-tooltip — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'kbd-tooltip',
  description: 'À documenter.',
  component: KbdTooltip as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<KbdTooltip />',
  propsDoc: [],
};

export default entry;

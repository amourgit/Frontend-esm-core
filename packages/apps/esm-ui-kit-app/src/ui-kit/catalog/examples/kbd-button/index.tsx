import type React from 'react';
import KbdButton from '../../../../demos/examples/kbd-button';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  kbd-button — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'kbd-button',
  description: 'À documenter.',
  component: KbdButton as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<KbdButton />',
  propsDoc: [],
};

export default entry;

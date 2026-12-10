import type React from 'react';
import KbdInputGroup from '../../../../demos/examples/kbd-input-group';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  kbd-input-group — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'kbd-input-group',
  description: 'À documenter.',
  component: KbdInputGroup as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<KbdInputGroup />',
  propsDoc: [],
};

export default entry;

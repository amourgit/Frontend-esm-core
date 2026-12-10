import type React from 'react';
import { BubbleGroup } from '@egen-civitas/ui-kit/components/ui/bubble';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  bubble — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'bubble',
  description: 'À documenter.',
  component: BubbleGroup as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<BubbleGroup />',
  propsDoc: [],
};

export default entry;

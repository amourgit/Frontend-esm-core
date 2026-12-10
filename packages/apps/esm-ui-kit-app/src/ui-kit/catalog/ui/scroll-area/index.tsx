import type React from 'react';
import { ScrollArea } from '@egen-civitas/ui-kit/components/ui/scroll-area';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  scroll-area — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'scroll-area',
  description: 'À documenter.',
  component: ScrollArea as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ScrollArea />',
  propsDoc: [],
};

export default entry;

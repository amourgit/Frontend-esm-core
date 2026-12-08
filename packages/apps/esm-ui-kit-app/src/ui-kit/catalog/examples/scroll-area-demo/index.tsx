import type React from 'react';
import { ScrollAreaDemo } from '@egen/ui-kit/components/examples/scroll-area-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  scroll-area-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'scroll-area-demo',
  description: 'À documenter.',
  component: ScrollAreaDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ScrollAreaDemo />',
  propsDoc: [],
};

export default entry;

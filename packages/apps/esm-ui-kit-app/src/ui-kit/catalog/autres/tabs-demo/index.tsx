import type React from 'react';
import { TabsDemo } from '@egen/ui-kit/components/autres/tabs-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  tabs-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'tabs-demo',
  description: 'À documenter.',
  component: TabsDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TabsDemo />',
  propsDoc: [],
};

export default entry;

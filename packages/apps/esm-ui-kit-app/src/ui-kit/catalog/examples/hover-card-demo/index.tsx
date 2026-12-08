import type React from 'react';
import { HoverCardDemo } from '@egen/ui-kit/components/examples/hover-card-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  hover-card-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'hover-card-demo',
  description: 'À documenter.',
  component: HoverCardDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<HoverCardDemo />',
  propsDoc: [],
};

export default entry;

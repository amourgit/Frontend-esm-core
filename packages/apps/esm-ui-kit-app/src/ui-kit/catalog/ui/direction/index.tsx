import type React from 'react';
import { DirectionProvider } from '@egen-civitas/ui-kit/components/ui/direction';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  direction — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'direction',
  description: 'À documenter.',
  component: DirectionProvider as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<DirectionProvider />',
  propsDoc: [],
};

export default entry;

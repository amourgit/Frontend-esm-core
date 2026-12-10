import type React from 'react';
import { AspectRatio } from '@egen-civitas/ui-kit/components/ui/aspect-ratio';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  aspect-ratio — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'aspect-ratio',
  description: 'À documenter.',
  component: AspectRatio as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<AspectRatio />',
  propsDoc: [],
};

export default entry;

import type React from 'react';
import { SkeletonCard } from '@egen/ui-kit/components/examples/skeleton-card';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  skeleton-card — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'skeleton-card',
  description: 'À documenter.',
  component: SkeletonCard as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SkeletonCard />',
  propsDoc: [],
};

export default entry;

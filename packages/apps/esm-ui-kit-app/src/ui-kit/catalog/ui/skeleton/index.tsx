import type React from 'react';
import { Skeleton } from '@egen-civitas/ui-kit/components/ui/skeleton';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  skeleton — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'skeleton',
  description: 'À documenter.',
  component: Skeleton as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Skeleton />',
  propsDoc: [],
};

export default entry;

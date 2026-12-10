import type React from 'react';
import { Progress } from '@egen-civitas/ui-kit/components/ui/progress';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  progress — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'progress',
  description: 'À documenter.',
  component: Progress as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Progress />',
  propsDoc: [],
};

export default entry;

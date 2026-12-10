import type React from 'react';
import { ChartBarNegative } from '../../../../demos/charts/chart-bar-negative';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-bar-negative — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-bar-negative',
  description: 'À documenter.',
  component: ChartBarNegative as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartBarNegative />',
  propsDoc: [],
};

export default entry;

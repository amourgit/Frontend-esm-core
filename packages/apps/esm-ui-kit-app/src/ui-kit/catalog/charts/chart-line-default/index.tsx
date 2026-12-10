import type React from 'react';
import { ChartLineDefault } from '../../../../demos/charts/chart-line-default';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-line-default — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-line-default',
  description: 'À documenter.',
  component: ChartLineDefault as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartLineDefault />',
  propsDoc: [],
};

export default entry;

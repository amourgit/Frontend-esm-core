import type React from 'react';
import { ChartPieDonutActive } from '../../../../demos/charts/chart-pie-donut-active';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-pie-donut-active — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-pie-donut-active',
  description: 'À documenter.',
  component: ChartPieDonutActive as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartPieDonutActive />',
  propsDoc: [],
};

export default entry;

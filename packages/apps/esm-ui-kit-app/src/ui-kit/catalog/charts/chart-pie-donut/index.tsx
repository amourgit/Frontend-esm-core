import type React from 'react';
import { ChartPieDonut } from '../../../../demos/charts/chart-pie-donut';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-pie-donut — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-pie-donut',
  description: 'À documenter.',
  component: ChartPieDonut as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartPieDonut />',
  propsDoc: [],
};

export default entry;

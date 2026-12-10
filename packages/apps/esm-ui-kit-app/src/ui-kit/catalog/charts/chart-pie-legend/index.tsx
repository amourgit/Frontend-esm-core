import type React from 'react';
import { ChartPieLegend } from '../../../../demos/charts/chart-pie-legend';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-pie-legend — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-pie-legend',
  description: 'À documenter.',
  component: ChartPieLegend as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartPieLegend />',
  propsDoc: [],
};

export default entry;

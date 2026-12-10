import type React from 'react';
import { ChartAreaLegend } from '../../../../demos/charts/chart-area-legend';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-area-legend — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-area-legend',
  description: 'À documenter.',
  component: ChartAreaLegend as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartAreaLegend />',
  propsDoc: [],
};

export default entry;

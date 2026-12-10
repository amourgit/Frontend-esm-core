import type React from 'react';
import { ChartRadarLegend } from '../../../../demos/charts/chart-radar-legend';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-radar-legend — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-radar-legend',
  description: 'À documenter.',
  component: ChartRadarLegend as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartRadarLegend />',
  propsDoc: [],
};

export default entry;

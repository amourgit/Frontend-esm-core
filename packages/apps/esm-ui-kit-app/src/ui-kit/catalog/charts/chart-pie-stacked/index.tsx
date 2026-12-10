import type React from 'react';
import { ChartPieStacked } from '../../../../demos/charts/chart-pie-stacked';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-pie-stacked — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-pie-stacked',
  description: 'À documenter.',
  component: ChartPieStacked as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartPieStacked />',
  propsDoc: [],
};

export default entry;

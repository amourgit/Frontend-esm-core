import type React from 'react';
import { ChartAreaStacked } from '../../../../demos/charts/chart-area-stacked';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-area-stacked — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-area-stacked',
  description: 'À documenter.',
  component: ChartAreaStacked as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartAreaStacked />',
  propsDoc: [],
};

export default entry;

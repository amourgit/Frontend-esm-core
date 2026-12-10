import type React from 'react';
import { ChartPieDonutText } from '../../../../demos/charts/chart-pie-donut-text';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-pie-donut-text — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-pie-donut-text',
  description: 'À documenter.',
  component: ChartPieDonutText as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartPieDonutText />',
  propsDoc: [],
};

export default entry;

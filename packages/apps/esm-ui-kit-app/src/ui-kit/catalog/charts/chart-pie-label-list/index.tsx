import type React from 'react';
import { ChartPieLabelList } from '../../../../demos/charts/chart-pie-label-list';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-pie-label-list — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-pie-label-list',
  description: 'À documenter.',
  component: ChartPieLabelList as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartPieLabelList />',
  propsDoc: [],
};

export default entry;

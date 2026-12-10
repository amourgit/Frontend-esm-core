import type React from 'react';
import { ChartPieLabelCustom } from '../../../../demos/charts/chart-pie-label-custom';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-pie-label-custom — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-pie-label-custom',
  description: 'À documenter.',
  component: ChartPieLabelCustom as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartPieLabelCustom />',
  propsDoc: [],
};

export default entry;

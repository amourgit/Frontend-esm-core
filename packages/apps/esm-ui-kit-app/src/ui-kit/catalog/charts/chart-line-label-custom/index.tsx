import type React from 'react';
import { ChartLineLabelCustom } from '../../../../demos/charts/chart-line-label-custom';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-line-label-custom — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-line-label-custom',
  description: 'À documenter.',
  component: ChartLineLabelCustom as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartLineLabelCustom />',
  propsDoc: [],
};

export default entry;

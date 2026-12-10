import type React from 'react';
import { ChartTooltipLabelCustom } from '../../../../demos/charts/chart-tooltip-label-custom';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-tooltip-label-custom — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-tooltip-label-custom',
  description: 'À documenter.',
  component: ChartTooltipLabelCustom as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartTooltipLabelCustom />',
  propsDoc: [],
};

export default entry;

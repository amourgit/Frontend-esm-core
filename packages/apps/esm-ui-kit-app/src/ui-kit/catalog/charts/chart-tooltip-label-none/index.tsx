import type React from 'react';
import { ChartTooltipLabelNone } from '../../../../demos/charts/chart-tooltip-label-none';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-tooltip-label-none — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-tooltip-label-none',
  description: 'À documenter.',
  component: ChartTooltipLabelNone as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartTooltipLabelNone />',
  propsDoc: [],
};

export default entry;

import type React from 'react';
import { ChartTooltipAdvanced } from '../../../../demos/charts/chart-tooltip-advanced';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-tooltip-advanced — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-tooltip-advanced',
  description: 'À documenter.',
  component: ChartTooltipAdvanced as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartTooltipAdvanced />',
  propsDoc: [],
};

export default entry;

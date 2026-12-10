import type React from 'react';
import { ChartTooltipDefault } from '../../../../demos/charts/chart-tooltip-default';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-tooltip-default — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-tooltip-default',
  description: 'À documenter.',
  component: ChartTooltipDefault as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartTooltipDefault />',
  propsDoc: [],
};

export default entry;

import type React from 'react';
import { ChartTooltipIcons } from '../../../../demos/charts/chart-tooltip-icons';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-tooltip-icons — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-tooltip-icons',
  description: 'À documenter.',
  component: ChartTooltipIcons as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartTooltipIcons />',
  propsDoc: [],
};

export default entry;

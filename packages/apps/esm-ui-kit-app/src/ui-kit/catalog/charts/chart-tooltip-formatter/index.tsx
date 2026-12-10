import type React from 'react';
import { ChartTooltipFormatter } from '../../../../demos/charts/chart-tooltip-formatter';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-tooltip-formatter — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-tooltip-formatter',
  description: 'À documenter.',
  component: ChartTooltipFormatter as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartTooltipFormatter />',
  propsDoc: [],
};

export default entry;

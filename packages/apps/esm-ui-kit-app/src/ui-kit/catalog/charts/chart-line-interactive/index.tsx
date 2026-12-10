import type React from 'react';
import { ChartLineInteractive } from '../../../../demos/charts/chart-line-interactive';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-line-interactive — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-line-interactive',
  description: 'À documenter.',
  component: ChartLineInteractive as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartLineInteractive />',
  propsDoc: [],
};

export default entry;

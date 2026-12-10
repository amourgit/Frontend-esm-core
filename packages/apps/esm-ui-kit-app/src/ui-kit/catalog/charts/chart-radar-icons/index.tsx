import type React from 'react';
import { ChartRadarIcons } from '../../../../demos/charts/chart-radar-icons';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-radar-icons — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-radar-icons',
  description: 'À documenter.',
  component: ChartRadarIcons as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartRadarIcons />',
  propsDoc: [],
};

export default entry;

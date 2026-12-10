import type React from 'react';
import { ChartRadarLabelCustom } from '../../../../demos/charts/chart-radar-label-custom';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-radar-label-custom — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-radar-label-custom',
  description: 'À documenter.',
  component: ChartRadarLabelCustom as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartRadarLabelCustom />',
  propsDoc: [],
};

export default entry;

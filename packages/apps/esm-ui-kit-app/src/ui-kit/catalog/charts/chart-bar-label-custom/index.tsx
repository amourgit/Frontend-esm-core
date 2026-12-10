import type React from 'react';
import { ChartBarLabelCustom } from '../../../../demos/charts/chart-bar-label-custom';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-bar-label-custom — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-bar-label-custom',
  description: 'À documenter.',
  component: ChartBarLabelCustom as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartBarLabelCustom />',
  propsDoc: [],
};

export default entry;

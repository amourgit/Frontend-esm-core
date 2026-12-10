import type React from 'react';
import { ChartAreaStep } from '../../../../demos/charts/chart-area-step';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-area-step — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-area-step',
  description: 'À documenter.',
  component: ChartAreaStep as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartAreaStep />',
  propsDoc: [],
};

export default entry;

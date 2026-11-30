import type React from 'react';
import { ChartAreaIcons } from '@egen/ui-kit/components/autres/chart-area-icons';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-area-icons — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-area-icons',
  description: 'À documenter.',
  component: ChartAreaIcons as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartAreaIcons />',
  propsDoc: [],
};

export default entry;

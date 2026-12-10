import type React from 'react';
import { Calendar } from '@egen-civitas/ui-kit/components/ui/calendar';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  calendar — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'calendar',
  description: 'À documenter.',
  component: Calendar as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Calendar />',
  propsDoc: [],
};

export default entry;

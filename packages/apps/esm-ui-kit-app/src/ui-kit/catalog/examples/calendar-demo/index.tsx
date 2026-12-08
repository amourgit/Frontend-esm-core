import type React from 'react';
import { CalendarDemo } from '@egen/ui-kit/components/examples/calendar-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  calendar-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'calendar-demo',
  description: 'À documenter.',
  component: CalendarDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<CalendarDemo />',
  propsDoc: [],
};

export default entry;

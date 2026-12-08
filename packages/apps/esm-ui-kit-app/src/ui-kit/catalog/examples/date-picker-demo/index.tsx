import type React from 'react';
import { DatePickerDemo } from '@egen/ui-kit/components/examples/date-picker-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  date-picker-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'date-picker-demo',
  description: 'À documenter.',
  component: DatePickerDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<DatePickerDemo />',
  propsDoc: [],
};

export default entry;

import type React from 'react';
import { DatePickerWithRange } from '@egen/ui-kit/components/examples/date-picker-with-range';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  date-picker-with-range — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'date-picker-with-range',
  description: 'À documenter.',
  component: DatePickerWithRange as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<DatePickerWithRange />',
  propsDoc: [],
};

export default entry;

import type React from 'react';
import { DatePickerWithPresets } from '@egen/ui-kit/components/examples/date-picker-with-presets';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  date-picker-with-presets — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'date-picker-with-presets',
  description: 'À documenter.',
  component: DatePickerWithPresets as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<DatePickerWithPresets />',
  propsDoc: [],
};

export default entry;

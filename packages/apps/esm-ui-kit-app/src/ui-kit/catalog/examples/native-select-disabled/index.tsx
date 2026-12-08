import type React from 'react';
import { NativeSelectDisabled } from '@egen/ui-kit/components/examples/native-select-disabled';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  native-select-disabled — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'native-select-disabled',
  description: 'À documenter.',
  component: NativeSelectDisabled as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<NativeSelectDisabled />',
  propsDoc: [],
};

export default entry;

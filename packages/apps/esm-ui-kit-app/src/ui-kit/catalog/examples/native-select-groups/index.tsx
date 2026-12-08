import type React from 'react';
import { NativeSelectGroups } from '@egen/ui-kit/components/examples/native-select-groups';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  native-select-groups — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'native-select-groups',
  description: 'À documenter.',
  component: NativeSelectGroups as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<NativeSelectGroups />',
  propsDoc: [],
};

export default entry;

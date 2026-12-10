import type React from 'react';
import { RadioGroup } from '@egen-civitas/ui-kit/components/ui/radio-group';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  radio-group — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'radio-group',
  description: 'À documenter.',
  component: RadioGroup as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<RadioGroup />',
  propsDoc: [],
};

export default entry;

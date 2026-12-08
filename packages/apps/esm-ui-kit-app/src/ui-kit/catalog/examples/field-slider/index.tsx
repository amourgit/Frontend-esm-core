import type React from 'react';
import { FieldSlider } from '@egen/ui-kit/components/examples/field-slider';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  field-slider — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'field-slider',
  description: 'À documenter.',
  component: FieldSlider as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FieldSlider />',
  propsDoc: [],
};

export default entry;

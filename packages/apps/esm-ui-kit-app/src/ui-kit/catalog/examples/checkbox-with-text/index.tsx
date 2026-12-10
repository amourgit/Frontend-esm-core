import type React from 'react';
import CheckboxWithText from '../../../../demos/examples/checkbox-with-text';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  checkbox-with-text — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'checkbox-with-text',
  description: 'À documenter.',
  component: CheckboxWithText as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<CheckboxWithText />',
  propsDoc: [],
};

export default entry;

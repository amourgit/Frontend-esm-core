import type React from 'react';
import TextareaWithButton from '../../../../demos/examples/textarea-with-button';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  textarea-with-button — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'textarea-with-button',
  description: 'À documenter.',
  component: TextareaWithButton as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TextareaWithButton />',
  propsDoc: [],
};

export default entry;

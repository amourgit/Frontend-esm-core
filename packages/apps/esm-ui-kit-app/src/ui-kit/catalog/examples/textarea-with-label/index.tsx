import type React from 'react';
import TextareaWithLabel from '../../../../demos/examples/textarea-with-label';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  textarea-with-label — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'textarea-with-label',
  description: 'À documenter.',
  component: TextareaWithLabel as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TextareaWithLabel />',
  propsDoc: [],
};

export default entry;

import type React from 'react';
import { TextareaDemo } from '@egen/ui-kit/components/examples/textarea-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  textarea-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'textarea-demo',
  description: 'À documenter.',
  component: TextareaDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TextareaDemo />',
  propsDoc: [],
};

export default entry;

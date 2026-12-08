import type React from 'react';
import { TextareaWithText } from '@egen/ui-kit/components/examples/textarea-with-text';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  textarea-with-text — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'textarea-with-text',
  description: 'À documenter.',
  component: TextareaWithText as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TextareaWithText />',
  propsDoc: [],
};

export default entry;

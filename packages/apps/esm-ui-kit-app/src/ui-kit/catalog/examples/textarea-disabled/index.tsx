import type React from 'react';
import { TextareaDisabled } from '@egen/ui-kit/components/examples/textarea-disabled';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  textarea-disabled — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'textarea-disabled',
  description: 'À documenter.',
  component: TextareaDisabled as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TextareaDisabled />',
  propsDoc: [],
};

export default entry;

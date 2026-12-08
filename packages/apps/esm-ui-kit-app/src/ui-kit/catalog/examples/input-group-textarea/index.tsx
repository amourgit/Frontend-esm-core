import type React from 'react';
import { InputGroupTextareaExample } from '@egen/ui-kit/components/examples/input-group-textarea';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-group-textarea — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-group-textarea',
  description: 'À documenter.',
  component: InputGroupTextareaExample as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputGroupTextareaExample />',
  propsDoc: [],
};

export default entry;

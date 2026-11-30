import type React from 'react';
import { Textarea } from '@egen/ui-kit/components/autres/textarea';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  textarea — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'textarea',
  description: 'À documenter.',
  component: Textarea as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Textarea />',
  propsDoc: [],
};

export default entry;

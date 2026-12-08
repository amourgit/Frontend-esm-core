import type React from 'react';
import { FieldResponsive } from '@egen/ui-kit/components/examples/field-responsive';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  field-responsive — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'field-responsive',
  description: 'À documenter.',
  component: FieldResponsive as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FieldResponsive />',
  propsDoc: [],
};

export default entry;

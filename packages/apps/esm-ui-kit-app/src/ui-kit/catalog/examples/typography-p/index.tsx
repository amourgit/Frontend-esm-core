import type React from 'react';
import { TypographyP } from '@egen/ui-kit/components/examples/typography-p';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  typography-p — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'typography-p',
  description: 'À documenter.',
  component: TypographyP as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TypographyP />',
  propsDoc: [],
};

export default entry;

import type React from 'react';
import { TypographySmall } from '@egen/ui-kit/components/examples/typography-small';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  typography-small — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'typography-small',
  description: 'À documenter.',
  component: TypographySmall as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TypographySmall />',
  propsDoc: [],
};

export default entry;

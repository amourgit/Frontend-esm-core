import type React from 'react';
import { TypographyMuted } from '@egen/ui-kit/components/examples/typography-muted';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  typography-muted — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'typography-muted',
  description: 'À documenter.',
  component: TypographyMuted as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TypographyMuted />',
  propsDoc: [],
};

export default entry;

import type React from 'react';
import { ResizableHandle } from '@egen/ui-kit/src/components/autres/resizable';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  resizable — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  name: 'resizable',
  description: 'À documenter.',
  component: ResizableHandle as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ResizableHandle />',
  propsDoc: [],
};

export default entry;

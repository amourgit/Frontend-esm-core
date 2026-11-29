import type React from 'react';
import { AppSidebar } from '@egen/ui-kit/src/components/autres/sidebar-menu-badge';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  sidebar-menu-badge — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  name: 'sidebar-menu-badge',
  description: 'À documenter.',
  component: AppSidebar as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<AppSidebar />',
  propsDoc: [],
};

export default entry;

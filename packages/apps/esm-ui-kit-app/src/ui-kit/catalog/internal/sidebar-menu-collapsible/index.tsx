import type React from 'react';
import AppSidebar from '../../../../demos/internal/sidebar-menu-collapsible';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  sidebar-menu-collapsible — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'internal',
  name: 'sidebar-menu-collapsible',
  description: 'À documenter.',
  component: AppSidebar as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<AppSidebar />',
  propsDoc: [],
};

export default entry;

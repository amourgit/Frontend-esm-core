import React from 'react';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '@egen-civitas/ui-kit/components/ui/sidebar';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  sidebar — primitives SidebarProvider / Sidebar / SidebarTrigger / SidebarInset
//
//  useSidebar exige SidebarProvider : le stub généré rendait <Sidebar /> seul
//  → « useSidebar must be used within a SidebarProvider ». Démo minimale avec
//  le panneau fermé par défaut (le trigger l'ouvre, comme dans une vraie app).
// =============================================================================

const SidebarDemo: React.FC = () => (
  <SidebarProvider defaultOpen={false}>
    <Sidebar>
      <SidebarHeader>
        <span className="px-2 py-1 text-sm font-semibold">UI Kit</span>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton isActive>Composants</SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton>Tokens</SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
    <SidebarInset className="flex min-h-24 flex-col gap-2 p-4">
      <div className="flex items-center gap-2">
        <SidebarTrigger />
        <span className="text-sm text-muted-foreground">Barre latérale rétractable</span>
      </div>
    </SidebarInset>
  </SidebarProvider>
);

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'sidebar',
  description: 'Barre latérale rétractable — toujours composer avec SidebarProvider.',
  component: SidebarDemo,
  defaultProps: {},
  usage: '<SidebarProvider><Sidebar>…</Sidebar><SidebarInset>…</SidebarInset></SidebarProvider>',
  propsDoc: [],
};

export default entry;

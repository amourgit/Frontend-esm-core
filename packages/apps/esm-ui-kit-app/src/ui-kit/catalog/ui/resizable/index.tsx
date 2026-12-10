import React from 'react';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@egen-civitas/ui-kit/components/ui/resizable';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  resizable — primitives ResizablePanelGroup / ResizablePanel / ResizableHandle
//
//  Le stub généré pointait sur ResizableHandle seul : Separator hors de son
//  PanelGroup lève « Group Context not found ». La démo compose correctement
//  les trois primitives (react-resizable-panels).
// =============================================================================

const ResizableDemo: React.FC = () => (
  <ResizablePanelGroup orientation="horizontal" className="max-w-lg rounded-lg border">
    <ResizablePanel defaultSize={50}>
      <div className="flex h-32 items-center justify-center p-4 text-sm">Panneau gauche</div>
    </ResizablePanel>
    <ResizableHandle withHandle />
    <ResizablePanel defaultSize={50}>
      <div className="flex h-32 items-center justify-center p-4 text-sm">Panneau droit</div>
    </ResizablePanel>
  </ResizablePanelGroup>
);

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'resizable',
  description: 'Panneaux redimensionnables à la souris — composition PanelGroup / Panel / Handle.',
  component: ResizableDemo,
  defaultProps: {},
  usage: '<ResizablePanelGroup orientation="horizontal">…</ResizablePanelGroup>',
  propsDoc: [],
};

export default entry;

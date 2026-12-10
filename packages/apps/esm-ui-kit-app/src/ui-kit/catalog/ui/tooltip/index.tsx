import React from 'react';
import { Button } from '@egen-civitas/ui-kit/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@egen-civitas/ui-kit/components/ui/tooltip';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  tooltip — primitives Tooltip / TooltipTrigger / TooltipContent
//
//  Radix exige un TooltipProvider ancêtre : la démo compose les quatre
//  exports du module (la vitrine monte aussi un provider global).
// =============================================================================

const TooltipDemo: React.FC = () => (
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="outline">Survolez-moi</Button>
      </TooltipTrigger>
      <TooltipContent>Contenu du tooltip</TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'tooltip',
  description: 'Infobulle au survol — composition Provider + Root + Trigger + Content.',
  component: TooltipDemo,
  defaultProps: {},
  usage: '<TooltipProvider><Tooltip><TooltipTrigger/><TooltipContent/></Tooltip></TooltipProvider>',
  propsDoc: [],
};

export default entry;

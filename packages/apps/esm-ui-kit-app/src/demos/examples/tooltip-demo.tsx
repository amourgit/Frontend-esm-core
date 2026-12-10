import { Button } from '@egen/ui-kit/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@egen/ui-kit/components/ui/tooltip';

export default function TooltipDemo() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="outline">Hover</Button>
      </TooltipTrigger>
      <TooltipContent>
        <p>Add to library</p>
      </TooltipContent>
    </Tooltip>
  );
}

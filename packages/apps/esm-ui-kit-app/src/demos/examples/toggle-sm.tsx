import { Italic } from 'lucide-react';

import { Toggle } from '@egen-civitas/ui-kit/components/ui/toggle';

export default function ToggleSm() {
  return (
    <Toggle size="sm" aria-label="Toggle italic">
      <Italic />
    </Toggle>
  );
}

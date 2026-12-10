import { Italic } from 'lucide-react';

import { Toggle } from '@egen-civitas/ui-kit/components/ui/toggle';

export default function ToggleLg() {
  return (
    <Toggle size="lg" aria-label="Toggle italic">
      <Italic />
    </Toggle>
  );
}

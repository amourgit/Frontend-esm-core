import { Italic } from 'lucide-react';

import { Toggle } from '@egen-civitas/ui-kit/components/ui/toggle';

export default function ToggleOutline() {
  return (
    <Toggle variant="outline" aria-label="Toggle italic">
      <Italic />
    </Toggle>
  );
}

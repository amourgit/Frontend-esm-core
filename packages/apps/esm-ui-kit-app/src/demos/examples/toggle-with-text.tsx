import { Italic } from 'lucide-react';

import { Toggle } from '@egen-civitas/ui-kit/components/ui/toggle';

export default function ToggleWithText() {
  return (
    <Toggle aria-label="Toggle italic">
      <Italic />
      Italic
    </Toggle>
  );
}

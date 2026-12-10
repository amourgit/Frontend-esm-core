import { IconPlus } from '@tabler/icons-react';

import { Button } from '@egen-civitas/ui-kit/components/ui/button';
import { ButtonGroup, ButtonGroupSeparator } from '@egen-civitas/ui-kit/components/ui/button-group';

export default function ButtonGroupSplit() {
  return (
    <ButtonGroup>
      <Button variant="secondary">Button</Button>
      <ButtonGroupSeparator />
      <Button size="icon" variant="secondary">
        <IconPlus />
      </Button>
    </ButtonGroup>
  );
}

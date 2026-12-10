import { SearchIcon } from 'lucide-react';

import { Button } from '@egen-civitas/ui-kit/components/ui/button';
import { ButtonGroup } from '@egen-civitas/ui-kit/components/ui/button-group';
import { Input } from '@egen-civitas/ui-kit/components/ui/input';

export default function ButtonGroupInput() {
  return (
    <ButtonGroup>
      <Input placeholder="Search..." />
      <Button variant="outline" aria-label="Search">
        <SearchIcon />
      </Button>
    </ButtonGroup>
  );
}

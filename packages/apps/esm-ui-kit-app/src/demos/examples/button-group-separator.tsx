import { Button } from '@egen-civitas/ui-kit/components/ui/button';
import { ButtonGroup, ButtonGroupSeparator } from '@egen-civitas/ui-kit/components/ui/button-group';

export default function ButtonGroupSeparatorDemo() {
  return (
    <ButtonGroup>
      <Button variant="secondary" size="sm">
        Copy
      </Button>
      <ButtonGroupSeparator />
      <Button variant="secondary" size="sm">
        Paste
      </Button>
    </ButtonGroup>
  );
}

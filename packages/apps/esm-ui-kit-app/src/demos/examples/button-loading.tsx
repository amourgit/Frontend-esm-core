import { Button } from '@egen-civitas/ui-kit/components/ui/button';
import { Spinner } from '@egen-civitas/ui-kit/components/ui/spinner';

export default function ButtonLoading() {
  return (
    <Button size="sm" variant="outline" disabled>
      <Spinner />
      Submit
    </Button>
  );
}

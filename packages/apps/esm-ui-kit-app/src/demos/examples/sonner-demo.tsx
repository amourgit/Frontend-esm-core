'use client';

import { toast } from 'sonner';

import { Button } from '@egen-civitas/ui-kit/components/ui/button';

export default function SonnerDemo() {
  return (
    <Button
      variant="outline"
      onClick={() =>
        toast('Event has been created', {
          description: 'Sunday, December 03, 2023 at 9:00 AM',
          action: {
            label: 'Undo',
            onClick: () => {
              // eslint-disable-next-line no-console
              console.log('Undo');
            },
          },
        })
      }
    >
      Show Toast
    </Button>
  );
}

import { Button } from '@egen-civitas/ui-kit/components/ui/button';
import { Textarea } from '@egen-civitas/ui-kit/components/ui/textarea';

export default function TextareaWithButton() {
  return (
    <div className="grid w-full gap-2">
      <Textarea placeholder="Type your message here." />
      <Button>Send message</Button>
    </div>
  );
}

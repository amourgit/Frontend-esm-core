import { Label } from '@egen-civitas/ui-kit/components/ui/label';
import { Textarea } from '@egen-civitas/ui-kit/components/ui/textarea';

export default function TextareaWithLabel() {
  return (
    <div className="grid w-full gap-3">
      <Label htmlFor="message">Your message</Label>
      <Textarea placeholder="Type your message here." id="message" />
    </div>
  );
}

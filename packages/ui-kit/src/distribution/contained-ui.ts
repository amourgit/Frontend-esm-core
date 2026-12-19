/** @module @category Distribution */
// Distribution des composants du registre DANS un conteneur de région (voir `contained.tsx`). Le registre garde le code
// d'implémentation ; seuls ces points d'entrée publics enveloppent. Réglages : `component-regions.json`.
import { Button as ButtonImpl } from '../registry/new-york-v4/ui/button';
import { Card as CardImpl } from '../registry/new-york-v4/ui/card';
import { Alert as AlertImpl } from '../registry/new-york-v4/ui/alert';
import { Badge as BadgeImpl } from '../registry/new-york-v4/ui/badge';
import { Input as InputImpl } from '../registry/new-york-v4/ui/input';
import { Textarea as TextareaImpl } from '../registry/new-york-v4/ui/textarea';
import { Progress as ProgressImpl } from '../registry/new-york-v4/ui/progress';
import { Skeleton as SkeletonImpl } from '../registry/new-york-v4/ui/skeleton';
import { Avatar as AvatarImpl } from '../registry/new-york-v4/ui/avatar';
import { Table as TableImpl } from '../registry/new-york-v4/ui/table';
import { Checkbox as CheckboxImpl } from '../registry/new-york-v4/ui/checkbox';
import { Switch as SwitchImpl } from '../registry/new-york-v4/ui/switch';
import { Slider as SliderImpl } from '../registry/new-york-v4/ui/slider';
import { Separator as SeparatorImpl } from '../registry/new-york-v4/ui/separator';
import { Label as LabelImpl } from '../registry/new-york-v4/ui/label';
import { Accordion as AccordionImpl } from '../registry/new-york-v4/ui/accordion';
import { contained } from './contained';

export const Button = contained('button', ButtonImpl);
export const Card = contained('card', CardImpl);
export const Alert = contained('alert', AlertImpl);
export const Badge = contained('badge', BadgeImpl);
export const Input = contained('input', InputImpl);
export const Textarea = contained('textarea', TextareaImpl);
export const Progress = contained('progress', ProgressImpl);
export const Skeleton = contained('skeleton', SkeletonImpl);
export const Avatar = contained('avatar', AvatarImpl);
export const Table = contained('table', TableImpl);
export const Checkbox = contained('checkbox', CheckboxImpl);
export const Switch = contained('switch', SwitchImpl);
export const Slider = contained('slider', SliderImpl);
export const Separator = contained('separator', SeparatorImpl);
export const Label = contained('label', LabelImpl);
export const Accordion = contained('accordion', AccordionImpl);

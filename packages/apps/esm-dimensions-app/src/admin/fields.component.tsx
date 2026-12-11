import React, { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@egen/ui-kit/components/ui/alert-dialog';
import { Alert, AlertDescription } from '@egen/ui-kit/components/ui/alert';
import { Button } from '@egen/ui-kit/components/ui/button';
import { Checkbox } from '@egen/ui-kit/components/ui/checkbox';
import { Input } from '@egen/ui-kit/components/ui/input';
import { Label } from '@egen/ui-kit/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@egen/ui-kit/components/ui/sheet';

export const TextField: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  disabled?: boolean;
  type?: 'text' | 'number';
}> = ({ label, value, onChange, hint, disabled, type = 'text' }) => {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
};

export const SelectField: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  disabled?: boolean;
}> = ({ label, value, onChange, options, disabled }) => {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <NativeSelect
        id={id}
        value={value}
        disabled={disabled}
        wrapperClassName="w-full"
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((option) => (
          <NativeSelectOption key={option.value} value={option.value}>
            {option.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  );
};

export const CheckField: React.FC<{ label: string; checked: boolean; onChange: (checked: boolean) => void }> = ({
  label,
  checked,
  onChange,
}) => {
  const id = useId();
  return (
    <div className="flex items-center gap-2">
      <Checkbox id={id} checked={checked} onCheckedChange={(value) => onChange(value === true)} />
      <Label htmlFor={id}>{label}</Label>
    </div>
  );
};

/** Formulaire en panneau latéral : il reste ouvert, avec le motif, tant que l'enregistrement est refusé. */
export const FormSheet: React.FC<{
  title: string;
  description?: string;
  onClose: () => void;
  /** Retourne le message de refus, ou `null` si tout est enregistré. */
  onSubmit: () => Promise<string | null>;
  children: React.ReactNode;
}> = ({ title, description, onClose, onSubmit, children }) => {
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const refusal = await onSubmit();
    setBusy(false);
    if (refusal) setError(refusal);
    else onClose();
  };

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>{description ?? title}</SheetDescription>
        </SheetHeader>
        <form className="flex flex-col gap-4 px-4 pb-6" onSubmit={submit}>
          {children}
          {error && (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              {t('cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={busy}>
              {t('save', 'Save')}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
};

export const ConfirmDialog: React.FC<{ title: string; onConfirm: () => void; onClose: () => void }> = ({
  title,
  onConfirm,
  onClose,
}) => {
  const { t } = useTranslation();
  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{t('confirmDescription', 'This cannot be undone.')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('cancel', 'Cancel')}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{t('delete', 'Delete')}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

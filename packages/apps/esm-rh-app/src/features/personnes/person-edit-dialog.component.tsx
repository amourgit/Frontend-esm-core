import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSWRConfig } from 'swr';
import { Button, Input } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { Person, PersonGender } from '../../domain/hr';
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../../shared/rh-dialog';
import { useRhPorts } from '../../shared/rh-data.context';
import { RhField } from '../../shared/rh-field.component';

const fromPerson = (p: Person) => ({
  firstName: p.firstName,
  lastName: p.lastName,
  email: p.email ?? '',
  phone: p.phone ?? '',
  birthDate: p.birthDate ?? '',
  gender: (p.gender ?? '') as PersonGender | '',
  matricule: p.matricule ?? '',
  hireDate: p.hireDate ?? '',
});

export function PersonEditDialog({ person, hasContract }: { person: Person; hasContract: boolean }) {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const { mutate } = useSWRConfig();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(() => fromPerson(person));
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const { matricule, hireDate, gender, birthDate, ...rest } = form;
    try {
      await ports.commands.updatePerson({
        personId: person.id,
        ...rest,
        gender: gender || null,
        birthDate: birthDate || null,
        ...(hasContract ? { matricule, hireDate: hireDate || null } : {}),
      });
      setOpen(false);
      void mutate((key) => Array.isArray(key) && String(key[0]).startsWith('rh/'));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const field = (name: keyof typeof form, label: string, type = 'text', required = false) => (
    <RhField label={label} htmlFor={`edit-${name}`} required={required}>
      <Input id={`edit-${name}`} type={type} required={required} value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
    </RhField>
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setForm(fromPerson(person));
        setError(null);
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="outline">{t('rhPersonnesEdit')}</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{t('rhPersonnesEdit')}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4 sm:grid-cols-2">
            {field('firstName', t('rhPersonnesFirstName'), 'text', true)}
            {field('lastName', t('rhPersonnesLastName'), 'text', true)}
            {field('email', t('rhCommonEmail'), 'email')}
            {field('phone', t('rhPersonnesPhone'))}
            {field('birthDate', t('rhPersonnesBirthDate'), 'date')}
            <RhField label={t('rhPersonnesGender')} htmlFor="edit-gender">
              <NativeSelect id="edit-gender" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as PersonGender | '' })} wrapperClassName="w-full">
                <NativeSelectOption value="">{t('rhCommonChoose')}</NativeSelectOption>
                <NativeSelectOption value="F">{t('rhGender_F')}</NativeSelectOption>
                <NativeSelectOption value="M">{t('rhGender_M')}</NativeSelectOption>
                <NativeSelectOption value="OTHER">{t('rhGender_OTHER')}</NativeSelectOption>
              </NativeSelect>
            </RhField>
            {hasContract ? field('matricule', t('rhPersonnesMatricule'), 'text', true) : null}
            {hasContract ? field('hireDate', t('rhCommonHireDate'), 'date', true) : null}
          </div>
          {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">{t('rhCommonCancel')}</Button>
            </DialogClose>
            <Button type="submit">{t('rhCommonConfirm')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

import { StatusName } from '../../shared/status-name';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR, { useSWRConfig } from 'swr';
import { Link } from 'react-router-dom';
import { Badge, Button, Input, Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../../shared/rh-dialog';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { Paged } from '../../data/ports';
import { personCategory, personDisplayName, type Person, type PersonCategory } from '../../domain/hr';
import { todayDateOnly } from '../../domain/dates';
import { listAll } from '../../shared/list-all';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { RhField } from '../../shared/rh-field.component';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';

const CATEGORY_KEY: Record<PersonCategory, string> = {
  CANDIDATE: 'rhCategoryCandidate',
  EMPLOYEE: 'rhCategoryEmployee',
  FORMER: 'rhCategoryFormer',
};

export default function PersonnesPage() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const access = useRhAccess();
  const role = useRhRole();
  const { mutate } = useSWRConfig();
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ firstName: '', lastName: '', matricule: '', email: '', phone: '', hireDate: '', gender: '' as Person['gender'] | '' });
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const allowed = access.can('view', 'persons');

  const { data, error: loadError, isLoading } = useSWR<Paged<Person>>(
    allowed ? ['rh/persons', search, role] : null,
    () => ports.repositories.persons.list({ page: 1, pageSize: 50, search: search || undefined }),
  );

  const { data: contracts } = useSWR(allowed ? ['rh/persons-contracts', role] : null, async () =>
    (await listAll((page) => ports.repositories.employments.list(page))).items,
  );

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    try {
      await ports.commands.createPerson({
        firstName: form.firstName,
        lastName: form.lastName,
        matricule: form.matricule || undefined,
        email: form.email || undefined,
        phone: form.phone || undefined,
        hireDate: form.hireDate || undefined,
        gender: form.gender || undefined,
      });
      setForm({ firstName: '', lastName: '', matricule: '', email: '', phone: '', hireDate: '', gender: '' });
      setOpen(false);
      void mutate((key) => Array.isArray(key) && key[0] === 'rh/persons');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  if (!allowed) return <RhPage title={t('rhPersonnesList')}><RhForbidden /></RhPage>;
  if (isLoading) return <RhPage title={t('rhPersonnesList')}><RhLoading /></RhPage>;
  if (loadError) return <RhPage title={t('rhPersonnesList')}><RhError error={loadError} /></RhPage>;

  return (
    <RhPage title={t('rhPersonnesList')}>
      <Section
        title={t('rhPersonnesList')}
        count={data?.total ?? 0}
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button type="button" size="sm">{t('rhPersonnesNew')}</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <form onSubmit={submit}>
                <DialogHeader>
                  <DialogTitle>{t('rhPersonnesNew')}</DialogTitle>
                  <DialogDescription>{t('rhPersonnesNewDescription')}</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <RhField label={t('rhPersonnesFirstName')} htmlFor="person-first" required>
                      <Input id="person-first" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required />
                    </RhField>
                    <RhField label={t('rhPersonnesLastName')} htmlFor="person-last" required>
                      <Input id="person-last" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required />
                    </RhField>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <RhField label={t('rhPersonnesMatricule')} htmlFor="person-matricule">
                      <Input id="person-matricule" value={form.matricule} onChange={(e) => setForm({ ...form, matricule: e.target.value })} />
                    </RhField>
                    <RhField label={t('rhCommonEmail')} htmlFor="person-email">
                      <Input id="person-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                    </RhField>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <RhField label={t('rhPersonnesPhone')} htmlFor="person-phone">
                      <Input id="person-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                    </RhField>
                    <RhField label={t('rhCommonHireDate')} htmlFor="person-hire">
                      <Input id="person-hire" type="date" value={form.hireDate} onChange={(e) => setForm({ ...form, hireDate: e.target.value })} />
                    </RhField>
                  </div>
                  <RhField label={t('rhPersonnesGender')} htmlFor="person-gender">
                    <NativeSelect id="person-gender" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as Person['gender'] | '' })} wrapperClassName="w-full">
                      <NativeSelectOption value="">{t('rhCommonChoose')}</NativeSelectOption>
                      <NativeSelectOption value="MALE">{t('rhGender_MALE')}</NativeSelectOption>
                      <NativeSelectOption value="FEMALE">{t('rhGender_FEMALE')}</NativeSelectOption>
                      <NativeSelectOption value="OTHER">{t('rhGender_OTHER')}</NativeSelectOption>
                    </NativeSelect>
                  </RhField>
                  {error ? <p className="text-sm text-destructive">{error}</p> : null}
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button type="button" variant="outline">{t('rhCommonCancel')}</Button>
                  </DialogClose>
                  <Button type="submit">{t('rhCommonSave')}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      >
        <div className="mb-4 max-w-md">
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('rhCommonSearch')} />
        </div>
        {!data || data.items.length === 0 ? (
          <RhEmpty title={t('rhCommonEmpty')} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhPersonnesName')}</TableHead>
                <TableHead>{t('rhCategory')}</TableHead>
                <TableHead>{t('rhPersonnesMatricule')}</TableHead>
                <TableHead>{t('rhCommonEmail')}</TableHead>
                <TableHead>{t('rhCommonStatus')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((person) => (
                <TableRow key={person.id}>
                  <TableCell>
                    <Link className="font-medium text-primary underline-offset-4 hover:underline" to={`/rh/personnes/${person.id}`}>
                      {personDisplayName(person)}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {contracts ? t(CATEGORY_KEY[personCategory(person.id, contracts, todayDateOnly())]) : '—'}
                  </TableCell>
                  <TableCell>{person.matricule ?? '—'}</TableCell>
                  <TableCell>{person.email ?? '—'}</TableCell>
                  <TableCell><Badge variant={person.status === 'ACTIVE' ? 'secondary' : 'outline'}><StatusName code={person.status} /></Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>
    </RhPage>
  );
}

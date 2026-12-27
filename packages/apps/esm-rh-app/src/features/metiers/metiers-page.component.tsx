import { listAll } from '../../shared/list-all';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR, { useSWRConfig } from 'swr';
import { Badge, Button, Checkbox, Input, Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../../shared/rh-dialog';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { Paged } from '../../data/ports';
import type { Job, JobEmployment, JobFunction } from '../../domain/hr';
import { useRhPorts } from '../../shared/rh-data.context';
import { RhField } from '../../shared/rh-field.component';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhLoading } from '../../shared/rh-page-state';

export default function MetiersPage() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const { mutate } = useSWRConfig();
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', family: '', level: '', description: '' });
  const [fnForm, setFnForm] = useState({ code: '', name: '', description: '' });
  const [linkForm, setLinkForm] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const { data, error: loadError, isLoading } = useSWR<Paged<Job>>(
    ['rh/metiers', search, showInactive],
    () => listAll((page) => ports.repositories.jobs.list({ ...page, search: search || undefined, active: showInactive ? undefined : true })),
  );

  const refresh = () => mutate((key) => Array.isArray(key) && typeof key[0] === 'string' && key[0].startsWith('rh/'));

  interface FunctionsData {
    functions: JobFunction[];
    links: Record<string, JobEmployment[]>;
    jobs: Job[];
  }

  const { data: functionsData } = useSWR<FunctionsData>(
    ['rh/metiers-functions'],
    async () => {
      const [functions, jobs] = await Promise.all([
        listAll((page) => ports.repositories.jobFunctions.list(page)),
        listAll((page) => ports.repositories.jobs.list(page)),
      ]);
      const links = Object.fromEntries(
        await Promise.all(
          functions.items.map(async (fn) => [fn.id, await ports.repositories.jobEmployments.listByFunction(fn.id)] as const),
        ),
      );
      return { functions: functions.items, links, jobs: jobs.items };
    },
  );

  const submitFunction = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    try {
      await ports.commands.createJobFunction({
        code: fnForm.code,
        name: fnForm.name,
        description: fnForm.description || undefined,
      });
      setFnForm({ code: '', name: '', description: '' });
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const linkFunction = async (functionId: string) => {
    const jobId = linkForm[functionId];
    if (!jobId) return;
    setError(null);
    try {
      await ports.commands.linkJobFunction({ jobId, functionId });
      setLinkForm({ ...linkForm, [functionId]: '' });
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    try {
      await ports.commands.createJob({
        code: form.code,
        name: form.name,
        family: form.family || undefined,
        level: form.level || undefined,
        description: form.description || undefined,
      });
      setForm({ code: '', name: '', family: '', level: '', description: '' });
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const toggleActive = async (job: Job) => {
    setError(null);
    try {
      await ports.commands.updateJob({ jobId: job.id, active: !job.active });
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <RhPage title={t('rhMetiersTitle')}>
      <Section title={t('rhMetiersList')} count={data?.total ?? 0}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="max-w-md flex-1">
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('rhCommonSearch')} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={showInactive} onCheckedChange={(checked) => setShowInactive(checked === true)} />
            {t('rhMetiersShowInactive')}
          </label>
          <Dialog>
            <DialogTrigger asChild>
              <Button type="button">{t('rhMetiersNew')}</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <form onSubmit={submit}>
                <DialogHeader>
                  <DialogTitle>{t('rhMetiersNew')}</DialogTitle>
                  <DialogDescription>{t('rhMetiersNewDescription')}</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <RhField label={t('rhMetiersCode')} htmlFor="job-code" required>
                      <Input id="job-code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required />
                    </RhField>
                    <RhField label={t('rhMetiersName')} htmlFor="job-name" required>
                      <Input id="job-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                    </RhField>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <RhField label={t('rhMetiersFamily')} htmlFor="job-family">
                      <Input id="job-family" value={form.family} onChange={(e) => setForm({ ...form, family: e.target.value })} />
                    </RhField>
                    <RhField label={t('rhMetiersLevel')} htmlFor="job-level">
                      <Input id="job-level" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} />
                    </RhField>
                  </div>
                  <RhField label={t('rhMetiersDescription')} htmlFor="job-description">
                    <Input id="job-description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                  </RhField>
                  {error ? <p className="text-sm text-destructive">{error}</p> : null}
                </div>
                <DialogFooter>
                  <DialogTrigger asChild>
                    <Button type="button" variant="outline">{t('rhCommonCancel')}</Button>
                  </DialogTrigger>
                  <Button type="submit">{t('rhCommonSave')}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? <RhLoading /> : loadError ? <RhError error={loadError} /> : !data || data.items.length === 0 ? (
          <RhEmpty title={t('rhCommonEmpty')} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhMetiersCode')}</TableHead>
                <TableHead>{t('rhMetiersName')}</TableHead>
                <TableHead>{t('rhMetiersFamily')}</TableHead>
                <TableHead>{t('rhMetiersLevel')}</TableHead>
                <TableHead>{t('rhCommonStatus')}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((job) => (
                <TableRow key={job.id}>
                  <TableCell className="font-medium">{job.code}</TableCell>
                  <TableCell>{job.name}</TableCell>
                  <TableCell>{job.family ?? '—'}</TableCell>
                  <TableCell>{job.level ?? '—'}</TableCell>
                  <TableCell><Badge variant={job.active ? 'secondary' : 'outline'}>{job.active ? t('rhMetiersActive') : t('rhMetiersInactive')}</Badge></TableCell>
                  <TableCell>
                    <Button type="button" variant="ghost" size="sm" onClick={() => void toggleActive(job)}>
                      {job.active ? t('rhMetiersDeactivate') : t('rhMetiersActivate')}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>

      <Section
        title={t('rhFunctionsTitle')}
        description={t('rhFunctionsDescription')}
        count={functionsData?.functions.length ?? 0}
        actions={
          <Dialog>
            <DialogTrigger asChild>
              <Button type="button" size="sm">{t('rhFunctionsNew')}</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <form onSubmit={submitFunction}>
                <DialogHeader>
                  <DialogTitle>{t('rhFunctionsNew')}</DialogTitle>
                  <DialogDescription>{t('rhFunctionsNewDescription')}</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <RhField label={t('rhMetiersCode')} htmlFor="fn-code" required>
                      <Input id="fn-code" value={fnForm.code} onChange={(e) => setFnForm({ ...fnForm, code: e.target.value })} required />
                    </RhField>
                    <RhField label={t('rhMetiersName')} htmlFor="fn-name" required>
                      <Input id="fn-name" value={fnForm.name} onChange={(e) => setFnForm({ ...fnForm, name: e.target.value })} required />
                    </RhField>
                  </div>
                  <RhField label={t('rhMetiersDescription')} htmlFor="fn-description">
                    <Input id="fn-description" value={fnForm.description} onChange={(e) => setFnForm({ ...fnForm, description: e.target.value })} />
                  </RhField>
                  {error ? <p className="text-sm text-destructive">{error}</p> : null}
                </div>
                <DialogFooter>
                  <DialogTrigger asChild>
                    <Button type="button" variant="outline">{t('rhCommonCancel')}</Button>
                  </DialogTrigger>
                  <Button type="submit">{t('rhCommonSave')}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      >
        {!functionsData || functionsData.functions.length === 0 ? <RhEmpty title={t('rhCommonEmpty')} /> : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhMetiersCode')}</TableHead>
                <TableHead>{t('rhMetiersName')}</TableHead>
                <TableHead>{t('rhFunctionsLinkedJobs')}</TableHead>
                <TableHead>{t('rhFunctionsLinkJob')}</TableHead>
                <TableHead>{t('rhCommonActions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {functionsData.functions.map((fn) => {
                const links = functionsData.links[fn.id] ?? [];
                const jobName = (jobId: string) => {
                  const job = functionsData.jobs.find((item) => item.id === jobId);
                  return job ? `${job.code} — ${job.name}` : jobId;
                };
                return (
                  <TableRow key={fn.id}>
                    <TableCell className="font-medium">{fn.code}</TableCell>
                    <TableCell>{fn.name}</TableCell>
                    <TableCell>
                      {links.length === 0 ? '—' : (
                        <ul className="space-y-1">
                          {links.map((link) => (
                            <li key={link.id} className="flex items-center gap-2 text-sm">
                              <span>{jobName(link.jobId)}</span>
                              <Button type="button" variant="ghost" size="sm" onClick={() => void ports.commands.unlinkJobFunction({ linkId: link.id }).then(refresh)}>
                                {t('rhCommonRemove')}
                              </Button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <NativeSelect value={linkForm[fn.id] ?? ''} onChange={(e) => setLinkForm({ ...linkForm, [fn.id]: e.target.value })} aria-label={t('rhFunctionsLinkJob')} wrapperClassName="w-52">
                          <NativeSelectOption value="">{t('rhCommonChoose')}</NativeSelectOption>
                          {functionsData.jobs.filter((job) => job.active).map((job) => (
                            <NativeSelectOption key={job.id} value={job.id}>{job.code} — {job.name}</NativeSelectOption>
                          ))}
                        </NativeSelect>
                        <Button type="button" size="sm" variant="outline" disabled={!linkForm[fn.id]} onClick={() => void linkFunction(fn.id)}>
                          {t('rhCommonAdd')}
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={fn.active ? 'secondary' : 'outline'}>{fn.active ? t('rhMetiersActive') : t('rhMetiersInactive')}</Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Section>
    </RhPage>
  );
}

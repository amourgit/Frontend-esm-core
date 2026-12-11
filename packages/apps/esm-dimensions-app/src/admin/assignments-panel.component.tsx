import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type Scope } from '@egen-civitas/esm-dimensions';
import { Alert, AlertDescription } from '@egen/ui-kit/components/ui/alert';
import { Button } from '@egen/ui-kit/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit/components/ui/table';
import { CheckField, FormSheet, SelectField, TextField } from './fields.component';
import { type AdminModel } from './model';
import { useCommand } from './use-command.component';

const CONTRIBUTION = /^@?[\w./-]+\/[\w.-]+$/;

const AssignmentForm: React.FC<{ model: AdminModel; onClose: () => void }> = ({ model, onClose }) => {
  const { t } = useTranslation();
  const { run } = useCommand();
  const [contribution, setContribution] = useState('');
  const [dimensions, setDimensions] = useState<string[]>([]);
  const [scope, setScope] = useState<Scope>('subtree');
  const choices = [{ id: '*', name: t('everywhere', 'Everywhere') }, ...model.instances];

  return (
    <FormSheet
      title={t('newAssignment', 'New assignment')}
      description={t('assignmentHelp', 'Replaces what the app declares for one of its pages or blocks.')}
      onClose={onClose}
      onSubmit={async () => {
        if (!CONTRIBUTION.test(contribution) || dimensions.length === 0)
          return t('errorAssignment', 'Give "module/name" and at least one instance.');
        return run({ type: 'setAssignment', assignment: { contribution, dimensions, scope } });
      }}
    >
      <TextField
        label={t('contribution', 'Contribution (module/name)')}
        hint="@egen/esm-home-app/home"
        value={contribution}
        onChange={setContribution}
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">{t('visibleIn', 'Visible in')}</legend>
        {choices.map((choice) => (
          <CheckField
            key={choice.id}
            label={choice.name}
            checked={dimensions.includes(choice.id)}
            onChange={(checked) =>
              setDimensions(checked ? [...dimensions, choice.id] : dimensions.filter((id) => id !== choice.id))
            }
          />
        ))}
      </fieldset>
      <SelectField
        label={t('scope', 'Scope')}
        value={scope}
        onChange={(value) => setScope(value as Scope)}
        options={[
          { value: 'subtree', label: t('subtree', 'Including descendants') },
          { value: 'self', label: t('self', 'This instance only') },
        ]}
      />
    </FormSheet>
  );
};

const AssignmentsPanel: React.FC<{ model: AdminModel }> = ({ model }) => {
  const { t } = useTranslation();
  const { run, error } = useCommand();
  const [creating, setCreating] = useState(false);

  return (
    <section className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button disabled={!model.allowed} onClick={() => setCreating(true)}>
          {t('newAssignment', 'New assignment')}
        </Button>
      </div>
      {error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('contribution', 'Contribution (module/name)')}</TableHead>
            <TableHead>{t('visibleIn', 'Visible in')}</TableHead>
            <TableHead className="text-right">{t('actions', 'Actions')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {model.assignments.map((assignment) => (
            <TableRow key={assignment.contribution}>
              <TableCell className="font-mono text-xs">{assignment.contribution}</TableCell>
              <TableCell>{assignment.dimensions.join(', ')}</TableCell>
              <TableCell className="text-right">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={!model.allowed}
                  onClick={() => run({ type: 'removeAssignment', contribution: assignment.contribution })}
                >
                  {t('remove', 'Remove')}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {creating && <AssignmentForm model={model} onClose={() => setCreating(false)} />}
    </section>
  );
};

export default AssignmentsPanel;

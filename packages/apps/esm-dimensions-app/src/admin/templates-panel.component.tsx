import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type EffectiveTemplate, type FieldType, ID_PATTERN, type TemplateSpec } from '@egen-civitas/esm-dimensions';
import { Alert, AlertDescription } from '@egen/ui-kit/components/ui/alert';
import { Badge } from '@egen/ui-kit/components/ui/badge';
import { Button } from '@egen/ui-kit/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@egen/ui-kit/components/ui/card';
import { CheckField, ConfirmDialog, FormSheet, SelectField, TextField } from './fields.component';
import { type AdminModel, nextVersion } from './model';
import { useCommand } from './use-command.component';

type Editing = { kind: 'template'; template?: EffectiveTemplate } | { kind: 'version'; template: EffectiveTemplate };

const TemplateForm: React.FC<{ model: AdminModel; template?: EffectiveTemplate; onClose: () => void }> = ({
  model,
  template,
  onClose,
}) => {
  const { t } = useTranslation();
  const { run } = useCommand();
  const [id, setId] = useState(template?.id ?? '');
  const [name, setName] = useState(template?.name ?? '');
  const [parent, setParent] = useState(template?.parent ?? '');

  return (
    <FormSheet
      title={template ? t('editTemplate', 'Edit template') : t('newTemplate', 'New template')}
      description={t('templateHelp', 'A template is a general axis of your organisation.')}
      onClose={onClose}
      onSubmit={async () => {
        if (!ID_PATTERN.test(id) || !name.trim()) return t('errorIdentity', 'Give a valid identifier and a name.');
        return run(
          template
            ? { type: 'updateTemplate', id, patch: { name: name.trim(), parent: parent || null } }
            : { type: 'createTemplate', template: { id, name: name.trim(), parent: parent || null, versions: [] } },
        );
      }}
    >
      <TextField
        label={t('identifier', 'Identifier')}
        hint={t('identifierHint', 'Lower-case letters, digits, "-" and "_". It cannot change later.')}
        value={id}
        onChange={setId}
        disabled={!!template}
      />
      <TextField label={t('name', 'Name')} value={name} onChange={setName} />
      <SelectField
        label={t('parentTemplate', 'Parent template')}
        value={parent}
        onChange={setParent}
        options={[
          { value: '', label: t('noParent', 'None (root)') },
          ...model.templates.filter((o) => o.id !== template?.id).map((o) => ({ value: o.id, label: o.name })),
        ]}
      />
    </FormSheet>
  );
};

const FIELD_TYPES: FieldType[] = ['string', 'number', 'boolean', 'string[]'];

const VersionForm: React.FC<{ template: EffectiveTemplate; onClose: () => void }> = ({ template, onClose }) => {
  const { t } = useTranslation();
  const { run } = useCommand();
  const draft = template.versions.find((v) => v.status === 'draft');
  const base: TemplateSpec = (draft ?? template.versions.at(-1))?.spec ?? { behavior: 'flat' };
  const [version, setVersion] = useState(draft?.version ?? nextVersion(template.versions.map((v) => v.version)));
  const [behavior, setBehavior] = useState(base.behavior);
  const [requireParent, setRequireParent] = useState(!!base.requireParent);
  const [selector, setSelector] = useState(base.display?.selector !== false);
  const [maxDepth, setMaxDepth] = useState(base.limits?.maxDepth?.toString() ?? '');
  const [maxChildren, setMaxChildren] = useState(base.limits?.maxChildren?.toString() ?? '');
  const [fields, setFields] = useState(
    Object.entries(base.fields ?? {}).map(([name, definition]) => ({
      name,
      definition,
      locked: !!base.policy?.lockedFields?.includes(name),
      required: !!base.policy?.requiredFields?.includes(name),
    })),
  );
  const update = (index: number, patch: Partial<(typeof fields)[number]>) =>
    setFields(fields.map((field, i) => (i === index ? { ...field, ...patch } : field)));
  const limit = (value: string) => (value === '' ? undefined : Math.max(0, Math.trunc(Number(value))));

  return (
    <FormSheet
      title={t('versionOf', 'Version of {{name}}', { name: template.name })}
      description={t('versionHelp', 'A draft can change. A published version never does.')}
      onClose={onClose}
      onSubmit={() =>
        run({
          type: 'saveDraft',
          templateId: template.id,
          version,
          // Les réglages non édités ici (icône, ordre, extensions) sont conservés.
          spec: {
            ...base,
            behavior,
            requireParent,
            display: { ...base.display, selector },
            limits: { maxDepth: limit(maxDepth), maxChildren: limit(maxChildren) },
            fields: Object.fromEntries(fields.filter((f) => f.name).map((f) => [f.name, f.definition])),
            policy: {
              ...base.policy,
              lockedFields: fields.filter((f) => f.locked).map((f) => f.name),
              requiredFields: fields.filter((f) => f.required).map((f) => f.name),
            },
          },
        })
      }
    >
      <TextField label={t('version', 'Version')} value={version} onChange={setVersion} disabled={!!draft} />
      <SelectField
        label={t('behavior', 'Behaviour')}
        value={behavior}
        onChange={(value) => setBehavior(value as TemplateSpec['behavior'])}
        options={[
          { value: 'flat', label: t('flat', 'Flat list') },
          { value: 'tree', label: t('tree', 'Tree (nested instances)') },
        ]}
      />
      {behavior === 'tree' && (
        <TextField label={t('maxDepth', 'Maximum depth')} type="number" value={maxDepth} onChange={setMaxDepth} />
      )}
      <TextField
        label={t('maxChildren', 'Maximum children per instance')}
        type="number"
        value={maxChildren}
        onChange={setMaxChildren}
      />
      {template.parent && (
        <CheckField
          label={t('requireParent', 'Every instance must have a parent')}
          checked={requireParent}
          onChange={setRequireParent}
        />
      )}
      <CheckField label={t('showSelector', 'Show a selector')} checked={selector} onChange={setSelector} />
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-medium">{t('fields', 'Instance fields')}</legend>
        {fields.map((field, index) => (
          <div key={index} className="flex flex-col gap-2 rounded-lg border border-border p-3">
            <TextField
              label={t('fieldName', 'Field name')}
              value={field.name}
              onChange={(name) => update(index, { name })}
            />
            <SelectField
              label={t('fieldType', 'Type')}
              value={field.definition.type}
              onChange={(type) => update(index, { definition: { type: type as FieldType } })}
              options={FIELD_TYPES.map((type) => ({ value: type, label: type }))}
            />
            <div className="flex flex-wrap items-center gap-4">
              <CheckField
                label={t('locked', 'Locked')}
                checked={field.locked}
                onChange={(locked) => update(index, { locked })}
              />
              <CheckField
                label={t('required', 'Required')}
                checked={field.required}
                onChange={(required) => update(index, { required })}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setFields(fields.filter((_, i) => i !== index))}
              >
                {t('remove', 'Remove')}
              </Button>
            </div>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            setFields([...fields, { name: '', definition: { type: 'string' }, locked: false, required: false }])
          }
        >
          {t('addField', 'Add a field')}
        </Button>
      </fieldset>
    </FormSheet>
  );
};

const TemplatesPanel: React.FC<{ model: AdminModel }> = ({ model }) => {
  const { t } = useTranslation();
  const { run, error } = useCommand();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [removing, setRemoving] = useState<EffectiveTemplate | null>(null);
  const status = {
    draft: t('draft', 'Draft'),
    published: t('published', 'Published'),
    deprecated: t('deprecated', 'Deprecated'),
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button disabled={!model.allowed} onClick={() => setEditing({ kind: 'template' })}>
          {t('newTemplate', 'New template')}
        </Button>
      </div>
      {error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {model.templates.length === 0 && (
        <p className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">
          {t('noTemplate', 'No template yet. Create the first axis of your organisation.')}
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {model.templates.map((template) => (
          <Card key={template.id} data-testid={`template-${template.id}`}>
            <CardHeader>
              <CardTitle>{template.name}</CardTitle>
              <CardDescription>
                {template.id} · {t('level', 'Level {{level}}', { level: template.level })}
                {template.parent ? ` · ${t('under', 'under {{parent}}', { parent: template.parent })}` : ''}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <ul className="flex flex-col gap-2">
                {template.versions.map((v) => (
                  <li key={v.version} className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm">{v.version}</span>
                    <Badge variant={v.status === 'published' ? 'default' : 'outline'}>{status[v.status]}</Badge>
                    <Badge variant="secondary">
                      {v.spec.behavior === 'tree' ? t('tree', 'Tree (nested instances)') : t('flat', 'Flat list')}
                    </Badge>
                    {v.status !== 'deprecated' && (
                      <Button
                        variant="link"
                        size="sm"
                        disabled={!model.allowed}
                        onClick={() =>
                          run({
                            type: v.status === 'draft' ? 'publishVersion' : 'deprecateVersion',
                            templateId: template.id,
                            version: v.version,
                          })
                        }
                      >
                        {v.status === 'draft' ? t('publish', 'Publish') : t('deprecate', 'Deprecate')}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!model.allowed}
                  onClick={() => setEditing({ kind: 'version', template })}
                >
                  {template.versions.some((v) => v.status === 'draft')
                    ? t('editDraft', 'Edit draft')
                    : t('newVersion', 'New version')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={!model.allowed}
                  onClick={() => setEditing({ kind: 'template', template })}
                >
                  {t('edit', 'Edit')}
                </Button>
                <Button variant="ghost" size="sm" disabled={!model.allowed} onClick={() => setRemoving(template)}>
                  {t('delete', 'Delete')}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      {editing?.kind === 'template' && (
        <TemplateForm model={model} template={editing.template} onClose={() => setEditing(null)} />
      )}
      {editing?.kind === 'version' && <VersionForm template={editing.template} onClose={() => setEditing(null)} />}
      {removing && (
        <ConfirmDialog
          title={t('confirmDelete', 'Delete "{{name}}"?', { name: removing.name })}
          onClose={() => setRemoving(null)}
          onConfirm={() => {
            void run({ type: 'deleteTemplate', id: removing.id });
            setRemoving(null);
          }}
        />
      )}
    </section>
  );
};

export default TemplatesPanel;

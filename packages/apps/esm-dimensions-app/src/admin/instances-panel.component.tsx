import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  compareVersions,
  type EffectiveTemplate,
  type FieldValue,
  ID_PATTERN,
  type Instance,
  isValidValue,
} from '@egen-civitas/esm-dimensions';
import { Alert, AlertDescription } from '@egen/ui-kit/components/ui/alert';
import { Badge } from '@egen/ui-kit/components/ui/badge';
import { Button } from '@egen/ui-kit/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit/components/ui/table';
import { CheckField, ConfirmDialog, FormSheet, SelectField, TextField } from './fields.component';
import { type AdminModel, treeOf } from './model';
import { useCommand } from './use-command.component';

const published = (template: EffectiveTemplate) =>
  template.versions.filter((v) => v.status === 'published').sort((a, b) => compareVersions(b.version, a.version));

/** La saisie est du texte ; la valeur suit le type déclaré par la version. */
const parse = (type: string, text: string): unknown =>
  type === 'number'
    ? Number(text)
    : type === 'boolean'
      ? text === 'true'
      : type === 'string[]'
        ? text
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean)
        : text;

const InstanceForm: React.FC<{
  model: AdminModel;
  template: EffectiveTemplate;
  instance?: Instance;
  onClose: () => void;
}> = ({ model, template, instance, onClose }) => {
  const { t } = useTranslation();
  const { run } = useCommand();
  const [id, setId] = useState(instance?.id ?? '');
  const [name, setName] = useState(instance?.name ?? '');
  const [version, setVersion] = useState(instance?.version ?? published(template)[0]?.version ?? '');
  const [parentId, setParentId] = useState(instance?.parentId ?? '');
  const [alsoIn, setAlsoIn] = useState(instance?.alsoIn ?? []);
  const [enabled, setEnabled] = useState(instance?.enabled !== false);
  const [order, setOrder] = useState(String(instance?.order ?? 0));
  const [texts, setTexts] = useState<Record<string, string>>(
    Object.fromEntries(Object.entries(instance?.values ?? {}).map(([key, value]) => [key, String(value)])),
  );
  const spec = template.versions.find((v) => v.version === version)?.spec;
  const choices = published(template).map((v) => v.version);
  if (instance && !choices.includes(instance.version)) choices.push(instance.version);

  const parentTemplate = model.templates.find((o) => o.id === template.parent);
  const anchors = model.instances.filter((i) => i.templateId === parentTemplate?.id);
  const siblings =
    spec?.behavior === 'tree' ? model.instances.filter((i) => i.templateId === template.id && i.id !== id) : [];

  const save = async () => {
    if (!ID_PATTERN.test(id) || !name.trim()) return t('errorIdentity', 'Give a valid identifier and a name.');
    const values: Record<string, FieldValue> = {};
    for (const [key, field] of Object.entries(spec?.fields ?? {})) {
      const text = texts[key];
      if (text === undefined || text === '' || spec?.policy?.lockedFields?.includes(key)) continue;
      const value = parse(field.type, text);
      if (!isValidValue(field, value)) return t('errorValue', 'Invalid value for "{{field}}".', { field: key });
      values[key] = value;
    }
    const next = {
      version,
      name: name.trim(),
      parentId: parentId || null,
      alsoIn,
      values,
      enabled,
      order: Number(order) || 0,
    };
    return run(
      instance
        ? { type: 'updateInstance', id, patch: next }
        : { type: 'createInstance', instance: { id, templateId: template.id, ...next } },
    );
  };

  return (
    <FormSheet
      title={instance ? t('editInstance', 'Edit instance') : t('newInstance', 'New instance')}
      description={template.name}
      onClose={onClose}
      onSubmit={save}
    >
      <TextField label={t('identifier', 'Identifier')} value={id} onChange={setId} disabled={!!instance} />
      <TextField label={t('name', 'Name')} value={name} onChange={setName} />
      <SelectField
        label={t('version', 'Version')}
        value={version}
        onChange={setVersion}
        options={choices.map((value) => ({ value, label: value }))}
      />
      {(parentTemplate || siblings.length > 0) && (
        <SelectField
          label={t('parentInstance', 'Parent')}
          value={parentId}
          onChange={setParentId}
          options={[
            { value: '', label: t('noParent', 'None (root)') },
            ...[...anchors, ...siblings].map((i) => ({
              value: i.id,
              label: i.templateId === template.id ? i.name : `${parentTemplate?.name}: ${i.name}`,
            })),
          ]}
        />
      )}
      {anchors.length > 1 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">{t('alsoIn', 'Also attached to')}</legend>
          {anchors
            .filter((anchor) => anchor.id !== parentId)
            .map((anchor) => (
              <CheckField
                key={anchor.id}
                label={anchor.name}
                checked={alsoIn.includes(anchor.id)}
                onChange={(checked) =>
                  setAlsoIn(checked ? [...alsoIn, anchor.id] : alsoIn.filter((other) => other !== anchor.id))
                }
              />
            ))}
        </fieldset>
      )}
      {Object.entries(spec?.fields ?? {}).map(([key, field]) => (
        <TextField
          key={key}
          label={field.label ?? key}
          hint={`${field.type}${field.default === undefined ? '' : ` · ${field.default}`}`}
          value={texts[key] ?? ''}
          disabled={spec?.policy?.allowOverride === false || spec?.policy?.lockedFields?.includes(key)}
          onChange={(text) => setTexts({ ...texts, [key]: text })}
        />
      ))}
      <TextField label={t('order', 'Order')} type="number" value={order} onChange={setOrder} />
      <CheckField label={t('enabled', 'Enabled')} checked={enabled} onChange={setEnabled} />
    </FormSheet>
  );
};

const InstancesPanel: React.FC<{ model: AdminModel }> = ({ model }) => {
  const { t } = useTranslation();
  const { run, error } = useCommand();
  const [templateId, setTemplateId] = useState('');
  const [editing, setEditing] = useState<{ instance?: Instance } | null>(null);
  const [removing, setRemoving] = useState<Instance | null>(null);
  const template = model.templates.find((o) => o.id === templateId) ?? model.templates[0];

  if (!template) {
    return <p className="p-8 text-center text-muted-foreground">{t('needTemplate', 'Create a template first.')}</p>;
  }
  const usable = new Set(model.registry.instances.map((i) => i.id));
  const rows = treeOf(model.instances, template.id);

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-56">
          <SelectField
            label={t('template', 'Template')}
            value={template.id}
            onChange={setTemplateId}
            options={model.templates.map((o) => ({ value: o.id, label: o.name }))}
          />
        </div>
        <Button disabled={!model.allowed || published(template).length === 0} onClick={() => setEditing({})}>
          {t('newInstance', 'New instance')}
        </Button>
      </div>
      {published(template).length === 0 && (
        <p className="text-sm text-muted-foreground">
          {t('needVersion', 'Publish a version before creating instances.')}
        </p>
      )}
      {error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('name', 'Name')}</TableHead>
            <TableHead>{t('identifier', 'Identifier')}</TableHead>
            <TableHead>{t('version', 'Version')}</TableHead>
            <TableHead>{t('state', 'State')}</TableHead>
            <TableHead className="text-right">{t('actions', 'Actions')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ instance, depth }) => (
            <TableRow key={instance.id}>
              <TableCell style={{ paddingInlineStart: `${depth * 1.5 + 0.5}rem` }}>{instance.name}</TableCell>
              <TableCell className="font-mono text-xs">{instance.id}</TableCell>
              <TableCell>{instance.version}</TableCell>
              <TableCell className="flex gap-1">
                {instance.enabled === false ? (
                  <Badge variant="outline">{t('disabled', 'Disabled')}</Badge>
                ) : usable.has(instance.id) ? (
                  <Badge variant="secondary">{t('active', 'Active')}</Badge>
                ) : (
                  <Badge variant="destructive">{t('ignored', 'Ignored')}</Badge>
                )}
                {model.registry.defaults[template.id] === instance.id && <Badge>{t('default', 'Default')}</Badge>}
              </TableCell>
              <TableCell className="text-right">
                {model.registry.defaults[template.id] !== instance.id && usable.has(instance.id) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!model.allowed}
                    onClick={() => run({ type: 'setDefault', templateId: template.id, instanceId: instance.id })}
                  >
                    {t('makeDefault', 'Make default')}
                  </Button>
                )}
                <Button variant="ghost" size="sm" disabled={!model.allowed} onClick={() => setEditing({ instance })}>
                  {t('edit', 'Edit')}
                </Button>
                <Button variant="ghost" size="sm" disabled={!model.allowed} onClick={() => setRemoving(instance)}>
                  {t('delete', 'Delete')}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {editing && (
        <InstanceForm model={model} template={template} instance={editing.instance} onClose={() => setEditing(null)} />
      )}
      {removing && (
        <ConfirmDialog
          title={t('confirmDelete', 'Delete "{{name}}"?', { name: removing.name })}
          onClose={() => setRemoving(null)}
          onConfirm={() => {
            void run({ type: 'deleteInstance', id: removing.id });
            setRemoving(null);
          }}
        />
      )}
    </section>
  );
};

export default InstancesPanel;

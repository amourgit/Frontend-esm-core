import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  REGION_FIELDS,
  regionDropCommands,
  regionPathTo,
  useRegions,
  type RegionCommand,
  type RegionError,
  type RegionFieldSpec,
  type RegionLayerScope,
  type RegionScreenRange,
  type RegionTarget,
  type RegionTreeNode,
} from '@egen-civitas/esm-framework';
import { CardModal } from '@egen/ui-kit/internal';
/** Les régions créées depuis le panneau : un seul arbre, enraciné en `page` (ossature par défaut). */
const NEW_REGION_PREFIX = 'region.';
const ROOT_PARENT = 'page';
import styles from './region-panel.module.css';

/** Messages d'erreur du moteur, dans la langue de l'utilisateur. */
const useErrorMessages = (): Record<RegionError, string> => {
  const { t } = useTranslation();
  return {
    INVALID: t('regionErrorInvalid', 'Value rejected.'),
    NOT_FOUND: t('regionErrorNotFound', 'Not found.'),
    CYCLE: t('regionErrorCycle', 'A region cannot contain itself.'),
    REFUSED: t('regionErrorRefused', 'This region refuses this element.'),
    KEPT: t('regionErrorKept', 'This element cannot leave its region.'),
    EXISTS: t('regionErrorExists', 'This region already exists.'),
    BLOCKED: t('regionErrorBlocked', 'This region does not allow this element to arrive.'),
    LOCKED: t('regionErrorLocked', 'This region is locked by the layout.'),
    PROTECTED: t('regionErrorProtected', 'This setting protects the layout: it cannot be weakened.'),
    NO_DRAFT: t('regionErrorNoDraft', 'No change in progress.'),
    CONFLICT: t('regionErrorConflict', 'The layout was changed elsewhere.'),
    STORAGE: t('regionErrorStorage', 'Saving failed.'),
  };
};

const NEW_LEVEL = {
  layout: { mode: 'flex', direction: 'row', align: 'center', gap: '0.5rem' },
  size: { width: '100%' },
} as const;

/** Titres des familles de réglages. */
const useFamilies = (): Record<string, string> => {
  const { t } = useTranslation();
  return {
    layout: t('regionFamilyLayout', 'Layout'),
    size: t('regionFamilySize', 'Size'),
    position: t('regionFamilyPosition', 'Position'),
    appearance: t('regionFamilyAppearance', 'Appearance'),
    behavior: t('regionFamilyBehavior', 'Behavior'),
    visibility: t('regionFamilyVisibility', 'Visibility'),
    rules: t('regionFamilyRules', 'Adoption rules'),
    lifetime: t('regionFamilyLifetime', 'Lifetime'),
  };
};

/** Un champ de réglage, généré d'après la description du moteur. Vide = valeur par défaut. */
const Field: React.FC<{
  name: string;
  spec: RegionFieldSpec;
  value: unknown;
  onChange: (value: unknown) => void;
}> = ({ name, spec, value, onChange }) => {
  const { t } = useTranslation();
  // Les objets (variables, CSS libre, règle, propriétés) se saisissent en JSON.
  if (spec.type === 'vars' || spec.type === 'json' || spec.type === 'css-map') {
    const json = value === undefined ? '' : JSON.stringify(value);
    return (
      <label className={styles.field}>
        <span>{name}</span>
        <textarea
          key={json}
          defaultValue={json}
          placeholder="{ }"
          onBlur={(e) => {
            const raw = e.target.value.trim();
            if (raw === json) return;
            try {
              onChange(raw ? JSON.parse(raw) : null);
            } catch {
              e.target.setCustomValidity(t('regionInvalidJson', 'Invalid JSON'));
              e.target.reportValidity();
            }
          }}
        />
      </label>
    );
  }
  const text = Array.isArray(value) ? value.join(', ') : ((value as string | number | undefined) ?? '');
  return (
    <label className={styles.field}>
      <span>{name}</span>
      {spec.type === 'enum' || spec.type === 'boolean' ? (
        <select
          value={String(value ?? '')}
          onChange={(e) =>
            onChange(!e.target.value ? null : spec.type === 'boolean' ? e.target.value === 'true' : e.target.value)
          }
        >
          <option value="">—</option>
          {(spec.type === 'enum' ? spec.values : ['true', 'false']).map((option) => (
            <option key={option} value={option}>
              {option === 'true' ? t('regionYes', 'yes') : option === 'false' ? t('regionNo', 'no') : option}
            </option>
          ))}
        </select>
      ) : (
        // La clé réinitialise le champ quand la valeur change (autre sélection, annulation).
        <input
          key={String(text)}
          defaultValue={text}
          type={spec.type === 'number' ? 'number' : 'text'}
          placeholder={spec.type === 'list' ? (spec.values?.join(', ') ?? 'a, b') : ''}
          onBlur={(e) => {
            const raw = e.target.value.trim();
            if (raw === String(text)) return;
            if (!raw) onChange(null);
            else if (spec.type === 'number') onChange(Number(raw));
            else if (spec.type === 'list')
              onChange(
                raw
                  .split(',')
                  .map((item) => item.trim())
                  .filter(Boolean),
              );
            else onChange(raw);
          }}
        />
      )}
    </label>
  );
};

/** Choix de l'écran édité et définition des écrans (intervalle ou valeur unique, en pixels). */
const Screens: React.FC<{
  screens: Record<string, RegionScreenRange>;
  selected?: string;
  onSelect: (name?: string) => void;
  onDefine: (name: string, range: RegionScreenRange | null) => void;
}> = ({ screens, selected, onSelect, onDefine }) => {
  const { t } = useTranslation();
  const [form, setForm] = useState<Record<string, string>>({});
  const input = (key: string, label: string) => (
    <input
      aria-label={label}
      placeholder={label}
      size={8}
      value={form[key] ?? ''}
      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
    />
  );
  const define = () => {
    const { name, ...bounds } = form;
    const range = Object.fromEntries(
      Object.entries(bounds)
        .filter(([, value]) => value.trim())
        .map(([key, value]) => [key, Number(value)]),
    );
    if (!name?.trim() || !Object.keys(range).length) return;
    onDefine(name.trim(), range);
    onSelect(name.trim());
    setForm({});
  };

  return (
    <section aria-label={t('regionScreens', 'Screens')}>
      <label className={styles.field}>
        <span>{t('regionScreenEdited', 'Edited screen')}</span>
        <select value={selected ?? ''} onChange={(e) => onSelect(e.target.value || undefined)}>
          <option value="">{t('regionAllScreens', 'All screens')}</option>
          {Object.entries(screens).map(([name, range]) => (
            <option key={name} value={name}>
              {name} {range.width ? `(${range.width} px)` : `(${range.minWidth ?? 0} – ${range.maxWidth ?? '∞'} px)`}
            </option>
          ))}
        </select>
      </label>
      <details>
        <summary>{t('regionDefineScreen', 'Define a screen')}</summary>
        <div className={styles.chips}>
          {input('name', t('regionScreenName', 'Name'))}
          {input('width', t('regionScreenWidth', 'Exact width'))}
          {input('minWidth', t('regionScreenMinWidth', 'Min width'))}
          {input('maxWidth', t('regionScreenMaxWidth', 'Max width'))}
          {input('height', t('regionScreenHeight', 'Exact height'))}
          {input('minHeight', t('regionScreenMinHeight', 'Min height'))}
          {input('maxHeight', t('regionScreenMaxHeight', 'Max height'))}
          <button type="button" onClick={define}>
            {t('regionAdd', 'Add')}
          </button>
          {selected && (
            <button
              type="button"
              onClick={() => {
                onDefine(selected, null);
                onSelect(undefined);
              }}
            >
              {t('regionRemoveScreen', 'Remove “{{name}}”', { name: selected })}
            </button>
          )}
        </div>
      </details>
    </section>
  );
};

/** Empêche la carte flottante de se déplacer quand on manipule son contenu. */
const Content: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    const stop = (event: Event) => event.stopPropagation();
    element?.addEventListener('pointerdown', stop);
    return () => element?.removeEventListener('pointerdown', stop);
  }, []);
  return (
    <div ref={ref} className={styles.content} data-region-editor-ui="">
      {children}
    </div>
  );
};

/** Panneau flottant : registre des options masquées, calques, réglages de la sélection et publication. */
export const RegionPanel: React.FC = () => {
  const { system, state, tree, ui, setUi, viewport, closePanel } = useRegions();
  const [error, setError] = useState<RegionError | null>(null);
  const [confirming, setConfirming] = useState<'save' | 'close' | null>(null);
  const { draft, elements } = state;
  const { t } = useTranslation();
  const errors = useErrorMessages();
  const families = useFamilies();
  if (!draft) return null;

  const report = (result: { ok: true } | { ok: false; error: RegionError }) => {
    setError(result.ok === false ? result.error : null);
    return result.ok;
  };
  const { screen } = ui;
  const run = (command: RegionCommand | RegionCommand[]) => report(system.execute(command, viewport));
  const select = (target: RegionTarget) => setUi((previous) => ({ ...previous, selection: [target] }));

  const target = ui.selection[ui.selection.length - 1];
  const node = target ? tree.index.get(`${target.kind}:${target.id}`) : undefined;
  const region = node?.kind === 'region' ? node.id : (node?.parent ?? null);
  // Niveau de la sélection : « nouvelle région » se crée au même étage (parent de la région
  // choisie, ou région parente d'un élément choisi) ; « sous région » descend d'un étage.
  const level = node?.kind === 'region' ? (node.parent ?? ROOT_PARENT) : region;
  const changes = system.changes()?.items ?? [];
  const nameOf = (kind: RegionTarget['kind'], id: string) =>
    (kind === 'element'
      ? elements.find((element) => element.id === id)?.label
      : tree.index.get(`region:${id}`)?.settings.name) ?? id;

  const createRegion = (parent: string | null) => {
    const id = `${NEW_REGION_PREFIX}${Date.now().toString(36)}`;
    if (run({ type: 'create', id, parent: parent ?? ROOT_PARENT, settings: NEW_LEVEL })) select({ kind: 'region', id });
  };
  const place = (id: string) => {
    const into = region ?? tree.roots[0]?.id;
    run(
      regionDropCommands(
        { kind: 'element', id },
        into ? { to: 'into', region: into } : { to: 'new', parent: ROOT_PARENT },
        NEW_REGION_PREFIX,
        screen,
      ),
    );
  };
  const shift = (current: RegionTreeNode, step: number) => {
    const siblings = current.parent ? tree.index.get(`region:${current.parent}`)!.children : tree.roots;
    const at = siblings.indexOf(current) + step;
    if (at >= 0 && at < siblings.length)
      run({ type: 'move', kind: current.kind, id: current.id, parent: current.parent, index: at, screen });
  };
  const publish = async () => {
    if (report(await system.publish())) setConfirming(null);
  };
  const resolveConflict = async (choice: 'mine' | 'theirs') => {
    report(await system.resolveConflict(choice));
  };
  const switchScope = async (scope: RegionLayerScope) => {
    report(await system.edit(scope));
  };
  /** Vider un champ retire la surcharge ; s'il n'y en a pas ici, force la valeur par défaut. */
  const change = (current: RegionTreeNode, family: string | null, name: string, value: unknown) => {
    const { kind, id } = current;
    const own = draft.layer[kind === 'region' ? 'regions' : 'elements'][id];
    let holder = (screen ? own?.responsive?.[screen] : own) as Record<string, any> | undefined;
    if (family) holder = holder?.[family];
    if (value === null && holder?.[name] !== undefined && holder[name] !== null) {
      run({ type: 'unset', kind, id, path: family ? [family, name] : [name], screen });
    } else run({ type: 'set', kind, id, patch: family ? { [family]: { [name]: value } } : { [name]: value }, screen });
  };

  const scopeName = {
    user: t('regionScopeUserFor', 'you only'),
    organization: t('regionScopeOrganizationFor', 'the whole organization'),
    dimension: t('regionScopeDimensionFor', 'this dimension'),
  };

  const layers = (nodes: RegionTreeNode[], depth = 0): React.ReactNode =>
    nodes.map((item) => (
      <React.Fragment key={`${item.kind}:${item.id}`}>
        <button
          type="button"
          className={styles.layer}
          style={{ paddingInlineStart: `${depth}rem` }}
          aria-pressed={node === item}
          onClick={() => select({ kind: item.kind, id: item.id })}
        >
          {item.kind === 'region' ? '▢' : '•'} {nameOf(item.kind, item.id)}
        </button>
        {layers(item.children, depth + 1)}
      </React.Fragment>
    ));

  return (
    <>
      {confirming === null && (
        <div role="dialog" aria-label={t('regionPanelLabel', 'Region configuration')} className={styles.panel}>
          <div className={styles.header}>
            <strong>{t('regionPanelTitle', 'Configuration')}</strong>
            <button type="button" aria-label={t('regionClosePanel', 'Close panel')} onClick={closePanel}>
              ×
            </button>
          </div>
          <Content>
            <label className={styles.field}>
              <span>{t('regionApplyTo', 'Apply to')}</span>
              <select
                value={draft.scope}
                disabled={changes.length > 0}
                onChange={(e) => void switchScope(e.target.value as RegionLayerScope)}
              >
                <option value="user">{t('regionScopeUser', 'Only me')}</option>
                <option value="organization">{t('regionScopeOrganization', 'The whole organization')}</option>
                {state.context.dimension && (
                  <option value="dimension">{t('regionScopeDimension', 'This dimension')}</option>
                )}
              </select>
            </label>

            <Screens
              screens={system.screens(state)}
              selected={screen}
              onSelect={(name) => setUi((previous) => ({ ...previous, screen: name }))}
              onDefine={(name, range) => run({ type: 'screen', name, range })}
            />

            <section aria-label={t('regionHiddenOptions', 'Hidden options')}>
              <h4>{t('regionHiddenOptionsCount', 'Hidden options ({{total}})', { total: tree.orphans.length })}</h4>
              <div className={styles.chips}>
                {tree.orphans.map((id) => (
                  <span key={id} className={styles.chip} data-region-drag={`element:${id}`}>
                    {nameOf('element', id)}
                    <button
                      type="button"
                      aria-label={t('regionPlace', 'Place {{name}}', { name: nameOf('element', id) })}
                      onClick={() => place(id)}
                    >
                      +
                    </button>
                  </span>
                ))}
              </div>
              <div className={styles.chips}>
                <button
                  type="button"
                  data-region-drop="new"
                  data-region-parent={level ?? ROOT_PARENT}
                  onClick={() => createRegion(level)}
                >
                  {t('regionNew', 'New region')}
                </button>
                {region && (
                  <button
                    type="button"
                    data-region-drop="new"
                    data-region-parent={region}
                    onClick={() => createRegion(region)}
                  >
                    {t('regionSubregion', 'Sub-region')}
                  </button>
                )}
                <span className={styles.zone} data-region-drop="registry">
                  {t('regionDropToHide', 'Drop here to hide')}
                </span>
              </div>
            </section>

            <section aria-label={t('regionLayers', 'Layers')}>
              <h4>{t('regionLayers', 'Layers')}</h4>
              {layers(tree.roots)}
            </section>

            {node && (
              <section aria-label={t('regionSettings', 'Settings')}>
                <h4>
                  {regionPathTo(tree, node.kind, node.id)
                    .map((item) => nameOf(item.kind, item.id))
                    .join(' / ')}
                </h4>
                <div className={styles.chips}>
                  <button type="button" onClick={() => shift(node, -1)}>
                    {t('regionBefore', 'Before')}
                  </button>
                  <button type="button" onClick={() => shift(node, 1)}>
                    {t('regionAfter', 'After')}
                  </button>
                  {node.kind === 'element' ? (
                    <button
                      type="button"
                      onClick={() => run({ type: 'move', kind: 'element', id: node.id, parent: null, screen })}
                    >
                      {t('regionHide', 'Hide')}
                    </button>
                  ) : (
                    <>
                      <button type="button" onClick={() => change(node, 'visibility', 'hidden', true)}>
                        {t('regionHide', 'Hide')}
                      </button>
                      <button type="button" onClick={() => run({ type: 'remove', id: node.id })}>
                        {t('regionDelete', 'Delete')}
                      </button>
                    </>
                  )}
                </div>
                <Field
                  name="name"
                  spec={{ type: 'text' }}
                  value={node.settings.name}
                  onChange={(value) => change(node, null, 'name', value)}
                />
                {node.kind === 'element' && (
                  <Field
                    name="props"
                    spec={{ type: 'json' }}
                    value={node.settings.props}
                    onChange={(value) => change(node, null, 'props', value)}
                  />
                )}
                {Object.entries(REGION_FIELDS).map(([family, fields]) => (
                  <details key={family}>
                    <summary>{families[family] ?? family}</summary>
                    {Object.entries(fields).map(([name, spec]) => (
                      <Field
                        key={`${node.id}.${name}`}
                        name={name}
                        spec={spec}
                        value={(node.settings as Record<string, Record<string, unknown>>)[family]?.[name]}
                        onChange={(value) => change(node, family, name, value)}
                      />
                    ))}
                  </details>
                ))}
              </section>
            )}

            {error && (
              <p role="alert" className={styles.error}>
                {errors[error]}
              </p>
            )}

            <div className={styles.footer}>
              <button type="button" disabled={!draft.past.length} onClick={() => system.undo()}>
                {t('regionUndo', 'Undo')}
              </button>
              <button type="button" disabled={!draft.future.length} onClick={() => system.redo()}>
                {t('regionRedo', 'Redo')}
              </button>
              <button type="button" onClick={() => run({ type: 'reset' })}>
                {t('regionReset', 'Reset')}
              </button>
              <button type="button" disabled={!changes.length} onClick={() => setConfirming('close')}>
                {t('regionDiscard', 'Discard')}
              </button>
              <button type="button" disabled={!changes.length} onClick={() => setConfirming('save')}>
                {t('regionSave', 'Save')}
              </button>
            </div>
          </Content>
        </div>
      )}

      <CardModal
        container=".egen-modals-container"
        open={confirming !== null}
        lockScroll={false}
        onOpenChange={(open) => !open && setConfirming(null)}
        cardProps={{
          title:
            confirming === 'close'
              ? t('regionConfirmDiscardTitle', 'Discard the changes?')
              : t('regionConfirmSaveTitle', 'Save the layout?'),
        }}
      >
        <Content>
          <p>
            {t('regionChangeSummary', '{{total}} change(s), for {{scope}}.', {
              total: changes.length,
              scope: scopeName[draft.scope],
            })}
          </p>
          <ul>
            {changes.map((change) => (
              <li key={`${change.kind}:${change.id}`}>
                {change.kind === 'screen'
                  ? t('regionScreenChange', 'Screen {{id}}', { id: change.id })
                  : nameOf(change.kind, change.id)}
              </li>
            ))}
          </ul>
          {error && (
            <p role="alert" className={styles.error}>
              {errors[error]}
            </p>
          )}
          <div className={styles.footer}>
            <button type="button" onClick={() => setConfirming(null)}>
              {t('regionKeepEditing', 'Keep editing')}
            </button>
            {confirming === 'close' ? (
              <button
                type="button"
                onClick={() => {
                  setConfirming(null);
                  system.discard();
                }}
              >
                {t('regionDiscard', 'Discard')}
              </button>
            ) : error === 'CONFLICT' ? (
              <>
                <button type="button" onClick={() => void resolveConflict('theirs')}>
                  {t('regionTakeTheirs', 'Take the other version')}
                </button>
                <button type="button" onClick={() => void resolveConflict('mine')}>
                  {t('regionKeepMine', 'Keep mine')}
                </button>
              </>
            ) : (
              <button type="button" onClick={() => void publish()}>
                {t('regionConfirm', 'Confirm')}
              </button>
            )}
          </div>
        </Content>
      </CardModal>
    </>
  );
};

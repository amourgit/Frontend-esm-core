import React, { useEffect, useRef, useState } from 'react';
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
import { TOPBAR_PREFIX } from './regions';
import styles from './region-panel.module.css';

const ERRORS: Record<RegionError, string> = {
  INVALID: 'Valeur refusée.',
  NOT_FOUND: 'Introuvable.',
  CYCLE: 'Une région ne peut pas se contenir elle-même.',
  REFUSED: 'Cette région refuse cet élément.',
  KEPT: 'Cet élément ne peut pas quitter sa région.',
  EXISTS: 'Cette région existe déjà.',
  BLOCKED: 'Cette région interdit l’arrivée de cet élément.',
  LOCKED: 'Cette région est verrouillée par la disposition.',
  PROTECTED: 'Ce réglage protège la disposition : il ne peut pas être affaibli.',
  NO_DRAFT: 'Aucune modification en cours.',
  CONFLICT: 'La disposition a été modifiée par ailleurs.',
  STORAGE: 'Enregistrement impossible.',
};

const NEW_LEVEL = {
  layout: { mode: 'flex', direction: 'row', align: 'center', gap: '0.5rem' },
  size: { width: '100%' },
} as const;

const FAMILIES: Record<string, string> = {
  layout: 'Disposition',
  size: 'Taille',
  position: 'Position',
  appearance: 'Apparence',
  behavior: 'Comportement',
  visibility: 'Visibilité',
  rules: 'Adoption',
  lifetime: 'Durée',
};

/** Un champ de réglage, généré d'après la description du moteur. Vide = valeur par défaut. */
const Field: React.FC<{
  name: string;
  spec: RegionFieldSpec;
  value: unknown;
  onChange: (value: unknown) => void;
}> = ({ name, spec, value, onChange }) => {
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
              e.target.setCustomValidity('JSON invalide');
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
              {option === 'true' ? 'oui' : option === 'false' ? 'non' : option}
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
    <section aria-label="Écrans">
      <label className={styles.field}>
        <span>Écran modifié</span>
        <select value={selected ?? ''} onChange={(e) => onSelect(e.target.value || undefined)}>
          <option value="">Tous les écrans</option>
          {Object.entries(screens).map(([name, range]) => (
            <option key={name} value={name}>
              {name}{' '}
              {range.width ? `(${range.width} px)` : `(${range.minWidth ?? 0} – ${range.maxWidth ?? '∞'} px)`}
            </option>
          ))}
        </select>
      </label>
      <details>
        <summary>Définir un écran</summary>
        <div className={styles.chips}>
          {input('name', 'Nom')}
          {input('width', 'Largeur exacte')}
          {input('minWidth', 'Largeur min')}
          {input('maxWidth', 'Largeur max')}
          {input('height', 'Hauteur exacte')}
          {input('minHeight', 'Hauteur min')}
          {input('maxHeight', 'Hauteur max')}
          <button type="button" onClick={define}>
            Ajouter
          </button>
          {selected && (
            <button
              type="button"
              onClick={() => {
                onDefine(selected, null);
                onSelect(undefined);
              }}
            >
              Retirer « {selected} »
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
  const changes = system.changes()?.items ?? [];
  const nameOf = (kind: RegionTarget['kind'], id: string) =>
    (kind === 'element'
      ? elements.find((element) => element.id === id)?.label
      : tree.index.get(`region:${id}`)?.settings.name) ?? id;

  const createRegion = (parent: string | null) => {
    const id = `${TOPBAR_PREFIX}${Date.now().toString(36)}`;
    if (run({ type: 'create', id, parent, settings: NEW_LEVEL })) select({ kind: 'region', id });
  };
  const place = (id: string) => {
    const into = region ?? tree.roots[0]?.id;
    run(
      regionDropCommands(
        { kind: 'element', id },
        into ? { to: 'into', region: into } : { to: 'new', parent: null },
        TOPBAR_PREFIX,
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

  const scopeName = { user: 'vous seulement', organization: 'toute l’organisation', dimension: 'cette dimension' };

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
        <div role="dialog" aria-label="Configuration de la région" className={styles.panel}>
          <div className={styles.header}>
            <strong>Configuration</strong>
            <button type="button" aria-label="Fermer le panneau" onClick={closePanel}>
              ×
            </button>
          </div>
        <Content>
          <label className={styles.field}>
            <span>Appliquer à</span>
            <select
              value={draft.scope}
              disabled={changes.length > 0}
              onChange={(e) => void switchScope(e.target.value as RegionLayerScope)}
            >
              <option value="user">Moi seulement</option>
              <option value="organization">Toute l’organisation</option>
              {state.context.dimension && <option value="dimension">Cette dimension</option>}
            </select>
          </label>

          <Screens
            screens={system.screens(state)}
            selected={screen}
            onSelect={(name) => setUi((previous) => ({ ...previous, screen: name }))}
            onDefine={(name, range) => run({ type: 'screen', name, range })}
          />

          <section aria-label="Options masquées">
            <h4>Options masquées ({tree.orphans.length})</h4>
            <div className={styles.chips}>
              {tree.orphans.map((id) => (
                <span key={id} className={styles.chip} data-region-drag={`element:${id}`}>
                  {nameOf('element', id)}
                  <button type="button" aria-label={`Placer ${nameOf('element', id)}`} onClick={() => place(id)}>
                    +
                  </button>
                </span>
              ))}
            </div>
            <div className={styles.chips}>
              <button type="button" data-region-drop="new" onClick={() => createRegion(null)}>
                Nouvelle région
              </button>
              {region && (
                <button type="button" data-region-drop="new" data-region-parent={region} onClick={() => createRegion(region)}>
                  Sous-région
                </button>
              )}
              <span className={styles.zone} data-region-drop="registry">
                Déposer ici pour masquer
              </span>
            </div>
          </section>

          <section aria-label="Calques">
            <h4>Calques</h4>
            {layers(tree.roots)}
          </section>

          {node && (
            <section aria-label="Réglages">
              <h4>{regionPathTo(tree, node.kind, node.id).map((item) => nameOf(item.kind, item.id)).join(' / ')}</h4>
              <div className={styles.chips}>
                <button type="button" onClick={() => shift(node, -1)}>
                  Avant
                </button>
                <button type="button" onClick={() => shift(node, 1)}>
                  Après
                </button>
                {node.kind === 'element' ? (
                  <button
                    type="button"
                    onClick={() => run({ type: 'move', kind: 'element', id: node.id, parent: null, screen })}
                  >
                    Masquer
                  </button>
                ) : (
                  <>
                    <button type="button" onClick={() => change(node, 'visibility', 'hidden', true)}>
                      Masquer
                    </button>
                    <button type="button" onClick={() => run({ type: 'remove', id: node.id })}>
                      Supprimer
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
                  <summary>{FAMILIES[family] ?? family}</summary>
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
              {ERRORS[error]}
            </p>
          )}

          <div className={styles.footer}>
            <button type="button" disabled={!draft.past.length} onClick={() => system.undo()}>
              Annuler
            </button>
            <button type="button" disabled={!draft.future.length} onClick={() => system.redo()}>
              Rétablir
            </button>
            <button type="button" onClick={() => run({ type: 'reset' })}>
              Réinitialiser
            </button>
            <button type="button" disabled={!changes.length} onClick={() => setConfirming('close')}>
              Abandonner
            </button>
            <button type="button" disabled={!changes.length} onClick={() => setConfirming('save')}>
              Enregistrer
            </button>
          </div>
        </Content>
        </div>
      )}

      <CardModal
        open={confirming !== null}
        lockScroll={false}
        onOpenChange={(open) => !open && setConfirming(null)}
        cardProps={{ title: confirming === 'close' ? 'Abandonner les changements ?' : 'Enregistrer la disposition ?' }}
      >
        <Content>
          <p>
            {changes.length} changement(s), pour {scopeName[draft.scope]}.
          </p>
          <ul>
            {changes.map((change) => (
              <li key={`${change.kind}:${change.id}`}>
                {change.kind === 'screen' ? `Écran ${change.id}` : nameOf(change.kind, change.id)}
              </li>
            ))}
          </ul>
          {error && (
            <p role="alert" className={styles.error}>
              {ERRORS[error]}
            </p>
          )}
          <div className={styles.footer}>
            <button type="button" onClick={() => setConfirming(null)}>
              Continuer à modifier
            </button>
            {confirming === 'close' ? (
              <button
                type="button"
                onClick={() => {
                  setConfirming(null);
                  system.discard();
                }}
              >
                Abandonner
              </button>
            ) : error === 'CONFLICT' ? (
              <>
                <button type="button" onClick={() => void resolveConflict('theirs')}>
                  Prendre l’autre version
                </button>
                <button type="button" onClick={() => void resolveConflict('mine')}>
                  Garder la mienne
                </button>
              </>
            ) : (
              <button type="button" onClick={() => void publish()}>
                Confirmer
              </button>
            )}
          </div>
        </Content>
      </CardModal>
    </>
  );
};

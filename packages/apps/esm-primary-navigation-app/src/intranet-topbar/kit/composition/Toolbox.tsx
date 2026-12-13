import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Command, Kind } from './commands';
import { type Composition, DEVICES, levelRef, VALIDATORS } from './model';
import { TEMPLATES } from './templates';
import { findNode, flatten, type TreeNode } from './tree';
import { holdKey, saveDragShortcut, shortcutLabel } from '../shortcuts/drag-shortcut';
import styles from './composition.module.css';

export interface Selection {
  kind: Kind;
  id: string;
  x: number;
  y: number;
}

export interface ToolboxProps {
  selection: Selection;
  tree: TreeNode[];
  doc: Composition;
  labelOf: (id: string) => string;
  canUndo: boolean;
  canRedo: boolean;
  editing: boolean;
  shortcut: string[];
  error: string | null;
  run: (command: Command, coalesce?: string) => void;
  /** Sélection multiple (`genre:id`). */
  picked: string[];
  pick: (key: string) => void;
  clearPicked: () => void;
  undo: () => void;
  redo: () => void;
  setEditing: (editing: boolean) => void;
  select: (kind: Kind, id: string) => void;
  exportJson: () => string;
  close: () => void;
}

const DEVICE_LABELS = { mobile: 'Mobile', tablet: 'Tablette', desktop: 'Bureau' };
const ERRORS: Record<string, string> = {
  DUPLICATE_ID: 'Ce nom de niveau existe déjà.',
  INVALID_IMPORT: 'Ce document n’est pas une composition de barre.',
  INVALID_ID: 'Nom attendu : minuscules, chiffres et tirets, en commençant par une lettre.',
  CYCLE: 'Une région ne peut pas être placée dans elle-même.',
  PERSIST_FAILED: 'Enregistrement impossible : le changement a été annulé.',
};

type Patch = (key: string, value: unknown) => void;

/** Saisie appliquée en direct dès qu'elle est valide ; vide = retour à la valeur d'origine. */
const Text: React.FC<{ label: string; field: string; value?: unknown; patch: Patch; hint?: string; list?: string }> = ({
  label,
  field,
  value,
  patch,
  hint,
  list,
}) => {
  const [draft, setDraft] = useState(String(value ?? ''));
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setDraft(String(value ?? ''));
  }, [value]);
  const numeric = field === 'grow' || field === 'shrink' || field === 'opacity';
  const parse = (text: string) => (numeric ? Number(text) : text);
  const invalid = draft !== '' && !VALIDATORS[field](parse(draft));
  return (
    <label className={styles.field}>
      <span>{label}</span>
      <input
        aria-label={label}
        aria-invalid={invalid}
        className={invalid ? styles.invalid : undefined}
        value={draft}
        placeholder={hint}
        list={list}
        onFocus={() => (focused.current = true)}
        onBlur={() => {
          focused.current = false;
          setDraft(String(value ?? ''));
        }}
        onChange={(e) => {
          const text = e.target.value;
          setDraft(text);
          if (text === '') patch(field, null);
          else if (VALIDATORS[field](parse(text))) patch(field, parse(text));
        }}
      />
    </label>
  );
};

const Choice: React.FC<{
  label: string;
  field: string;
  value?: unknown;
  patch: Patch;
  options: Array<[string, string]>;
}> = ({ label, field, value, patch, options }) => (
  <label className={styles.field}>
    <span>{label}</span>
    <select aria-label={label} value={String(value ?? '')} onChange={(e) => patch(field, e.target.value || null)}>
      <option value="">Par défaut</option>
      {options.map(([v, text]) => (
        <option key={v} value={v}>
          {text}
        </option>
      ))}
    </select>
  </label>
);

/** Enregistre un nouveau raccourci : on maintient les touches voulues, puis on en relâche une. Échap annule. */
const ShortcutSetting: React.FC<{ shortcut: string[] }> = ({ shortcut }) => {
  const [recording, setRecording] = useState(false);
  useEffect(() => {
    if (!recording) return;
    let keys = new Set<string>();
    const stop = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    const onDown = (event: KeyboardEvent) => {
      stop(event);
      if (event.key === 'Escape') return setRecording(false);
      keys = holdKey(keys, event);
    };
    const onUp = (event: KeyboardEvent) => {
      stop(event);
      if (!keys.size) return;
      saveDragShortcut([...keys]);
      setRecording(false);
    };
    // En capture sur `window` : Échap ne doit pas fermer la boîte pendant l'enregistrement.
    window.addEventListener('keydown', onDown, true);
    window.addEventListener('keyup', onUp, true);
    return () => {
      window.removeEventListener('keydown', onDown, true);
      window.removeEventListener('keyup', onUp, true);
    };
  }, [recording]);
  return (
    <details>
      <summary>Raccourci de déplacement</summary>
      <p>
        Maintenez <strong>{shortcutLabel(shortcut)}</strong> puis glissez un niveau, une région ou une option.
      </p>
      <div className={styles.row}>
        <button type="button" aria-pressed={recording} onClick={() => setRecording((r) => !r)}>
          {recording ? 'Appuyez sur les touches…' : 'Modifier'}
        </button>
        <button type="button" onClick={() => saveDragShortcut(null)}>
          Rétablir le raccourci d’origine
        </button>
      </div>
    </details>
  );
};

const sizeHint = 'auto, fit-content, 12rem, 40%…';

export const Toolbox: React.FC<ToolboxProps> = (props) => {
  const { selection, tree, doc, labelOf, run, select, close } = props;
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: selection.x, top: selection.y, maxHeight: 480 });
  const [newLevel, setNewLevel] = useState('');
  const [json, setJson] = useState<string | null>(null);
  const [jsonError, setJsonError] = useState(false);

  useLayoutEffect(() => {
    const width = ref.current?.offsetWidth || 320;
    const top = Math.max(8, Math.min(selection.y, window.innerHeight - 320));
    setPosition({
      left: Math.max(8, Math.min(selection.x, window.innerWidth - width - 8)),
      top,
      maxHeight: window.innerHeight - top - 8,
    });
  }, [selection.x, selection.y]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    const onDown = (e: MouseEvent) => {
      // En mode édition la boîte reste ouverte pendant qu'on glisse-dépose.
      if (!props.editing && !ref.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    ref.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [close, props.editing]);

  const { kind, id } = selection;
  // Une région implicite pas encore matérialisée ou un nœud disparu : on retombe sur le premier niveau.
  const path = findNode(tree, kind, id) ?? (tree[0] ? [tree[0]] : null);
  if (!path) return null;
  const node = path[path.length - 1];
  const parent = path[path.length - 2];
  const s = node.settings;
  const patch: Patch = (key, value) =>
    run({ type: 'update', kind: node.kind, id: node.id, patch: { [key]: value } }, `${node.id}:${key}`);
  const nameOf = (n: TreeNode) =>
    n.settings.name || (n.kind === 'item' ? labelOf(n.id) : n.kind === 'level' ? n.id : 'Région');
  const refOf = (n: TreeNode) => (n.kind === 'level' ? levelRef(n.id) : n.id);
  const siblings = parent?.children ?? [];
  const index = siblings.findIndex((c) => c.kind === node.kind && c.id === node.id);
  const levelIds = tree.map((l) => l.id);
  const levelIndex = levelIds.indexOf(node.id);
  // Destinations possibles : tout conteneur, sauf la région déplacée et ses descendants.
  const inside = new Set(flatten([node]).map(({ node: n }) => n));
  const containers = flatten(tree).filter(({ node: n }) => n.kind !== 'item' && !inside.has(n));
  const isContainer = node.kind !== 'item';
  const moveBy = (delta: number) => {
    if (node.kind === 'level') {
      const order = [...levelIds];
      order.splice(levelIndex, 1);
      order.splice(levelIndex + delta, 0, node.id);
      run({ type: 'reorderLevels', order });
    } else if (parent) run({ type: 'move', kind: node.kind, id: node.id, parent: refOf(parent), index: index + delta });
  };
  const hiddenNodes: Array<{ kind: Kind; id: string; name: string }> = [
    ...flatten(tree)
      .filter(({ node: n }) => n.settings.hidden)
      .map(({ node: n }) => ({ kind: n.kind, id: n.id, name: nameOf(n) })),
    // Un niveau masqué n'est plus dans l'arbre affiché : on le retrouve dans la composition.
    ...Object.entries(doc.levels)
      .filter(([levelId, l]) => l.hidden && !levelIds.includes(levelId))
      .map(([levelId, l]) => ({ kind: 'level' as const, id: levelId, name: l.name || levelId })),
  ];

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-label="Boîte à outils de la barre"
      tabIndex={-1}
      className={styles.panel}
      style={position}
    >
      <div className={styles.header}>
        <div className={styles.row}>
          {path.map((n) => (
            <button
              key={`${n.kind}:${n.id}`}
              type="button"
              aria-pressed={n === node}
              onClick={() => select(n.kind, n.id)}
            >
              {nameOf(n)}
            </button>
          ))}
          <button type="button" aria-label="Fermer" onClick={close}>
            ✕
          </button>
        </div>

        <div className={styles.row}>
          <button
            type="button"
            disabled={node.kind === 'level' ? levelIndex < 1 : index < 1}
            onClick={() => moveBy(-1)}
          >
            {node.kind === 'level' ? 'Monter' : 'Avancer'}
          </button>
          <button
            type="button"
            disabled={node.kind === 'level' ? levelIndex >= levelIds.length - 1 : index >= siblings.length - 1}
            onClick={() => moveBy(1)}
          >
            {node.kind === 'level' ? 'Descendre' : 'Reculer'}
          </button>
          {isContainer && (
            <button type="button" onClick={() => run({ type: 'createRegion', parent: refOf(node) })}>
              Ajouter une région
            </button>
          )}
          {node.kind !== 'level' && (
            <button
              type="button"
              onClick={() => run({ type: 'wrap', kind: node.kind as 'region' | 'item', id: node.id })}
            >
              Encapsuler
            </button>
          )}
          {node.kind === 'region' && (
            <>
              <button type="button" onClick={() => run({ type: 'duplicateRegion', id: node.id })}>
                Dupliquer
              </button>
              <button type="button" onClick={() => run({ type: 'removeRegion', id: node.id })}>
                Retirer la région
              </button>
            </>
          )}
          <button
            type="button"
            aria-pressed={Boolean(s.hidden)}
            disabled={node.kind === 'level' && levelIndex === 0}
            onClick={() => patch('hidden', !s.hidden)}
          >
            {s.hidden ? 'Afficher' : 'Masquer'}
          </button>
          <button type="button" onClick={() => run({ type: 'reset', kind: node.kind, id: node.id })}>
            Réinitialiser
          </button>
        </div>
      </div>

      {node.kind !== 'level' && parent && (
        <label className={styles.field}>
          <span>Déplacer vers</span>
          <select
            aria-label="Déplacer vers"
            value={refOf(parent)}
            onChange={(e) =>
              run({ type: 'move', kind: node.kind as 'region' | 'item', id: node.id, parent: e.target.value })
            }
          >
            {containers.map(({ node: n, depth }) => (
              <option key={refOf(n)} value={refOf(n)}>
                {'\u00a0\u00a0'.repeat(depth) + nameOf(n)}
              </option>
            ))}
          </select>
        </label>
      )}

      {props.picked.length > 0 && (
        <div className={styles.row}>
          <button
            type="button"
            onClick={() => {
              run({
                type: 'gather',
                nodes: props.picked.map((key) => {
                  const i = key.indexOf(':');
                  return { kind: key.slice(0, i) as 'region' | 'item', id: key.slice(i + 1) };
                }),
              });
              props.clearPicked();
            }}
          >
            Réunir dans une région ({props.picked.length})
          </button>
          <button type="button" onClick={props.clearPicked}>
            Désélectionner
          </button>
        </div>
      )}

      <div key={`${node.kind}:${node.id}`}>
        {isContainer && (
          <details open>
            <summary>Disposition</summary>
            <label className={styles.field}>
              <span>Modèle</span>
              <select
                aria-label="Modèle"
                value=""
                onChange={(e) =>
                  run({
                    type: 'applyTemplate',
                    template: e.target.value,
                    ...(node.kind === 'level' ? { level: node.id } : { region: node.id }),
                  })
                }
              >
                <option value="" disabled>
                  Appliquer…
                </option>
                {TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <Text label="Nom" field="name" value={s.name} patch={patch} />
            <Choice
              label="Type"
              field="display"
              value={s.display}
              patch={patch}
              options={[
                ['flex', 'Flexible'],
                ['grid', 'Grille'],
              ]}
            />
            <Text label="Colonnes (grille)" field="columns" value={s.columns} patch={patch} hint="repeat(3, 1fr)" />
            <Choice
              label="Sens"
              field="direction"
              value={s.direction}
              patch={patch}
              options={[
                ['row', 'Ligne'],
                ['column', 'Colonne'],
                ['row-reverse', 'Ligne inversée'],
                ['column-reverse', 'Colonne inversée'],
              ]}
            />
            <Choice
              label="Répartition"
              field="justify"
              value={s.justify}
              patch={patch}
              options={[
                ['flex-start', 'Début'],
                ['center', 'Centre'],
                ['flex-end', 'Fin'],
                ['space-between', 'Espace entre'],
                ['space-around', 'Espace autour'],
                ['space-evenly', 'Espace égal'],
              ]}
            />
            <Choice
              label="Alignement"
              field="align"
              value={s.align}
              patch={patch}
              options={[
                ['stretch', 'Étiré'],
                ['flex-start', 'Début'],
                ['center', 'Centre'],
                ['flex-end', 'Fin'],
                ['baseline', 'Ligne de base'],
              ]}
            />
            <Choice
              label="Retour à la ligne"
              field="wrap"
              value={s.wrap}
              patch={patch}
              options={[
                ['nowrap', 'Non'],
                ['wrap', 'Oui'],
                ['wrap-reverse', 'Inversé'],
              ]}
            />
            <Text label="Espacement" field="gap" value={s.gap} patch={patch} hint="0.5rem" />
            {node.kind === 'region' && (
              <button
                type="button"
                aria-pressed={doc.levels[node.level]?.defaultRegion === node.id}
                onClick={() =>
                  run({ type: 'update', kind: 'level', id: node.level, patch: { defaultRegion: node.id } })
                }
              >
                Région par défaut du niveau
              </button>
            )}
          </details>
        )}

        <details open={!isContainer}>
          <summary>Taille et espacement</summary>
          {(
            [
              ['width', 'Largeur'],
              ['height', 'Hauteur'],
              ['minWidth', 'Largeur min.'],
              ['maxWidth', 'Largeur max.'],
              ['minHeight', 'Hauteur min.'],
              ['maxHeight', 'Hauteur max.'],
              ['basis', 'Base'],
            ] as const
          ).map(([field, label]) => (
            <Text
              key={field}
              label={label}
              field={field}
              value={s[field]}
              patch={patch}
              hint={sizeHint}
              list="tb-sizes"
            />
          ))}
          <datalist id="tb-sizes">
            {['auto', 'fit-content', 'min-content', 'max-content', '100%', '50%', '33.333%'].map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
          <Text label="Remplir (grow)" field="grow" value={s.grow} patch={patch} hint="0 à 100" />
          <Text label="Rétrécir (shrink)" field="shrink" value={s.shrink} patch={patch} hint="0 à 100" />
          <Choice
            label="Se placer"
            field="alignSelf"
            value={s.alignSelf}
            patch={patch}
            options={[
              ['auto', 'Auto'],
              ['stretch', 'Étiré'],
              ['flex-start', 'Début'],
              ['center', 'Centre'],
              ['flex-end', 'Fin'],
            ]}
          />
          <Text label="Marge interne" field="padding" value={s.padding} patch={patch} hint="0.25rem 0.5rem" />
          <Text label="Marge externe" field="margin" value={s.margin} patch={patch} hint="0 auto" />
        </details>

        <details>
          <summary>Apparence</summary>
          <Text label="Fond" field="background" value={s.background} patch={patch} hint="#0f172a, linear-gradient(…)" />
          <Text label="Texte" field="color" value={s.color} patch={patch} hint="#fff" />
          <Text label="Bordure" field="border" value={s.border} patch={patch} hint="1px solid #ccc" />
          <Text label="Arrondi" field="radius" value={s.radius} patch={patch} hint="8px" />
          <Choice
            label="Ombre"
            field="shadow"
            value={s.shadow}
            patch={patch}
            options={[
              ['none', 'Aucune'],
              ['sm', 'Légère'],
              ['md', 'Moyenne'],
              ['lg', 'Forte'],
            ]}
          />
          <Text label="Opacité" field="opacity" value={s.opacity} patch={patch} hint="0 à 1" />
          <Choice
            label="Séparateur"
            field="separator"
            value={s.separator}
            patch={patch}
            options={[
              ['none', 'Aucun'],
              ['before', 'Avant'],
              ['after', 'Après'],
              ['both', 'Les deux'],
            ]}
          />
          <Choice
            label="Débordement"
            field="overflow"
            value={s.overflow}
            patch={patch}
            options={[
              ['visible', 'Visible'],
              ['hidden', 'Coupé'],
              ['auto', 'Défilement auto'],
              ['scroll', 'Défilement'],
            ]}
          />
        </details>

        <details>
          <summary>Visibilité</summary>
          <div className={styles.row}>
            <span>Masquer sur</span>
            {DEVICES.map((device) => {
              const on = s.hideOn?.includes(device) ?? false;
              return (
                <button
                  key={device}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    patch('hideOn', on ? s.hideOn!.filter((d) => d !== device) : [...(s.hideOn ?? []), device])
                  }
                >
                  {DEVICE_LABELS[device]}
                </button>
              );
            })}
          </div>
          {node.kind === 'region' && (
            <>
              <Choice
                label="Replier en menu"
                field="collapse"
                value={s.collapse}
                patch={patch}
                options={[
                  ['never', 'Jamais'],
                  ['mobile', 'Sur mobile'],
                  ['always', 'Toujours'],
                ]}
              />
              <button
                type="button"
                aria-pressed={Boolean(s.showLabel)}
                onClick={() => patch('showLabel', !s.showLabel)}
              >
                Afficher le nom
              </button>
            </>
          )}
        </details>
      </div>

      <details>
        <summary>Calques</summary>
        {flatten(tree).map(({ node: n, depth }) => (
          <div key={`${n.kind}:${n.id}`} className={styles.row} style={{ paddingInlineStart: `${depth * 0.75}rem` }}>
            {n.kind !== 'level' && (
              <input
                type="checkbox"
                aria-label={`Sélectionner ${nameOf(n)}`}
                checked={props.picked.includes(`${n.kind}:${n.id}`)}
                onChange={() => props.pick(`${n.kind}:${n.id}`)}
              />
            )}
            <button
              type="button"
              aria-pressed={n === node}
              className={n.settings.hidden ? styles.ghost : undefined}
              onClick={() => select(n.kind, n.id)}
            >
              {nameOf(n)}
            </button>
          </div>
        ))}
      </details>

      {hiddenNodes.length > 0 && (
        <details open>
          <summary>Éléments masqués ({hiddenNodes.length})</summary>
          {hiddenNodes.map((n) => (
            <button
              key={`${n.kind}:${n.id}`}
              type="button"
              onClick={() => run({ type: 'update', kind: n.kind, id: n.id, patch: { hidden: false } })}
            >
              Afficher {n.name}
            </button>
          ))}
        </details>
      )}

      <details>
        <summary>Niveaux</summary>
        <div className={styles.row}>
          <input
            aria-label="Nom du nouveau niveau"
            placeholder="nom-du-niveau"
            value={newLevel}
            onChange={(e) => setNewLevel(e.target.value)}
          />
          <button type="button" disabled={!newLevel} onClick={() => run({ type: 'createLevel', id: newLevel })}>
            Créer le niveau
          </button>
          {doc.levels[node.level]?.custom && (
            <button type="button" onClick={() => run({ type: 'removeLevel', id: node.level })}>
              Supprimer ce niveau
            </button>
          )}
        </div>
      </details>

      <ShortcutSetting shortcut={props.shortcut} />

      <details>
        <summary>Importer ou exporter</summary>
        <div className={styles.row}>
          <button type="button" onClick={() => setJson(props.exportJson())}>
            Exporter
          </button>
          <button
            type="button"
            disabled={!json}
            onClick={() => {
              try {
                run({ type: 'import', composition: JSON.parse(json!) });
                setJsonError(false);
              } catch {
                setJsonError(true);
              }
            }}
          >
            Importer
          </button>
        </div>
        <textarea
          aria-label="Composition JSON"
          rows={5}
          style={{ width: '100%' }}
          value={json ?? ''}
          onChange={(e) => setJson(e.target.value)}
        />
        {jsonError && <div className={styles.error}>Ce texte n’est pas un JSON valide.</div>}
      </details>

      <div className={styles.footer}>
        {props.error && (
          <div role="alert" className={styles.error}>
            {ERRORS[props.error] ?? 'Changement refusé.'}
          </div>
        )}

        <div className={styles.row}>
          <button type="button" aria-pressed={props.editing} onClick={() => props.setEditing(!props.editing)}>
            Mode édition
          </button>
          <button type="button" disabled={!props.canUndo} onClick={props.undo}>
            Annuler
          </button>
          <button type="button" disabled={!props.canRedo} onClick={props.redo}>
            Rétablir
          </button>
          <button type="button" onClick={() => run({ type: 'reset' })}>
            Tout réinitialiser
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

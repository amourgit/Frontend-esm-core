/**
 * Socle commun des scripts `clean:*` : recherche des répertoires cibles,
 * sélection interactive (--select) et suppression.
 *
 *   --dry-run   liste les cibles sans rien supprimer
 *   --select    mode interactif : navigation aux flèches, Espace pour cocher,
 *               a = tout, n = rien, Entrée pour valider, Échap/q pour annuler
 */
import { promises as fs } from 'node:fs';
import { join, relative, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import readline from 'node:readline';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const C = {
  reset: '\x1b[0m',
  dim: '\x1b[2m',
  bold: '\x1b[1m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
};

/** Parcourt ROOT et collecte les répertoires dont le nom est dans `names` (sans descendre dedans). */
export async function findTargets(names, skip = new Set()) {
  const found = [];
  async function walk(dir) {
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (!e.isDirectory()) continue;
      const p = join(dir, e.name);
      if (names.has(e.name)) {
        found.push(p);
        continue;
      }
      if (skip.has(e.name)) continue;
      await walk(p);
    }
  }
  await walk(ROOT);
  return found.sort();
}

/** Sélecteur multiple clavier générique sur une liste de libellés. Résout les indices cochés (vide si annulé). */
export function selectIndexes(labels) {
  return new Promise((done, fail) => {
    if (!process.stdin.isTTY || !process.stdout.isTTY) {
      fail(new Error('--select nécessite un terminal interactif (TTY)'));
      return;
    }
    const state = { cursor: 0, picked: new Set() }; // tout désélectionné par défaut : on coche uniquement ce qu'on veut traiter
    let rendered = 0; // nombre de lignes du cadre précédent (pour remonter le curseur)
    // Largeur utile : une ligne qui déborde à l'écran produirait un retour à la ligne
    // non compté et casserait le réaffichage en place. On tronque donc chaque ligne
    // (largeur relue à chaque frame : le terminal peut être redimensionné).
    const clip = (s, max) => {
      let out = '';
      let vis = 0;
      let i = 0;
      while (i < s.length && vis < max) {
        if (s[i] === '\x1b') {
          const m = /^\x1b\[[0-9;]*m/.exec(s.slice(i));
          if (m) {
            out += m[0];
            i += m[0].length;
            continue;
          }
        }
        out += s[i];
        vis++;
        i++;
      }
      return vis >= max ? `${out}…${C.reset}` : out;
    };

    const render = () => {
      const W = Math.max(40, (process.stdout.columns || 80) - 1);
      const rows = Math.max(10, process.stdout.rows || 24);
      const n = state.picked.size;

      // Fenêtre visible : la liste peut dépasser la hauteur du terminal ; on n'affiche
      // que les items autour du curseur (le scroll suit donc toujours la cible).
      const chrome = 8; // 2 lignes d'aide + séparateur + jusqu'à 2 indicateurs + marge + pied + 1 ligne de sécurité
      const viewSize = Math.min(labels.length, Math.max(4, rows - chrome));
      const maxStart = Math.max(0, labels.length - viewSize);
      const start = Math.min(Math.max(0, state.cursor - Math.floor(viewSize / 2)), maxStart);
      const end = Math.min(labels.length, start + viewSize);

      const lines = [
        clip(`${C.bold}${C.cyan}Sélection${C.reset} — ${C.dim}↑/↓ naviguer · espace cocher/décocher${C.reset}`, W),
        clip(`${C.dim}a tout · n rien · entrée valider · échap annuler · pgup/pgdn${C.reset}`, W),
        clip(`${C.dim}${'─'.repeat(Math.min(72, W))}${C.reset}`, W),
      ];
      if (start > 0) lines.push(clip(`${C.dim}  ⋮ ${start} au-dessus${C.reset}`, W));
      for (let i = start; i < end; i++) {
        const label = labels[i];
        const cur = i === state.cursor;
        const mark = state.picked.has(i) ? `${C.green}■${C.reset}` : `${C.dim}□${C.reset}`;
        const prefix = `${cur ? `${C.cyan}❯${C.reset} ` : '  '}${mark} `;
        const text = cur ? `${C.bold}${label}${C.reset}` : label;
        lines.push(clip(prefix + text, W));
      }
      if (end < labels.length) lines.push(clip(`${C.dim}  ⋮ ${labels.length - end} en dessous${C.reset}`, W));
      lines.push('');
      lines.push(
        clip(
          `${C.green}${n} sélectionné(s)${C.reset} ${C.dim}/ ${labels.length} trouvé(s) · curseur ${state.cursor + 1}/${labels.length}${C.reset}`,
          W,
        ),
      );

      // La frame peut rétrécir (indicateurs de scroll) : on complète avec des lignes
      // vides pour effacer les restes de la frame précédente.
      while (lines.length < rendered) lines.push('');

      // Réécriture en place : on remonte du nombre de lignes déjà affichées puis on
      // réécrit chaque ligne après avoir effacé jusqu'en fin de ligne (\x1b[K).
      // \r\n obligatoire : le raw mode coupe ONLCR, un '\n' seul ne revient pas en col 0.
      // Jamais de clear-screen : le scrollback n'est pas pollué.
      const up = rendered > 0 ? `\x1b[${rendered}A` : '';
      const body = lines.map((l) => `\x1b[K${l}`).join('\r\n');
      process.stdout.write(`${up}${body}\r\n`);
      rendered = lines.length;
    };

    const cleanup = () => {
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write('\x1b[?25h'); // curseur visible
    };

    process.stdout.write('\x1b[?25l'); // curseur caché
    readline.emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    render();

    const onKey = (_str, key = {}) => {
      const k = key.name || '';
      if (k === 'up' || k === 'k') state.cursor = (state.cursor - 1 + labels.length) % labels.length;
      else if (k === 'down' || k === 'j') state.cursor = (state.cursor + 1) % labels.length;
      else if (k === 'pageup') state.cursor = Math.max(0, state.cursor - 10);
      else if (k === 'pagedown') state.cursor = Math.min(labels.length - 1, state.cursor + 10);
      else if (k === ' ' || k === 'space' || _str === ' ') {
        state.picked.has(state.cursor) ? state.picked.delete(state.cursor) : state.picked.add(state.cursor);
      } else if (k === 'a') state.picked = new Set(labels.map((_, i) => i));
      else if (k === 'n') state.picked = new Set();
      else if (k === 'return' || k === 'enter') {
        cleanup();
        done([...state.picked].sort((a, b) => a - b));
        return;
      } else if (k === 'escape' || k === 'q' || (key.ctrl && k === 'c')) {
        cleanup();
        done([]);
        return;
      } else return;
      render();
    };

    process.stdin.on('keypress', onKey);
  });
}

/** Sélecteur multiple sur des chemins absolus : résout les chemins cochés. */
async function interactiveSelect(items) {
  const labels = items.map((p) => relative(ROOT, p));
  const idx = await selectIndexes(labels);
  const set = new Set(idx);
  return items.filter((_, i) => set.has(i));
}

/**
 * Point d'entrée commun. `names` : noms de répertoires cibles ; `label` : libellé affiché ;
 * `skip` : répertoires jamais descendus.
 */
export async function clean({ names, label, skip = new Set() }) {
  const args = process.argv.slice(2);
  const dry = args.includes('--dry-run');
  const select = args.includes('--select') || args.includes('-s');

  const items = await findTargets(names, skip);
  if (items.length === 0) {
    console.log(`${C.dim}Aucun ${label} trouvé.${C.reset}`);
    return;
  }

  let targets = items;
  if (select) {
    targets = await interactiveSelect(items);
    if (targets.length === 0) {
      console.log(`${C.yellow}Aucune sélection : rien supprimé.${C.reset}`);
      return;
    }
  }

  if (dry) {
    for (const p of targets) console.log(relative(ROOT, p));
    console.log(`${C.dim}--dry-run : ${targets.length} ${label} trouvé(s)${C.reset}`);
    return;
  }

  for (const p of targets) {
    await fs.rm(p, { recursive: true, force: true });
    console.log(`${C.green}✓${C.reset} ${relative(ROOT, p)}`);
  }
  console.log(`${C.bold}${targets.length}${C.reset} ${label} supprimé(s)`);
}

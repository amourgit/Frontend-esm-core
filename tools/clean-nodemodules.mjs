#!/usr/bin/env node
/**
 * Supprime TOUS les répertoires `node_modules/` du projet (racine + workspaces).
 *
 *   node tools/clean-nodemodules.mjs              suppression des node_modules/
 *   node tools/clean-nodemodules.mjs --select     choix interactif des node_modules/ à supprimer
 *   node tools/clean-nodemodules.mjs --dry-run    liste sans rien supprimer
 *
 * Après coup : `yarn install` pour réinstaller.
 */
import { clean } from './clean-lib.mjs';

await clean({ names: new Set(['node_modules']), label: 'node_modules/', skip: new Set(['.git', '.turbo', 'dist']) });

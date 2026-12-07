#!/usr/bin/env node
/**
 * Supprime TOUS les répertoires `dist/` du projet (packages, apps, outils).
 *
 *   node tools/clean-dist.mjs              suppression des dist/
 *   node tools/clean-dist.mjs --select     choix interactif des dist/ à supprimer
 *   node tools/clean-dist.mjs --dry-run    liste sans rien supprimer
 */
import { clean } from './clean-lib.mjs';

await clean({ names: new Set(['dist']), label: 'dist/', skip: new Set(['node_modules', '.git', '.turbo']) });

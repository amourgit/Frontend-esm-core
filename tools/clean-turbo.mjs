#!/usr/bin/env node
/**
 * Supprime TOUS les répertoires `.turbo/` du projet (cache turbo racine + workspaces).
 *
 *   node tools/clean-turbo.mjs              suppression des .turbo/
 *   node tools/clean-turbo.mjs --select     choix interactif des .turbo/ à supprimer
 *   node tools/clean-turbo.mjs --dry-run    liste sans rien supprimer
 */
import { clean } from './clean-lib.mjs';

await clean({ names: new Set(['.turbo']), label: '.turbo/', skip: new Set(['node_modules', '.git', 'dist']) });

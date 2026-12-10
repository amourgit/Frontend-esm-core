import { ensureGlassStyles } from './glass';

// =============================================================================
//  GlassField — point d'entrée « champs verre dépoli » (@egen-civitas/ui-kit,
//  registry new-york-v4)
//
//  Toute la feuille de style glass vit désormais dans ./glass.ts (partagée
//  avec button.tsx et tabs.tsx). Ce module ne fait que garantir
//  l'injection : les composants champs (input, textarea, native-select,
//  select, radio-group, switch, slider) importent ensureGlassFieldStyles()
//  depuis ici — alias conservé pour ne pas toucher leurs imports.
//
//  Structure : wrap > surface (.egen-glass-input) > field (.egen-glass-input-field).
//  Classes préfixées `egen-glass-input*` pour ne pas percuter un `.glass-input*`
//  local à une application.
// =============================================================================

export function ensureGlassFieldStyles() {
  ensureGlassStyles();
}
ensureGlassFieldStyles();

# Référence thème — rôles des couleurs (alignée sur le studio Tweakcn)

Source : `components/ui/*` et `components/examples/*` du fork Tweakcn (onglets Cards, Dashboard, Application, Marketing, Mail, Tasks, Music, Typography). Règle : **une surface = un token, un texte = son token « -foreground »**. Aucune couleur hors thème, aucun dégradé, aucun flou de verre.

## Base
| Élément | Classes |
|---|---|
| Page / corps | `bg-background text-foreground` |
| Toute bordure | `border-border` (champs : `border-input`) |
| Focus (tous contrôles) | `focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50` |
| Texte secondaire / aide / icônes discrètes | `text-muted-foreground` |
| Invalide | `border-destructive ring-destructive/20` (sombre : `/40`) |

## Surfaces
| Composant | Classes |
|---|---|
| Card | `bg-card text-card-foreground border rounded-xl shadow-sm` |
| Popover, menu, select, command, hover-card | `bg-popover text-popover-foreground border shadow-md` |
| Dialog / Sheet (contenu) | `bg-background border shadow-lg` ; voile : `--overlay` (Tweakcn : `bg-black/50`) |
| Alert | `bg-card text-card-foreground` ; destructive : `text-destructive` |
| Sidebar | `bg-sidebar text-sidebar-foreground` ; bordure `sidebar-border` ; focus `sidebar-ring` |
| Tooltip | `bg-foreground text-background` |
| Zone « creuse » / section | `bg-muted` |

## Contrôles
| Composant | Classes |
|---|---|
| Button default | `bg-primary text-primary-foreground hover:bg-primary/90` |
| Button secondary | `bg-secondary text-secondary-foreground hover:bg-secondary/80` |
| Button destructive | `bg-destructive text-destructive-foreground hover:bg-destructive/90` |
| Button outline | `border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground` (sombre : `border-input bg-input/30 hover:bg-input/50`) |
| Button ghost | `hover:bg-accent hover:text-accent-foreground` |
| Button link | `text-primary hover:underline` |
| Badge | default `bg-primary text-primary-foreground` · secondary `bg-secondary text-secondary-foreground` · outline `border-border text-foreground` |
| Input / Textarea / Select | `border-input bg-transparent placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground` (sombre : `bg-input/30`) |
| Tabs (liste / actif) | liste `bg-muted text-muted-foreground` · actif `bg-background text-foreground shadow-xs` |
| Switch | coché `bg-primary` · non coché `bg-input` · pouce `bg-background` |
| Checkbox / Radio | coché `bg-primary border-primary text-primary-foreground` |
| Slider | piste `bg-muted` · plage `bg-primary` · pouce `border-primary` |
| Progress | piste `bg-primary/20` · barre `bg-primary` |
| Toggle actif | `bg-accent text-accent-foreground` |

## Listes, tableaux, menus
| Élément | Classes |
|---|---|
| Item de menu / liste (survol, focus, sélection) | `hover|focus:bg-accent hover|focus:text-accent-foreground` |
| Item destructif | `text-destructive focus:bg-destructive/10` |
| Séparateur | `bg-border` |
| Libellé de groupe | `text-muted-foreground` |
| Table : survol / sélection / pied | `hover:bg-muted/50` · `bg-muted` · `bg-muted/50` |
| Sidebar : item survol / actif | `bg-sidebar-accent text-sidebar-accent-foreground` |
| Avatar (repli) | `bg-muted text-muted-foreground` ; liseré `ring-2 ring-background` |
| Skeleton | `bg-accent` |

## Teintes autorisées (seuls alphas utilisés par Tweakcn)
`hover:bg-primary/90` · `hover:bg-secondary/80` · `bg-accent/50|80` · `bg-muted/50|60` · `bg-primary/5|10|20` · `ring-ring/50` · `ring-destructive/20|40` · `bg-input/30|50` (sombre) · `text-sidebar-foreground/70`.
Statut positif : `text-chart-2 bg-chart-2/10 border-chart-2/25` ; négatif : `text-destructive` ; élément mis en avant / sélectionné : `border-primary`, `ring-primary`, `bg-primary/5`.

## Interdits (corrigés par codemod)
- `bg|border|text-foreground/NN` → `bg-muted|accent`, `border-border`, `text-muted-foreground`
- échelles `primary-300`, `success-400`, `neutral-*` → token direct
- `backdrop-blur-*`, `backdrop-filter` (sauf flou progressif d'illustration)
- dégradés décoratifs, `white`/`black`/hex/rgb en dur, `opacity-*` pour atténuer un texte
- `color-mix(...)` avec `--shadow-color` / `--surface-inverse-foreground` pour fabriquer des surfaces

## Tokens EGEN hors contrat Tweakcn
`success`, `warning`, `info` (+ `-foreground`), `overlay`, `shadow-*` : fournis par le thème, utilisés directement (`text-success-500`, `bg-warning-500/10`, `border-info-500/25`), jamais en échelle.

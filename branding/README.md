# Branding — source unique des logos (EGEN, produit · CIVITAS, éditeur)

Ce dossier est **l'unique endroit** où vivent les logos du projet. Le framework
(`Frontend-esm-framework`) est générique et neutre : il ne contient aucun logo
ni aucune identité visuelle, il les reçoit d'ici.

## Deux marques : qui est qui

- **EGEN** est le **produit** (la plateforme). Son logo est celui des écrans de l'application
  (topbar, page de connexion).
- **CIVITAS** est l'**entreprise qui l'a créé**. Son logo est celui des mentions d'éditeur
  (pied de page de la connexion, avec le lien vers <https://civitas-africa.vercel.app/>).

Ne pas les confondre : un crédit « créé par » montre CIVITAS, jamais EGEN.

## Les variantes EGEN

| Variante | Fichier | Usage |
| --- | --- | --- |
| **Logo seul** (mascotte) | `egen-logo-icon.png` (256 × 256) | favicon, icône PWA, avatar, emplacements carrés ou très petits |
| **Logo + « EGEN »** | `egen-logo-full.png` (640 × 260) | topbar, page de connexion, en-têtes |

Les deux sont en PNG RGBA (fond transparent) et lisibles sur fond clair comme sombre.
**Ne pas leur appliquer de filtre CSS** (`brightness(0) invert(1)` etc.) : ce sont des
logos en couleurs.

## Le logo CIVITAS

| Fichier | Usage |
| --- | --- |
| `civitas-logo-full.png` (392 × 422) | logo complet (tête + « CIVITAS » + signature), tel que fourni : pied de page de la connexion, mentions d'éditeur |

C'est le logo fourni, sans retouche : seules les marges transparentes sont rognées pour qu'il remplisse
l'espace qu'on lui donne. Le master ne fait que 500 px : le dérivé garde cette résolution (aucun
agrandissement). Le logo est argenté/blanc : il se lit mieux sur fond sombre que sur fond clair.

## Arborescence

```
branding/
├── source/                       Originaux (masters) — NE JAMAIS importer dans une app
│   ├── egen-logo-icon-master.png     500 × 500
│   ├── egen-logo-full-master.png     1983 × 793
│   └── civitas-logo-full-master.png  500 × 500
├── egen-logo-icon.png            Version web du logo seul   (dérivée du master)
├── egen-logo-full.png            Version web du logo complet (dérivée du master)
├── civitas-logo-full.png         CIVITAS, logo complet    (dérivé du master)
├── generate-derivatives.py       Régénère les 5 dérivés depuis les masters
└── shell/                        Surcouche fournie à l'app-shell du framework
    ├── favicon.ico                   16/32/48/64 px — LOGO SEUL
    ├── icon-512.png                  icône PWA 512 px — LOGO SEUL
    └── arriere-plan-noel.png         image d'environnement du fond de Noël
                                      (consommée via esm-branding-app/src/noel-backdrop.ts)
```

Les masters sont volumineux (1,2 Mo pour le logo EGEN complet) : ils sont conservés pour
régénérer les dérivés, mais ne doivent pas finir dans un bundle.

## Utiliser un logo dans une app du core

**`esm-branding-app/src/default-logo.ts` est le seul point d'entrée** pour tous les
logos du projet : toute app (et la vitrine ui-kit) qui affiche un logo l'importe
depuis ce module, jamais le PNG directement, et ne jamais en copier un dans une app :

```ts
// Depuis une app : packages/apps/<app>/src/… — chemin relatif vers esm-branding-app
import { logoDefaultFull, logoDefaultIcon, civitasLogoFull } from '../../esm-branding-app/src/default-logo';

<img src={logoDefaultFull} alt="EGEN" className="h-11 w-auto" />
```

Variantes exposées : `logoDefaultFull` (logo + « EGEN » écrit : TopBar, connexion,
en-têtes), `logoDefaultIcon` (mascotte seule : favicon, petites zones, écrans de
chargement), `civitasLogoFull` (crédit éditeur). Chaque consommateur n'importe que
les variantes utilisées (chacune est embarquée dans son bundle).

Consommateurs : `esm-branding-app` (TopBar, écran de chargement), `esm-login-app`
(via son `src/brand.ts`, qui ré-exporte depuis `default-logo`), `esm-footer-app`
(crédit CIVITAS), `esm-ui-kit-app` (vitrine du composant `loading-glass-logo`, qui
reçoit le logo en prop — `@egen/ui-kit` reste neutre et n'importe aucun logo).

## Favicon et icône PWA (app-shell du framework)

L'app-shell ne connaît aucune identité : il livre un favicon et une icône **neutres**
par défaut. Le core les remplace en pointant `EGEN_BRAND_DIR` vers `branding/shell`
(déjà fait dans `.env.development` et `example.env`). Les fichiers de ce dossier
doivent garder exactement ces noms : `favicon.ico` et `icon-512.png`.

> Nécessite `@egen/egen` et `@egen/esm-app-shell` dans une version
> qui supporte `EGEN_BRAND_DIR`. Avec une version plus ancienne, la variable est
> simplement ignorée (aucun effet, aucune erreur).

## Régénérer les dérivés

`python3 branding/generate-derivatives.py` (Pillow + numpy ; les dérivés EGEN sont reproduits à l'identique). Les dérivés se recalculent
depuis les masters : recadrage sur le contenu réel,
suppression du voile alpha résiduel du détourage, redimensionnement (alpha
prémultiplié), puis export. Si un master change, régénérer **les quatre** fichiers
(`egen-logo-icon.png`, `egen-logo-full.png`, `shell/favicon.ico`, `shell/icon-512.png`)
pour qu'ils restent cohérents. Le dérivé CIVITAS (`civitas-logo-full.png`) ne dépend que de
`source/civitas-logo-full-master.png`.

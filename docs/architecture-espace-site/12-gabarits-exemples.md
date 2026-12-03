# 12 — Gabarits d'exemple (jamais des défauts du code)

> Un **gabarit** est un fichier de configuration de structure (`06` §7). Ceux-ci sont des **exemples** à copier et
> adapter. Ils vivent dans le dépôt sous `config/presets/` (phase 8) **hors du code applicatif** et sont exclus des
> tests d'architecture. Les libellés ci-dessous sont **illustratifs** : chaque organisation met les siens.

## 1. `empty` (le seul gabarit intégré au code)

```json
{ "schemaVersion": 1, "meta": { "name": "empty", "description": "Aucune structure ajoutée : seuls l'Espace par défaut et le Site par défaut du système existent." },
  "spaces": [], "defaultSpaceId": "", "sites": { "items": [] } }
```

## 2. `internal-external` (exemple : audiences usuelles)

```json
{
  "schemaVersion": 1,
  "meta": { "name": "internal-external", "description": "Quatre audiences usuelles." },
  "spaces": [
    { "id": "interne",   "name": "Interne",   "subtitle": "Portail réservé aux membres", "order": 10 },
    { "id": "externe",   "name": "Externe",   "subtitle": "Collaboration avec des partenaires", "order": 20 },
    { "id": "public",    "name": "Public",    "subtitle": "Informations ouvertes à tous", "order": 30 },
    { "id": "personnel", "name": "Personnel", "subtitle": "Espace individuel et réglages", "order": 40 }
  ],
  "defaultSpaceId": "interne",
  "sites": { "items": [] }
}
```

> C'est la reprise **neutralisée** des quatre espaces auparavant codés en dur dans le schéma (E2) : ils quittent le
> code et deviennent un exemple à adopter explicitement (`EGEN_CTX_BOOTSTRAP_URL` ou copie dans `egen-config.json`).

## 3. `institution-type` (exemple : découpage fonctionnel d'une institution)

Un découpage possible en huit espaces **fonctionnels**, issu d'une réflexion de conception. À prendre comme **source
d'inspiration** : rien de ceci n'est imposé, ni nommé dans le code.

| `id` (exemple) | Vocation | Contenu typique |
| --- | --- | --- |
| `vie-institutionnelle` | Place publique numérique : s'informer, communiquer, interagir | Actualités, annonces, agenda général, messagerie, communautés, annuaire |
| `travail` | Organiser son travail | Bureau, tâches, projets, dossiers, réunions, calendriers |
| `services-internes` | Solliciter un service de l'organisation | Demandes (congés, attestations, réservations, support), suivi des demandes |
| `ressources` | Connaissances et documents de référence | Bibliothèque, procédures, politiques, guides, base de connaissances |
| `formation` | Apprendre et progresser | Catalogue, parcours, inscriptions, certifications |
| `organisation` | Comprendre la structure | Organigramme, directions, annuaire institutionnel |
| `pilotage` | Décider et mesurer | Tableaux de bord, indicateurs, rapports, suivi des décisions |
| `administration` | Administrer la plateforme | Utilisateurs, espaces, menus, rôles, audit, intégrations |

Trois règles de conception issues de cette réflexion, **applicables à tout gabarit** :

1. **Ne pas confondre le portail avec le système d'information métier** : une application métier (RH, finances…)
   s'y intègre sans que toutes ses fonctions soient absorbées par les espaces généraux.
2. **Une responsabilité fonctionnelle exclusive par espace** : une annonce → vie institutionnelle ; une demande de
   congé → services internes ; la procédure de congé → ressources ; le traitement complet → l'application RH.
3. **Les espaces sont configurables** : activés, désactivés, renommés, réordonnés **sans toucher au framework**.

Le fichier JSON correspondant (`config/presets/institution-type.json`) est créé en phase 8 (étape 8.4) ; l'espace
`administration` y est **lié** à la configuration `administration.spaceId` (`07` §2).

## 4. Exemple de configuration de sites (illustratif)

```json
{ "sites": { "items": [
  { "id": "site-1",   "parentId": "",       "name": "Site 1",   "spaces": ["*"], "order": 1 },
  { "id": "site-1-1", "parentId": "site-1", "name": "Site 1.1", "spaces": ["*"], "order": 1 },
  { "id": "site-2",   "parentId": "",       "name": "Site 2",   "spaces": ["interne"], "order": 2 }
] } }
```

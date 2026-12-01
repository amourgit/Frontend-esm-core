# Phase 11 — Horizon (hors périmètre immédiat, cadré)

> Pistes **non planifiées**, décrites pour qu'on sache où le socle peut aller **sans le refaire**. Chacune doit être
> reprise comme un chantier à part entière avec son propre plan.

| # | Piste | Ce que le socle prévoit déjà | À faire en plus |
| --- | --- | --- | --- |
| H1 | **Persistance serveur et configuration par tenant** | Port `PersistencePort`, adaptateur `http`, option `tenantScoped`, contrat `13` | Backend ; stratégie de migration des structures ; droits d'écriture |
| H2 | **Brouillon puis publication** | Couche `admin` séparée de `persisted` | Modèle de brouillon, aperçu « en tant que », publication atomique, historique de versions |
| H3 | **Montage contextuel** : routes préfixées (`/{espace}/{site}/…`), `activityFn` contextuelle, sections auto-générées par site | Contexte actif en store + URL | Changement de politique de routage du shell ; compat. des liens existants |
| H4 | **Parité des apps externes** : contexte transmis à l'app embarquée | Store neutre public, `meta` traversant la chaîne (4.9) | Extension du protocole d'embed (`docs/integration-apps/17…`) : message « contexte », droits |
| H5 | **Axes supplémentaires** (ex. une 3ᵉ dimension de filtrage) | Moteur à **axes** (`04` §4) | Déclarer un axe (clé `meta`, hiérarchique ou non), l'ajouter à la config, au store, à l'admin |
| H6 | **Sites sans Espaces** (mode `sites`) | Niveaux indépendants dans `levels` | Redéfinir l'appartenance sans audience ; mode `EGEN_CTX_MODE=sites` |
| H7 | **Affectations par rôle ou par groupe** | `assignments` | Condition `when` (rôle/privilège) évaluée côté client — rappel P9 : affichage seulement |
| H8 | **Extraction de l'administration en app dédiée** | Règle de dépendance `admin/` isolé | `scaffold-app.py`, déplacement, déclaration de la même route |
| H9 | **Éditeur générique de paramètres** pour toutes les apps | D20 | Formulaires générés depuis `defineConfigSchema`, droits par app |
| H10 | **Synchronisation hors-ligne des changements d'administration** | Statut de persistance | File d'attente, résolution de conflits |
| H11 | **Analytique d'usage du contexte** | — | Hors périmètre produit tant que non demandé |

Règle : **aucune** de ces pistes ne doit être commencée « en passant » pendant les phases 1 à 10.

# Plan de refonte UX — gestion RH

L'application sert aux gestionnaires RH : **elle est elle-même le back-office**. Le self-service salarié reste à part (« Mon espace », en dernier).
Règle : composer avec `@egen/ui-kit`, sans composant visuel maison. Une étape = vérification complète, suivi, push.

| # | Étape | Composants ui-kit | État |
|---|---|---|---|
| 1 | Supprimer « Backoffice » : Frais, Documents, Relations deviennent trois pages | — | en cours 🔒 |
| 2 | Accueil immersif | `HeroCarousel` | en cours 🔒 |
| 3 | Listes (personnes, emplois, métiers, postes) | `DataTable`, filtres, pagination | à faire |
| 4 | Dossier 360° et fiche poste | `RadialOrbitalTimeline`, onglets | à faire |
| 5 | Organisation et supervision | maître-détail, arbre | à faire |
| 6 | Indicateurs | `chart` | à faire |
| 7 | Formulaires en ligne → dialogues ; découper les grandes pages en sections | `dialog`, `field`, `datepicker` | à faire |
| 8 | Écarts du rapport : avenants et essai, politiques de congé, parcours automatiques, formations, succession, avances, audit, import/export, paramètres | — | à faire |

Hors périmètre : paie et montants de salaire (`instructions.md` §3).

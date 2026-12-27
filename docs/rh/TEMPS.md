# Gestion du temps de travail

Code : `packages/apps/esm-rh-app/src/domain/temps/` (fonctions pures), `features/temps/` (écrans),
`data/ports/time.ts` (contrat), `data/demo/time-*.ts` (démonstration).

## Principe
Le code ne connaît aucun « type d'horaire ». Une organisation compose :

| Brique | Rôle |
| --- | --- |
| Nature de temps | Compte-t-il comme travail ? est-il payé ? où est la personne ? |
| Journée type (`DayTemplate`) | Segments en minutes depuis 00:00 (au-delà de 1440 : lendemain). Fixe, flexible, durée seule, forfait jour. |
| Motif (`WorkPattern`) | Cycle de N jours, volume, ou libre. Sans date. |
| Affectation horaire | Cible, motif, origine, décalage, couche, priorité, validité. |
| Exception | Change une date précise (ajout ou remplacement). |
| Règle | Mesure, seuil, sévérité, source, population. |

Les journées types et les motifs sont versionnés : une version publiée ne change plus.

## Résolution (personne + date)
1. Affectations qui visent l'emploi : personne > affectation de poste > relation de travail > Dimension la plus proche > tout le monde.
2. Par couche, la plus précise puis la priorité la plus haute. Égalité : conflit signalé, rien n'est choisi.
3. Position : `(jours depuis l'origine + décalage) modulo N`.
4. Jour férié chômé selon le motif, puis exceptions.

## Contrôles
Une commande qui crée une infraction bloquante, une infraction dérogeable sans dérogation, ou un conflit est refusée
(simulation sur 56 jours). Le réalisé n'est jamais refusé. Règles : une par mesure et sévérité, la plus protectrice ;
un accord ne remplace une règle légale que si elle porte `overridableByAgreement`.

## Consommateurs
Présence (pointages, y compris de nuit), décompte des congés (`LeaveType.followSchedule`), rapports (absentéisme,
majorations par taux), « Mon espace » et « Mon équipe » (7 jours), paie (compteurs exportés : quantités, pas de montants).

## À valider avant usage réel
- Seuils légaux livrés avec la démonstration (repos quotidien, plafond hebdomadaire) et majorations : juriste.
- Jours fériés : les dates musulmanes sont provisoires.
- Fonction publique : paquet de règles distinct à rédiger.

## Pas encore fait
- Pas de serveur : règles et contrôles exécutés côté navigateur sur des données de démonstration. Un backend devra les refaire.
- Pas d'optimiseur automatique de planning.
- Conditions de population structurées (type de contrat, Dimension), pas de langage d'expressions (CEL).
- Demandes d'échange initiées par le salarié : l'échange est aujourd'hui saisi par le gestionnaire.
- Volumes hebdomadaires ou annuels : enregistrés, sans contrôle d'atteinte.
- Pas de contrôle des droits dans les commandes de démonstration (les écrans les appliquent).
- Rendu navigateur et mobile non testés.

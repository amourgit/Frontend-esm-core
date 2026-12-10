---
'@egen-civitas/esm-embed-app': minor
---

Pont d'événements (`egen:event`) : chaque événement porte désormais `id`, `ts`, `meta.source` (posé depuis le module approuvé, `shell` pour le Core), et transmet `to`, `correlationId` et `v` publiés par les apps embarquées (SDK EGEN, événements étendus). Compatible avec les apps et hôtes plus anciens ; le ciblage `to` est appliqué par l'hôte (`@egen-civitas/esm-embed-host` ≥ 0.8).

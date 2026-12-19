---
'@egen/ui-kit': minor
---

Les composants distribués (`Button`, `Card`, `Alert`, `Badge`, `Input`, `Textarea`, `Progress`, `Skeleton`, `Avatar`, `Table`, `Checkbox`, `Switch`, `Slider`, `Separator`, `Label`, `Accordion`) acceptent `regionId` / `regionSettings` et s'enveloppent alors dans un conteneur de région, par la distribution (`@egen/ui-kit/ui`, `@egen/ui-kit/components/ui/*`) et non dans le code du registre. Réglages de départ (taille `auto`) dans `distribution/component-regions.json`. Sans `regionId`, le composant s'affiche tel quel ; avec `regionId` et sans `RegionsProvider` autour, l'instance monte son propre fournisseur léger (aucune extension) : l'app n'a rien à poser.

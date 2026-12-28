# Mises en page par régions

`ThreeColumnsLayout` (gauche, principale, droite), depuis `@egen/ui-kit/internal` (instance unique fournie par le shell).

## Utiliser

```tsx
<ThreeColumnsLayout id="rh.presence" left={<Filtres />} right={<Statistiques />}>
  <Chronologie />
</ThreeColumnsLayout>
```

| Zone    | Région            | Largeur par défaut              |
| ------- | ----------------- | ------------------------------- |
| `left`  | `<id>.gauche`     | 18rem (15rem de 1024 à 1279 px) |
| `main`  | `<id>.principale` | le reste                        |
| `right` | `<id>.droite`     | 18rem (15rem de 1024 à 1279 px) |

`scroll="page"` (défaut) : la page défile, les côtés restent collés. `scroll="columns"` : hauteur bornée, chaque colonne
défile seule (à réserver à une page dont la mise en page occupe tout l'écran).

`sections={{ left: [{ key, name, content }] }}` découpe une zone en blocs déplaçables et masquables un à un.
`backdrop` pose un décor derrière la page. La rangée des colonnes est la région `<id>.colonnes` (`settings.columns`).

## Surcharger

```tsx
<ThreeColumnsLayout
  id="rh.presence"
  settings={{
    left: { size: { width: '22rem' } },
    right: { responsive: { '0-1023': { visibility: { hidden: true } } } },
  }}
/>
```

Ordre de priorité : réglages de la structure < `settings` < `meta.regions` d'une app < éditeur de dispositions.

## Monter une interface depuis une autre app

Dans son `routes.json` (slot = `regionLayoutSlot(id)`, soit l'id avec des tirets, suivi de `-layout-slot`) :

```json
{
  "name": "mon-widget-presence",
  "slot": "rh-presence-layout-slot",
  "component": "monWidget",
  "meta": { "region": { "parent": "rh.presence.droite", "order": 20 } }
}
```

Le contenu de la page porte l'ordre 10. La prop `state` de la mise en page est transmise à ces extensions.

## Nouvelle structure

Décrire un `RegionStructure` (racine et zones, voir `three-columns.ts`) puis le passer à `RegionLayout`.

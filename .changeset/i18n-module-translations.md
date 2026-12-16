---
'@egen/ui-kit': minor
---

Traduction des libellés déclarés par les apps : nouveaux `useModuleTranslations` (charge l'espace de noms de l'app
déclarante et rafraîchit à la langue / au chargement, même si i18next n'existe pas encore au montage) et
`translateModule` (toujours une chaîne, repli sur le texte déclaré). Les rails, le menu et le panneau de section les
utilisent : leurs titres suivent enfin la langue.

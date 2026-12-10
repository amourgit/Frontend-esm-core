
#!/usr/bin/env bash

set -Eeuo pipefail

# ============================================================
# MIGRATION DES IMPORTS EGEN
# @egen/esm-xxx-app -> @egen/esm-xxx-app
# ============================================================

ROOT="${1:-.}"

if [[ ! -d "$ROOT" ]]; then
    echo "ERREUR : Répertoire introuvable : $ROOT"
    exit 1
fi

ROOT="$(realpath "$ROOT")"

# Extensions des fichiers à traiter
EXTENSIONS=(
    ts tsx js jsx mjs cjs
    json jsonc
    vue svelte
    html css scss less
    md mdx
    yaml yml
    xml
    sh
)

# Répertoires à exclure
EXCLUDED_DIRS=(
    node_modules
    .git
    .yarn
    .next
    .nuxt
    dist
    build
    coverage
    .turbo
    .cache
)

# Fichiers temporaires
TMP_FILE="$(mktemp)"
trap 'rm -f "$TMP_FILE"' EXIT

echo "============================================================"
echo " MIGRATION DES IMPORTS EGEN"
echo "============================================================"
echo "Répertoire : $ROOT"
echo

# Construire les exclusions pour find
FIND_ARGS=("$ROOT")

for dir in "${EXCLUDED_DIRS[@]}"; do
    FIND_ARGS+=(-type d -name "$dir" -prune -o)
done

# Construire le filtre des extensions
EXT_ARGS=()
for ext in "${EXTENSIONS[@]}"; do
    if ((${#EXT_ARGS[@]})); then
        EXT_ARGS+=(-o)
    fi
    EXT_ARGS+=(-name "*.$ext")
done

# Inventaire des fichiers concernés
find "${FIND_ARGS[@]}" -type f \
    \( "${EXT_ARGS[@]}" \) \
    -print0 > "$TMP_FILE"

SCANNED=0
MODIFIED=0
REPLACEMENTS=0

echo "Analyse et correction..."
echo

while IFS= read -r -d '' FILE; do
    ((SCANNED+=1))

    if grep -qE '@egen-civitas/esm-[^[:space:]"'\'']+' "$FILE"; then

        COUNT=$(grep -oE '@egen-civitas/esm-[^[:space:]"'\'']+' "$FILE" | wc -l)

        # Sauvegarde avant modification
        cp -p -- "$FILE" "$FILE.bak"

        # Remplacement exact du préfixe
        sed -i 's|@egen-civitas/esm-|@egen/esm-|g' "$FILE"

        ((MODIFIED+=1))
        ((REPLACEMENTS+=COUNT))

        echo "[CORRIGÉ] $FILE"
        echo "          $COUNT occurrence(s)"
    fi

done < "$TMP_FILE"

echo
echo "============================================================"
echo " RÉSULTAT DE LA MIGRATION"
echo "============================================================"
echo "Fichiers analysés       : $SCANNED"
echo "Fichiers modifiés       : $MODIFIED"
echo "Remplacements estimés   : $REPLACEMENTS"
echo "Sauvegardes créées      : $MODIFIED"
echo

# Vérification finale
echo "Vérification des anciennes références..."

if grep -RInE \
    --include='*.ts' --include='*.tsx' \
    --include='*.js' --include='*.jsx' \
    --include='*.mjs' --include='*.cjs' \
    --include='*.json' --include='*.jsonc' \
    --include='*.vue' --include='*.svelte' \
    --include='*.html' --include='*.md' \
    --exclude-dir=node_modules \
    --exclude-dir=.git \
    --exclude-dir=.yarn \
    --exclude-dir=dist \
    --exclude-dir=build \
    '@egen-civitas/esm-' "$ROOT"; then

    echo
    echo "ATTENTION : Des anciennes références subsistent."
else
    echo "SUCCÈS : Aucune ancienne référence détectée dans les extensions vérifiées."
fi

echo
echo "Migration terminée."

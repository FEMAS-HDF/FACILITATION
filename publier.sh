#!/bin/sh
# Vérifie le code, change le numéro de version (les navigateurs ouverts rechargent l'appli), puis publie.
# Usage : ./publier.sh "Ce qui a changé"
set -e
for f in js/*.js; do node --check "$f"; done
v=$(date -u +%Y%m%d%H%M%S)
printf '{"v":"%s"}\n' "$v" > version.json
sed -i "s/data-version=\"[0-9]*\"/data-version=\"$v\"/; s/?v=[0-9]*/?v=$v/g" index.html
git add -A
git commit -qm "${1:-Mise à jour}"
# Si une autre personne a publié entre-temps, son travail est repris avant l'envoi
git pull -q --rebase origin main
git push -u origin main

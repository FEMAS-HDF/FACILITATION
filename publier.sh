#!/bin/sh
# Vérifie le code, met à jour le numéro de version (les navigateurs ouverts rechargent l'appli), puis publie.
set -e
for f in config.js donnees.js; do node --check "$f"; done
v=$(date -u +%Y%m%d%H%M%S)
printf '{"v":"%s"}\n' "$v" > version.json
sed -i "s/window.BUILD='[0-9]*'/window.BUILD='$v'/; s/\(config\|donnees\)\.js?v=[0-9]*/\1.js?v=$v/g" index.html
git add -A && git commit -qm "${1:-Mise à jour}"
# Si une autre personne a publié entre-temps, son travail est repris avant l'envoi
git pull -q --rebase origin main && git push -u origin main

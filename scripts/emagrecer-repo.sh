#!/usr/bin/env bash
# Emagrece o repositório do ÓRBITA em duas etapas separadas:
#
#   ./scripts/emagrecer-repo.sh            # etapa 1 (segura): tira do índice, mantém no disco
#   ./scripts/emagrecer-repo.sh --historico  # etapa 2 (destrutiva): só IMPRIME os comandos
#
# Etapa 1 remove do versionamento, sem apagar do disco:
#   - orbit-explorer/promo/          (~284 MB de material promocional)
#   - generated_images/              (imagens geradas duplicadas)
#   - orbit-explorer/android/dist/*.apk  (APK vai para GitHub Releases, já é o canal oficial)
# Depois: git commit && git push. Clones futuros param de baixar esses arquivos,
# mas o histórico antigo continua pesado até a etapa 2.
#
# Etapa 2 reescreve o histórico com git-filter-repo. Isso muda TODOS os hashes,
# exige force-push e invalida clones existentes. Faça só com decisão consciente,
# depois de mergear os PRs abertos, e avise quem tiver clone.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

if [[ "${1:-}" == "--historico" ]]; then
  cat <<'TXT'
Etapa 2 — reescrita de histórico (rode manualmente, num clone novo e limpo):

  pip install git-filter-repo
  git clone https://github.com/Urcodione/orbita.git orbita-slim && cd orbita-slim
  git filter-repo --invert-paths \
    --path orbit-explorer/promo \
    --path generated_images \
    --path-glob '*.apk'
  git remote add origin https://github.com/Urcodione/orbita.git
  git push --force --all origin
  git push --force --tags origin

Depois: recriar branches de PRs abertos a partir da nova main e avisar quem tiver clone
para reclonar. O APK continua disponível nos Releases; a promo pode viver num repo
separado ou só localmente.
TXT
  exit 0
fi

for path in orbit-explorer/promo generated_images; do
  if git ls-files --error-unmatch "$path" >/dev/null 2>&1; then
    git rm -r --cached --quiet "$path"
    echo "fora do índice (mantido no disco): $path"
  else
    echo "já fora do índice: $path"
  fi
done
git ls-files 'orbit-explorer/android/dist/*.apk' | while read -r apk; do
  git rm --cached --quiet "$apk"
  echo "fora do índice (mantido no disco): $apk"
done
echo
echo "Revise com 'git status', depois commit + push. Para o histórico, veja --historico."

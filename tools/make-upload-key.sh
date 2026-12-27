#!/bin/bash
# 所有新 App 共用的上傳金鑰（upload key），整台電腦只做一次。使用者自己在「終端機」執行（要輸入密碼，不能用 ! 執行）：
#   /Users/leon.lei/workspace/mini-arcade/tools/make-upload-key.sh
# 為什麼能共用：上傳金鑰只是證明「這個檔是我們傳的」；使用者手機認的簽章是 Google 替每款各自保管的那把。弄丟或外洩可以向 Google 申請換新
# （使用者 2026-12-27：「如果每個 app 都一把金鑰, 這樣以後會有上百個金鑰要管理」）。白血球、候鳥鐘已經各有一把，不動
# 做三件事：
#   1. 金鑰放 ~/.android-keys/leilab-upload.jks（repo 外面，權限只有自己）
#   2. 密碼寫進 ~/.gradle/gradle.properties（repo 外面、權限只有自己），之後打包自動簽章
#   3. 印出憑證指紋（不是秘密），請使用者備份金鑰
# 已經有金鑰就停下來，絕不覆蓋（覆蓋＝舊金鑰永遠不見）。密碼不會顯示在畫面上、也不會出現在指令列。
set -euo pipefail
KEYTOOL="${JAVA_HOME:-/Users/leon.lei/Library/Java/JavaVirtualMachines/temurin-21.jdk/Contents/Home}/bin/keytool"
DIR="$HOME/.android-keys"; KS="${DIR}/leilab-upload.jks"; PROPS="$HOME/.gradle/gradle.properties"
[ -x "$KEYTOOL" ] || { echo "找不到 keytool：$KEYTOOL"; exit 1; }
[ -e "$KS" ] && { echo "已經有金鑰了：${KS}（不會覆蓋）"; exit 1; }
[ -f "$PROPS" ] && grep -q '^LEILAB_UPLOAD_' "$PROPS" && { echo "${PROPS} 裡已經有 LEILAB_UPLOAD_ 設定，先手動確認再跑"; exit 1; }

echo "設定上傳金鑰的密碼（至少 12 個字，只能用英文字母、數字和一般符號，不能有反斜線 \\ 和空白）"
read -rs -p "密碼：" P1; echo
read -rs -p "再輸入一次：" P2; echo
[ "$P1" = "$P2" ] || { echo "兩次不一樣，沒有建立任何東西"; exit 1; }
[ ${#P1} -ge 12 ] || { echo "太短，沒有建立任何東西"; exit 1; }
LC_ALL=C; case "$P1" in *[!\!-~]*|*\\*) echo "有不能用的字元，沒有建立任何東西"; exit 1;; esac

mkdir -p "$DIR"; chmod 700 "$DIR"
WC_KEYPASS="$P1" "$KEYTOOL" -genkeypair -keystore "$KS" -storetype PKCS12 -alias upload \
  -keyalg RSA -keysize 4096 -validity 10000 -dname "CN=leilab" -storepass:env WC_KEYPASS >/dev/null
chmod 600 "$KS"

mkdir -p "$(dirname "$PROPS")"; touch "$PROPS"; chmod 600 "$PROPS"
{ echo ""; echo "# 所有新 App 共用的上傳金鑰（tools/make-upload-key.sh 寫入）"
  echo "LEILAB_UPLOAD_STORE_FILE=$KS"; echo "LEILAB_UPLOAD_KEY_ALIAS=upload"; echo "LEILAB_UPLOAD_PASSWORD=$P1"; } >> "$PROPS"
FP=$(WC_KEYPASS="$P1" "$KEYTOOL" -list -keystore "$KS" -storepass:env WC_KEYPASS 2>/dev/null | grep -i 'SHA-256' | sed 's/.*: //' || true)
unset P1 P2

echo "✓ 金鑰：$KS"
echo "✓ 密碼已寫進：${PROPS}（只有你的帳號讀得到）"
echo "憑證指紋（不是秘密，Play Console 對照用）：$FP"
echo
echo "接下來請備份（金鑰不見就不能更新這些 App，要向 Google 一款一款申請重設）："
echo "  1. 把 ${KS} 上傳到你的 Google Drive（終端機輸入 open ~/.android-keys 打開資料夾，拖進只有自己看得到的雲端資料夾）"
echo "  2. 密碼另外記在密碼管理器，不要跟金鑰放在同一個地方"

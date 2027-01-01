#!/bin/bash
# Costruisce l'APK di Voragine. Uso: costruisci.sh <cartella di lavoro> <chiave.jks> <numero versione> <nome versione>
# Serve: apt install aapt apksigner zipalign libandroid-23-java dalvik-exchange, un JDK, npm, python3.
# In piu' serve il jar di Android 14 (classi e risorse), per le notifiche: ANDROID14=/percorso/android-all-14-robolectric-10818077.jar
# si scarica da https://repo1.maven.org/maven2/org/robolectric/android-all/14-robolectric-10818077/
# La password della chiave va passata nella variabile CHIAVE_PASS: qui non va mai scritta.
# La chiave di firma NON sta nel repository (e' pubblico): senza la stessa chiave gli aggiornamenti non si installano sopra.
set -euo pipefail
: "${CHIAVE_PASS:?manca la password della chiave: CHIAVE_PASS=... costruisci.sh ...}"
QUI="$(cd "$(dirname "$0")" && pwd)"; W="$(mkdir -p "$1" && cd "$1" && pwd)"; CHIAVE="$(realpath "$2")"; N="$3"; V="$4"
: "${ANDROID14:?manca il jar di Android 14: vedi in cima}"; JAR="$(realpath "$ANDROID14")"
T="$(mktemp -d "$W/prova.XXXXXX")"; G="$T/assets/gioco"; mkdir -p "$G/font" "$T/classi" "$T/pacchetti"
cp -r "$QUI/../index.html" "$QUI/../stile.css" "$QUI/../js" "$QUI/../voci" "$QUI/../volti" "$G/"
# STANZA=ABC234: la stanza in cui chi ha questo APK entra da solo. Non va scritta nel repository
if [ -n "${STANZA:-}" ]; then [[ "$STANZA" =~ ^[A-HJ-NP-Z2-9]{6}$ ]] && sed -i "s/^const STANZA_CASA=null;/const STANZA_CASA='$STANZA';/" "$G/js/rete-dati.js" && grep -q "STANZA_CASA='" "$G/js/rete-dati.js"; fi
# libreria 3D e caratteri dentro l'app, cosi' si gioca senza internet
for p in three@0.128.0 @fontsource/alegreya-sans@5 @fontsource/grenze-gotisch@5; do (cd "$T/pacchetti" && f=$(npm pack --silent "$p" | tail -1) && mkdir x && tar xzf "$f" -C x && case $p in
  three*) cp x/package/build/three.min.js "$G/js/";; *) cp x/package/files/*latin-{500,600,700}-normal.woff2 "$G/font/" 2>/dev/null || true;; esac; mv x "x_${f%.tgz}"); done
python3 -I - "$G" <<'P'
import sys,re,pathlib
g=pathlib.Path(sys.argv[1]);i=g/'index.html';s=i.read_text()
s,a=re.subn(r'<link rel="stylesheet" href="https://fonts\.googleapis[^>]*>','<link rel="stylesheet" href="font.css">',s)
s,b=re.subn(r'https://cdnjs[^"]*three\.min\.js','js/three.min.js',s)
assert a==b==1 and 'https://' not in s, 'indirizzi esterni rimasti'
i.write_text(s)
f=[('Alegreya Sans',500,'alegreya-sans'),('Alegreya Sans',700,'alegreya-sans'),('Grenze Gotisch',600,'grenze-gotisch')]
for n,w,k in f: assert (g/f'font/{k}-latin-{w}-normal.woff2').exists(),k
(g/'font.css').write_text(''.join(f"@font-face{{font-family:'{n}';font-weight:{w};src:url(font/{k}-latin-{w}-normal.woff2) format('woff2')}}\n" for n,w,k in f))
P
javac -nowarn --release 8 -cp "$JAR" -d "$T/classi" "$QUI"/src/it/voragine/gioco/*.java 2> >(grep -v "warning\|JAVA_TOOL" >&2)
dalvik-exchange --dex --min-sdk-version=24 --output="$T/classes.dex" "$T/classi"
aapt package -f -M "$QUI/AndroidManifest.xml" -S "$QUI/res" -A "$T/assets" -I "$JAR" --min-sdk-version 24 --target-sdk-version 34 --version-code "$N" --version-name "$V" -F "$T/grezzo.apk"
(cd "$T" && aapt add grezzo.apk classes.dex >/dev/null)
zipalign -f 4 "$T/grezzo.apk" "$T/pari.apk"
apksigner sign --ks "$CHIAVE" --ks-pass env:CHIAVE_PASS --out "$W/Voragine-$V.apk" "$T/pari.apk"
apksigner verify --verbose "$W/Voragine-$V.apk" | grep -i "verif"
echo "$T"; ls -la "$W/Voragine-$V.apk"

#!/usr/bin/env bash
# Build the deployable PhishSim AI report Zimlet package.
#
#   ./build.sh
#
# Produces com_phishsimai_report.zip with every file at the archive root
# (zmzimletctl requires a flat archive — no parent directory). Deploy it with:
#   zmzimletctl deploy com_phishsimai_report.zip
set -euo pipefail
cd "$(dirname "$0")"

OUT="com_phishsimai_report.zip"
FILES=(
  com_phishsimai_report.xml
  com_phishsimai_report.js
  com_phishsimai_report.css
  config_template.xml
  com_phishsimai_report.properties
  com_phishsimai_report_tr.properties
)

for f in "${FILES[@]}"; do
  [ -f "$f" ] || { echo "ERROR: missing $f" >&2; exit 1; }
done

rm -f "$OUT"
zip -q -X "$OUT" "${FILES[@]}"
echo "Built $OUT:"
unzip -l "$OUT"

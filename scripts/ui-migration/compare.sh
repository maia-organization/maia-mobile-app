#!/usr/bin/env bash
set -euo pipefail

if [[ $# != 3 ]]; then
  echo "Usage : $0 <reference.png> <capture.png> <dossier-de-sortie>" >&2
  exit 2
fi

reference=$(realpath -- "$1")
capture=$(realpath -- "$2")
reference_size=$(magick identify -format '%m %wx%h\n' "$reference")
capture_size=$(magick identify -format '%m %wx%h\n' "$capture")
if [[ ! "$reference_size" =~ ^PNG\ [1-9][0-9]*x[1-9][0-9]*$ || "$reference_size" != "$capture_size" ]]; then
  printf 'Deux PNG de mêmes dimensions sont requis. Référence %s, capture %s.\n' "$reference_size" "$capture_size" >&2
  exit 2
fi

mkdir -p -- "$3"
output=$(mktemp -d -- "$3/comparison.XXXXXX")
for name in reference capture; do
  magick "${!name}" -background white -alpha remove -alpha off -colorspace sRGB -depth 8 "$output/$name.png"
done

magick "$output/reference.png" "$output/capture.png" -compose Blend -define compose:args=50 -composite "$output/overlay.png"
comparison_status=0
metric=$(magick compare -metric AE -fuzz 4% "$output/reference.png" "$output/capture.png" "$output/diff.png" 2>"$output/metric.log") || comparison_status=$?
if (( comparison_status > 1 )); then
  cat "$output/metric.log" >&2
  exit "$comparison_status"
fi
# ImageMagick writes metrics to stderr on some versions.
if [[ -z "$metric" ]]; then
  metric=$(<"$output/metric.log")
fi

dimensions=${reference_size#PNG }
pixels=$(( ${dimensions%x*} * ${dimensions#*x} ))
awk -v dimensions="$dimensions" -v metric="$metric" -v pixels="$pixels" 'BEGIN {
  split(metric, values, " ")
  if (values[1] !~ /^[0-9]+([.][0-9]+)?([eE][+-]?[0-9]+)?$/) exit 2
  printf "Dimensions %s\nPixels différents (tolérance couleur 4%%) %.0f / %d (%.2f%%)\n", dimensions, values[1], pixels, 100 * values[1] / pixels
}' | tee "$output/report.txt"
printf 'Rapport et images dans %s\n' "$output"

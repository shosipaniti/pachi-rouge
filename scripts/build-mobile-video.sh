#!/bin/sh
# Run after adding or updating a full-size clip. Keep source timestamps and AAC.
set -eu
cd "$(dirname "$0")/.."
for dir in assets/films assets/myths; do
  mkdir -p "$dir/mobile"
  for src in "$dir"/*.mp4; do
    dst="$dir/mobile/${src##*/}"
    ffmpeg -nostdin -loglevel error -y -i "$src" -map 0:v:0 -map 0:a:0 \
      -vf scale=512:288:flags=lanczos -c:v libx264 -pix_fmt yuv420p \
      -profile:v main -level:v 3.0 -preset medium -threads 2 \
      -crf 24 -maxrate 1200k -bufsize 900k -g 48 -refs 2 -bf 2 \
      -c:a copy -movflags +faststart "$dst"
  done
done

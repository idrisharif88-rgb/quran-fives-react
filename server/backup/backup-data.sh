#!/bin/sh
# نسخة احتياطية يومية لبيانات الخادم، وتُرفع إلى سحابة أخرى غير سحابة الخادم (rclone).
# من المكتبة تُنسخ library/local وحدها (كتب محوّلة من Word، ليست في git ولا في OpenITI)؛
# القاعدة (*.db) وكتب OpenITI (src) يُعاد بناؤها بـ library/fetch-books.sh. مفتاح التشفير لا يُنسخ هنا أبداً.
#
# المتغيّرات:
#   DATA_DIR        مجلّد البيانات            (افتراضياً /opt/quran-sync/data)
#   BACKUP_DIR      مكان النسخ على الخادم      (افتراضياً /var/backups/quran-sync)
#   BACKUP_REMOTE   وجهة rclone، مثل gdrive:quran-sync-backups (فارغ = نسخة محلية فقط)
#   KEEP_DAYS       كم يوماً تبقى النسخ        (افتراضياً 30)
set -eu

DATA_DIR=${DATA_DIR:-/opt/quran-sync/data}
BACKUP_DIR=${BACKUP_DIR:-/var/backups/quran-sync}
BACKUP_REMOTE=${BACKUP_REMOTE:-}
KEEP_DAYS=${KEEP_DAYS:-30}

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
name="data-$(date -u +%Y-%m-%d).tar.gz"
out="$BACKUP_DIR/$name"

# الملفّات تُكتب بإعادة تسمية ذرّية، فالنسخة لا تلتقط ملفاً نصف مكتوب؛ .tmp تُستثنى
tar -czf "$out.part" -C "$(dirname "$DATA_DIR")" \
  --exclude="$(basename "$DATA_DIR")/library/*.db" --exclude="$(basename "$DATA_DIR")/library/src" --exclude="$(basename "$DATA_DIR")/library/imports" --exclude="$(basename "$DATA_DIR")/library/voice" \
  --exclude='*.tmp' --exclude='*.part' \
  "$(basename "$DATA_DIR")"
mv "$out.part" "$out"
chmod 600 "$out"

find "$BACKUP_DIR" -name 'data-*.tar.gz' -mtime +"$KEEP_DAYS" -delete

if [ -n "$BACKUP_REMOTE" ]; then
  rclone copy "$out" "$BACKUP_REMOTE"
  rclone delete --min-age "${KEEP_DAYS}d" --include 'data-*.tar.gz' "$BACKUP_REMOTE"
fi

echo "$(date -u +%FT%TZ) ✅ $name $(du -h "$out" | cut -f1)${BACKUP_REMOTE:+ → $BACKUP_REMOTE}"

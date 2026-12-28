#!/bin/sh
# نسخة احتياطية يومية لبيانات الخادم، تُفحص ثم تُرفع إلى سحابة أخرى غير سحابة الخادم (rclone).
# من المكتبة تُنسخ library/local وحدها (كتب محوّلة من Word، ليست في git ولا في OpenITI)؛
# القاعدة (*.db) وكتب OpenITI (src) يُعاد بناؤها بـ library/fetch-books.sh. مفتاح التشفير لا يُنسخ هنا أبداً.
#
# الفحص (verify-backup.js): النسخة تُفتح، وفيها كل الحسابات، وملفّاتها تُقرأ (وتُفكّ إن وُجد المفتاح).
# النتيجة في DATA_DIR/backup-status.json، والخادم يراقبها ويراسل المالك (backupWatch.js).
# النسخ القديمة لا تُحذف إلا بعد نجاح الفحص والرفع.
#
# المتغيّرات:
#   DATA_DIR        مجلّد البيانات            (افتراضياً /opt/quran-sync/data)
#   BACKUP_DIR      مكان النسخ على الخادم      (افتراضياً /var/backups/quran-sync)
#   BACKUP_REMOTE   وجهة rclone، مثل gdrive:quran-sync-backups (فارغ = نسخة محلية فقط)
#   KEEP_DAYS       كم يوماً تبقى النسخ        (افتراضياً 30)
#   DATA_KEY_FILE   مفتاح التشفير، للفحص وحده  (افتراضياً /etc/quran-sync/data.key إن وُجد)
#   NODE            مسار node                  (cron لا يعرف إلا /usr/bin و/bin)
set -eu

DATA_DIR=${DATA_DIR:-/opt/quran-sync/data}
BACKUP_DIR=${BACKUP_DIR:-/var/backups/quran-sync}
BACKUP_REMOTE=${BACKUP_REMOTE:-}
KEEP_DAYS=${KEEP_DAYS:-30}
HERE=$(cd "$(dirname "$0")" && pwd)
NODE=${NODE:-$(command -v node || command -v /usr/local/bin/node || true)}
if [ -z "${DATA_KEY_FILE:-}" ] && [ -r /etc/quran-sync/data.key ]; then DATA_KEY_FILE=/etc/quran-sync/data.key; fi
export DATA_KEY_FILE="${DATA_KEY_FILE:-}"

step=copy
report() { [ -n "$NODE" ] && "$NODE" "$HERE/verify-backup.js" "$@"; }
finish() {
  code=$?
  [ "$code" -eq 0 ] && return
  echo "$(date -u +%FT%TZ) ❌ $step" >&2
  # الفحص يكتب سبب فشله بنفسه
  [ "$step" = verify ] || report --failed "$step" "$DATA_DIR" || true
}
trap finish EXIT

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
name="data-$(date -u +%Y-%m-%d).tar.gz"
out="$BACKUP_DIR/$name"

# الملفّات تُكتب بإعادة تسمية ذرّية، فالنسخة لا تلتقط ملفاً نصف مكتوب؛ .tmp تُستثنى
# الرمز 1 من tar: ملفّ تغيّر أثناء القراءة (مستخدم يزامن الآن)، والنسخة صالحة والفحص بعدها
tar -czf "$out.part" -C "$(dirname "$DATA_DIR")" \
  --exclude="$(basename "$DATA_DIR")/library/*.db" --exclude="$(basename "$DATA_DIR")/library/src" --exclude="$(basename "$DATA_DIR")/library/imports" --exclude="$(basename "$DATA_DIR")/library/voice" \
  --exclude='*.tmp' --exclude='*.part' \
  "$(basename "$DATA_DIR")" || [ $? -eq 1 ]
chmod 600 "$out.part"
mv "$out.part" "$out"

if [ -n "$NODE" ]; then
  step=verify
  report --check "$out" "$DATA_DIR"
else
  echo "تنبيه: node غير موجود — لم تُفحص النسخة. اضبط NODE=/path/to/node في سطر cron." >&2
fi

if [ -n "$BACKUP_REMOTE" ]; then
  step=upload
  rclone copy "$out" "$BACKUP_REMOTE"
  # ما وصل يطابق ما أُرسل
  rclone check "$BACKUP_DIR" "$BACKUP_REMOTE" --include "$name" --one-way
fi

step=cleanup
find "$BACKUP_DIR" -name 'data-*.tar.gz' -mtime +"$KEEP_DAYS" -delete
if [ -n "$BACKUP_REMOTE" ]; then
  rclone delete --min-age "${KEEP_DAYS}d" --include 'data-*.tar.gz' "$BACKUP_REMOTE"
fi

if [ -n "$NODE" ]; then report --done "$DATA_DIR" "${BACKUP_REMOTE:+remote}"; fi
echo "$(date -u +%FT%TZ) ✅ $name $(du -h "$out" | cut -f1)${BACKUP_REMOTE:+ → $BACKUP_REMOTE}"

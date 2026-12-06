#!/bin/sh
# يرجع إلى قاعدة المكتبة السابقة (والحالية تصير «السابقة»، فالرجوع نفسه يُتراجَع عنه).
# الاستعمال (من /opt/quran-sync):  sh library/rollback.sh && pm2 restart quran-sync
set -e
cd "$(dirname "$0")/.."
OUT=data/library
if [ ! -f "$OUT/library.prev.db" ]; then
  echo "لا نسخة سابقة في $OUT/library.prev.db"
  exit 1
fi
mv "$OUT/library.db" "$OUT/library.swap.db"
mv "$OUT/library.prev.db" "$OUT/library.db"
mv "$OUT/library.swap.db" "$OUT/library.prev.db"
echo "✅ رجعت المكتبة إلى النسخة السابقة — أعد التشغيل: pm2 restart quran-sync"

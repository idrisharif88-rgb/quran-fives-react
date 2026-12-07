#!/usr/bin/env python3
"""docs/virtues/amulets.jsonl → src/data/amulets.json (مرتّبة بالصفحة، مع تصنيف c للرقائق)."""
import json, re, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
CATS = {
    'hifz':   ['حفظ', 'حرز', 'أمان', 'الأمان', 'دفع', 'حراسة', 'العين', 'العدو', 'عدو', 'اللصوص', 'الحريق', 'الحوادث', 'الضرر', 'الخوف', 'الظالم', 'السلطان'],
    'shifa':  ['شفاء', 'المريض', 'مرض', 'وجع', 'علاج', 'الأمراض', 'البرص', 'العاقر', 'الولادة', 'المغمى', 'المغشي', 'الاستشفاء'],
    'rizq':   ['رزق', 'الرزق', 'الغنى', 'المال', 'الدين', 'السعة', 'النعمة', 'الفقر', 'للغنى', 'الاستغناء'],
    'love':   ['محبة', 'المحبة', 'الزوجين', 'عطف', 'تسخير', 'التسخير', 'الألفة', 'المودة', 'القلب', 'القلوب', 'تليين', 'ودّ'],
    'jinn':   ['الجن', 'جن', 'السحر', 'سحر', 'الشياطين', 'المجنون', 'المصروع', 'الشيطان'],
    'needs':  ['حاجة', 'الحاجة', 'الحاجات', 'المراد', 'المهمات', 'تيسير', 'قضاء', 'المطالب', 'الأمور'],
}
def cats(a):
    words = set(re.findall(r'[؀-ۿ]+', f"{a['title']} {a['use']}"))
    hay = f"{a['title']} {a['use']}"
    return [c for c, kws in CATS.items() if any(k in words or (len(k) > 3 and k in hay) for k in kws)]
rows = [json.loads(l) for l in open(ROOT / 'docs/virtues/amulets.jsonl', encoding='utf-8')]
for r in rows: r['c'] = cats(r)
rows.sort(key=lambda r: (r['v'], int(re.match(r'\d+', str(r['p'])).group())))
(ROOT / 'src/data/amulets.json').write_text(json.dumps(rows, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(len(rows), {c: sum(c in r['c'] for r in rows) for c in CATS}, 'none', sum(not r['c'] for r in rows))

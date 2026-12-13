import json,sys,html
src,out,fonts=sys.argv[1],sys.argv[2],sys.argv[3]
d=json.load(open(src,encoding='utf-8'))
e=html.escape
rows=''.join(f"<section><h2>{i['n']}. {e(i['area'])} — {e(i['test'])}</h2><dl><dt>النتيجة</dt><dd>{e(i['result'])}</dd><dt>السبب</dt><dd>{e(i['cause'])}</dd><dt>الخيارات</dt><dd>{e(i['options'])}</dd><dt>الحالة</dt><dd class='st'>{e(i['status'])}</dd></dl></section>" for i in d['items'])
open(out,'w',encoding='utf-8').write(f"""<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>ملاحظات التجربة</title><style>
@font-face{{font-family:T;src:url(file://{fonts}/tajawal-400-arabic.woff2)}}
@font-face{{font-family:T;src:url(file://{fonts}/tajawal-700-arabic.woff2);font-weight:700}}
@font-face{{font-family:T;src:url(file://{fonts}/tajawal-400-latin.woff2);unicode-range:U+0000-024F}}
@page{{size:A4;margin:16mm 14mm}} body{{font-family:T,sans-serif;color:#18241d;font-size:12pt;line-height:1.7}}
h1{{color:#14532d;font-size:20pt;margin:0}} .sub{{color:#5d6b63;margin-bottom:6mm}}
section{{border:1px solid #dde5e0;border-radius:8px;padding:8px 12px;margin-bottom:5mm;page-break-inside:avoid}}
h2{{font-size:13pt;margin:0 0 4px;color:#14532d}} dl{{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;margin:0}}
dt{{font-weight:700;color:#5d6b63}} dd{{margin:0}} .st{{color:#9a3412;font-weight:700}}
</style><h1>ملاحظات التجربة على الهاتف</h1><div class="sub">{d['date']} · {len(d['items'])} ملاحظة</div>{rows}""")

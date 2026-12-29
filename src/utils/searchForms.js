// صيغ الكلمة في البحث، على كلمات موحّدة (normalizeArabic). نسختان متطابقتان: server/library وsrc/utils —
// الخادم يبحث بها والتطبيق يلوّن بها، فلا يُلوَّن غير ما طابق (searchForms.test.js يقارنهما).
// التوسعة في الاستعلام وحده: لا تتغيّر القاعدة، ولا تُقصّ حروف أصلية (كتاب ≠ تاب).

// سوابق تلتصق بالكلمة: «الصلاة» تجد «بالصلاة» و«والصلاة» و«للصلاة»، و«صلاة» تجد «الصلاة»
const CLITICS = ['', 'و', 'ف', 'ب', 'ك', 'ل', 'وب', 'فب', 'ول', 'فل', 'وك'];
const PRONOUNS = ['ه', 'ها', 'هم', 'كم', 'نا', 'ك', 'ي'];
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

// كلمات سؤال ووصل: «ما هي معرفة الله» تُبحث بـ«معرفة الله». «على» ليست منها: توحيدها «علي»، وهو اسم
const FILLERS = new Set(['ما', 'ماذا', 'لماذا', 'هل', 'كيف', 'متي', 'اين', 'هو', 'هي', 'هم', 'في', 'من', 'الي', 'عن', 'ان', 'او', 'ثم']);

/** الكلمات التي يجب أن توجد: بلا كلمات السؤال والوصل، إلا إن لم يكن غيرها */
export function mainWords(words) {
  const main = words.filter((w) => !FILLERS.has(w));
  return main.length ? main : words;
}

const withClitics = (word, out) => {
  for (const c of CLITICS) out.add(c + word);
  const stem = word.startsWith('ال') && word.length > 3 ? word.slice(2) : word;
  if (stem === word && word.length <= 2) return;
  for (const c of CLITICS) out.add(`${c}ال${stem}`);   // والصلاه، بالصلاه…
  for (const c of ['', 'و', 'ف']) out.add(`${c}لل${stem}`);   // للصلاه
};

/** الكلمة وما يساويها: سوابقها، والمسلمون/المسلمين، ومسؤولية/مسئولية، ونعمة/نعمتهم، و30/٣٠ */
export function variantsOf(word) {
  const same = new Set([word]);
  if (/^[0-9٠-٩]+$/.test(word)) {
    same.add(word.replace(/[٠-٩]/g, (d) => ARABIC_DIGITS.indexOf(d)));
    same.add(word.replace(/[0-9]/g, (d) => ARABIC_DIGITS[d]));
    return [...same];
  }
  if (word.length >= 5 && /[وي]ن$/.test(word)) same.add(word.slice(0, -2) + (word.endsWith('ون') ? 'ين' : 'ون'));
  for (const w of [...same]) {
    if (w.includes('ؤ')) same.add(w.replaceAll('ؤ', 'ئ'));
    else if (/ئ./.test(w)) same.add(w.replaceAll('ئ', 'ؤ'));
    if (w.endsWith('يء')) same.add(`${w.slice(0, -2)}ئ`);
    else if (w.endsWith('ئ')) same.add(`${w.slice(0, -1)}يء`);
  }
  const out = new Set();
  for (const w of same) {
    withClitics(w, out);
    // التاء المربوطة (صارت هاء بالتوحيد) تُفتح قبل الضمير
    const stem = w.startsWith('ال') ? w.slice(2, -1) : w.slice(0, -1);
    if (w.endsWith('ه') && stem.length >= 3 && w !== 'الله') {
      for (const c of ['', 'و', 'ف', 'ب', 'ل']) for (const p of PRONOUNS) out.add(`${c}${stem}ت${p}`);
    }
  }
  return [...out];
}

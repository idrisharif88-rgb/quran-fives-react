// ما يُستعاد عند الرجوع إلى العدّاد من خماسية فُتحت من أيقوناته (طلب المالك 2026-12-06):
// لا سؤال عن آية البدء ولا التوقّف، وصفحة «بقية الخماسيات» تعود مفتوحة إن فُتحت منها. بلا مهلة.
// App يُمسك (hold) عند فتح الخماسية، ويُسقط (drop) عند ذهاب القارئ إلى غيرها.
let held = false;
let session = null;      // { step, start } جلسة العدّاد
let extraPage = null;    // رقم الصفحة التي فُتحت لها «بقية الخماسيات»

export const holdCounterReturn = () => { held = true; };
export const dropCounterReturn = () => { held = false; session = null; extraPage = null; };

export function saveCounterSession(value) { session = held ? value : null; }
export function saveExtraPage(page) { extraPage = page; }

/** يُقرأ مرّة واحدة عند تركيب العدّاد */
export function takeCounterSession() { const v = held ? session : null; session = null; return v; }
export function takeExtraPage() { const v = held ? extraPage : null; extraPage = null; return v; }
export function releaseCounterReturn() { held = false; }

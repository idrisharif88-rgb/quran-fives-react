import { splashBackRef } from './splashPrefs';

// زرّ الرجوع: طبقات مرتّبة من الأعلى إلى الأدنى، وكل ضغطة تغلق أوّل طبقة مفتوحة وحدها.
// كل طبقة: [الاسم، أهي مفتوحة؟، كيف تُغلق]. الترتيب هو ما يراه المستخدم: ما فوق الشاشة قبل ما تحتها.
// حالة داخل مكوّن (قائمة، نافذة) لا يراها هذا الملفّ: يأخذ المكوّن backRef ويضع فيه دالّة إغلاقه ما دام مفتوحاً.

const NOTHING = () => {};
const byRef = (name, ref) => [name, Boolean(ref.current), () => ref.current()];
const byFlag = (name, isOpen, setOpen) => [name, isOpen, () => setOpen(false)];

const FLIPPABLE_VIEWS = ['khmasiyat', 'page-starts', 'page-ends'];
const SUB_VIEWS = ['starred', 'shared-verses', 'night-counter', 'surah-fives', 'surah-pages', 'quranic-wonders'];

/** ctx: حالة App ومراجعها عند الضغط */
export function backLayers(ctx) {
  const { viewMode, setViewMode } = ctx;
  return [
    // ─── ما يحجب التطبيق كلّه ───
    byRef('splash', splashBackRef),
    // قرار المزامنة يُختار منه صراحةً: الزرّ لا يفعل شيئاً، ولا يصل إلى ما تحته
    ['sync-choice', Boolean(ctx.startupSyncChoice), NOTHING],
    // خطوات الخروج وعرض الاسترجاع فوق لوحة المزامنة وكل ما تحتها
    byRef('sign-out', ctx.signOutBackRef),
    byRef('drive-offer', ctx.driveOfferBackRef),
    ['section-choice', ctx.needsSectionChoice, NOTHING],   // يُجاب ولا يُغلق
    byRef('note-editor', ctx.noteEditorBackRef),
    byRef('web-update', ctx.webUpdateBackRef),
    byRef('celebration', ctx.celebrationBackRef),   // تهنئة، وشريطا التذكير والنسخة الجديدة
    byRef('scale', ctx.scaleBackRef),
    byRef('splash-settings', ctx.splashSettingsBackRef),
    byRef('welcome', ctx.welcomeBackRef),   // نموذج الحساب فيها، وإلا «ابدأ بدون حساب»
    byRef('contact', ctx.contactBackRef),
    byRef('corner-nav', ctx.cornerNavBackRef),
    byRef('review-recordings', ctx.reviewRecordingsBackRef),
    byRef('counter-marks', ctx.counterMarksBackRef),
    // صفحة حساب، ثم قائمة المستخدمين، ثم لوحة المزامنة تحتهما
    byRef('admin-user', ctx.adminUsersBackRef),
    byFlag('admin-users', ctx.isAdminUsersOpen, ctx.setIsAdminUsersOpen),

    // ─── التأكيدات والنتائج ───
    ['counter-confirm', Boolean(ctx.counterConfirm.type), () => ctx.setCounterConfirm({ type: null, id: null })],
    ['results', ctx.isResultsOpen, () => { ctx.setIsResultsOpen(false); ctx.setActiveResultSession(null); }],
    byFlag('lap-sheet', ctx.isLapSheetOpen, ctx.setIsLapSheetOpen),
    // قسم الحفظ هو التطبيق: ما فُتح فوقه يُغلق وحده، ثم سؤال الخروج، ولا شيء تحته يُرجع إليه
    ['hifz', ctx.isHifzOpen && !ctx.isSyncPanelOpen && !ctx.isExitConfirmOpen,
      () => (ctx.hifzBackRef.current ? ctx.hifzBackRef.current() : ctx.setIsExitConfirmOpen(true))],
    ['mushaf', ctx.isMushafOpen, () => (ctx.mushafBackRef.current ? ctx.mushafBackRef.current() : ctx.setIsMushafOpen(false))],
    ['saved-sessions', ctx.isSavedSessionsOpen, ctx.closeSavedSessions],
    byFlag('exit-confirm', ctx.isExitConfirmOpen, ctx.setIsExitConfirmOpen),
    byFlag('reset-confirm', ctx.isResetConfirmOpen, ctx.setIsResetConfirmOpen),
    ['keyboard', ctx.mainKeyboard.showKeyboard, ctx.mainKeyboard.closeKeyboard],

    // ─── الشاشات والقوائم ───
    ['khatma-delete', ctx.deletingKhatmaId !== null, ctx.cancelDeleteKhatma],
    ['khatma-new', ctx.showKhatmaInput, ctx.handleCancelKhatmaInput],
    ['khatma-share', ctx.sharingKhatmaId !== null, () => ctx.setSharingKhatmaId(null)],
    ['khatma-edit', ctx.editingKhatmaId !== null, () => ctx.setEditingKhatmaId(null)],
    byFlag('khatma-list', ctx.isKhatmaListOpen, ctx.setIsKhatmaListOpen),
    byFlag('fiqh', ctx.isFiqhOpen, ctx.setIsFiqhOpen),
    byRef('notebook', ctx.notebookBackRef),
    byRef('error-log', ctx.errorLogBackRef),
    byRef('security-log', ctx.securityLogBackRef),
    byRef('devices', ctx.devicesBackRef),
    byRef('verses-read', ctx.versesReadBackRef),
    byRef('night-prayer', ctx.nightPrayerBackRef),
    byRef('nuh', ctx.nuhBackRef),
    byRef('prayer', ctx.prayerBackRef),
    byRef('amulets', ctx.amuletsBackRef),
    byRef('virtues', ctx.virtuesBackRef),
    byRef('library', ctx.libraryBackRef),
    byRef('malazim', ctx.malazimBackRef),
    byRef('agent', ctx.agentBackRef),
    byRef('docs', ctx.docsBackRef),
    byRef('ijazat-inner', ctx.ijazatBackRef),   // داخل القسم درجةً درجة، ثم القسم نفسه
    byFlag('ijazat', ctx.isIjazatOpen, ctx.setIsIjazatOpen),
    byFlag('fal', ctx.isFalOpen, ctx.setIsFalOpen),
    byFlag('search', ctx.isSearchOpen, ctx.setIsSearchOpen),
    ['sync-panel', ctx.isSyncPanelOpen, ctx.closeSyncPanel],
    byFlag('counter-settings', ctx.isNightCounterSettingsOpen, ctx.setIsNightCounterSettingsOpen),
    byFlag('audio-settings', ctx.isAudioSettingsOpen, ctx.setIsAudioSettingsOpen),
    byFlag('qr-sync', ctx.isQRSyncOpen, ctx.setIsQRSyncOpen),
    byFlag('colour', ctx.isColourPageOpen, ctx.setIsColourPageOpen),
    byFlag('font', ctx.isFontMenuOpen, ctx.setIsFontMenuOpen),
    byFlag('manual', ctx.isUserManualOpen, ctx.setIsUserManualOpen),
    byRef('more-page', ctx.morePageBackRef),   // الإعدادات ← «المزيد» ← الرئيسية
    ['menus', ctx.isMoreMenuOpen || ctx.isPageStartsMenuOpen || ctx.isAyahMenuOpen, ctx.closeMenus],

    // ─── الاختبارات والدليل ───
    ['ayah-test', Boolean(ctx.activeAyahTest), () => ctx.setActiveAyahTest(null)],
    ['page-starts-test', Boolean(ctx.activePageStartsTest), () => ctx.setActivePageStartsTest(null)],
    byFlag('surah-names-quiz', ctx.activeSurahNamesQuiz, ctx.setActiveSurahNamesQuiz),
    // بطاقة على ظهرها (ملاحظات الآيات) تعود إلى وجهها
    ['flipped-card', ctx.isCardFlipped && FLIPPABLE_VIEWS.includes(viewMode), () => ctx.setFlippedCardKey(null)],

    // ─── من الشاشات الفرعية إلى الرئيسية ───
    ['page-starred', viewMode === 'page-starred', () => setViewMode('page-starts')],
    ['page-ends-starred', viewMode === 'page-ends-starred', () => setViewMode('page-ends')],
    // آية البدء والتوقّف
    ['counter-session', viewMode === 'night-counter' && Boolean(ctx.counterSessionBackRef.current), () => ctx.counterSessionBackRef.current()],
    ['return-to-counter', viewMode === 'khmasiyat' && ctx.returnToCounterRef.current, ctx.returnToCounter],
    // فُتحت من «القائمة»: الرجوع يعيدها مفتوحة (المالك، 2026-12-21)
    ['page-starts', viewMode === 'page-starts' || viewMode === 'page-ends', () => { setViewMode('khmasiyat'); ctx.setIsPageStartsMenuOpen(true); }],
    ['sub-view', SUB_VIEWS.includes(viewMode), () => {
      // مغادرة العدّاد: إيقاف مؤقت + تصفير الجولة الحالية فقط — تبقى الجولات المحفوظة
      if (viewMode === 'night-counter') ctx.stopwatch.leaveScreen();
      setViewMode('khmasiyat');
    }],

    // الشاشة الرئيسية: سؤال الخروج
    ['home', true, () => ctx.setIsExitConfirmOpen(true)],
  ];
}

/** يغلق أعلى طبقة مفتوحة. يعيد true دائماً: التطبيق تولّى الضغطة، فلا يغلقه أندرويد. */
export function goBack(ctx) {
  const [, , close] = backLayers(ctx).find(([, isOpen]) => isOpen);
  close();
  return true;
}

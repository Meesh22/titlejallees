/**
 * ==========================================================================
 * جليس | مساحة الأعضاء
 * تطبيق أعضاء نادي جليس — JavaScript خالص (بدون مكتبات)
 * ==========================================================================
 */
'use strict';

/* --------------------------------------------------------------------------
   0. أدوات مساعدة
   -------------------------------------------------------------------------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const AR = '٠١٢٣٤٥٦٧٨٩';
const toAr = (value) => String(value).replace(/\d/g, (d) => AR[Number(d)]);
const esc = (value = '') => String(value).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const pad2 = (n) => String(n).padStart(2, '0');
const toISO = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const fromISO = (key) => {
  const [y, m, d] = String(key).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
const addDays = (date, days) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};
const startOfWeek = (date = new Date()) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return d;
};
const borrowableEnabled = (book) => {
  if (!book) return true;
  const value = book.borrowable;
  return value !== 0 && value !== '0' && String(value).toLowerCase() !== 'false';
};
const isThisWeek = (key) => {
  const start = startOfWeek();
  const end = addDays(start, 6);
  return key >= toISO(start) && key <= toISO(end);
};
const dayLabel = (key) => {
  const today = toISO(new Date());
  const yesterday = toISO(addDays(new Date(), -1));
  if (key === today) return 'اليوم';
  if (key === yesterday) return 'أمس';
  return new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'short' }).format(fromISO(key));
};
const initials = (name) => (String(name).trim().charAt(0) || 'ج');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* --------------------------------------------------------------------------
   1. الثوابت والبيانات الأساسية
   -------------------------------------------------------------------------- */
const SESSION_KEY = 'jalees-session-v2';
const ACCOUNT_KEY = 'jalees-account-v1';
const MEMBER_KEY_PREFIX = 'jalees-member-v2:';
const LEGACY_KEY = 'jalees-members-v1';
const CLUB_GOAL = 12000;
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbykj8VcIZXP6ljg-W0O0qeP1OHVhO7Y_jp9ReJy0i8KswPrQCDHAgtixCfCGz_6a6n-iA/exec';
const CLUB_BOOKS_URL = 'https://script.google.com/macros/s/AKfycbykj8VcIZXP6ljg-W0O0qeP1OHVhO7Y_jp9ReJy0i8KswPrQCDHAgtixCfCGz_6a6n-iA/exec';
// رابط الانضمام للبرامج — سيُستبدل برابط المجموعة المخصص عند توفّره.
const PROGRAM_WHATSAPP_URL = 'https://wa.me/966545946169';
const BORROW_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLScHrKbemhFGiuFSsefHbG8oGibBdYMtDrEQVfufg-e9L0r0dA/viewform';
const QUOTES_SHEET_URL = CLUB_BOOKS_URL;
// Authentication and member moderation belong to the main member backend,
// not the legacy club-books endpoint.
const MAIN_API_ACTIONS = new Set([
  'registerMember', 'loginMember', 'requestRegistrationCode', 'verifyRegistrationCode',
  'requestPasswordReset', 'resetPassword', 'getJoinRequests', 'saveJoinRequest',
  'setJoinRequestStatus', 'getPendingMembers', 'setMemberStatus', 'getApprovedMembers',
  'getClubBooks', 'saveClubBook', 'updateClubBook', 'deleteClubBook', 'restoreClubBook',
  'getDeletedItems', 'deleteArticle', 'restoreArticle', 'deleteQuote', 'restoreQuote',
  'deleteLibraryCategory', 'restoreLibraryCategory', 'deleteRecordedMeeting', 'restoreRecordedMeeting',
  'getConsultations', 'submitConsultation', 'answerConsultation', 'setMemberPhoto', 'getMemberProfile',
  'saveProfile', 'getProfile', 'saveEntry', 'getEntries',
  'getMyBooks', 'saveMyBook', 'deleteMyBook',
  'getReadingTips', 'saveReadingTip', 'deleteReadingTip', 'deleteAllReadingTips',
  'setConsultantStatus', 'setMemberType', 'setSupervisorStatus', 'banMember',
  'getBookSummaries', 'saveBookSummary', 'deleteBookSummary',
  'getReadingLists', 'saveReadingList', 'deleteReadingList',
  'getSelectionQuotes', 'toggleSelectionQuote', 'deleteAllSelectionQuotes', 'deleteAllReadingTips', 'saveSelectionWindow',
  'getAllEntries', 'getWeekArchive', 'archiveWeekEntries', 'startNewWeek', 'deleteAllWeekArchives', 'clearCurrentWeekEntries', 'deleteWeeklyEntry', 'getWeekState', 'saveWeekState', 'getArticleComments', 'saveArticleComment',
  'saveSelectionImagesToDrive', 'uploadImagesToDrive',
  'getWeeklyReports', 'saveWeeklyReport', 'deleteWeeklyReport', 'deleteAllWeeklyReports',
  'describeSpreadsheet', 'organizeSheets', 'dedupeClubBooks', 'getLikes', 'toggleLike',
  'getPersonalBooks', 'savePersonalBook', 'deletePersonalBook', 'uploadFile',
  'getActivities', 'saveActivity', 'deleteActivity',
  'trashAudit', 'repairTrash', 'purgeDeletedItem', 'mailjetHealth',
  'getCompetitions', 'saveCompetition', 'deleteCompetition', 'joinCompetition', 'leaveCompetition'
]);
const SHARED_QUOTES_KEY = 'jalees-shared-quotes-v3';
let deletedQuoteIds = new Set();
let deletedQuoteTexts = new Set();
let deletedClubBookIds = new Set();
let deletedClubBookKeys = new Set();
let deletedArticleIds = new Set();
let deletedRecordedMeetingIds = new Set();
const DEFAULT_MEETING = {
  id: 'meeting-default',
  title: 'مناقشة كتاب: ابني حبيبي',
  description: 'لقاء أسبوعي لأعضاء جليس؛ مساحة للحوار وتبادل الأفكار حول الكتاب.',
  date: '',
  time: '20:00',
  location: 'جمعية التنمية الأهلية بالمريداسية',
  image: '',
  createdAt: 0
};

function mergeQuoteLists(...lists) {
  const out = [];
  const seenText = new Set();
  const seenId = new Set();
  lists.forEach((list) => {
    if (!Array.isArray(list)) return;
    list.forEach((quote) => {
      if (!quote || !quote.text) return;
      const text = normalizeName(quote.text);
      if ((quote.id && deletedQuoteIds.has(String(quote.id))) || deletedQuoteTexts.has(text)) return;
      if (!text || seenText.has(text)) return;
      if (quote.id && seenId.has(quote.id)) return;
      seenText.add(text);
      if (quote.id) seenId.add(quote.id);
      out.push(quote);
    });
  });
  /* الأحدث أولاً: الاقتباسات الجديدة تظهر في المقدمة */
  return out.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

function collectAllMemberQuotes() {
  const out = [];
  try {
    Object.keys(localStorage).forEach((key) => {
      if (!key.startsWith(MEMBER_KEY_PREFIX)) return;
      let parsed = null;
      try { parsed = JSON.parse(localStorage.getItem(key)); } catch (e) { parsed = null; }
      if (!parsed || !Array.isArray(parsed.quotes)) return;
      const memberId = parsed.memberId || key.slice(MEMBER_KEY_PREFIX.length);
      parsed.quotes.forEach((quote) => {
        if (!quote || !quote.text) return;
        /* اقتباس نُشر قديماً بـ «me» يُنسب لصاحبه الأصلي حتى لا يظهر كاقتباسك */
        out.push({ ...quote, authorId: quote.authorId === 'me' ? memberId : quote.authorId });
      });
    });
  } catch (e) {}
  return out;
}

function getLocalSharedQuotes() {
  let stored = [];
  try {
    const raw = localStorage.getItem(SHARED_QUOTES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) stored = parsed;
    }
  } catch (e) {}
  /* الشيت هو المصدر: لا اقتباسات مضمّنة في التطبيق */
  return mergeQuoteLists(stored, collectAllMemberQuotes());
}

function saveLocalSharedQuotes(quotes) {
  try {
    if (Array.isArray(quotes)) {
      localStorage.setItem(SHARED_QUOTES_KEY, JSON.stringify(quotes));
    }
  } catch (e) {}
}

function getStoredSharedQuotes() {
  try {
    const raw = localStorage.getItem(SHARED_QUOTES_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

/* حذف الاقتباسات من كل مكان على هذا الجهاز (الشيت هو المصدر): Member state + الكاش */
function pruneQuotesEverywhere(texts) {
  const isRemoved = (quote) => Boolean(quote && quote.text && texts.has(normalizeName(quote.text)));
  try {
    /* 1. حالة العضو الحالي */
    if (state && Array.isArray(state.quotes) && state.quotes.some(isRemoved)) {
      state.quotes = state.quotes.filter((q) => !isRemoved(q));
      saveState();
    }
    /* 2. سجلات كل الأعضاء الآخرين على هذا الجهاز */
    Object.keys(localStorage).forEach((key) => {
      if (!key.startsWith(MEMBER_KEY_PREFIX)) return;
      let parsed = null;
      try { parsed = JSON.parse(localStorage.getItem(key)); } catch (e) { parsed = null; }
      if (!parsed || !Array.isArray(parsed.quotes)) return;
      const filtered = parsed.quotes.filter((q) => !isRemoved(q));
      if (filtered.length === parsed.quotes.length) return;
      parsed.quotes = filtered;
      localStorage.setItem(key, JSON.stringify(parsed));
    });
  } catch (e) {}
}

const CLUB = {
  name: 'نادي جليس',
  tagline: 'أصدقاء القراءة'
};

/* قائمة أعضاء النادي — الاسم هو العضوية.
   pages = صفحات الأسبوع ١٩٨، lastWeek = صفحات الأسبوع ١٩٧ (من تقرير النادي). */
const MEMBER_COLORS = ['#1E3A2B', '#8C532D', '#A3503B', '#3D5A4C', '#6B4E2E', '#7A4A3A', '#2A4F3B', '#C59B63'];
const MEMBER_ROSTER = [
  ['محمد السحيباني', 750, 760],
  ['عبدالرحمن بن أمين', 650, 700],
  ['عادل الكبير', 679, 653],
  ['خالد الواصل', 600, 672],
  ['راكان الحربي', 455, 600],
  ['رائد القرعاوي', 150, 500],
  ['عمار الفايز', 400, 400],
  ['محمد الضويان', 450, 100],
  ['محمد العميري', 375, 335],
  ['محمد العمر', 287, 582],
  ['باسل الرميح', 500, 406],
  ['نعيم الغضية', 1230, 0],
  ['عبدالعزيز الدوسري', 0, 0],
  ['أسامة الفلاج', 300, 300],
  ['سلطان النصيان', 200, 200],
  ['عبدالرحمن الجريش', 250, 200],
  ['سلطان بن برغش', 400, 300],
  ['عبدالرحمن السيف', 388, 0],
  ['عبدالرحمن الصعب', 0, 700],
  ['عبدالله الزويد', 123, 404],
  ['عبدالرحيم قاعد', 0, 700],
  ['عبدالعزيز الطويان', 247, 127],
  ['أحمد الظاهر', 175, 155],
  ['عبدالله التويجري', 200, 50],
  ['محمد الدبيخي', 80, 70],
  ['خلف الهديي', 190, 60],
  ['عبدالله الشبرمي', 180, 0],
  ['محمد الدخيل', 500, 0],
  ['عبدالعزيز الوهيبي', 135, 108],
  ['مشعل الحفير', 85, 164],
  ['صالح الجاسر', 30, 70],
  ['عبدالرحمن القحطاني', 0, 324],
  ['صالح الضحيان', 0, 0],
  ['بدر الشايعي', 200, 0],
  ['عبدالله المحميد', 70, 0],
  ['سلطان الدبيخي', 0, 0],
  ['بندر الغامدي', 0, 100],
  ['إبراهيم الشويهي', 0, 35],
  ['محمد العليان', 30, 100],
  ['عمر الشعيبي', 0, 149],
  ['محمد العجاجي', 145, 0],
  ['تركي العمران', 53, 61],
  ['عبدالعزيز الهويمل', 111, 0],
  ['عبدالله السعودي', 0, 110],
  ['محمد حمدان', 0, 102],
  ['حكيم الصطامي', 0, 0],
  ['رائد الوسيدي', 0, 0],
  ['إلياس العبيري', 1, 3],
  ['احمد الاكيزم', 0, 0],
  ['عبدالله الفهيد', 20, 20],
  ['عمر القريعان', 50, 0],
  ['معاذ عطافي', 0, 23],
  ['عبدالعزيز العقيل', 0, 0],
  ['يحيى اليحيا', 0, 30],
  ['فهد العوفي', 0, 27],
  ['صالح السمحان', 0, 0],
  ['مهيب الغيثي', 0, 0],
  ['فهد الفلاج', 11, 5],
  ['عمر البقمي', 0, 14],
  ['ابراهيم النغيمشي', 0, 20],
  ['عبدالله المنصور', 0, 15],
  ['عبدالله الرقيعي', 0, 10],
  ['عبدالرحمن الثنيان', 0, 4],
  ['مشرف جليس', 0, 0]
];

const MEMBERS = MEMBER_ROSTER.map(([name, pages, lastWeek], index) => ({
  id: `m${index + 1}`,
  name,
  role: index === 0 ? 'عضو مؤسس' : 'عضو',
  pages,
  lastWeek,
  color: MEMBER_COLORS[index % MEMBER_COLORS.length]
}));

const memberById = (id) => MEMBERS.find((member) => member.id === id) || null;

function normalizeName(value) {
  return String(value || '')
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, '')
    .trim();
}

function normalizeBookTitle(value) {
  return normalizeName(value)
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[.,،؛:!?؟()\[\]{}«»“”'"_\-]/g, '');
}

function findMemberByName(value) {
  const key = normalizeName(value);
  if (!key) return null;
  // Search roster first
  const found = MEMBERS.find((member) => normalizeName(member.name) === key);
  if (found) return found;
  // Search custom members
  const customMembers = JSON.parse(localStorage.getItem('jalees-custom-members') || '[]');
  const customName = customMembers.find((name) => normalizeName(name) === key);
  if (customName) {
    // Create a temporary member object
    return { id: `custom-${normalizeName(customName)}`, name: customName, role: 'عضو', pages: 0, lastWeek: 0, color: MEMBER_COLORS[0], isCustom: true };
  }
  return null;
}

function isGuest() { return !currentMember || currentMember.id === 'guest'; }

function isSupervisor() {
  if (!currentMember) return false;
  const role = String(currentMember.role || '').toLowerCase();
  return role === 'supervisor' || role === 'admin' || role === 'مشرف';
}

/* المستشار: مشرف أو عضو تمت ترقيته من الشيت (role = consultant) */
function canUseReadingLog() {
  if (!currentMember || currentMember.id === 'guest') return false;
  const profile = (state && state.profile) || {};
  if (String(profile.memberType || currentMember.memberType || '').toLowerCase() === 'friend') return false;
  const role = String(profile.role || currentMember.role || '').toLowerCase();
  return role === 'عضو' || role === 'member';
}

function isConsultant() {
  if (!currentMember || currentMember.id === 'guest') return false;
  if (isSupervisor()) return true;
  const role = String(currentMember.role || '').toLowerCase();
  return role === 'مستشار' || role === 'consultant';
}

/* ---- حساب العضو: البريد الإلكتروني + الرمز السري ---- */
let pendingResetEmail = '';
let pendingRegister = null;

function readAccount() {
  try {
    const raw = localStorage.getItem(ACCOUNT_KEY);
    if (!raw) return null;
    const account = JSON.parse(raw);
    return account && account.id ? account : null;
  } catch (error) {
    return null;
  }
}

function persistAccount(account) {
  try {
    if (account) localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
    else localStorage.removeItem(ACCOUNT_KEY);
  } catch (error) {
    /* التخزين غير متاح */
  }
}

function accountToMember(account) {
  const name = String((account && account.name) || 'عضو جليس');
  const rawRole = String((account && account.role) || '').toLowerCase();
  const role = (rawRole === 'supervisor' || rawRole === 'admin') ? 'مشرف' : (rawRole === 'consultant' ? 'مستشار' : 'عضو');
  return {
    id: String(account.id),
    name,
    role,
    email: String(account.email || ''),
    photo: String(account.photo || ''),
    memberType: String(account.memberType || 'member').toLowerCase() === 'friend' ? 'friend' : 'member',
    sessionToken: String(account.authToken || ''),
    pages: 0,
    lastWeek: 0,
    color: MEMBER_COLORS[Math.abs(name.length) % MEMBER_COLORS.length]
  };
}

function cleanServerError(result, fallback) {
  const raw = result && (result.error || result.message);
  const text = String(raw || '').replace(/^Error:\s*/i, '').trim();
  return text || fallback;
}

function setBtnBusy(button, busy, label) {
  if (!button) return;
  if (busy) {
    button.dataset.idleLabel = button.innerHTML;
    button.disabled = true;
    if (label) button.textContent = label;
  } else {
    button.disabled = false;
    if (button.dataset.idleLabel) {
      button.innerHTML = button.dataset.idleLabel;
      delete button.dataset.idleLabel;
    }
  }
}

async function completeLogin(account) {
  persistAccount(account);
  const member = accountToMember(account);
  await setSessionMember(member);
  await enterApp(true);
}

function resetPasswordToggles() {
  $$('.password-toggle').forEach((button) => {
    const input = document.getElementById(button.dataset.togglePassword);
    if (!input) return;
    input.type = 'password';
    button.classList.remove('is-on');
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', 'إظهار الرمز السري');
    const use = button.querySelector('use');
    if (use) use.setAttribute('href', '#i-eye');
  });
}

function bindPasswordToggles() {
  $$('.password-toggle').forEach((button) => {
    button.addEventListener('click', () => {
      const input = document.getElementById(button.dataset.togglePassword);
      if (!input) return;
      const reveal = input.type === 'password';
      input.type = reveal ? 'text' : 'password';
      button.classList.toggle('is-on', reveal);
      button.setAttribute('aria-pressed', String(reveal));
      button.setAttribute('aria-label', reveal ? 'إخفاء الرمز السري' : 'إظهار الرمز السري');
      const use = button.querySelector('use');
      if (use) use.setAttribute('href', reveal ? '#i-eye-off' : '#i-eye');
      try {
        input.focus({ preventScroll: true });
        const end = input.value.length;
        input.setSelectionRange(end, end);
      } catch (error) { /* تجاهل المتصفحات التي لا تدعم التحديد */ }
    });
  });
}

function showGateView(view) {
  const names = ['login', 'register', 'verify', 'pending', 'forgot', 'reset'];
  names.forEach((name) => {
    const form = document.getElementById(`${name}-form`);
    if (form) form.hidden = name !== view;
    const error = document.getElementById(`${name}-error`);
    if (error) error.hidden = true;
  });
  const contact = document.querySelector('#gate-card > .gate-whatsapp');
  if (contact) contact.hidden = view === 'pending';
  resetPasswordToggles();
  const firstInput = document.querySelector(`#${view}-form input`);
  if (firstInput) setTimeout(() => { try { firstInput.focus(); } catch (error) { /* تجاهل */ } }, 60);
}

const seedAuthor = (id) => {
  const member = memberById(id);
  return member
    ? { authorId: member.id, authorName: member.name, color: member.color }
    : { authorId: id, authorName: 'عضو جليس', color: '#1E3A2B' };
};

const LEGACY_BOOKS_SEED = [
  {
    id: 'b1', title: 'حياة في الإدارة', author: 'غازي القصيبي', category: 'إدارة',
    pages: 288, rating: 4.8, available: 2, pick: true, c1: '#1B3A2B', c2: '#2E5A43',
    desc: 'سيرة غازي القصيبي الإدارية وتجاربه في الوزارة والجامعة، بأسلوب يجمع بين الطرفة والدرس، ويقدّم خلاصة سنوات من العمل العام.'
  },
  {
    id: 'b2', title: 'الأيام', author: 'طه حسين', category: 'سيرة',
    pages: 320, rating: 4.7, available: 3, pick: true, c1: '#6B4E2E', c2: '#8C6531',
    desc: 'سيرة طه حسين الذاتية من طفولته في الريف إلى الأزهر ثم السوربون، بأسلوب رائد في السرد العربي الحديث.'
  },
  {
    id: 'b3', title: 'وحي القلم', author: 'مصطفى صادق الرافعي', category: 'أدب',
    pages: 400, rating: 4.6, available: 1, pick: true, c1: '#7A4A3A', c2: '#A3503B',
    desc: 'مقالات الرافعي في الأدب واللغة والحياة، بنثر موسيقي يعيد للكلمة هيبتها، ويوقظ في القارئ حساسية جديدة تجاه الجمال.'
  },
  {
    id: 'b4', title: 'مقدمة ابن خلدون', author: 'عبد الرحمن بن خلدون', category: 'فكر',
    pages: 360, rating: 4.9, available: 0, pick: true, c1: '#243B33', c2: '#3D5A4C',
    desc: 'مختارات من المقدمة في العمران والاجتماع والتاريخ، وأسس علم العمران البشري كما صاغها ابن خلدون قبل قرون.'
  },
  {
    id: 'b5', title: 'رحلة الحاج', author: 'سعد بن أحمد الربيعة', category: 'تاريخ',
    pages: 240, rating: 4.5, available: 2, pick: false, c1: '#3B4A2E', c2: '#5C6B3F',
    desc: 'توثيق لرحلة الحج من بلد الزبير إلى البلد الحرام، بوصف اجتماعي وتاريخي دقيق يستعيد تفاصيل الطريق والناس.'
  },
  {
    id: 'b6', title: 'رجال في الشمس', author: 'غسان كنفاني', category: 'رواية',
    pages: 160, rating: 4.8, available: 1, pick: false, c1: '#4A3328', c2: '#8C532D',
    desc: 'ثلاثة فلسطينيين يحملون حلم العودة في شاحنة صهريج، في رواية عن الانتظار والخيانة والأمل الذي لا يموت.'
  },
  {
    id: 'b7', title: 'موسم الهجرة إلى الشمال', author: 'الطيب صالح', category: 'رواية',
    pages: 192, rating: 4.7, available: 3, pick: false, c1: '#1E3A2B', c2: '#4C6A55',
    desc: 'حكاية مصطفى سعيد بين السودان وإنجلترا، عن الهوية والاستلاب وما تفعله الحضارة بالبشر حين تفقدهم جذورهم.'
  },
  {
    id: 'b8', title: 'العادات الذرية', author: 'جيمس كلير', category: 'تطوير',
    pages: 320, rating: 4.4, available: 2, pick: false, c1: '#8A6A2F', c2: '#C59B63',
    desc: 'دليل عملي لبناء عادات صغيرة تصنع نتائج كبيرة، عبر تغيير البيئة والهوية لا الإرادة وحدها.'
  }
];

/* لا نعرض الكتب التجريبية المضمّنة؛ مكتبة النادي مصدرها الشيت المشترك. */
const BOOKS = [];

const DEFAULT_BOOK_CATEGORIES = [
  'أدب', 'إدارة', 'اقتصاد', 'أسرة وطفولة', 'تاريخ', 'تاريخ إسلامي', 'تاريخ سعودي',
  'تربية', 'تنمية ذاتية', 'تراجم', 'تقنية', 'تعليم', 'تفسير وعلوم القرآن', 'ثقافة عامة',
  'جغرافيا ورحلات', 'حديث وسيرة نبوية', 'حكايات شعبية', 'رواية', 'رواية تاريخية',
  'رياضة', 'سيرة ذاتية', 'شعر', 'صحة', 'علم اجتماع', 'علم نفس', 'علوم', 'فكر وفلسفة',
  'فن ومسرح', 'قصة قصيرة', 'قصص أطفال', 'لغة عربية', 'مذكرات', 'مقالات', 'فنون', 'فقه', 'أخرى'
];

const ARTICLE_CATEGORIES = [
  'الكل',
  'قراءة',
  'تجارب',
  'فكر',
  'رواية',
  'تاريخ',
  'أدب',
  'تطوير ذاتي',
  'شعر',
  'دراسات',
  'طفولة',
  'فلسفة',
  'علوم',
  'سيرة',
  'فنون',
  'النادي',
  'اقتصاد',
  'إدارة',
  'دين',
  'لغة',
  'تراجم',
  'رحلات',
  'صحة',
  'تقنية',
  'مجتمع',
  'قصص',
  'مسرح',
  'نقد',
  'أخرى'
];


/* --------------------------------------------------------------------------
   2. حالة التطبيق والتخزين المحلي
   -------------------------------------------------------------------------- */

/* بيانات كانت مضمّنة في التطبيق قديمًا — الشيت هو المصدر الوحيد الآن،
   فنمسحها من التخزين المحلي عند أول تشغيل. */
const LEGACY_SEED_IDS = new Set(['a1', 'a2', 'a3', 'a4', 'q1', 'q2', 'q3', 'q4', 'q5', 'q6']);

function isLegacySeedItem(item) {
  return Boolean(item && item.id && LEGACY_SEED_IDS.has(String(item.id)));
}

function createInitialState(member) {
  return {
    memberId: member ? member.id : null,
    profile: {
      name: member ? member.name : MEMBERS[0].name,
      role: member ? member.role : 'عضو',
      joined: '٢٠٢٤',
      goal: 200,
      lastWeekPages: member ? member.lastWeek : 0,
      notifications: true,
      photo: member ? String(member.photo || '') : '',
      memberType: member && String(member.memberType || '').toLowerCase() === 'friend' ? 'friend' : 'member'
    },
    /* كل عضو يبدأ بسجل فارغ — Progress يُبنى من قراءاته الفعلية.
       الاقتباسات والمقالات تأتي من الشيت المشترك فقط (لا بيانات مضمّنة). */
    entries: [],
    myBooks: [],
    quotes: [],
    savedQuotes: [],
    likedQuotes: [],
    likedArticles: [],
    likeCounts: { quotes: {}, articles: {} },
    quoteFilter: 'all',
    articles: [],
    savedArticles: [],
    seenQuotes: 0,
    seenArticles: 0,
    seenClubBooks: 0,
    rsvp: false,
    meetings: [],
    recordedMeetings: [],
    boardPeriod: 'week',
    libraryPane: 'club',
    libraryCategory: 'all',
    libraryCategories: [],
    libraryQuery: '',
    myFilter: 'reading',
    articleFilter: 'all',
    articleCategory: 'all',
    articleCategories: [],
    articleFontSize: 16,
    articleReadFontSize: 12,
    articleFontSizes: {},
    quoteFontSizes: {},
    quoteFontSize: 19,
    clubBooks: [],
    personalBooks: []
  };
}

const stateKey = (id) => `${MEMBER_KEY_PREFIX}${id}`;

/* ============================================================================
   مزامنة البيانات مع Google Sheets (السحابة)
   ============================================================================ */
async function cloudRequest(action, data = null, memberId = null) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const savedAccount = readAccount();
    const authToken = String((currentMember && currentMember.sessionToken) || (savedAccount && savedAccount.authToken) || '');
    const endpoint = MAIN_API_ACTIONS.has(action)
      ? APPS_SCRIPT_URL
      : action === 'getQuotes' || action === 'getArticles' || action === 'saveArticle' || action === 'deleteArticle' || action === 'restoreArticle'
      || action === 'deleteQuote' || action === 'restoreQuote'
      || action === 'getDeletedItems' || action === 'restoreLibraryCategory' || action === 'deleteLibraryCategory'
      || action === 'getBookRatings' || action === 'saveBookRating'
      || action === 'getMeetings' || action === 'saveMeeting' || action === 'deleteMeeting'
      || action === 'getRecordedMeetings' || action === 'saveRecordedMeeting' || action === 'deleteRecordedMeeting' || action === 'restoreRecordedMeeting'
      || action === 'getLibraryCategories' || action === 'addLibraryCategory' || action === 'renameLibraryCategory'
      ? CLUB_BOOKS_URL
      : APPS_SCRIPT_URL;
    const query = new URLSearchParams();
    query.set('action', action);
    if (memberId) query.set('memberId', memberId);
    if (authToken) query.set('authToken', authToken);
    // Apps Script may be served through redirects; bust intermediary caches so new rows appear.
    if (!data) query.set('_', String(Date.now()));
    const url = `${endpoint}?${query.toString()}`;

    const requestData = data && typeof data === 'object'
      ? { ...data, ...(authToken ? { authToken } : {}) }
      : data;
    const options = requestData
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `action=${action}&data=${encodeURIComponent(JSON.stringify(requestData))}`,
          signal: controller.signal,
          cache: 'no-store'
        }
      : { signal: controller.signal, cache: 'no-store' };

    const response = await fetch(url, options);
    return await response.json();
  } catch (error) {
    console.error('Cloud request error:', error);
    return { success: false, error: error.message };
  } finally {
    clearTimeout(timer);
  }
}

/* ---- مزامنة ذكية: تُرسل الصفوف الجديدة فقط، مؤجلة ومتسلسلة ----
   السبب: إعادة رفع كل السجلات في كل حفظ كانت تُغرق الموقع بمئات الطلبات. */
const SYNC_KEY_PREFIX = 'jalees-sync-v2:';
const syncKey = (id) => `${SYNC_KEY_PREFIX}${id}`;
let syncState = { profile: false, entries: new Set(), myBooks: new Set(), clubBooks: new Set(), articles: new Set(), personalBooks: new Set() };
let syncTimer = null;
let syncRunning = false;
let syncAgain = false;
let syncBlockedUntil = 0;
let loadedFromCloud = false;

function emptySyncState() {
  return { profile: false, entries: new Set(), myBooks: new Set(), clubBooks: new Set(), articles: new Set(), personalBooks: new Set() };
}

function loadSyncState(memberId) {
  try {
    const raw = localStorage.getItem(syncKey(memberId));
    if (!raw) return emptySyncState();
    const parsed = JSON.parse(raw);
    return {
      profile: Boolean(parsed.profile),
      entries: new Set(parsed.entries || []),
      myBooks: new Set(parsed.myBooks || []),
      clubBooks: new Set(parsed.clubBooks || []),
      articles: new Set(parsed.articles || []),
      personalBooks: new Set(parsed.personalBooks || [])
    };
  } catch (error) {
    return emptySyncState();
  }
}

function persistSyncState(memberId) {
  try {
    localStorage.setItem(syncKey(memberId), JSON.stringify({
      profile: syncState.profile,
      entries: [...syncState.entries],
      myBooks: [...syncState.myBooks],
      clubBooks: [...syncState.clubBooks],
      articles: [...syncState.articles],
      personalBooks: [...syncState.personalBooks]
    }));
  } catch (error) { /* التخزين غير متاح */ }
}

function resetSyncState(memberId) {
  syncState = loadSyncState(memberId);
  /* نقل حالة مزامنة كتب النادي إلى رابط المكتبة الجديد مرة واحدة لكل عضو. */
  const endpointKey = `jalees-club-books-endpoint:${memberId}`;
  let previousEndpoint = null;
  try { previousEndpoint = localStorage.getItem(endpointKey); } catch (error) {}
  if (previousEndpoint !== CLUB_BOOKS_URL) {
    syncState.clubBooks.clear();
    try { localStorage.setItem(endpointKey, CLUB_BOOKS_URL); } catch (error) {}
    persistSyncState(memberId);
  }
}

function myBookSyncKey(book) {
  return `${book.bookId}:${book.status}:${Number(book.currentPage) || 0}`;
}

async function saveProfileToCloud(member) {
  return cloudRequest('saveProfile', {
    memberId: member.id,
    name: member.name,
    role: member.role,
    joined: '٢٠٢٤',
    goal: state.profile.goal,
    lastWeekPages: member.lastWeek,
    notifications: state.profile.notifications
  });
}

async function saveEntryToCloud(member, entry) {
  return cloudRequest('saveEntry', {
    id: entry.id,
    memberId: member.id,
    memberName: state.profile.name,
    bookId: entry.bookId || null,
    bookTitle: entry.bookTitle || '',
    pages: entry.pages,
    date: entry.date,
    createdAt: entry.ts || Date.now(),
    author: entry.author || '',
    idea: entry.idea || '',
    image: entry.image || ''
  });
}

async function saveMyBookRowToCloud(member, book) {
  return cloudRequest('saveMyBook', {
    memberId: member.id,
    memberName: state.profile.name,
    bookId: book.bookId,
    status: book.status,
    currentPage: book.currentPage
  });
}

async function saveClubBookToCloud(member, book) {
  return cloudRequest('saveClubBook', {
    id: book.id,
    memberId: member.id,
    memberName: member.name || state.profile.name,
    title: book.title,
    author: book.author,
    category: book.category,
    coverColor: book.coverColor,
    coverColor2: book.coverColor2 || '',
    coverImage: book.coverImage || '',
    pdfUrl: book.pdfUrl || '',
    borrowable: borrowableEnabled(book) ? 1 : 0,
    report: book.report || '',
    pages: book.pages || 0,
    year: book.year || '',
    createdAt: book.createdAt || Date.now()
  });
}

async function saveArticleToCloud(member, article) {
  return cloudRequest('saveArticle', {
    id: article.id,
    memberId: member.id,
    memberName: state.profile.name,
    title: article.title,
    category: article.category,
    body: article.body,
    excerpt: article.excerpt,
    read: article.read || 3,
    createdAt: article.createdAt || Date.now()
  });
}

async function updateClubBookToCloud(book) {
  return cloudRequest('updateClubBook', {
    id: book.id,
    key: bookKey(book.title, book.author),
    title: book.title,
    author: book.author,
    category: book.category,
    coverColor: book.coverColor || '',
    coverColor2: book.coverColor2 || '',
    report: book.report || '',
    pages: book.pages || 0,
    year: book.year || '',
    coverImage: book.coverImage || '',
    pdfUrl: book.pdfUrl || '',
    borrowable: borrowableEnabled(book) ? 1 : 0,
    updatedAt: Date.now()
  });
}

function scheduleCloudSync(delay = 1200) {
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => { syncTimer = null; runCloudSync(); }, delay);
}

async function runCloudSync() {
  if (!state || !currentMember) return;
  const pendingClubBooks = state.clubBooks.filter((book) => !syncState.clubBooks.has(book.id));
  /* لا تمنع أعطال مزامنة الملف الشخصي رفع كتب النادي إلى خدمتها المستقلة. */
  if (Date.now() < syncBlockedUntil && !pendingClubBooks.length) return;
  if (syncRunning) { syncAgain = true; return; }
  syncRunning = true;
  const member = currentMember;
  const memberId = member.id;
  try {
    for (const book of pendingClubBooks) {
      if (currentMember !== member) return;
      const result = await saveClubBookToCloud(member, book);
      if (!result || result.success === false) {
        syncBlockedUntil = Date.now() + 60000;
        break;
      }
      syncState.clubBooks.add(book.id);
      persistSyncState(memberId);
    }
    if (Date.now() < syncBlockedUntil) return;

    /* مزامنة المقالات الجديدة إلى الشيت */
    const myArticles = (state.articles || []).filter((a) => {
      if (!a || !a.id) return false;
      if (syncState.articles.has(a.id)) return false;
      return isMine(a);
    });
    for (const article of myArticles) {
      if (currentMember !== member) return;
      const result = await saveArticleToCloud(member, article);
      if (!result || result.success === false) { syncBlockedUntil = Date.now() + 60000; break; }
      syncState.articles.add(article.id);
      persistSyncState(memberId);
    }
    if (Date.now() < syncBlockedUntil) return;

    if (!syncState.profile) {
      const result = await saveProfileToCloud(member);
      if (result && result.success !== false) {
        syncState.profile = true;
        persistSyncState(memberId);
      } else {
        syncBlockedUntil = Date.now() + 60000;
        return;
      }
    }

    for (const entry of state.entries) {
      if (currentMember !== member) return;
      if (syncState.entries.has(entry.id)) continue;
      const result = await saveEntryToCloud(member, entry);
      if (!result || result.success === false) { syncBlockedUntil = Date.now() + 60000; break; }
      syncState.entries.add(entry.id);
      persistSyncState(memberId);
    }

    for (const book of state.myBooks) {
      if (currentMember !== member) return;
      const key = myBookSyncKey(book);
      if (syncState.myBooks.has(key)) continue;
      const result = await saveMyBookRowToCloud(member, book);
      if (!result || result.success === false) { syncBlockedUntil = Date.now() + 60000; break; }
      syncState.myBooks.add(key);
      persistSyncState(memberId);
    }

    /* مكتبتي الخاصة — تُرفع للسحابة لتظهر على كل الأجهزة */
    for (const book of (state.personalBooks || [])) {
      if (currentMember !== member) return;
      const bookId = String(book.id || book.bookId || '');
      if (!bookId || syncState.personalBooks.has(bookId)) continue;
      const result = await savePersonalBookToCloud(book);
      if (!result || result.success === false) { syncBlockedUntil = Date.now() + 60000; break; }
      syncState.personalBooks.add(bookId);
      persistSyncState(memberId);
    }

  } catch (error) {
    console.error('Cloud sync error:', error);
  } finally {
    syncRunning = false;
    if (syncAgain && currentMember === member) {
      syncAgain = false;
      scheduleCloudSync(1500);
    }
  }
}

async function loadClubBooksFromCloud(memberId) {
  const result = await cloudRequest('getClubBooks', null, memberId);
  if (result && result.success === true) {
    deletedClubBookIds = new Set((result.deletedIds || []).map(String));
    deletedClubBookKeys = new Set((result.deletedKeys || []).map(String));
  }
  return result && result.success === true && Array.isArray(result.data) ? result.data : null;
}

async function refreshClubBooksFromCloud() {
  const member = currentMember;
  if (!member || !state) return;
  const cloudBooks = await loadClubBooksFromCloud(member.id);
  if (!Array.isArray(cloudBooks) || currentMember !== member || !state) return;

  const merged = new Map();
  const cloudIds = new Set();
  const cloudKeys = new Set();
  cloudBooks.forEach((book) => {
    if (!book || !book.id) return;
    cloudIds.add(String(book.id));
    const key = bookKey(book.title, book.author);
    if (key && key !== '|') cloudKeys.add(key);
    merged.set(String(book.id), book);
    if (member.id !== 'guest') syncState.clubBooks.add(String(book.id));
  });
  /* الشيت هو المصدر القياسي:
     - كتاب محلي لم يصل الشيت بعد (جديد) → نُبقيه ليُرفع لاحقًا
     - كتاب كان مرفوعًا ثم اختفى من الشيت → يختفي من الموقع (حُذف أو ضاع) */
  const vanished = [];
  (state.clubBooks || []).forEach((book) => {
    if (!book || !book.id) return;
    const id = String(book.id);
    const key = bookKey(book.title, book.author);
    if (deletedClubBookIds.has(id)) return;
    if (deletedClubBookKeys.has(key)) return;
    if (cloudIds.has(id)) return;
    if (key && cloudKeys.has(key)) return;
    if (syncState.clubBooks.has(id)) {
      vanished.push(book);
      return;
    }
    merged.set(id, book);
  });
  vanished.forEach((book) => {
    /* ما عدا ذلك: ليس في الشيت = ليس في الموقع */
    syncState.clubBooks.delete(String(book.id));
  });
  deletedClubBookIds.forEach((id) => merged.delete(String(id)));
  /* منع تكرار الكتب: نفس العنوان والمؤلف يظهر مرة واحدة فقط */
  const seenBookKeys = new Set();
  state.clubBooks = [...merged.values()]
    .filter((book) => {
      const key = bookKey(book.title, book.author);
      if (!key || key === '|') return true;
      if (seenBookKeys.has(key)) return false;
      seenBookKeys.add(key);
      return true;
    })
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  if (member.id !== 'guest') {
    persistSyncState(member.id);
    await saveState();
  }
  renderLibrary();
  renderHome();
}

async function loadProfileFromCloud(memberId) {
  const result = await cloudRequest('getProfile', null, memberId);
  if (!result || result.success !== true) return null;
  if (Array.isArray(result.data)) return result.data.length > 0 ? result.data[0] : null;
  return result.data && typeof result.data === 'object' ? result.data : null;
}

async function loadEntriesFromCloud(memberId) {
  const result = await cloudRequest('getEntries', null, memberId);
  return result.success ? result.data : [];
}

async function loadMyBooksFromCloud(memberId) {
  const result = await cloudRequest('getMyBooks', null, memberId);
  return result.success ? result.data : [];
}

/* ---- مكتبتي الخاصة: تُحفظ في السحابة لتنتقل بين الأجهزة ---- */
async function loadPersonalBooksFromCloud(memberId) {
  const result = await cloudRequest('getPersonalBooks', null, memberId);
  return result && result.success === true && Array.isArray(result.data) ? result.data : [];
}

async function savePersonalBookToCloud(book) {
  if (!currentMember || !book) return { success: false };
  return cloudRequest('savePersonalBook', {
    memberId: currentMember.id,
    memberName: state.profile.name,
    bookId: book.id || book.bookId,
    title: book.title || '',
    author: book.author || '',
    pages: Number(book.pages) || 0,
    coverColor: book.coverColor || '',
    coverColor2: book.coverColor2 || '',
    coverImage: book.coverImage || '',
    pdfUrl: book.pdfUrl || '',
    createdAt: book.createdAt || Date.now()
  });
}

async function deletePersonalBookFromCloud(bookId) {
  if (!currentMember) return { success: false };
  return cloudRequest('deletePersonalBook', { memberId: currentMember.id, bookId: String(bookId || '') });
}

/* ---- الإعجابات: حقيقية ومحفوظة في الشيت لكل الأعضاء ---- */
async function refreshLikesFromCloud() {
  const member = currentMember;
  if (!member || !state) return;
  const result = await cloudRequest('getLikes', null, member.id);
  if (!result || result.success !== true || currentMember !== member) return;
  state.likeCounts = {
    quotes: result.quotes || {},
    articles: result.articles || {}
  };
  const mine = result.mine || {};
  state.likedQuotes = Array.isArray(mine.quotes) ? mine.quotes : [];
  state.likedArticles = Array.isArray(mine.articles) ? mine.articles : [];
  saveState();
  renderQuotes();
  renderArticles();
  renderHome();
}

async function toggleCloudLike(type, id) {
  if (!currentMember || currentMember.id === 'guest') {
    showGate('login');
    toast('سجّل دخولك بالبريد والرمز للإعجاب', 'user');
    return;
  }
  const isArticle = type === 'article';
  const bucket = isArticle ? state.likedArticles : state.likedQuotes;
  const counts = isArticle ? state.likeCounts.articles : state.likeCounts.quotes;
  const sid = String(id);
  const wasLiked = bucket.indexOf(sid) >= 0;
  const prevCount = Number(counts[sid] || 0);

  /* تحديث فوري (optimistic) لتجنب البطء */
  if (wasLiked) {
    const idx = bucket.indexOf(sid);
    if (idx >= 0) bucket.splice(idx, 1);
    counts[sid] = Math.max(0, prevCount - 1);
  } else {
    bucket.push(sid);
    counts[sid] = prevCount + 1;
  }
  saveState();
  renderQuotes();
  renderArticles();
  renderHome();
  syncReaderLikeButton(sid);

  const result = await cloudRequest('toggleLike', {
    type: type === 'article' ? 'article' : 'quote',
    id: sid,
    memberId: currentMember.id,
    memberName: currentMember.name
  });
  if (!result || result.success !== true) {
    /* فشل: استعادة */
    if (wasLiked) {
      if (bucket.indexOf(sid) < 0) bucket.push(sid);
    } else {
      const idx = bucket.indexOf(sid);
      if (idx >= 0) bucket.splice(idx, 1);
    }
    counts[sid] = prevCount;
    saveState();
    renderQuotes();
    renderArticles();
    renderHome();
    syncReaderLikeButton(sid);
    toast(cleanServerError(result, 'تعذر حفظ الإعجاب'), 'info');
    return;
  }
  /* مزامنة العدد (بما في ذلك 0) من الخادم */
  counts[sid] = Number(result.likes) || 0;
  const idx = bucket.indexOf(sid);
  if (result.liked) {
    if (idx < 0) bucket.push(sid);
  } else {
    if (idx >= 0) bucket.splice(idx, 1);
  }
  saveState();
  renderQuotes();
  renderArticles();
  renderHome();
  syncReaderLikeButton(sid);
}

function syncReaderLikeButton(articleId) {
  const btn = document.querySelector(`.article-reader [data-action="like-article"][data-id="${CSS.escape(String(articleId))}"]`);
  if (!btn) return;
  const liked = (state.likedArticles || []).includes(String(articleId));
  const count = Number((state.likeCounts && state.likeCounts.articles && state.likeCounts.articles[String(articleId)]) || 0);
  btn.classList.toggle('liked', liked);
  btn.setAttribute('aria-pressed', liked ? 'true' : 'false');
  btn.innerHTML = `<svg class="ic"><use href="#i-heart"/></svg> ${liked ? 'أعجبت' : 'إعجاب'} ${count ? '(' + toAr(count) + ')' : ''}`;
}

/* ---- رفع ملف (PDF) إلى Drive عبر الخادم ---- */
function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('تعذر قراءة الملف'));
    reader.readAsDataURL(file);
  });
}

async function uploadFileToCloud(file) {
  if (!file) return '';
  if (file.size > 20 * 1024 * 1024) throw new Error('حجم الملف كبير — الحد ٢٠ ميجابايت');
  const data = await readFileAsDataUrl(file);
  const result = await cloudRequest('uploadFile', { data, name: file.name || '', mime: file.type || '' });
  if (!result || result.success !== true || !result.url) {
    throw new Error(cleanServerError(result, 'تعذر رفع الملف'));
  }
  return result.url;
}

async function saveJoinRequestToSheet(data) {
  if (!CLUB_BOOKS_URL) return;
  try {
    await fetch(CLUB_BOOKS_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `action=saveJoinRequest&data=${encodeURIComponent(JSON.stringify(data))}`
    });
  } catch (err) {
    console.error('Failed to save join request:', err);
  }
}
async function saveQuoteToSheet(quoteData) {
  if (!QUOTES_SHEET_URL) return;
  try {
    const savedAccount = readAccount();
    const payload = {
      id: quoteData.id || `q-${Date.now()}`,
      created_at: new Date().toLocaleString('ar-SA'),
      author_name: (state && state.profile && state.profile.name) || quoteData.authorName || 'عضو جليس',
      page_number: quoteData.page || '',
      book_title: quoteData.book || '',
      quote_text: quoteData.text || '',
      book_author: quoteData.bookAuthor || '',
      authToken: (currentMember && currentMember.sessionToken) || (savedAccount && savedAccount.authToken) || ''
    };

    await fetch(QUOTES_SHEET_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(JSON.stringify(payload))}`
    });
  } catch (err) {
    console.error('Failed to save quote to sheet:', err);
  }
}

async function loadQuotesFromSheet() {
  if (!QUOTES_SHEET_URL) return null;
  try {
    const response = await fetch(`${QUOTES_SHEET_URL}?action=getQuotes&_=${Date.now()}`, { cache: 'no-store' });
    const result = await response.json();
    if (result && (result.success === true || result.status === 'success') && Array.isArray(result.data)) {
      deletedQuoteIds = new Set((result.deletedIds || []).map(String));
      deletedQuoteTexts = new Set((result.deletedTexts || []).map(normalizeName));
      return result.data.map((q, idx) => {
        const mem = MEMBERS.find((m) => normalizeName(m.name) === normalizeName(q.author_name));
        const matchingBook = [...BOOKS, ...((state && state.clubBooks) || [])]
          .find((book) => normalizeBookTitle(book.title) === normalizeBookTitle(q.book_title));
        return {
          id: q.id || `sheet-${idx}`,
          text: q.quote_text,
          book: q.book_title || 'من هامش القراءة',
          bookAuthor: q.book_author || '',
          bookId: q.book_id || (matchingBook && matchingBook.id) || '',
          page: q.page_number ? String(q.page_number) : '',
          authorId: q.author_id || (mem ? mem.id : 'cloud'),
          authorName: q.author_name || 'عضو جليس',
          color: mem ? mem.color : '#C59B63',
          time: q.created_at || 'مؤخراً',
          likes: 0,
          createdAt: q.created_at ? new Date(q.created_at).getTime() : 0
        };
      }).reverse();
    }
  } catch (err) {
    /* تجاوز في حال تعذر جلب السحابة */
  }
  return null;
}

let lastQuoteSyncAt = 0;

async function syncQuotesFromSheet() {
  const sheetQuotes = await loadQuotesFromSheet();
  if (!sheetQuotes) return; /* فشل الاتصال — نحتفظ بالبيانات الموجودة */

  /* الشيت هو المصدر القياسي: اقتباس كان موجوداً محلياً ثم اختفى من الشيت = محذوف.
     الاقتباسات الجديدة (أقل من ٣ دقائق) تُستثنى ريثما يصلها الشيت. */
  const sheetSet = new Set(sheetQuotes.map((q) => normalizeName(q.text)).filter(Boolean));
  const grace = Date.now() - 180000;
  const removedTexts = new Set(collectAllMemberQuotes().map((q) => {
    const text = normalizeName(q.text);
    if (!text || sheetSet.has(text)) return null;
    if (Number(q.createdAt || 0) > grace) return null;
    return text;
  }).filter(Boolean));

  if (removedTexts.size) pruneQuotesEverywhere(removedTexts);

  /* نستبدل الكاش المشترك بمحتوى الشيت، ثم نعيد الدمج مع ما يظل محلياً */
  saveLocalSharedQuotes(sheetQuotes);
  if (state) {
    state.quotes = getLocalSharedQuotes();
    renderQuotes();
    renderHome();
  }
}

async function loadQuotesFromCloud(memberId) {
  const fromSheet = await loadQuotesFromSheet();
  if (fromSheet && fromSheet.length) return fromSheet;
  const result = await cloudRequest('getQuotes', null, memberId);
  return result.success ? result.data : [];
}

async function loadArticlesFromCloud(memberId) {
  const result = await cloudRequest('getArticles', null, memberId);
  if (result && result.success === true) {
    deletedArticleIds = new Set((result.deletedIds || []).map(String));
  }
  if (!result || result.success !== true || !Array.isArray(result.data)) return null;
  const authorPhotos = result.authorPhotos || {};
  return result.data.map((article) => ({
    ...article,
    authorPhoto: article.authorPhoto || authorPhotos[String(article.memberId || '')] || ''
  }));
}

async function refreshArticlesFromCloud() {
  const member = currentMember;
  if (!member || !state) return;
  const cloudArticles = await loadArticlesFromCloud(member.id);
  if (!Array.isArray(cloudArticles) || currentMember !== member || !state) return;

  /* Map cloud articles to app format */
  const mapped = cloudArticles.map((a) => ({
    id: a.id || `cloud-${Date.now()}`,
    title: a.title || '',
    category: a.category || 'قراءة',
    body: a.body || '',
    excerpt: a.excerpt || (a.body ? String(a.body).replace(/\\s+/g, ' ').slice(0, 118) : ''),
    authorId: a.memberId || 'cloud',
    authorName: a.memberName || 'عضو جليس',
    authorPhoto: a.authorPhoto || '',
    color: '#1E3A2B',
    time: a.createdAt ? new Date(Number(a.createdAt)).toLocaleString('ar-SA') : 'مؤخراً',
    read: Number(a.read) || 3,
    createdAt: articleTimestamp(a)
  }));

  /* Re-try local articles that have not yet reached the shared sheet. */
  const cloudIds = new Set(mapped.map((a) => a.id));
  if (member.id !== 'guest') {
    const pendingArticles = (state.articles || []).filter((article) =>
      article && String(article.id || '').startsWith('a-')
      && !cloudIds.has(article.id)
      && !syncState.articles.has(article.id)
      && isMine(article)
    );
    for (const article of pendingArticles) {
      if (currentMember !== member) return;
      const result = await saveArticleToCloud(member, article);
      if (result && result.success !== false) {
        syncState.articles.add(article.id);
        persistSyncState(member.id);
        cloudIds.add(article.id);
        mapped.push({
          ...article,
          authorId: member.id,
          authorName: article.authorName || member.name,
          createdAt: Number(article.createdAt) || Date.now()
        });
      }
    }
  }

  /* الشيت هو المصدر القياسي: لا مقالات مضمّنة ولا مقالات محلية قديمة */
  const merged = new Map();
  /* المقالات القادمة من الشيت */
  mapped.forEach((a) => {
    if (!a.id) return;
    merged.set(a.id, a);
    if (member.id !== 'guest') syncState.articles.add(a.id);
  });
  /* مقالات محلية لم تصل الشيت بعد (جديدة ونтриفع) — نُبقيها فقط */
  (state.articles || []).forEach((a) => {
    if (!a || !a.id) return;
    if (cloudIds.has(a.id)) return;
    if (!syncState.articles.has(a.id) && isMine(a)) {
      merged.set(a.id, a);
    }
    /* ما عدا ذلك: حُذف من الشيت = يختفي من الموقع */
  });

  deletedArticleIds.forEach((id) => merged.delete(String(id)));

  /* الأحدث أولاً */
  state.articles = [...merged.values()].sort((x, y) => (y.createdAt || 0) - (x.createdAt || 0));

  if (member.id !== 'guest') {
    persistSyncState(member.id);
    await saveState();
  }
  renderArticles();
  renderHome();
}

async function refreshLibraryCategoriesFromCloud() {
  if (!state) return;
  const member = currentMember;
  const result = await cloudRequest('getLibraryCategories');
  if (!result || result.success !== true || !Array.isArray(result.data)) return;
  if (member && currentMember !== member) return;
  state.libraryCategories = [...new Set(result.data.map((name) => String(name || '').trim()).filter(Boolean))];
  if (member && member.id !== 'guest') await saveState();
  renderLibrary();
}

async function loadMeetingsFromCloud() {
  const result = await cloudRequest('getMeetings');
  return result && result.success && Array.isArray(result.data) ? result.data : null;
}

async function refreshMeetingsFromCloud() {
  const member = currentMember;
  if (!member || !state) return;
  const cloudMeetings = await loadMeetingsFromCloud();
  if (!cloudMeetings || currentMember !== member || !state) return;

  const merged = new Map();
  cloudMeetings.forEach((meeting) => {
    if (meeting && meeting.id) merged.set(String(meeting.id), meeting);
  });
  // Keep an unsynced local meeting if network was unavailable during creation.
  (state.meetings || []).forEach((meeting) => {
    if (meeting && meeting.id && !merged.has(String(meeting.id))) merged.set(String(meeting.id), meeting);
  });
  state.meetings = [...merged.values()].sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
  if (member.id !== 'guest') await saveState();
  renderMeetingCard();
}

async function saveMeetingToCloud(meeting) {
  return cloudRequest('saveMeeting', meeting);
}

async function loadRecordedMeetingsFromCloud() {
  const result = await cloudRequest('getRecordedMeetings');
  if (result && result.success === true) {
    deletedRecordedMeetingIds = new Set((result.deletedIds || []).map(String));
  }
  return result && result.success === true && Array.isArray(result.data) ? result.data : null;
}

function recordedMeetingTimestamp(meeting) {
  const value = meeting && (meeting.recordedAt || meeting.createdAt);
  if (value instanceof Date) return value.getTime();
  const number = Number(value);
  if (Number.isFinite(number) && number > 0) return number;
  const parsed = Date.parse(String(value || ''));
  return Number.isFinite(parsed) ? parsed : 0;
}

/* أقسام أرشيف لقاءات النادي */
const MEETING_ARCHIVE_TYPES = ['مناقشات الكتب', 'الزيارات', 'الاستضافات', 'اللقاءات الإثرائية'];

function meetingArchiveTypeOf(item) {
  const value = String((item && item.type) || '').replace(/\s+/g, ' ').trim();
  if (!value) return '';
  const found = MEETING_ARCHIVE_TYPES.find((type) => type === value);
  return found || value;
}

function renderRecordedMeetings(root, meetings) {
  const list = root.querySelector('#recorded-meetings-list');
  if (!list) return;
  const filter = root.dataset ? (root.dataset.meetingFilter || 'all') : 'all';
  const visible = filter === 'all'
    ? meetings
    : meetings.filter((item) => meetingArchiveTypeOf(item) === filter);

  /* شريط الأقسام مع العدّادات */
  const bar = root.querySelector('#recorded-meetings-filters');
  if (bar) {
    const counts = {};
    MEETING_ARCHIVE_TYPES.forEach((type) => { counts[type] = 0; });
    meetings.forEach((item) => {
      const type = meetingArchiveTypeOf(item);
      if (type) counts[type] = (counts[type] || 0) + 1;
    });
    bar.innerHTML = ['all', ...MEETING_ARCHIVE_TYPES].map((key) => {
      const label = key === 'all' ? 'الكل' : key;
      const count = key === 'all' ? meetings.length : (counts[key] || 0);
      return `<button class="chip-filter ${filter === key ? 'active' : ''}" type="button" data-archive-filter="${esc(key)}">${esc(label)} <span class="cat-count">${toAr(count)}</span></button>`;
    }).join('');
    bar.querySelectorAll('[data-archive-filter]').forEach((button) => {
      button.addEventListener('click', () => {
        root.dataset.meetingFilter = button.dataset.archiveFilter;
        renderRecordedMeetings(root, meetings);
      });
    });
  }

  if (!visible.length) {
    list.innerHTML = emptyHTML('calendar', 'لا توجد لقاءات في هذا القسم', 'ستظهر هنا تسجيلات لقاءات جليس السابقة.');
    return;
  }

  list.innerHTML = visible.map((item) => {
    const gallery = Array.isArray(item.images) ? item.images.filter(Boolean) : [];
    const photos = gallery.length ? gallery : (item.image ? [item.image] : []);
    const dateLabel = item.recordedAt ? meetingDateLabel(item.recordedAt) : '';
    const type = meetingArchiveTypeOf(item);
    const galleryMarkup = photos.length
      ? `<div class="archive-gallery${photos.length > 1 ? ' is-multi' : ''}">
          ${photos.slice(0, 5).map((src, index) => `<img src="${esc(imageThumb(src, 420))}" alt="صورة ${toAr(index + 1)} من ${esc(item.title)}" loading="lazy" decoding="async">`).join('')}
          ${photos.length > 5 ? `<span class="archive-gallery-more">+${toAr(photos.length - 5)}</span>` : ''}
        </div>`
      : '<div class="recorded-meeting-placeholder"><svg class="ic"><use href="#i-calendar"/></svg></div>';

    return `
      <article class="recorded-meeting-card${type ? ' has-type' : ''}">
        <div class="recorded-meeting-content">
          <div class="recorded-meeting-head">
            <h3>${esc(item.title || 'لقاء جليس')}</h3>
          </div>
          <div class="recorded-meeting-meta">
            ${dateLabel ? `<span class="rm-pill"><svg class="ic"><use href="#i-calendar"/></svg>${esc(dateLabel)}</span>` : ''}
            ${item.location ? `<span class="rm-pill"><svg class="ic"><use href="#i-pin"/></svg>${esc(item.location)}</span>` : ''}
            ${Number(item.views) > 0 ? `<span class="rm-pill"><svg class="ic"><use href="#i-users"/></svg>${toAr(Number(item.views) || 0)} حاضر</span>` : ''}
          </div>
          ${item.description ? `<div class="rm-desc">
            <p class="recorded-meeting-description" data-action="toggle-meeting-description" data-id="${esc(item.id)}" role="button" tabindex="0" title="اضغط لعرض النص كاملًا">${esc(item.description)}</p>
          </div>
          <button class="recorded-meeting-more" type="button" data-action="expand-meeting-description" data-id="${esc(item.id)}" hidden>اقرأ المزيد</button>` : ''}
          ${item.speaker ? `<div class="recorded-meeting-speaker"><svg class="ic"><use href="#i-user"/></svg><span>${esc(item.speaker)}</span></div>` : ''}
          <div class="recorded-meeting-actions">
            ${photos.length ? `<button class="btn btn-sm btn-ghost archive-view-photos" type="button" data-action="view-archive-photos" data-id="${esc(item.id)}"><svg class="ic"><use href="#i-article"/></svg> الصور${photos.length > 1 ? ' (' + toAr(photos.length) + ')' : ''}</button>` : ''}
            ${isSupervisor() ? `<button class="icon-btn recorded-meeting-edit" type="button" data-action="edit-recorded-meeting" data-id="${esc(item.id)}" aria-label="تعديل اللقاء"><svg class="ic"><use href="#i-edit"/></svg></button>` : ''}
            ${isSupervisor() ? `<button class="icon-btn recorded-meeting-delete" type="button" data-action="delete-recorded-meeting" data-id="${esc(item.id)}" aria-label="حذف اللقاء"><svg class="ic"><use href="#i-trash"/></svg></button>` : ''}
          </div>
        </div>
        <div class="recorded-meeting-media">
          ${galleryMarkup}
          ${type ? `<span class="recorded-meeting-type">${esc(type)}</span>` : ''}
          ${photos.length ? `<button class="recorded-meeting-media-btn" type="button" data-action="view-archive-photos" data-id="${esc(item.id)}" aria-label="عرض صور اللقاء"></button>` : ''}
        </div>
      </article>`;
  }).join('');

  /* زر «اقرأ المزيد» يظهر فقط للوصف المقطوع فعلاً */
  list.querySelectorAll('.recorded-meeting-description').forEach((paragraph) => {
    if (paragraph.scrollHeight <= paragraph.clientHeight + 2) return;
    const card = paragraph.closest('article');
    const button = card ? card.querySelector('.recorded-meeting-more') : null;
    if (button) button.hidden = false;
  });
}

function openArchivePhotosViewer(id) {
  const record = (state.recordedMeetings || []).find((item) => String(item.id) === String(id));
  if (!record) { toast('تعذر فتح الصور', 'info'); return; }
  /* لو قائمة الصور فارغة نستخدم الصورة الأساسية */
  const gallery = (Array.isArray(record.images) ? record.images.filter(Boolean) : [])
    .concat(record.image && !(Array.isArray(record.images) && record.images.includes(record.image)) ? [record.image] : [])
    .filter(Boolean);
  if (!gallery.length) { toast('لا توجد صور لهذا اللقاء', 'info'); return; }
  openSheet(`
    <div class="sheet-head reading-window-viewer-head">
      <div>
        <h2>${esc(record.title || 'صور اللقاء')}</h2>
        <p>${toAr(gallery.length)} صورة</p>
      </div>
      <div class="sheet-head-actions">
        <button class="sheet-back" type="button" data-sheet-back aria-label="رجوع"><svg class="ic"><use href="#i-back"/></svg></button>
        <button class="sheet-close" type="button" data-close-sheet aria-label="إغلاق">
          <svg class="ic"><use href="#i-close"/></svg>
        </button>
      </div>
    </div>
    <div class="archive-photos-viewer">
      ${gallery.map((src, index) => `<img src="${esc(src)}" alt="صورة ${toAr(index + 1)}" loading="lazy" decoding="async">`).join('')}
    </div>`, null, { fullscreen: true, backTo: openMeetingArchiveSheet });
}

function openMeetingArchiveSheet() {
  const localMeetings = (state.recordedMeetings || []).slice().sort((a, b) => recordedMeetingTimestamp(b) - recordedMeetingTimestamp(a));
  openSheet(`
    ${sheetHead('أرشيف النادي', 'كل لقاءات جليس السابقة بصورها ومعلوماتها — مناقشات كتب وزيارات واستضافات', { back: true })}
    <div class="recorded-meetings-toolbar">
      <p>سجلّ النادي الكامل: تضع الإدارة كل لقاء سابق مع صوره وتفاصيله.</p>
      ${isSupervisor() ? `<button class="btn btn-sm btn-primary" type="button" data-action="add-recorded-meeting"><svg class="ic"><use href="#i-plus"/></svg> إضافة لقاء</button>` : ''}

    </div>
    <div class="chips-row" id="recorded-meetings-filters"></div>
    <div id="recorded-meetings-list" class="recorded-meetings-list"><div class="recorded-meetings-loading">جارٍ تحميل الأرشيف…</div></div>`, (root) => {
    renderRecordedMeetings(root, localMeetings);
    loadRecordedMeetingsFromCloud().then(async (cloudMeetings) => {
      if (!cloudMeetings || !root.querySelector('#recorded-meetings-list')) return;
      const byId = new Map(cloudMeetings.filter((item) => item && item.id).map((item) => [String(item.id), item]));
      (state.recordedMeetings || []).forEach((item) => {
        if (item && item.id && !byId.has(String(item.id)) && !deletedRecordedMeetingIds.has(String(item.id))) byId.set(String(item.id), item);
      });
      deletedRecordedMeetingIds.forEach((id) => byId.delete(String(id)));
      state.recordedMeetings = [...byId.values()].sort((a, b) => recordedMeetingTimestamp(b) - recordedMeetingTimestamp(a));
      if (currentMember && currentMember.id !== 'guest') await saveState();
      renderRecordedMeetings(root, state.recordedMeetings);
    });
  }, { backTo: openMoreSheet });
}

function openRecordedMeetingComposer(recordId = '') {
  if (!isSupervisor()) { toast('إضافة اللقاءات للمشرفين فقط', 'info'); return; }
  const editing = recordId ? (state.recordedMeetings || []).find((item) => String(item.id) === String(recordId)) : null;
  if (recordId && !editing) { toast('لم أجد اللقاء', 'info'); return; }
  openSheet(`
    ${sheetHead(editing ? 'تعديل بيانات اللقاء' : 'إضافة لقاء إلى الأرشيف', editing ? 'حدّث العنوان والوصف والصور' : 'سجّل لقاءً سابقًا بعنوانه وصوره التي أُخذت أثناءه')}
    <form id="recorded-meeting-form" class="meeting-form" novalidate>
      <div class="field">
        <label for="recorded-type">قسم الأرشيف</label>
        <select class="input" id="recorded-type">
          ${MEETING_ARCHIVE_TYPES.map((type) => `<option value="${esc(type)}" ${editing && editing.type === type ? 'selected' : ''}>${esc(type)}</option>`).join('')}
        </select>
      </div>
      <div class="field"><label for="recorded-title">عنوان اللقاء</label><input class="input" id="recorded-title" maxlength="300" required placeholder="مثال: مناقشة كتاب بناء الطفل" value="${esc(editing ? editing.title || '' : '')}"></div>
      <div class="field"><label for="recorded-description">نبذة عن اللقاء</label><textarea class="input" id="recorded-description" rows="8" maxlength="7000" placeholder="نبذة قصيرة عن موضوع اللقاء وأهم ما دار فيه">${esc(editing ? editing.description || '' : '')}</textarea></div>
      <div class="meeting-form-row">
        <div class="field"><label>تاريخ اللقاء (ميلادي / هجري)</label>${dateYMDField('recorded-date', 'تاريخ اللقاء')}</div>
        <div class="field"><label for="recorded-speaker">مقدّم اللقاء / الضيف</label><input class="input" id="recorded-speaker" maxlength="100" placeholder="اسم مقدّم اللقاء" value="${esc(editing ? editing.speaker || '' : '')}"></div>
      </div>
      <div class="field"><label for="recorded-location">المكان</label><input class="input" id="recorded-location" maxlength="300" placeholder="مثال: قاعة النادي — القصيم" value="${esc(editing ? editing.location || '' : '')}"></div>
      <div class="field"><label for="recorded-views">عدد الحضور</label><input class="input" id="recorded-views" type="number" min="0" value="${esc(editing ? String(editing.views || 0) : '0')}"></div>
      <div class="field">
        <label>صور اللقاء</label>
        <label class="meeting-upload" for="recorded-image-input"><svg class="ic"><use href="#i-article"/></svg><span>${editing ? 'أضف صورًا إضافية' : 'اختر صور اللقاء'}</span><small>يمكنك اختيار عدة صور دفعة واحدة (حتى ١٢ صورة)</small></label>
        <input id="recorded-image-input" class="meeting-file-input" type="file" accept="image/*" multiple>
        <div id="recorded-gallery" class="archive-gallery-picker"></div>
        <small id="recorded-image-status" class="meeting-image-status"></small>
      </div>
      <button class="btn btn-gold btn-block" type="submit"><svg class="ic"><use href="#i-check"/></svg> ${editing ? 'حفظ التعديلات' : 'نشر في أرشيف النادي'}</button>
    </form>`, (root) => {
    let galleryImages = editing ? (Array.isArray(editing.images) ? editing.images.filter(Boolean).slice() : (editing.image ? [editing.image] : [])) : [];
    initYMDField('recorded-date', editing ? editing.recordedAt || '' : '');
    const fileInput = root.querySelector('#recorded-image-input');
    const gallery = root.querySelector('#recorded-gallery');
    const status = root.querySelector('#recorded-image-status');

    const renderGallery = () => {
      bindGalleryPicker(gallery, galleryImages, renderGallery);
    };

     fileInput.addEventListener('change', async () => {
      const files = [...(fileInput.files || [])].slice(0, 12);
      if (!files.length) return;
      status.textContent = 'جارٍ تجهيز الصور…';
      for (const file of files) {
        try {
          galleryImages.push(await compressMeetingImage(file));
        } catch (error) {
          /* تجاهل الصورة الفاشلة */
        }
      }
      renderGallery();
      status.textContent = galleryImages.length
        ? `${toAr(galleryImages.length)} صورة جاهزة — اضغط على الصورة لتجعلها الأولى`
        : 'تعذر تجهيز الصور';
    });

    root.querySelector('#recorded-meeting-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!isSupervisor()) { toast('إضافة اللقاءات للمشرفين فقط', 'info'); return; }
      const title = root.querySelector('#recorded-title').value.trim();
      const recordedAt = readYMD('recorded-date');
      if (!title || !recordedAt) {
        toast('أكمل العنوان والتاريخ', 'info');
        return;
      }

      const record = {
        id: editing ? String(editing.id) : `recorded-${Date.now()}`,
        title,
        description: root.querySelector('#recorded-description').value.trim(),
        recordedAt,
        speaker: root.querySelector('#recorded-speaker').value.trim(),
        views: Number(root.querySelector('#recorded-views').value) || 0,
        duration: editing ? (editing.duration || '') : '',
        videoUrl: editing ? (editing.videoUrl || '') : '',
        image: galleryImages[0] || '',
        images: galleryImages.slice(),
        type: root.querySelector('#recorded-type').value,
        location: root.querySelector('#recorded-location').value.trim(),
        createdAt: editing ? (editing.createdAt || Date.now()) : Date.now(),
        createdBy: editing ? (editing.createdBy || currentMember.name) : currentMember.name,
        updatedAt: Date.now()
      };

      if (editing) {
        state.recordedMeetings = (state.recordedMeetings || []).map((item) => (String(item.id) === record.id ? record : item));
      } else {
        state.recordedMeetings = [record, ...(state.recordedMeetings || [])];
      }
      await saveState();
      closeSheet();
      const result = await cloudRequest('saveRecordedMeeting', record);
      if (!result || result.success === false) {
        toast('حُفظ اللقاء على هذا الجهاز، وتعذرت مزامنته الآن', 'info');
      } else {
        toast(editing ? 'تم تعديل بيانات اللقاء' : 'تمت إضافة اللقاء إلى الأرشيف', 'calendar');
      }
      openMeetingArchiveSheet();
    });
  });
}

function confirmDeleteRecordedMeeting(id) {
  if (!isSupervisor()) { toast('غير مصرح', 'info'); return; }
  const record = (state.recordedMeetings || []).find((item) => String(item.id) === String(id));
  if (!record) return;
  openConfirm({
    title: 'نقل اللقاء المسجل إلى سلة المحذوفات',
    text: `سيختفي تسجيل «${record.title}» من الأرشيف ويمكن استعادته لاحقًا.`,
    confirmLabel: 'نقل للسلة',
    onConfirm: async () => {
      const result = await cloudRequest('deleteRecordedMeeting', {
        id,
        deletedBy: currentMember ? currentMember.name : 'مشرف'
      });
      if (!result || result.success === false) {
        toast('تعذر نقل التسجيل إلى سلة المحذوفات؛ لم نحذفه.', 'info');
        return;
      }
      deletedRecordedMeetingIds.add(String(id));
      state.recordedMeetings = (state.recordedMeetings || []).filter((item) => String(item.id) !== String(id));
      await saveState();
      openMeetingArchiveSheet();
      toast('نُقل التسجيل إلى سلة المحذوفات', 'trash');
    }
  });
}

function getCurrentMeeting() {
  const meetings = (state && Array.isArray(state.meetings) ? state.meetings : [])
    .filter(Boolean)
    .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
  return meetings[0] || DEFAULT_MEETING;
}

function meetingDateLabel(date) {
  if (!date) return 'موعد اللقاء يحدد قريبًا';
  const raw = date instanceof Date ? date.toISOString() : String(date).trim();
  const datePart = raw.match(/\d{4}-\d{2}-\d{2}/);
  const parsed = datePart ? new Date(`${datePart[0]}T12:00:00`) : new Date(raw);
  if (Number.isNaN(parsed.getTime())) return String(date);
  const greg = new Intl.DateTimeFormat('ar-u-ca-gregory-nu-arab', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  }).format(parsed);
  /* التاريخ الهجري مذكور مع الميلادي ليسهل على الأعضاء */
  const hijri = new Intl.DateTimeFormat('ar-u-ca-islamic-umalqura-nu-arab', {
    day: 'numeric', month: 'long', year: 'numeric'
  }).format(parsed);
  return `${greg} · ${hijri}`;
}

function meetingTimeLabel(time) {
  if (!time) return '';
  const raw = time instanceof Date ? time.toISOString() : String(time).trim();
  // Extract raw HH:MM without timezone conversion (supports "16:23", "16:23:00", ISO with T)
  let match = raw.match(/(?:T|^)(\d{1,2}):(\d{2})(?::\d{2})?/);
  let hourText;
  let minuteText;
  if (match) {
    hourText = match[1];
    minuteText = match[2];
  } else {
    // Fallback only if no raw time found; avoid shifting if raw is Date object from sheet
    return raw.replace(/[A-Z]/g, '').trim();
  }
  const hour = Number(hourText);
  const minute = Number(minuteText);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return raw;
  const hour12 = hour % 12 || 12;
  return `${toAr(hour12)}:${toAr(String(minute).padStart(2, '0'))} ${hour >= 12 ? 'مساءً' : 'صباحاً'}`;
}

function meetingLocationUrl(location) {
  const text = String(location || '').trim();
  if (!text) return '';
  if (normalizeName(text).includes(normalizeName('جمعية التنمية الأهلية ببريدة'))) {
    return 'https://maps.app.goo.gl/coNLQqZzvgE2PBD37';
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(text)}`;
}

function renderMeetingCard() {
  const root = $('#meeting-event-card');
  if (!root || !state) return;
  const meeting = getCurrentMeeting();
  const dateLabel = meetingDateLabel(meeting.date);
  const dateParts = String(dateLabel).split(' · ');
  const gregLabel = dateParts[0] || '';
  const hijriLabel = dateParts[1] || '';
  const timeLabel = meetingTimeLabel(meeting.time || meeting.date);
  const locationUrl = meetingLocationUrl(meeting.location);
  const cropStyle = meeting.image
    ? `object-position:${clamp(Number(meeting.imagePosX) || 50, 0, 100)}% ${clamp(Number(meeting.imagePosY) || 50, 0, 100)}%;transform:scale(${(clamp(Number(meeting.imageScale) || 100, 100, 300) / 100).toFixed(2)})`
    : '';
  const imageMarkup = meeting.image
     ? `<img class="meeting-poster" style="${cropStyle}" src="${esc(imageThumb(meeting.image, 2400))}" alt="إعلان ${esc(meeting.title || 'اللقاء')}" loading="lazy" decoding="async">`
    : `<div class="meeting-poster-placeholder"><svg class="ic"><use href="#i-calendar"/></svg><span>لقاء جليس القادم</span></div>`;

  root.innerHTML = `
    <article class="meeting-card">
      <div class="meeting-poster-wrap">${imageMarkup}</div>
      <div class="meeting-card-content">
        <div class="meeting-card-kicker"><span class="meeting-pulse"></span> اللقاء القادم في جليس <button class="meeting-attendees-icon" type="button" data-action="meeting-attendees" aria-label="المؤكدين حضورهم"><svg class="ic"><use href="#i-users"/></svg><span>${state.rsvp ? '١' : '٠'}</span></button></div>
        <h3>${esc(meeting.title || 'لقاء نادي جليس')}</h3>
        ${meeting.description ? `<p class="meeting-description">${esc(meeting.description)}</p>` : ''}
        <div class="meeting-details-grid">
          <div class="meeting-detail meeting-detail-date"><span class="meeting-detail-icon"><svg class="ic"><use href="#i-calendar"/></svg></span><span><small>التاريخ</small><b class="meeting-date-value">${gregLabel ? `<span class="meeting-date-greg">${esc(gregLabel)}</span>` : ''}${hijriLabel ? `<span class="meeting-date-hijri">${esc(hijriLabel)}</span>` : ''}</b></span></div>
          ${timeLabel ? `<div class="meeting-detail"><span class="meeting-detail-icon"><svg class="ic"><use href="#i-clock"/></svg></span><span><small>الوقت</small><b>${esc(timeLabel)}</b></span></div>` : ''}
          ${meeting.location ? `<a class="meeting-detail meeting-location meeting-detail-link" href="${esc(locationUrl)}" target="_blank" rel="noopener noreferrer"><span class="meeting-detail-icon"><svg class="ic"><use href="#i-pin"/></svg></span><span><small>المكان · افتح الخريطة</small><b>${esc(meeting.location)}</b></span></a>` : ''}
        </div>
        <div class="meeting-card-actions">
          <button class="btn btn-sm btn-primary" type="button" data-action="meeting" data-id="${esc(meeting.id)}">تفاصيل اللقاء</button>
          <button class="btn btn-sm ${state.rsvp ? 'btn-gold' : 'btn-ghost'}" type="button" data-action="meeting-rsvp">${state.rsvp ? 'حضورك مسجّل ✓' : 'سجل حضورك'}</button>
          <button class="btn btn-sm btn-ghost" type="button" data-action="meeting-calendar"><svg class="ic"><use href="#i-calendar"/></svg> أضف إلى التقويم</button>
          ${isSupervisor() ? `<button class="btn btn-sm btn-meeting-add" type="button" data-action="add-meeting"><svg class="ic"><use href="#i-plus"/></svg> إضافة لقاء</button>` : ''}
        </div>
      </div>
    </article>`;
}

function compressMeetingImage(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      let scale = Math.min(1, 2400 / image.width, 2400 / image.height);
      let dataUrl = '';
      for (let attempt = 0; attempt < 12; attempt++) {
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const quality = Math.max(0.78, 0.92 - attempt * 0.03);
        dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length <= 1500000) break;
        scale *= 0.88;
      }
      URL.revokeObjectURL(objectUrl);
      if (!dataUrl || dataUrl.length > 2000000) {
        reject(new Error('تعذر ضغط الصورة للحجم المناسب. اختر صورة أصغر.'));
        return;
      }
      resolve(dataUrl);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('تعذر قراءة الصورة المحددة.'));
    };
    image.src = objectUrl;
  });
}

let currentMember = null;
let state = null;
let approvedMembersCache = [];

/* قصّ يدوي كما في الآيفون: صورة كاملة + إطار قابل للسحب وتغيير الحجم + شبكة + أبعاد بكسل */
function createCropControls(wrap, previewImg, options = {}) {
  const fixedW = Math.round(Number(options.fixedWidth) || 0);
  const fixedH = Math.round(Number(options.fixedHeight) || 0);
  const locked = fixedW > 0 && fixedH > 0;

  const stage = document.createElement('div');
  stage.className = 'drag-crop-stage full-image';
  if (previewImg && previewImg.parentElement === wrap) {
    wrap.insertBefore(stage, previewImg);
    stage.appendChild(previewImg);
  } else {
    wrap.appendChild(stage);
    if (previewImg) stage.appendChild(previewImg);
  }
  previewImg.style.display = 'block';
  previewImg.style.width = '100%';
  previewImg.style.height = 'auto';
  previewImg.style.objectFit = 'contain';

  const box = document.createElement('div');
  box.className = 'drag-crop-box' + (locked ? ' drag-crop-box-locked' : '');
  box.innerHTML = locked
    ? `
    <div class="drag-crop-frame drag-crop-frame-locked" role="application" aria-label="تحريك إطار الصورة">
      <span class="drag-crop-grid"></span>
    </div>
  `
    : `
    <div class="drag-crop-frame" role="application" aria-label="تحديد أطراف الصورة">
      <span class="drag-crop-grid"></span>
      <span class="drag-crop-handle tl"></span><span class="drag-crop-handle tr"></span>
      <span class="drag-crop-handle bl"></span><span class="drag-crop-handle br"></span>
      <span class="drag-crop-handle tm"></span><span class="drag-crop-handle bm"></span>
      <span class="drag-crop-handle lm"></span><span class="drag-crop-handle rm"></span>
    </div>
  `;
  stage.appendChild(box);

  const controls = document.createElement('div');
  controls.className = 'crop-size-controls' + (locked ? ' crop-size-controls-fixed' : '');
  controls.innerHTML = locked
    ? `
    <div class="crop-fixed-size">
      <svg class="ic"><use href="#i-check"/></svg>
      <span>المقاس ثابت <b>${toAr(fixedW)}×${toAr(fixedH)}</b> بكسل</span>
    </div>
    <div class="drag-crop-hint">اسحب الإطار فوق الصورة لاختيار الجزء الذي سيظهر — مقاس الإطار لا يتغيّر.</div>
  `
    : `
    <div class="crop-size-row">
      <label>العرض (بكسل) <input type="number" class="crop-w" min="80" max="1400" step="10" value="640"></label>
      <label>الطول (بكسل) <input type="number" class="crop-h" min="80" max="1400" step="10" value="420"></label>
    </div>
    <div class="crop-size-presets">
      <button type="button" data-preset="640x420">٤:٣ إعلان</button>
      <button type="button" data-preset="1080x1350">٤:٥ بوست</button>
      <button type="button" data-preset="1200x630">١:٢ بطولي</button>
      <button type="button" data-preset="800x800">مربع</button>
    </div>
    <div class="drag-crop-hint">اسحب الإطار لتحديد الجزء المطلوب — أو اكتب العرض والطول يدويًا</div>
  `;
  wrap.appendChild(controls);

  const widthInput = controls.querySelector('.crop-w');
  const heightInput = controls.querySelector('.crop-h');
  const frame = box.querySelector('.drag-crop-frame');
  const crop = {
    width: locked ? fixedW : 640,
    height: locked ? fixedH : 420,
    x: 0.5,
    y: 0.5,
    zoom: 1,
    hFraction: 1,
    locked: locked
  };

  /* حالة الإطار كنِسَب مئوية من الصورة */
  let fx = 0, fy = 0, fw = 100, fh = 100;
  const imageRatio = { w: 1, h: 1 };
  const updateImageRatio = () => {
    if (previewImg && previewImg.naturalWidth && previewImg.naturalHeight) {
      imageRatio.w = previewImg.naturalWidth;
      imageRatio.h = previewImg.naturalHeight;
    }
  };

  /* في الوضع الثابت: أكبر إطار ممكن بنسبة 397:320 في منتصف الصورة */
  const fitLockedFrame = () => {
    if (!locked) return;
    const ratio = (fixedW / fixedH) * (imageRatio.h / imageRatio.w); // نسبة العرض/الطول بالمئوية
    if (ratio >= 1) { fw = 100; fh = 100 / ratio; }
    else { fh = 100; fw = 100 * ratio; }
    fw = clamp(fw, 5, 100);
    fh = clamp(fh, 5, 100);
    fx = (100 - fw) / 2;
    fy = (100 - fh) / 2;
  };

  if (previewImg && previewImg.complete) updateImageRatio();
  if (previewImg) {
    previewImg.addEventListener('load', () => {
      updateImageRatio();
      if (locked) fitLockedFrame();
      paint();
    });
  }

  const paint = () => {
    const maxFx = Math.max(0, 100 - fw);
    const maxFy = Math.max(0, 100 - fh);
    fx = clamp(fx, 0, maxFx);
    fy = clamp(fy, 0, maxFy);
    frame.style.left = fx + '%';
    frame.style.top = fy + '%';
    frame.style.width = fw + '%';
    frame.style.height = fh + '%';
    // نحفظ الموضع كنسبة من المساحة الحرة حتى يطابق القصّ ما يظهر داخل الإطار
    crop.x = maxFx > 0.01 ? fx / maxFx : 0;
    crop.y = maxFy > 0.01 ? fy / maxFy : 0;
    crop.zoom = fw / 100;
    crop.hFraction = fh / 100;
    if (locked) {
      crop.width = fixedW;
      crop.height = fixedH;
      crop.locked = true;
    } else {
      const pxW = Math.round(imageRatio.w * (fw / 100));
      const pxH = Math.round(imageRatio.h * (fh / 100));
      crop.width = clamp(pxW, 80, 1400);
      crop.height = clamp(pxH, 80, 1400);
      if (widthInput) widthInput.value = crop.width;
      if (heightInput) heightInput.value = crop.height;
    }
  };

  if (locked) fitLockedFrame();

  const setPointer = (e, onMove) => {
    e.preventDefault();
    const rect = stage.getBoundingClientRect();
    const startX = e.clientX, startY = e.clientY;
    const oX = fx, oY = fy, oW = fw, oH = fh;
    const move = (ev) => {
      const dx = ((ev.clientX - startX) / rect.width) * 100;
      const dy = ((ev.clientY - startY) / rect.height) * 100;
      onMove(dx, dy, oX, oY, oW, oH);
      paint();
    };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  if (!locked) {
    /* زوايا الأركان — تعديل الطول والعرض مع الحفاظ على الزاوية المقابلة */
    const corner = (name, xDir, yDir) => {
      const el = frame.querySelector(`.drag-crop-handle.${name}`);
      if (!el) return;
      el.addEventListener('pointerdown', (e) => setPointer(e, (dx, dy, oX, oY, oW, oH) => {
        const nW = clamp(xDir > 0 ? oW + dx : oW - dx, 12, 100 - (xDir > 0 ? oX : 0));
        const nH = clamp(yDir > 0 ? oH + dy : oH - dy, 12, 100 - (yDir > 0 ? oY : 0));
        fw = nW; fh = nH;
        if (xDir < 0) fx = clamp(oX + oW - nW, 0, 100 - nW);
        if (yDir < 0) fy = clamp(oY + oH - nH, 0, 100 - nH);
      }));
    };
    corner('tl', -1, -1);
    corner('tr', 1, -1);
    corner('bl', -1, 1);
    corner('br', 1, 1);

    /* المقابض الجانبية */
    const edge = (name, axis, dir) => {
      const el = frame.querySelector(`.drag-crop-handle.${name}`);
      if (!el) return;
      el.addEventListener('pointerdown', (e) => setPointer(e, (dx, dy, oX, oY, oW, oH) => {
        if (axis === 'x') {
          const nW = clamp(dir > 0 ? oW + dx : oW - dx, 12, 100 - (dir > 0 ? oX : 0));
          fw = nW;
          if (dir < 0) fx = clamp(oX + oW - nW, 0, 100 - nW);
        } else {
          const nH = clamp(dir > 0 ? oH + dy : oH - dy, 12, 100 - (dir > 0 ? oY : 0));
          fh = nH;
          if (dir < 0) fy = clamp(oY + oH - nH, 0, 100 - nH);
        }
      }));
    };
    edge('lm', 'x', -1);
    edge('rm', 'x', 1);
    edge('tm', 'y', -1);
    edge('bm', 'y', 1);
  }

  /* تحريك الإطار نفسه */
  frame.addEventListener('pointerdown', (e) => {
    if (e.target.classList.contains('drag-crop-handle')) return;
    setPointer(e, (dx, dy, oX, oY, oW, oH) => {
      fx = clamp(oX + dx, 0, 100 - oW);
      fy = clamp(oY + dy, 0, 100 - oH);
    });
  });

  if (widthInput) {
    widthInput.addEventListener('input', () => {
      const want = clamp(Number(widthInput.value) || 640, 80, 1400);
      fw = clamp((want / Math.max(1, imageRatio.w)) * 100, 12, 100);
      paint();
    });
  }
  if (heightInput) {
    heightInput.addEventListener('input', () => {
      const want = clamp(Number(heightInput.value) || 420, 80, 1400);
      fh = clamp((want / Math.max(1, imageRatio.h)) * 100, 12, 100);
      paint();
    });
  }
  if (!locked) {
    controls.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [w, h] = btn.dataset.preset.split('x').map(Number);
        // اضبط نسبة الإطار على الصورة مع الحفاظ على المركز
        const targetRatio = w / h;
        let newW = fw;
        let newH = newW / targetRatio / (imageRatio.w / imageRatio.h);
        if (newH > 100) { newH = 100; newW = newH * targetRatio * (imageRatio.w / imageRatio.h); }
        fw = clamp(newW, 12, 100);
        fh = clamp(newH, 12, 100);
        fx = clamp(fx + (fw - newW) / 2, 0, 100 - fw);
        fy = clamp(fy + (fh - newH) / 2, 0, 100 - fh);
        paint();
      });
    });
  }
  paint();
  return crop;
}

/* قصّ الصورة فعليًا حسب الجزء المحدد (x/y/zoom) والأبعاد */
function cropImageDataUrl(dataUrl, size) {
  return new Promise((resolve) => {
    if (!dataUrl) { resolve(dataUrl); return; }
    const img = new Image();
    img.onload = () => {
      try {
        const locked = Boolean(size && size.locked);
        const targetW = locked ? Math.round(Number(size.width)) : clamp(Number(size && size.width) || 640, 80, 1400);
        const targetH = locked ? Math.round(Number(size.height)) : clamp(Number(size && size.height) || 420, 80, 1400);
        const zoom = clamp(Number(size && size.zoom) || 1, 0.05, 1);
        const hFraction = clamp(Number(size && size.hFraction) || zoom, 0.05, 1);
        const cropW = Math.max(1, Math.min(img.width, Math.round(img.width * zoom)));
        const cropH = Math.max(1, Math.min(img.height, Math.round(img.height * hFraction)));
        const maxX = Math.max(0, img.width - cropW);
        const maxY = Math.max(0, img.height - cropH);
        const x = clamp(Math.round((Number(size && size.x) || 0) * maxX), 0, maxX);
        const y = clamp(Math.round((Number(size && size.y) || 0) * maxY), 0, maxY);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, targetW);
        canvas.height = Math.max(1, targetH);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, x, y, cropW, cropH, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      } catch (e) { resolve(dataUrl); }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

/* ============================================================================
   التاريخ: ميلادي وهجري مع تزامن فوري بينهما
   ============================================================================ */
const HIJRI_MONTH_NAMES = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
const GREG_MONTH_NAMES = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

/* ميلادي → هجري (تقويم أم القرى عبر Intl) */
function toHijriParts(date) {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      year: 'numeric', month: 'numeric', day: 'numeric'
    }).formatToParts(date);
    const get = (type) => Number((parts.find((p) => p.type === type) || {}).value);
    const y = get('year'); const m = get('month'); const d = get('day');
    if (!y || !m || !d) return null;
    return { y: y, m: m, d: d };
  } catch (error) {
    return null;
  }
}

/* هجري → ميلادي (بحث قصير حول التاريخ التقريبي) */
function fromHijriParts(y, m, d) {
  if (!y || !m || !d) return null;
  if (m < 1 || m > 12) return null;
  /* يوم يوليان تقريبي: ١ محرم ١ هـ = 1948439.5 */
  const jd = Math.floor((y - 1) * 354.36708 + (m - 1) * 29.53058 + (d - 1) + 1948439.5);
  const approx = new Date((jd - 2440587.5) * 86400000);
  const base = new Date(approx.getFullYear(), approx.getMonth(), approx.getDate());
  for (let delta = -5; delta <= 5; delta++) {
    const candidate = new Date(base.getFullYear(), base.getMonth(), base.getDate() + delta);
    const h = toHijriParts(candidate);
    if (h && h.y === y && h.m === m && h.d === d) return candidate;
  }
  return null;
}

function gregDaysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

function hijriDaysInMonth(year, month) {
  const first = fromHijriParts(year, month, 1);
  let nextYear = year; let nextMonth = month + 1;
  if (nextMonth > 12) { nextMonth = 1; nextYear += 1; }
  const next = fromHijriParts(nextYear, nextMonth, 1);
  if (!first || !next) return 30;
  return Math.max(29, Math.round((next.getTime() - first.getTime()) / 86400000));
}

function toISODate(date) {
  if (!date) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseISODate(value) {
  const text = String(value || '').trim();
  const match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

function dateYMDField(idPrefix, label) {
  return `
  <span class="ymd-group" role="group" aria-label="${label || 'التاريخ'}" id="${idPrefix}-group">
    <span class="ymd-cal">
      <button type="button" class="ymd-cal-btn is-active" data-cal="greg">ميلادي</button>
      <button type="button" class="ymd-cal-btn" data-cal="hijri">هجري</button>
    </span>
    <label>سنة <select class="input ymd-y" id="${idPrefix}-y"></select></label>
    <label>شهر <select class="input ymd-m" id="${idPrefix}-m"></select></label>
    <label>يوم <select class="input ymd-d" id="${idPrefix}-d"></select></label>
    <input type="hidden" id="${idPrefix}-hidden">
    <small class="ymd-alt" id="${idPrefix}-alt"></small>
  </span>`;
}

/* تهيئة حقل التاريخ: تعبئة + تزامن بين التقويمين */
function initYMDField(idPrefix, initialValue) {
  const group = document.getElementById(`${idPrefix}-group`);
  if (!group) return;
  const ySel = document.getElementById(`${idPrefix}-y`);
  const mSel = document.getElementById(`${idPrefix}-m`);
  const dSel = document.getElementById(`${idPrefix}-d`);
  const hidden = document.getElementById(`${idPrefix}-hidden`);
  const alt = document.getElementById(`${idPrefix}-alt`);
  if (!ySel || !mSel || !dSel || !hidden) return;

  let cal = 'greg';
  let current = parseISODate(initialValue) || new Date();

  const fill = () => {
    const h = toHijriParts(current) || { y: 1447, m: 1, d: 1 };
    const g = { y: current.getFullYear(), m: current.getMonth() + 1, d: current.getDate() };
    const view = cal === 'hijri' ? h : g;
    const other = cal === 'hijri' ? g : h;

    const years = [];
    for (let y = view.y - 8; y <= view.y + 8; y++) years.push(y);
    ySel.innerHTML = years.map((y) => `<option value="${y}" ${y === view.y ? 'selected' : ''}>${toAr(y)}</option>`).join('');

    const monthNames = cal === 'hijri' ? HIJRI_MONTH_NAMES : GREG_MONTH_NAMES;
    mSel.innerHTML = monthNames.map((name, index) => `<option value="${index + 1}">${esc(name)}</option>`).join('');
    mSel.value = String(view.m);

    const maxDays = cal === 'hijri' ? hijriDaysInMonth(view.y, view.m) : gregDaysInMonth(view.y, view.m);
    const days = [];
    for (let d = 1; d <= maxDays; d++) days.push(d);
    dSel.innerHTML = days.map((d) => `<option value="${d}">${toAr(d)}</option>`).join('');
    dSel.value = String(Math.min(view.d, maxDays));

    alt.textContent = cal === 'hijri'
      ? `يوافق ${toAr(other.d)} ${GREG_MONTH_NAMES[other.m - 1]} ${toAr(other.y)} م`
      : `يوافق ${toAr(other.d)} ${HIJRI_MONTH_NAMES[other.m - 1]} ${toAr(other.y)} هـ`;

    hidden.value = toISODate(current);
  };

  const apply = () => {
    const y = Number(ySel.value);
    const m = Number(mSel.value);
    const d = Number(dSel.value);
    if (cal === 'greg') {
      current = new Date(y, m - 1, d);
    } else {
      const converted = fromHijriParts(y, m, d);
      if (!converted) { fill(); return; }
      current = converted;
    }
    fill();
  };

  ySel.addEventListener('change', apply);
  mSel.addEventListener('change', apply);
  dSel.addEventListener('change', apply);
  group.querySelectorAll('[data-cal]').forEach((button) => {
    button.addEventListener('click', () => {
      cal = button.dataset.cal === 'hijri' ? 'hijri' : 'greg';
      group.querySelectorAll('[data-cal]').forEach((item) => item.classList.toggle('is-active', item === button));
      fill();
    });
  });

  fill();
}

function readYMD(idPrefix) {
  const hidden = document.getElementById(`${idPrefix}-hidden`);
  if (hidden && hidden.value) return hidden.value;
  const y = document.getElementById(`${idPrefix}-y`);
  const m = document.getElementById(`${idPrefix}-m`);
  const d = document.getElementById(`${idPrefix}-d`);
  if (!y || !m || !d) return '';
  const mm = String(m.value).padStart(2, '0');
  const dd = String(d.value).padStart(2, '0');
  return `${y.value}-${mm}-${dd}`;
}

function cacheApprovedMembers(list) {
  if (Array.isArray(list)) approvedMembersCache = list.slice();
}
function photoByName(name) {
  const key = normalizeName(name);
  if (!key) return '';
  if (currentMember && normalizeName(currentMember.name) === key) {
    return (state && state.profile && state.profile.photo) || currentMember.photo || '';
  }
  const found = approvedMembersCache.find((m) => normalizeName(m.name) === key);
  if (found && found.photo) return String(found.photo);
  return '';
}

function memberPhoto(name, explicitPhoto) {
  if (explicitPhoto) return explicitPhoto;
  return photoByName(name) || '';
}

async function refreshApprovedMembersCache() {
  try {
    const result = await cloudRequest('getApprovedMembers');
    if (result && result.success === true && Array.isArray(result.data)) {
      cacheApprovedMembers(result.data);
      syncProfileRole(result.data);
      return result.data;
    }
  } catch (error) { /* تجاهل */ }
  return [];
}

/* مزامنة صفتي (عضو/صديق) مع اختيار المشرف عند القبول */
function syncProfileRole(approved) {
  if (!state || !currentMember || currentMember.id === 'guest' || !Array.isArray(approved)) return;
  const record = approved.find((item) => normalizeName(item.name) === normalizeName(currentMember.name));
  if (!record) return;
  const role = record.role === 'supervisor' ? 'مشرف' : (record.role === 'consultant' ? 'مستشار' : 'عضو');
  const memberType = record.memberType === 'friend' ? 'friend' : 'member';
  if (state.profile.role === role && state.profile.memberType === memberType) return;
  state.profile.role = role;
  state.profile.memberType = memberType;
  saveState();
  renderProfile();
}

/* ترحيل بيانات النسخة القديمة — فقط للعضو الذي يطابق اسمه اسم الملف الشخصي المحفوظ. */
function readLegacyFor(member) {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (normalizeName(parsed && parsed.profile && parsed.profile.name) !== normalizeName(member.name)) return null;
    localStorage.removeItem(LEGACY_KEY);
    return parsed;
  } catch (error) {
    return null;
  }
}

async function loadStateFor(member) {
  const base = createInitialState(member);
  let parsed = null;
  loadedFromCloud = false;

  /* 1. أولوية للتخزين المحلي — بيانات المستخدم الحالية لا تُمسح أبداً */
  try {
    const raw = localStorage.getItem(stateKey(member.id));
    if (raw) parsed = JSON.parse(raw);
  } catch (error) {
    parsed = null;
  }
  if (!parsed) parsed = readLegacyFor(member);

  /* 2. إذا لم تكن هناك بيانات محلية، جلب من السحابة كبديل */
  if (!parsed || Object.keys(parsed).length <= 1) {
    try {
      const cloudLoad = Promise.all([
        loadProfileFromCloud(member.id),
        loadEntriesFromCloud(member.id),
        loadMyBooksFromCloud(member.id),
        loadPersonalBooksFromCloud(member.id),
        loadQuotesFromCloud(member.id),
        loadArticlesFromCloud(member.id),
        loadClubBooksFromCloud(member.id)
      ]);
      /* مهلة قصوى: لا نُجمّد الدخول أكثر من ٤ ثوانٍ لو كان الاتصال بطيئاً */
      const timeout = new Promise((resolve) => setTimeout(() => resolve(null), 4000));
      const cloudData = await Promise.race([cloudLoad, timeout]);
      if (!cloudData) throw new Error('cloud load timeout');
      const [profile, entries, myBooks, personalBooks, quotes, articles, clubBooks] = cloudData;

      if (profile) {
        loadedFromCloud = true;
        parsed = {
          profile: {
            name: profile.name || member.name,
            role: profile.role || member.role,
            joined: profile.joined || '٢٠٢٤',
            goal: Number(profile.goal) || 200,
            lastWeekPages: Number(profile.lastWeekPages) || member.lastWeek,
            notifications: profile.notifications !== 'false'
          },
          entries: Array.isArray(entries) ? entries : [],
          myBooks: Array.isArray(myBooks) ? myBooks : [],
          personalBooks: Array.isArray(personalBooks) ? personalBooks : [],
          quotes: mergeQuoteLists(getLocalSharedQuotes(), Array.isArray(quotes) ? quotes : []),
          articles: Array.isArray(articles) && articles.length ? articles : base.articles,
          clubBooks: Array.isArray(clubBooks) ? clubBooks : [],
          savedQuotes: [],
          likedQuotes: [],
          savedArticles: [],
          seenQuotes: 0,
          seenArticles: 0,
          seenClubBooks: 0
        };
      }
    } catch (error) {
      console.error('Cloud load failed:', error);
    }
  }

  if (!parsed) {
    return {
      ...base,
      quotes: mergeQuoteLists(getLocalSharedQuotes(), base.quotes)
    };
  }

  return {
    ...base,
    ...parsed,
    memberId: member.id,
    profile: {
      ...base.profile,
      ...(parsed.profile || {}),
      name: member.name,
      role: member.role,
      lastWeekPages: member.lastWeek
    },
    entries: (Array.isArray(parsed.entries) ? parsed.entries : []).map((entry) => {
      const copy = { ...(entry || {}) };
      delete copy.minutes;
      return copy;
    }),
    myBooks: Array.isArray(parsed.myBooks) ? parsed.myBooks : [],
    clubBooks: Array.isArray(parsed.clubBooks) ? parsed.clubBooks : [],
    personalBooks: Array.isArray(parsed.personalBooks) ? parsed.personalBooks : [],
    quotes: mergeQuoteLists(
      getLocalSharedQuotes(),
      (Array.isArray(parsed.quotes) ? parsed.quotes : []).filter((q) => !isLegacySeedItem(q))
    ),
    articles: (Array.isArray(parsed.articles) ? parsed.articles : []).filter((a) => !isLegacySeedItem(a)),
    savedQuotes: Array.isArray(parsed.savedQuotes) ? parsed.savedQuotes : [],
    likedQuotes: Array.isArray(parsed.likedQuotes) ? parsed.likedQuotes : [],
    savedArticles: Array.isArray(parsed.savedArticles) ? parsed.savedArticles : [],
    seenQuotes: Number(parsed.seenQuotes) || 0,
    seenArticles: Number(parsed.seenArticles) || 0,
    seenClubBooks: Number(parsed.seenClubBooks) || 0,
    meetings: Array.isArray(parsed.meetings) ? parsed.meetings : []
  };
}

async function saveState() {
  if (!state || !currentMember) return;
  if (currentMember.id === 'guest') return; /* لا نحفظ حالة الزائر */
  /* 1. الحفظ المحلي فوري ومتزامن — يضمن ظهور البيانات فوراً في اللوحة */
  try {
    localStorage.setItem(stateKey(currentMember.id), JSON.stringify(state));
  } catch (error) {
    /* التخزين غير متاح — يستمر التطبيق في الذاكرة */
  }
  /* 2. المزامنة مع السحابة في الخلفية — مؤجلة ولا تعيق الواجهة إطلاقاً */
  scheduleCloudSync();
}

/* --------------------------------------------------------------------------
   3. حسابات القراءة
   -------------------------------------------------------------------------- */
const getBook = (id) => BOOKS.find((b) => b.id === id)
  || (state && state.clubBooks ? state.clubBooks.find((b) => b.id === id) : null)
  || (state && state.personalBooks ? state.personalBooks.find((b) => b.id === id) : null);
const getMyBook = (id) => state.myBooks.find((b) => b.bookId === id);

const cloudBookRatingsCache = new Map();

function getBookRatings(bookId) {
  try {
    const raw = localStorage.getItem(`jalees-book-ratings:${bookId}`);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* use in-memory cloud cache below */ }
  return cloudBookRatingsCache.get(String(bookId)) || [];
}

function saveBookRating(bookId, rating, review) {
  if (!currentMember || currentMember.id === 'guest') return Promise.resolve({ success: false, error: 'guest' });
  const ratings = getBookRatings(bookId);
  const existing = ratings.findIndex((r) => r.memberId === currentMember.id);
  const entry = { memberId: currentMember.id, memberName: state.profile.name, rating, review, createdAt: Date.now() };
  if (existing >= 0) ratings[existing] = entry;
  else ratings.push(entry);
  cloudBookRatingsCache.set(String(bookId), ratings);
  try { localStorage.setItem(`jalees-book-ratings:${bookId}`, JSON.stringify(ratings)); } catch (e) {}
  return cloudRequest('saveBookRating', { bookId, ...entry });
}

async function refreshBookRatingsFromCloud() {
  const member = currentMember;
  const result = await cloudRequest('getBookRatings');
  if (!result || result.success !== true || !Array.isArray(result.data)) return;

  const cloudByBook = new Map();
  result.data.forEach((rating) => {
    if (!rating || !rating.bookId || !rating.memberId) return;
    const key = String(rating.bookId);
    if (!cloudByBook.has(key)) cloudByBook.set(key, []);
    cloudByBook.get(key).push({
      ...rating,
      rating: Number(rating.rating) || 0,
      createdAt: Number(rating.createdAt) || 0
    });
  });

  const keys = new Set([...cloudByBook.keys()]);
  try {
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith('jalees-book-ratings:')) keys.add(key.slice('jalees-book-ratings:'.length));
    });
  } catch (e) {}

  for (const bookId of keys) {
    const mergedByMember = new Map();
    (cloudByBook.get(bookId) || []).forEach((rating) => mergedByMember.set(String(rating.memberId), rating));
    const localRatings = getBookRatings(bookId);
    localRatings.forEach((rating) => {
      if (!rating || !rating.memberId) return;
      const key = String(rating.memberId);
      const cloudRating = mergedByMember.get(key);
      if (!cloudRating || Number(rating.createdAt || 0) > Number(cloudRating.createdAt || 0)) {
        mergedByMember.set(key, rating);
      }
    });
    const merged = [...mergedByMember.values()].sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
    cloudBookRatingsCache.set(String(bookId), merged);
    if (member && member.id !== 'guest') {
      try { localStorage.setItem(`jalees-book-ratings:${bookId}`, JSON.stringify(merged)); } catch (e) {}
    }
  }

  // Push locally cached reviews that are not yet present in the shared sheet.
  if (member && member.id !== 'guest') {
    const cloudKeys = new Set(result.data.map((rating) => `${rating.bookId}:${rating.memberId}:${rating.createdAt}`));
    const pending = [];
    keys.forEach((bookId) => {
      getBookRatings(bookId).forEach((rating) => {
        const key = `${bookId}:${rating.memberId}:${rating.createdAt}`;
        if (!cloudKeys.has(key)) pending.push({ bookId, ...rating });
      });
    });
    for (const rating of pending) await cloudRequest('saveBookRating', rating);
  }
}

function getAverageRating(bookId, seedRating) {
  const ratings = getBookRatings(bookId);
  if (!ratings.length) return seedRating || 0;
  const sum = ratings.reduce((s, r) => s + (r.rating || 0), 0);
  return (sum / ratings.length).toFixed(1);
}

function isMine(item) {
  if (!item || !currentMember) return false;
  if (item.authorId === currentMember.id) return true;
  if (item.authorId === 'me' && (!item.authorName || normalizeName(item.authorName) === normalizeName(currentMember.name))) return true;
  if (item.authorName && normalizeName(item.authorName) === normalizeName(currentMember.name)) return true;
  return false;
}

function authorNameOf(item) {
  return isMine(item) ? state.profile.name : ((item && item.authorName) || 'عضو جليس');
}

function authorColorOf(item) {
  if (isMine(item)) return '#C59B63';
  if (item && item.color) return item.color;
  const m = item && item.authorName ? MEMBERS.find((mem) => normalizeName(mem.name) === normalizeName(item.authorName)) : null;
  return m ? m.color : '#1E3A2B';
}

function weekEntries() {
  if (!state || !Array.isArray(state.entries)) return [];
  const start = toISO(startOfWeek());
  const end = toISO(addDays(startOfWeek(), 6));
  return state.entries
    .filter((entry) => entry.date >= start && entry.date <= end)
    .sort((a, b) => (a.date === b.date ? b.ts - a.ts : b.date.localeCompare(a.date)));
}

function weekStats() {
  const entries = weekEntries();
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = toISO(addDays(startOfWeek(), index));
    const pages = entries.filter((entry) => entry.date === date).reduce((sum, entry) => sum + Number(entry.pages || 0), 0);
    return { date, pages, label: ['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'][index] };
  });
  return {
    pages: entries.reduce((sum, entry) => sum + Number(entry.pages || 0), 0),
    sessions: entries.length,
    days
  };
}

function streakDays() {
  const days = new Set(state.entries.map((entry) => entry.date));
  let cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  if (!days.has(toISO(cursor))) cursor = addDays(cursor, -1);
  let streak = 0;
  while (days.has(toISO(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function allMembers(period = state.boardPeriod) {
  const myWeekPages = weekStats().pages;
  const list = MEMBERS.map((member) => {
    const isMe = Boolean(currentMember && member.id === currentMember.id);
    const pages = period === 'week'
      ? Number(member.pages || 0) + (isMe ? myWeekPages : 0)
      : Number(member.lastWeek || 0);
    return { ...member, pages, isMe };
  });
  return list.sort((a, b) => b.pages - a.pages);
}

function yearDay() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  return Math.floor((now - start) / 86400000);
}

function weekNumber() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const days = Math.floor((now - start) / 86400000);
  return Math.ceil((days + start.getDay() + 1) / 7);
}

/* --------------------------------------------------------------------------
   4. قوالب مشتركة
   -------------------------------------------------------------------------- */
/* صورة مصغّرة أخفّ للقوائم — لا نحمّل الصورة بالحجم الكامل في كل مكان */
function imageThumb(url, width = 480) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  if (/lh3\.googleusercontent\.com/i.test(raw)) {
    if (/=s0\b/i.test(raw)) return raw.replace(/=s0\b/i, `=w${width}`);
    return raw.replace(/=w\d+/, `=w${width}`);
  }
  return raw;
}

/* درجة أفتح من لون hex — لوني غلاف الكتاب */
function shadeHex(hex, ratio = 0.32) {
  const value = String(hex || '').trim();
  const match = value.match(/^#?([0-9a-f]{6})$/i);
  if (!match) return null;
  const num = parseInt(match[1], 16);
  const mix = (channel) => Math.round(channel + (255 - channel) * ratio);
  const r = mix((num >> 16) & 255);
  const g = mix((num >> 8) & 255);
  const b = mix(num & 255);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase()}`;
}

/* لونا غلاف الكتاب — موحّدان على كل الأجهزة */
function bookCoverColors(book) {
  const source = book || {};
  if (source.coverColor) {
    return {
      start: source.coverColor,
      end: source.coverColor2 || shadeHex(source.coverColor, 0.3) || '#3D5A4C'
    };
  }
  return {
    start: source.c1 || '#1E3A2B',
    end: source.c2 || '#3D5A4C'
  };
}

/* مفتاح الكتاب — العنوان + المؤلف (لمنع التكرار) */
function bookKey(title, author) {
  const clean = (value) => String(value || '')
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  return `${clean(title)}|${clean(author)}`;
}

function coverHTML(book, thumbWidth = 480) {
  if (book.coverImage) {
    return `
      <div class="cover cover-image" aria-label="غلاف ${esc(book.title)}">
        <img class="cover-image-source" src="${esc(imageThumb(book.coverImage, thumbWidth))}" alt="غلاف كتاب ${esc(book.title)}" loading="lazy" decoding="async">
        <span class="cover-frame" aria-hidden="true"></span>
      </div>`;
  }
  const { start: coverStart, end: coverEnd } = bookCoverColors(book);
  return `
    <div class="cover" style="background:linear-gradient(150deg, ${coverStart}, ${coverEnd})">
      <span class="cover-frame" aria-hidden="true"></span>
      <div class="cover-kicker">نادي جليس</div>
      <div>
        <div class="cover-mark">ج</div>
        <div class="cover-title">${esc(book.title)}</div>
        <div class="cover-author">${esc(book.author)}</div>
      </div>
    </div>`;
}

function avatarHTML(name, color, cls = 'avatar-mini', photo = '') {
  const resolvedPhoto = memberPhoto(name, photo);
  const safePhoto = /^data:image\/(?:jpeg|png|webp);base64,/i.test(String(resolvedPhoto || '')) ? String(resolvedPhoto) : '';
  const src = safePhoto ? safePhoto : (resolvedPhoto ? imageThumb(resolvedPhoto, 120) : '');
  return `<span class="${cls}" style="background:linear-gradient(135deg, ${color}, #14291D)">${src ? `<img class="avatar-photo-image" src="${esc(src)}" alt="صورة ${esc(name)}" loading="lazy" decoding="async">` : esc(initials(name))}</span>`;
}

function articleAuthorPhoto(article) {
  if (!article) return '';
  return (isMine(article) && state && state.profile && state.profile.photo)
    || (isMine(article) && currentMember && currentMember.photo)
    || article.authorPhoto
    || '';
}

function memberRowHTML(member, rank, options = {}) {
  const me = member.isMe ? ' is-me' : '';
  const top = rank <= 3 ? ' is-top' : '';
  const max = options.max || Math.max(1, ...allMembers().map((m) => m.pages));
  const bar = options.bar
    ? `<div class="board-bar"><span style="width:${Math.round((member.pages / max) * 100)}%"></span></div>`
    : '';
  return `
    <div class="board-row${me}${top}">
      <span class="board-rank">${toAr(rank)}</span>
      ${avatarHTML(member.name, member.color, 'board-avatar', memberPhoto(member.name, member.photo))}
      <div class="board-info">
        <button class="board-member-name" type="button" data-action="open-member-profile" data-name="${esc(member.name)}">${esc(member.name)}${member.isMe ? ' · أنت' : ''}</button>
        <span>${member.isMe ? 'وردك هذا الأسبوع' : esc(member.role)}</span>
        ${bar}
      </div>
      <div class="board-pages"><strong>${toAr(member.pages)}</strong><span>صفحة</span></div>
    </div>`;
}

function emptyHTML(icon, title, text) {
  return `
    <div class="empty">
      <svg class="ic"><use href="#i-${icon}"/></svg>
      <h4>${esc(title)}</h4>
      <p>${esc(text)}</p>
    </div>`;
}

function miniStatHTML(value, label, note) {
  return `<div class="mini-stat"><strong>${toAr(value)}</strong><span>${esc(label)}</span>${note ? `<small>${esc(note)}</small>` : ''}</div>`;
}

/* --------------------------------------------------------------------------
   5. الرئيسية
   -------------------------------------------------------------------------- */
/* كل المقالات المنشورة في المجلة — تظهر لجميع الزوار والأعضاء */
function visibleMemberArticles() {
  return state && Array.isArray(state.articles)
    ? state.articles.slice().sort((a, b) => articleTimestamp(b) - articleTimestamp(a))
    : [];
}

const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

/* تاريخ طويل بصيغة: 7 نوفمبر 2026 */
function formatLongDate(value) {
  const raw = value instanceof Date ? value : new Date(Number(value) || Date.parse(String(value || '')));
  if (!Number.isFinite(raw.getTime()) || raw.getTime() <= 0) return '';
  return `${raw.getDate()} ${AR_MONTHS[raw.getMonth()]} ${raw.getFullYear()}`;
}

function articleDateLabel(article, options = {}) {
  const stamp = articleTimestamp(article);
  if (!stamp) return article && article.time ? String(article.time) : '';
  const now = new Date();
  const date = new Date(stamp);
  const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  let base = '';
  if (sameDay(date, now)) {
    const diffMinutes = Math.max(0, Math.floor((now.getTime() - stamp) / 60000));
    if (diffMinutes < 1) base = 'الآن';
    else if (diffMinutes < 60) base = `قبل ${toAr(diffMinutes)} دقيقة`;
    else base = `قبل ${toAr(Math.floor(diffMinutes / 60))} ساعة`;
  } else {
    const diffDays = Math.floor((now.getTime() - stamp) / 86400000);
    if (diffDays >= 0 && diffDays < 7) {
      base = new Intl.DateTimeFormat('ar-u-ca-gregory-nu-arab', { weekday: 'long' }).format(date);
    } else {
      base = toAr(formatLongDate(stamp));
    }
  }
  if (options.withTime) {
    const t = timeLabel(stamp);
    if (t) base = `${base} · ${t}`;
  }
  return base;
}

/* وقت الاقتباس: إن كان نصًا تاريخيًا نعرضه بالصيغة الطويلة، وإلا نُبقيه كما هو */
function parseArabicDateValue(value) {
  const text = String(value || '')
    .replace(/[\u200E\u200F\u202A-\u202E]/g, '')
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/ص|م/g, (part) => part === 'ص' ? 'AM' : 'PM')
    .trim();
  const match = text.match(/(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{4})[\s،,]*(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?/);
  if (!match) return NaN;
  let hour = Number(match[4]) || 0;
  const meridiem = match[7];
  if (meridiem === 'PM' && hour < 12) hour += 12;
  if (meridiem === 'AM' && hour === 12) hour = 0;
  return new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]), hour, Number(match[5]) || 0, Number(match[6]) || 0).getTime();
}

function quoteDateLabel(quote) {
  if (!quote) return '';
  let parsed = Number(quote.createdAt) || 0;
  if (!parsed) {
    const idMatch = String(quote.id || '').match(/^q-(\d{10,13})$/);
    if (idMatch) parsed = Number(idMatch[1]);
  }
  if (!parsed) parsed = parseArabicDateValue(quote.time || quote.created_at);
  if (!Number.isFinite(parsed) || parsed <= 0) return String(quote.time || '');
  const now = new Date();
  const date = new Date(parsed);
  const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (sameDay(date, now)) {
    const diffMinutes = Math.max(0, Math.floor((now.getTime() - parsed) / 60000));
    if (diffMinutes < 1) return 'الآن';
    if (diffMinutes < 60) return `قبل ${toAr(diffMinutes)} دقيقة`;
    return `قبل ${toAr(Math.floor(diffMinutes / 60))} ساعة`;
  }
  const diffDays = Math.floor((now.getTime() - parsed) / 86400000);
  if (diffDays >= 0 && diffDays < 7) {
    return new Intl.DateTimeFormat('ar-u-ca-gregory-nu-arab', { weekday: 'long' }).format(date);
  }
  return toAr(formatLongDate(parsed));
}

function articleTimestamp(article) {
  const value = article && article.createdAt;
  if (value instanceof Date) return value.getTime();
  const numeric = Number(value);
  if (Number.isFinite(numeric) && numeric > 0) return numeric;
  const parsed = Date.parse(String(value || ''));
  if (Number.isFinite(parsed)) return parsed;
  // Legacy locally-created article IDs include their creation timestamp (a-<milliseconds>).
  const idTimestamp = String(article && article.id || '').match(/(\d{10,})$/);
  return idTimestamp ? Number(idTimestamp[1]) : 0;
}

function renderHome() { if (!state) return;
  const firstName = state.profile.name.trim().split(/\s+/)[0] || 'عضو جليس';

  const latestQuotes = $('#home-latest-quotes');
  if (latestQuotes) {
    const quotes = (state.quotes || []).slice(0, 1);
    latestQuotes.innerHTML = quotes.length
      ? quotes.map((quote, idx) => quoteCardHTML(quote, { compact: true, latest: idx === 0, rank: idx + 1, number: quoteSerialNumber(quote) })).join('')
      : '';
  }

  $('#today-label').textContent = new Intl.DateTimeFormat('ar-u-ca-gregory-nu-arab', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  }).format(new Date());
  $('#home-first-name').textContent = firstName;

  const featuredBooks = [...(state.clubBooks || []), ...BOOKS.filter((book) => book.pick)].slice(0, 4);
  $('#home-books').innerHTML = featuredBooks.map((book) => `
    <button class="book-mini" type="button" data-action="book" data-id="${book.id}" aria-label="${esc(book.title)}">
      ${coverHTML(book)}
      <h4>${esc(book.title)}</h4>
      <p>${esc(book.author)}</p>
    </button>`).join('');

  const article = visibleMemberArticles()[0];
  $('#home-article').innerHTML = article ? `
    <div class="ha-thumb"><svg class="ic"><use href="#i-article"/></svg></div>
    <div class="ha-body">
      <span class="chip chip-soft">${esc(article.category)}</span>
      <h4>${esc(article.title)}</h4>
      <p class="ha-excerpt">${esc((article.excerpt || article.body || '').slice(0, 150))}${(article.excerpt || article.body || '').length > 150 ? '…' : ''}</p>
      <div class="ha-meta"><button class="ha-author" type="button" data-action="open-member-profile" data-name="${esc(authorNameOf(article))}">${esc(authorNameOf(article))}</button><span>·</span><span>${toAr(article.read || 3)} دقائق قراءة</span></div>
    </div>` : emptyHTML('article', 'لا مقالات متاحة حاليًا', 'ستظهر هنا أحدث مقالات أعضاء جليس.');
  $('#home-article').dataset.action = article ? 'open-article' : '';
  if (article) $('#home-article').dataset.id = article.id;

  renderMeetingCard();

  renderHomeConsultations();
  loadHomeConsultations();
  renderHomeStats();

  updateHeaderAvatar();
}

function renderHomeStats() {
  const set = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = toAr(value); };
  set('stat-quotes', getLocalSharedQuotes().length);
  set('stat-articles', (state && Array.isArray(state.articles) ? state.articles : []).length);
  set('stat-books', (state && Array.isArray(state.clubBooks) ? state.clubBooks : []).length + BOOKS.length);
  const members = (approvedMembersCache || []).filter((m) => m && m.name);
  set('stat-members', members.filter((m) => String(m.memberType || '').toLowerCase() !== 'friend').length);
  set('stat-friends', members.filter((m) => String(m.memberType || '').toLowerCase() === 'friend').length);
}

/* ---- لوحة المستشار: أحدث الاستشارات التي لم يُجب عليها أحد ---- */
let homeConsultationsFetchedAt = 0;

function renderHomeConsultations(consultations) {
  const section = $('#home-consultations');
  const list = $('#home-consultations-list');
  if (!section || !list) return;
  if (!isConsultant()) {
    section.hidden = true;
    list.innerHTML = '';
    return;
  }
  section.hidden = false;
  if (!Array.isArray(consultations)) return;
  const pending = consultations.filter((item) => item && !item.answer).slice(0, 3);
  if (!pending.length) {
    list.innerHTML = emptyHTML('check', 'لا استشارات بانتظار الرد', 'كل الأسئلة الحالية تمت الإجابة عليها.');
    return;
  }
  list.innerHTML = pending.map((item) => `
    <button class="home-consultation-item" type="button" data-action="open-consultations">
      <div class="hc-top"><strong>${esc(item.memberName || 'عضو جليس')}</strong><time>${esc(consultationDateLabel(item.askedAt))}</time></div>
      <p>${esc(item.question || '')}</p>
      <span class="hc-link">اكتب الإجابة <svg class="ic"><use href="#i-chevron-left"/></svg></span>
    </button>`).join('');
}

async function loadHomeConsultations(force = false) {
  const section = $('#home-consultations');
  if (!section) return;
  if (!isConsultant()) {
    section.hidden = true;
    return;
  }
  section.hidden = false;
  if (!force && Date.now() - homeConsultationsFetchedAt < 45000) return;
  homeConsultationsFetchedAt = Date.now();
  const result = await cloudRequest('getConsultations', null, currentMember.id);
  if (!result || result.success !== true || !Array.isArray(result.data)) return;
  renderHomeConsultations(result.data);
}

/* --------------------------------------------------------------------------
   6. القراءات — السجل ولوحة الأعضاء
   -------------------------------------------------------------------------- */
function renderReadings() {
  if (!state) return;
  // index.html (النسخة المنشورة) لا يحتوي شاشة "القراءات" — تجنب التعطل.
  if (!$('#readings-week-badge')) return;
  const stats = weekStats();
  const goal = Number(state.profile.goal) || 200;
  const remaining = Math.max(0, goal - stats.pages);
  const percent = Math.round(clamp(stats.pages / goal, 0, 1) * 100);
  const streak = streakDays();

  $('#readings-week-badge').textContent = `الأسبوع ${toAr(weekNumber())}`;
  $('#log-stats').innerHTML = [
    miniStatHTML(stats.pages, 'صفحة هذا الأسبوع', `٪${toAr(percent)} من هدفك`),
    miniStatHTML(stats.sessions, 'جلسة قراءة', `${toAr(streak)} ${streak === 1 ? 'يوم' : 'أيام'} متتالية`),
    miniStatHTML(remaining, 'صفحة متبقية', `هدفك ${toAr(goal)} صفحة`)
  ].join('');

  renderLogStamp();
  renderBookOptions();
  renderWeekChart(stats);
  renderEntries(stats);
  renderBoard();
}

function renderLogStamp() {
  const now = new Date();
  const dateEl = $('#log-stamp-date');
  const timeEl = $('#log-stamp-time');
  if (dateEl) {
    dateEl.textContent = new Intl.DateTimeFormat('ar-u-ca-gregory-nu-arab', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    }).format(now);
  }
  if (timeEl) {
    timeEl.textContent = new Intl.DateTimeFormat('ar-u-ca-gregory-nu-arab', {
      hour: 'numeric', minute: '2-digit'
    }).format(now);
  }
}

function timeLabel(ts) {
  if (!ts) return '';
  return new Intl.DateTimeFormat('ar-u-ca-gregory-nu-arab', {
    hour: 'numeric', minute: '2-digit'
  }).format(new Date(ts));
}

function renderBookOptions() {
  const list = $('#log-book-list');
  if (!list) return;
  const mine = state.myBooks.map((item) => ({
    book: getBook(item.bookId),
    status: item.status
  })).filter((item) => item.book);
  mine.sort((a, b) => (a.status === 'reading' ? -1 : 1) - (b.status === 'reading' ? -1 : 1));

  const mineIds = new Set(mine.map((item) => item.book.id));
  const rest = [...(state.clubBooks || []), ...BOOKS].filter((book) => !mineIds.has(book.id));

  list.innerHTML = [
    ...mine.map((item) => `<option value="${esc(item.book.title)}">${esc(item.book.author)}${item.status === 'reading' ? ' · أقرأه الآن' : ''}</option>`),
    ...rest.map((book) => `<option value="${esc(book.title)}">${esc(book.author)}</option>`)
  ].join('');
}

function renderWeekChart(stats) {
  const max = Math.max(10, ...stats.days.map((day) => day.pages));
  const today = toISO(new Date());
  $('#week-chart').innerHTML = stats.days.map((day) => {
    const height = day.pages ? Math.max(10, Math.round((day.pages / max) * 82)) : 5;
    const classes = ['chart-day'];
    if (day.pages) classes.push('has-value');
    if (day.date === today) classes.push('is-today');
    return `
      <div class="${classes.join(' ')}">
        <div class="chart-bar" style="height:${height}%">
          ${day.pages ? `<span class="chart-value">${toAr(day.pages)}</span>` : ''}
        </div>
        <span class="chart-label">${day.label}</span>
      </div>`;
  }).join('');
}

function renderEntries(stats) {
  const entries = weekEntries();
  $('#entries-count').textContent = entries.length
    ? `${toAr(entries.length)} ${entries.length === 1 ? 'جلسة' : 'جلسات'} · ${toAr(stats.pages)} صفحة`
    : 'لا توجد جلسات مسجّلة بعد';

  if (!entries.length) {
    $('#entries-list').innerHTML = emptyHTML('book', 'صفحة بيضاء تنتظرك', 'سجّل أول جلسة قراءة هذا الأسبوع وابدأ سلسلتك.');
    return;
  }

  $('#entries-list').innerHTML = entries.map((entry) => {
    const book = getBook(entry.bookId);
    const title = book ? book.title : (entry.bookTitle || 'قراءة حرة');
    const c1 = book ? book.c1 : '#24462F';
    const c2 = book ? book.c2 : '#3D5A4C';
    return `
      <article class="entry">
        <span class="entry-cover" style="background:linear-gradient(150deg, ${c1}, ${c2})">${esc(title.charAt(0))}</span>
        <div class="entry-body">
          <div class="entry-top">
            <h4>${esc(title)}</h4>
            <span>${dayLabel(entry.date)}${entry.ts ? ` · ${timeLabel(entry.ts)}` : ''}</span>
          </div>
          <div class="entry-meta"><span><b>${toAr(entry.pages)}</b> صفحة</span>${!book && entry.bookTitle ? '<span class="entry-free">قراءة حرة</span>' : ''}</div>
          ${entry.note ? `<p class="entry-note">${esc(entry.note)}</p>` : ''}
        </div>
        <button class="entry-del" type="button" data-action="del-entry" data-id="${entry.id}" aria-label="حذف السجل">
          <svg class="ic"><use href="#i-trash"/></svg>
        </button>
      </article>`;
  }).join('');
}

function podiumHTML(members) {
  const first = members[0];
  const second = members[1];
  const third = members[2];
  const column = (member, rank) => {
    if (!member) return '';
    return `
      <div class="podium-col ${rank === 1 ? 'is-first' : ''} ${member.isMe ? 'is-me' : ''}">
        ${rank === 1 ? '<span class="podium-crown"><svg class="ic"><use href="#i-trophy"/></svg></span>' : ''}
        <span class="podium-medal">${toAr(rank)}</span>
        ${avatarHTML(member.name, member.color, 'podium-avatar')}
        <button class="podium-name" type="button" data-action="open-member-profile" data-name="${esc(member.name)}">${esc(member.name)}</button>
        <div class="podium-pages">${toAr(member.pages)}<span> صفحة</span></div>
        ${member.isMe ? '<span class="podium-you">أنت</span>' : ''}
      </div>`;
  };
  return [column(second, 2), column(first, 1), column(third, 3)].filter(Boolean).join('');
}

function renderBoard() {
  if (!state) return;
  if (!$('#board-podium')) return;
  const period = state.boardPeriod;
  const members = allMembers(period);
  const total = members.reduce((sum, member) => sum + Number(member.pages || 0), 0);
  const max = Math.max(1, ...members.map((member) => member.pages));

  $('#board-total').textContent = toAr(total);
  $('#board-podium').innerHTML = podiumHTML(members);
  $('#board-list').innerHTML = members.slice(3).map((member, index) =>
    memberRowHTML(member, index + 4, { bar: true, max })
  ).join('') || emptyHTML('users', 'لا قراءات بعد', 'سجّل وردك لتظهر في اللوحة.');

  const percent = clamp(Math.round((total / CLUB_GOAL) * 100), 0, 100);
  $('#club-goal-bar').style.width = `${percent}%`;
  $('#club-goal-label').textContent = `${toAr(total)} / ${toAr(CLUB_GOAL)}`;
  $('#club-goal-note').textContent = total >= CLUB_GOAL
    ? 'اكتمل هدف النادي… أسبوع قرائي استثنائي.'
    : `بقي ${toAr(CLUB_GOAL - total)} صفحة ليكتمل هدف النادي هذا الأسبوع.`;

  $$('#period-seg button').forEach((button) => {
    const active = button.dataset.period === period;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', active ? 'true' : 'false');
  });
}

/* --------------------------------------------------------------------------
   7. الاقتباسات
   -------------------------------------------------------------------------- */
function quoteSerialNumber(quote) {
  const quotes = state && Array.isArray(state.quotes) ? state.quotes : [];
  const index = quotes.findIndex((item) => item.id === quote.id);
  // الاقتباسات مرتبة من الأحدث إلى الأقدم؛ لذا نعكس الفهرس ليبدأ الأقدم بالرقم ١.
  return index < 0 ? 1 : quotes.length - index;
}

function quoteCardHTML(quote, options = {}) {
  const saved = state.savedQuotes.includes(quote.id);
  const liked = state.likedQuotes.includes(quote.id);
  const likes = Number((state.likeCounts && state.likeCounts.quotes && state.likeCounts.quotes[quote.id]) || 0);
  const name = authorNameOf(quote);
  const color = authorColorOf(quote);
  const canDelete = isSupervisor() || isMine(quote);
  const ownSize = Number((state.quoteFontSizes || {})[quote.id] || 0);
  const textSize = ownSize || clamp(Number(state.quoteFontSize) || 19, 14, 28);
  const textStyle = ownSize ? ` style="font-size:${textSize}px"` : '';
  const compact = Boolean(options.compact);
  const cardClasses = `quote-card${compact ? ' quote-card-compact' : ' quote-card-numbered'}${options.latest ? ' quote-latest' : ''}`;
  return `
    <article class="${cardClasses}">
      ${compact ? `<div class="home-quote-eyebrow"><span class="quote-number-stamp"><b class="quote-number-badge">${toAr(options.number || quoteSerialNumber(quote))}</b><img class="quote-number-image" src="quote-marks.svg" alt="" aria-hidden="true"></span>${options.latest ? '<span class="quote-new-badge">جديد</span>' : ''}</div>` : `<div class="quote-serial"><span class="quote-number-stamp"><b class="quote-number-badge">${toAr(options.number || quoteSerialNumber(quote))}</b><img class="quote-number-image" src="quote-marks.svg" alt="" aria-hidden="true"></span></div>`}
      <p class="quote-text${quote.text && quote.text.length > 240 ? ' is-long' : ''}" data-quote-body="${esc(quote.id)}"${textStyle}>${esc(quote.text)}</p>
      ${quote.text && quote.text.length > 240 ? `<button class="quote-more" type="button" data-action="expand-quote" data-id="${esc(quote.id)}">قراءة المزيد</button>` : ''}
      <div class="quote-source">
        <span class="quote-source-text">
          <span class="quote-source-book">${esc(quote.book || 'من هامش القراءة')}</span>${quote.bookAuthor ? `<span class="quote-source-author"> · ${esc(quote.bookAuthor)}</span>` : ''}${quote.page ? `<span class="quote-source-page"> · ص ${esc(quote.page)}</span>` : ''}
        </span>
        <span class="quote-font-controls" role="group" aria-label="حجم خط الاقتباس">
          <button type="button" class="font-size-btn" data-font-quote="${esc(quote.id)}" data-font-step="-1" aria-label="تصغير خط الاقتباس">أ−</button>
          <button type="button" class="font-size-btn" data-font-quote="${esc(quote.id)}" data-font-step="1" aria-label="تكبير خط الاقتباس">أ+</button>
        </span>
      </div>
      <div class="quote-foot">
        <div class="quote-author">
          <button class="quote-author-link" type="button" data-action="open-member-profile" data-name="${esc(name)}">
            ${avatarHTML(name, color)}
            <div><strong>${esc(name)}${isMine(quote) ? ' · أنت' : ''}</strong><small>${esc(quoteDateLabel(quote))}</small></div>
          </button>
        </div>
        <div class="quote-actions">
          <button type="button" data-action="like-quote" data-id="${quote.id}" class="quote-like${liked ? ' active' : ''}" aria-label="إعجاب بالاقتباس" aria-pressed="${liked ? 'true' : 'false'}">
            <svg class="ic"><use href="#i-heart"/></svg><span class="like-count">${toAr(likes)}</span>
          </button>
          <button type="button" data-action="save-quote" data-id="${quote.id}" class="${saved ? 'saved' : ''}" aria-label="حفظ الاقتباس">
            <svg class="ic"><use href="#i-bookmark"/></svg>
          </button>
          <button type="button" data-action="share-quote" data-id="${quote.id}" aria-label="مشاركة الاقتباس">
            <svg class="ic"><use href="#i-share"/></svg>
          </button>
          ${canDelete ? `<button type="button" data-action="delete-quote" data-id="${quote.id}" class="danger" aria-label="حذف الاقتباس">
            <svg class="ic"><use href="#i-trash"/></svg>
          </button>` : ''}
        </div>
      </div>
    </article>`;
}

function renderQuotes() {
  if (!state) return;
  const allowedFilters = ['all', 'mine', 'saved', 'popular'];
  const filter = allowedFilters.includes(state.quoteFilter) ? state.quoteFilter : 'all';
  $$('#quote-filters button').forEach((button) => {
    const active = button.dataset.qfilter === filter;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', active ? 'true' : 'false');
  });

  let list = state.quotes;
  if (filter === 'mine') list = list.filter((quote) => isMine(quote));
  if (filter === 'saved') list = list.filter((quote) => state.savedQuotes.includes(quote.id));
  if (filter === 'popular') {
    const counts = (state.likeCounts && state.likeCounts.quotes) || {};
    list = list.slice().sort((a, b) => {
      const likesA = Number(counts[a.id] || 0);
      const likesB = Number(counts[b.id] || 0);
      return likesB - likesA || (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0);
    });
  }

  const labels = {
    all: ['فنجان قهوة وهامش', 'شارك أول اقتباس يوقفك عند كتاب.'],
    mine: ['لم تنشر اقتباساً بعد', 'اضغط «اقتبس» وشارك جملة من كتابك.'],
    saved: ['لا اقتباسات محفوظة', 'احفظ ما يلامسك لتعود إليه لاحقاً.'],
    popular: ['لا توجد إعجابات بعد', 'ستظهر هنا أكثر الاقتباسات إعجابًا من الأعضاء.']
  };

  $('#quotes-feed').innerHTML = list.length
    ? list.map((quote) => quoteCardHTML(quote, { number: quoteSerialNumber(quote) })).join('')
    : emptyHTML('quote', labels[filter][0], labels[filter][1]);
}

/* --------------------------------------------------------------------------
   8. المكتبة ومكتبتي
   -------------------------------------------------------------------------- */
function renderLibrary() {
  if (!state) return;
  renderCategoryChips();
  renderClubBooks();
  renderMyBooks();

  $$('#library-seg button').forEach((button) => {
    const active = button.dataset.lseg === `pane-${state.libraryPane}`;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  $('#pane-club').hidden = state.libraryPane !== 'club';
  $('#pane-mine').hidden = state.libraryPane !== 'mine';
  $('#pane-club').classList.toggle('active', state.libraryPane === 'club');
  $('#pane-mine').classList.toggle('active', state.libraryPane === 'mine');

  $$('#my-filters button').forEach((button) => {
    const active = button.dataset.mfilter === state.myFilter;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', active ? 'true' : 'false');
  });
}

function getLibraryCategoryOptions() {
  const configured = Array.isArray(state.libraryCategories) && state.libraryCategories.length
    ? state.libraryCategories
    : DEFAULT_BOOK_CATEGORIES;
  const values = [...configured, ...BOOKS.map((book) => book.category), ...(state.clubBooks || []).map((book) => book.category)];
  const unique = new Map();
  values.forEach((value) => {
    const name = String(value || '').trim();
    const key = normalizeName(name);
    if (name && key && !unique.has(key)) unique.set(key, name);
  });
  return [...unique.values()];
}

function renderCategoryChips() {
  if (!state) return;
  const container = $('#category-chips');
  if (!container) return;
  const usedCategories = [...new Set([...BOOKS, ...(state.clubBooks || [])].map((book) => book.category).filter(Boolean))];
  const categories = ['all', ...usedCategories];
  container.hidden = state.libraryCategory === 'all' && !state.libraryQuery.trim();
  container.innerHTML = categories.map((category) => {
    const active = state.libraryCategory === category;
    return `<button class="chip-filter ${active ? 'active' : ''}" type="button" data-category="${esc(category)}" aria-selected="${active}">${category === 'all' ? 'الكل' : esc(category)}</button>`;
  }).join('');
}

function renderLibraryCategoryManager(root) {
  const list = root.querySelector('#library-category-manager-list');
  if (!list) return;
  const categories = getLibraryCategoryOptions();
  list.innerHTML = categories.length ? categories.map((category) => `
    <div class="library-category-manager-row">
      <span>${esc(category)}</span>
      <div class="library-category-manager-actions">
        <button class="icon-btn" type="button" data-action="rename-library-category" data-id="${encodeURIComponent(category)}" aria-label="إعادة تسمية الرف ${esc(category)}"><svg class="ic"><use href="#i-edit"/></svg></button>
        ${normalizeName(category) !== normalizeName('غير مصنف') ? `<button class="icon-btn library-shelf-delete" type="button" data-action="delete-library-category" data-id="${encodeURIComponent(category)}" aria-label="حذف رف ${esc(category)}"><svg class="ic"><use href="#i-trash"/></svg></button>` : ''}
      </div>
    </div>`).join('') : emptyHTML('library', 'لا توجد تصنيفات', 'أضف أول تصنيف للمكتبة.');
}

function openLibraryCategoryManager() {
  if (!isSupervisor()) { toast('إدارة رفوف المكتبة للمشرفين فقط', 'info'); return; }
  openSheet(`
    ${sheetHead('إدارة رفوف المكتبة', 'أضف رفًا أو غيّر اسم رف موجود')}
    <button class="btn btn-gold btn-block library-category-add" type="button" data-action="add-library-category"><svg class="ic"><use href="#i-plus"/></svg> إضافة رف</button>
    <div id="library-category-manager-list" class="library-category-manager-list"></div>`, (root) => {
    renderLibraryCategoryManager(root);
  });
}

function confirmDeleteLibraryCategory(category) {
  if (!isSupervisor()) { toast('حذف الرفوف للمشرفين فقط', 'info'); return; }
  if (normalizeName(category) === normalizeName('غير مصنف')) {
    toast('لا يمكن حذف رف غير مصنف', 'info');
    return;
  }
  openConfirm({
    title: 'نقل الرف إلى سلة المحذوفات',
    text: `سيختفي رف «${category}» من المكتبة، وستُنقل كتبه إلى «غير مصنف». يمكنك استعادة الرف وكتبه من سلة المحذوفات.`,
    confirmLabel: 'نقل إلى السلة',
    onConfirm: async () => {
      const result = await cloudRequest('deleteLibraryCategory', {
        id: category,
        deletedBy: currentMember.name
      });
      if (!result || result.success === false) {
        toast(result && result.error ? result.error : 'تعذر نقل الرف إلى السلة', 'info');
        return;
      }
      state.libraryCategories = (state.libraryCategories || []).filter((name) => normalizeName(name) !== normalizeName(category));
      state.clubBooks = (state.clubBooks || []).map((book) => normalizeName(book.category) === normalizeName(category) ? { ...book, category: 'غير مصنف' } : book);
      if (normalizeName(state.libraryCategory) === normalizeName(category)) state.libraryCategory = 'all';
      await saveState();
      renderLibrary();
      await refreshLibraryCategoriesFromCloud();
      await refreshClubBooksFromCloud();
      toast('نُقل الرف إلى سلة المحذوفات دون حذف كتبه', 'check');
    }
  });
}

function openLibraryCategoryEditor(oldCategory = '') {
  if (!isSupervisor()) { toast('إدارة رفوف المكتبة للمشرفين فقط', 'info'); return; }
  const renaming = Boolean(oldCategory);
  openSheet(`
    ${sheetHead(renaming ? 'تعديل اسم الرف' : 'إضافة رف جديد', 'سيظهر الرف ضمن رفوف المكتبة')}
    <form id="library-category-form" novalidate>
      <div class="field"><label for="library-category-name">اسم الرف</label><input class="input" id="library-category-name" maxlength="50" value="${esc(oldCategory)}" required placeholder="مثال: حكايات سعودية"></div>
      <button class="btn btn-gold btn-block" type="submit">${renaming ? 'حفظ الاسم الجديد' : 'إضافة الرف'}</button>
    </form>`, (root) => {
    root.querySelector('#library-category-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!isSupervisor()) { toast('إدارة رفوف المكتبة للمشرفين فقط', 'info'); return; }
      const category = root.querySelector('#library-category-name').value.trim();
      if (!category) { toast('اكتب اسم التصنيف', 'info'); return; }
      if (oldCategory && normalizeName(category) === normalizeName(oldCategory)) { closeSheet(); return; }

      const result = await cloudRequest(renaming ? 'renameLibraryCategory' : 'addLibraryCategory', {
        oldCategory,
        category
      });
      if (!result || result.success === false) {
        toast(result && result.error ? result.error : 'تعذرت مزامنة التصنيف', 'info');
        return;
      }

      if (renaming) {
        state.libraryCategories = (state.libraryCategories || []).map((name) => normalizeName(name) === normalizeName(oldCategory) ? category : name);
        state.clubBooks = (state.clubBooks || []).map((book) => normalizeName(book.category) === normalizeName(oldCategory) ? { ...book, category } : book);
        state.personalBooks = (state.personalBooks || []).map((book) => normalizeName(book.category) === normalizeName(oldCategory) ? { ...book, category } : book);
        if (normalizeName(state.libraryCategory) === normalizeName(oldCategory)) state.libraryCategory = category;
      } else if (!(state.libraryCategories || []).some((name) => normalizeName(name) === normalizeName(category))) {
        state.libraryCategories = [...(state.libraryCategories || []), category];
      }

      await saveState();
      closeSheet();
      await refreshLibraryCategoriesFromCloud();
      await refreshClubBooksFromCloud();
      toast(renaming ? 'تم تعديل اسم الرف ومزامنته' : 'تمت إضافة الرف ومزامنته', 'check');
    });
  });
}

function libraryShelfTitle(category) {
  return category || 'مختارات جليس';
}

function libraryBookCardHTML(book) {
  const inLibrary = Boolean(getMyBook(book.id));
  const isClubBook = (state.clubBooks || []).some((item) => String(item.id) === String(book.id));
  return `
    <article class="book-shelf-card">
      <button class="book-mini" type="button" data-action="book" data-id="${esc(book.id)}" aria-label="${esc(book.title)}">
        ${book.coverImage
          ? `<div class="cover cover-image"><img class="cover-image-source" src="${esc(book.coverImage)}" alt="غلاف ${esc(book.title)}" loading="lazy"></div>`
          : coverHTML(book)}
        <h4>${esc(book.title)}</h4>
        <p>${esc(book.author)}${book.year ? ` · ${toAr(book.year)}` : ''}</p>
      </button>
      <div class="book-shelf-meta">
        <button class="book-shelf-rating" type="button" data-action="view-ratings" data-id="${esc(book.id)}" aria-label="عرض آراء الكتاب">
          <svg class="ic"><use href="#i-star"/></svg>${toAr(getAverageRating(book.id, book.rating))}<span>(${toAr(getBookRatings(book.id).length)})</span>
        </button>
        ${inLibrary ? '<span class="book-in-my-library">في مكتبتي</span>' : ''}
        ${book.pdfUrl ? '<span class="book-pdf-badge">PDF</span>' : ''}
        ${isClubBook && borrowableEnabled(book) ? `<a class="book-borrow-badge book-borrow-badge-sm" href="${BORROW_FORM_URL}" target="_blank" rel="noopener noreferrer" aria-label="قابل للاستعارة">متاح للاستعارة</a>` : ''}
      </div>
      ${(isSupervisor() && isClubBook) || !isGuest() ? `<div class="book-shelf-actions">
        ${!isGuest() ? `<button class="book-shelf-rate" type="button" data-action="rate-book" data-id="${esc(book.id)}">قيّم</button>` : ''}
        ${isSupervisor() && isClubBook ? `<button class="book-shelf-edit" type="button" data-action="edit-club-book" data-id="${esc(book.id)}" aria-label="تعديل الكتاب"><svg class="ic"><use href="#i-edit"/></svg></button><button class="book-shelf-delete" type="button" data-action="delete-club-book" data-id="${esc(book.id)}" aria-label="حذف الكتاب"><svg class="ic"><use href="#i-trash"/></svg></button>${borrowableEnabled(book) ? `<a class="book-shelf-borrow" href="${BORROW_FORM_URL}" target="_blank" rel="noopener noreferrer" aria-label="قابل للاستعارة"><svg class="ic"><use href="#i-book"/></svg></a>` : ''}` : ''}
      </div>` : ''}
    </article>`;
}

function renderClubBooks() {
  const query = state.libraryQuery.trim().toLowerCase();
  const allBooksById = new Map();
  [...(state.clubBooks || []), ...BOOKS].forEach((book) => {
    if (book && book.id) allBooksById.set(String(book.id), book);
  });
  const allBooks = [...allBooksById.values()].filter((book) => {
    const matchesCategory = state.libraryCategory === 'all' || book.category === state.libraryCategory;
    const title = String(book.title || '').toLowerCase();
    const author = String(book.author || '').toLowerCase();
    const matchesQuery = !query || title.includes(query) || author.includes(query);
    return matchesCategory && matchesQuery;
  }).sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));

  const countLabel = $('#library-count-label');
  if (countLabel) countLabel.textContent = 'مكتبة جليس';
  const container = $('#club-books');
  if (!container) return;
  if (!allBooks.length) {
    container.innerHTML = emptyHTML('search', 'لا توجد نتائج', 'جرّب عنواناً آخر أو أزل تصفية التصنيف.');
    return;
  }

  if (query || state.libraryCategory !== 'all') {
    const title = query ? 'نتائج البحث' : libraryShelfTitle(state.libraryCategory);
    container.innerHTML = `<section class="book-shelf-section"><div class="book-shelf-heading"><div><h3>${esc(title)}</h3><p>${toAr(allBooks.length)} كتب</p></div></div><div class="book-rail">${allBooks.map(libraryBookCardHTML).join('')}</div></section>`;
    return;
  }

  const shelves = new Map();
  allBooks.forEach((book) => {
    const category = book.category || 'مختارات جليس';
    if (!shelves.has(category)) shelves.set(category, []);
    shelves.get(category).push(book);
  });

  container.innerHTML = [...shelves.entries()].map(([category, books]) => `
    <section class="book-shelf-section">
      <div class="book-shelf-heading">
        <div><h3>${esc(libraryShelfTitle(category))}</h3><p>${esc(category)} · ${toAr(books.length)} كتب</p></div>
        <div class="book-shelf-heading-actions">
          ${isSupervisor() ? `<button class="book-shelf-more book-shelf-edit-category" type="button" data-action="rename-library-category" data-id="${encodeURIComponent(category)}" aria-label="تعديل اسم رف ${esc(category)}"><svg class="ic"><use href="#i-edit"/></svg></button>` : ''}
          <button class="book-shelf-more" type="button" data-category="${esc(category)}" aria-label="استعرض رف ${esc(category)}"><svg class="ic"><use href="#i-chevron-left"/></svg></button>
        </div>
      </div>
      ${books.length ? `<div class="book-rail">${books.map(libraryBookCardHTML).join('')}</div>` : `<p class="book-shelf-empty">رف جديد بانتظار الكتب.</p>`}
    </section>`).join('');
}

/* قراءة بيانات الكتاب من نص مستخرج (صورة) وتوزيعها على حقولها */
function parseBookDataFromText(text) {
  const raw = String(text || '').replace(/\r/g, '');
  const lines = raw.split('\n').map((line) => line.trim()).filter(Boolean);
  const data = { title: '', author: '', pages: 0, year: '', report: '' };
  if (!lines.length) return data;

  const pagesMatch = raw.match(/(\d{1,4})\s*(?:صفحة|صفحات|ص\b|pages?)/i)
    || raw.match(/(?:صفحة|صفحات|pages?)\s*[:\-]?\s*(\d{1,4})/i);
  if (pagesMatch) data.pages = Number(pagesMatch[1]) || 0;

  const yearMatch = raw.match(/\b(19\d{2}|20\d{2}|21\d{2})\b/);
  if (yearMatch) data.year = Number(yearMatch[1]);

  const authorMatch = raw.match(/(?:تأليف|اعداد|إعداد|تصدير|ترجمه|ترجمة|by|author)\s*[:\-–—]?\s*([^\n]{2,60})/i);
  const skip = new Set();
  if (authorMatch) {
    data.author = authorMatch[1].split(/[،,]/)[0].trim().replace(/[.،,؛;]+$/, '');
    lines.forEach((line) => { if (data.author && line.indexOf(data.author) >= 0) skip.add(line); });
  }

  const candidates = lines.filter((line) => !skip.has(line) && !/^[\d\s.,٠-٩]+$/.test(line));
  const titleIndex = candidates.findIndex((line) => line.length >= 4);
  if (titleIndex >= 0) {
    data.title = candidates[titleIndex].slice(0, 120);
    candidates.splice(titleIndex, 1);
  }
  const report = candidates.join('\n').trim();
  data.report = report ? report.slice(0, 900) : '';
  return data;
}

function openAddBook() {
  const bookCategories = getLibraryCategoryOptions();
  const memberOptions = isSupervisor()
    ? ((approvedMembersCache && approvedMembersCache.length ? approvedMembersCache : MEMBERS).map((m) => ({ id: m.id || m.memberId || m.name, name: m.name || 'عضو جليس' })))
    : [];
  openSheet(`
    ${sheetHead('إضافة كتاب لمكتبة النادي', 'أضف كتاباً تود مشاركته مع أعضاء جليس.')}
    <form id="add-book-form" novalidate>
      <div class="field">
        <label>بيانات الكتاب من صورة</label>
        <div class="quote-dropzone" id="book-data-dropzone">
          <svg class="ic"><use href="#i-article"/></svg>
          <strong>أسقط صورة الكتاب هنا</strong>
          <span>نعبّئ العنوان والمؤلف وعدد الصفحات وسنة النشر والتقرير تلقائيًا</span>
          <button type="button" class="btn btn-sm btn-ghost" id="book-data-pick">أو اختر صورة</button>
          <input type="file" id="book-data-image" accept="image/*" hidden>
          <small id="book-data-status" class="meeting-image-status"></small>
        </div>
      </div>
      <div class="field">
        <label for="add-book-title">عنوان الكتاب <span class="label-opt">مطلوب</span></label>
        <input class="input" id="add-book-title" maxlength="120" placeholder="مثال: حياة في الإدارة" required>
      </div>
      <div class="field">
        <label for="add-book-author">المؤلف</label>
        <input class="input" id="add-book-author" maxlength="100" placeholder="مثال: غازي القصيبي">
      </div>
      <div class="field">
        <label for="add-book-category">التصنيف</label>
        <select class="input" id="add-book-category">
          ${bookCategories.map((category) => `<option value="${esc(category)}">${esc(category)}</option>`).join('')}
          ${bookCategories.length ? '' : '<option>متنوع</option>'}
        </select>
      </div>
      ${isSupervisor() ? `<div class="field">
        <label for="add-book-member">إضافة باسم العضو</label>
        <select class="input" id="add-book-member">
          ${memberOptions.map((m) => `<option value="${esc(m.id)}" data-name="${esc(m.name)}"${String(m.id) === String(currentMember && currentMember.id) ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}
        </select>
      </div>` : ''}
      <div class="field">
        <label for="add-book-report">تقرير عن الكتاب</label>
        <textarea class="input" id="add-book-report" rows="12" maxlength="30000" placeholder="اكتب تقرير الكتاب… اترك سطرًا فارغًا بين الفقرات لتنسيقها."></textarea>
      </div>
      <div class="field-row">
        <div class="field">
          <label for="add-book-pages">عدد الصفحات</label>
          <input class="input" id="add-book-pages" type="number" min="1" max="5000" placeholder="مثال: 320">
        </div>
        <div class="field">
          <label for="add-book-year">سنة النشر</label>
          <input class="input" id="add-book-year" type="number" min="1" max="2100" placeholder="مثال: 2020">
        </div>
      </div>
      <div class="field">
        <label for="add-book-color">لون الغلاف (إذا لم تختر صورة)</label>
        <input class="input" id="add-book-color" type="color" value="#1E3A2B">
      </div>
      <div class="field">
        <label for="add-book-image">صورة غلاف الكتاب (اختياري)</label>
        <input class="input" id="add-book-image" type="file" accept="image/*">
        <div class="image-preview crop-preview-wrap" id="image-preview" hidden></div>
        <small id="add-book-image-status" class="meeting-image-status"></small>
      </div>
      ${isSupervisor() ? `<div class="field">
        <label for="add-book-pdf">ملف الكتاب PDF (للمشرفين فقط · اختياري)</label>
        <input class="input" id="add-book-pdf" type="file" accept="application/pdf,.pdf">
        <small id="add-book-pdf-status" class="meeting-image-status">يمكن للأعضاء فتح الكتاب مباشرة من التطبيق.</small>
      </div>` : ''}
      <button class="btn btn-primary btn-block" type="submit">
        <svg class="ic"><use href="#i-plus"/></svg> إضافة الكتاب
      </button>
    </form>`, (root) => {
    const imageInput = root.querySelector('#add-book-image');
    const preview = root.querySelector('#image-preview');
    const status = root.querySelector('#add-book-image-status');
    let imageData = null;

    /* ---- اسقاط صورة لقراءة بيانات الكتاب وتوزيعها على حقولها ---- */
    const bookDropzone = root.querySelector('#book-data-dropzone');
    const bookImageInput = root.querySelector('#book-data-image');
    const bookStatus = root.querySelector('#book-data-status');
    const handleBookImage = async (file) => {
      if (!file) return;
      if (!file.type || !file.type.startsWith('image/')) { toast('اختر ملف صورة صالحًا', 'info'); return; }
      bookStatus.textContent = 'جارٍ قراءة بيانات الكتاب من الصورة…';
      try {
        const text = await extractTextFromImage(file, (message) => { bookStatus.textContent = message; });
        if (!text) { bookStatus.textContent = 'لم أتعرّف على نص في الصورة.'; return; }
        const parsed = parseBookDataFromText(text);
        const filled = [];
        if (parsed.title) { root.querySelector('#add-book-title').value = parsed.title; filled.push('العنوان'); }
        if (parsed.author) { root.querySelector('#add-book-author').value = parsed.author; filled.push('المؤلف'); }
        if (parsed.pages) { root.querySelector('#add-book-pages').value = parsed.pages; filled.push('عدد الصفحات'); }
        if (parsed.year) { root.querySelector('#add-book-year').value = parsed.year; filled.push('سنة النشر'); }
        if (parsed.report) { root.querySelector('#add-book-report').value = parsed.report; filled.push('التقرير'); }
        bookStatus.textContent = filled.length
          ? `تم التعرّف على: ${filled.join('، ')} — راجعها وعدّل ما تشاء.`
          : 'تعذّر التعرّف على بيانات الكتاب — أدخلها يدويًا.';
        if (filled.length) toast('تم استخراج بيانات الكتاب من الصورة', 'check');
      } catch (error) {
        bookStatus.textContent = (error && error.message) || 'تعذر قراءة الصورة — أدخل البيانات يدويًا.';
      }
    };
    if (bookDropzone) {
      ['dragenter', 'dragover'].forEach((type) => bookDropzone.addEventListener(type, (event) => {
        event.preventDefault();
        event.stopPropagation();
        bookDropzone.classList.add('is-over');
      }));
      ['dragleave', 'drop'].forEach((type) => bookDropzone.addEventListener(type, (event) => {
        event.preventDefault();
        event.stopPropagation();
        bookDropzone.classList.remove('is-over');
      }));
      bookDropzone.addEventListener('drop', (event) => {
        const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
        handleBookImage(file);
      });
    }
    const bookPick = root.querySelector('#book-data-pick');
    if (bookPick && bookImageInput) bookPick.addEventListener('click', () => bookImageInput.click());
    if (bookImageInput) bookImageInput.addEventListener('change', () => {
      const file = bookImageInput.files && bookImageInput.files[0];
      handleBookImage(file);
    });

    imageInput.addEventListener('change', async (event) => {
      const file = event.target.files[0];
      if (!file) return;
      status.textContent = 'جارٍ تجهيز الصورة…';
      try {
         imageData = await prepareUploadImage(file);
        preview.innerHTML = `<img src="${imageData}" alt="غلاف الكتاب" style="width:100%;max-height:260px;object-fit:contain;border-radius:10px"><button type="button" class="meeting-image-remove" id="add-book-image-remove" aria-label="إزالة الصورة">×</button>`;
        preview.hidden = false;
        status.textContent = 'الصورة جاهزة — تُعرض كاملة تلقائيًا';
        preview.querySelector('#add-book-image-remove')?.addEventListener('click', () => {
          imageData = null;
          imageInput.value = '';
          preview.innerHTML = '';
          preview.hidden = true;
          status.textContent = '';
        });
      } catch (error) {
        status.textContent = error.message || 'تعذر قراءة الصورة';
      }
    });

    root.querySelector('#add-book-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const submitBtn = event.target.querySelector('button[type="submit"]');
      const title = root.querySelector('#add-book-title').value.trim();
      const author = root.querySelector('#add-book-author').value.trim() || 'مؤلف غير محدد';
      const category = root.querySelector('#add-book-category').value;
      const report = root.querySelector('#add-book-report').value.trim();
      const pages = Number(root.querySelector('#add-book-pages').value) || 0;
      const year = Number(root.querySelector('#add-book-year').value) || '';
      const color = root.querySelector('#add-book-color').value;
      const memberSelect = root.querySelector('#add-book-member');
      const chosenOption = memberSelect && memberSelect.selectedOptions && memberSelect.selectedOptions[0];
      const chosenMember = chosenOption
        ? { id: chosenOption.value, name: chosenOption.dataset.name || currentMember.name }
        : currentMember;

      if (!title) {
        toast('يرجى إدخال عنوان الكتاب', 'info');
        return;
      }
      setBtnBusy(submitBtn, true, 'جارٍ حفظ الكتاب…');

      const finalCover = imageData || null;
      let pdfUrl = '';
      const pdfFile = root.querySelector('#add-book-pdf').files && root.querySelector('#add-book-pdf').files[0];
      if (pdfFile) {
        const pdfStatus = root.querySelector('#add-book-pdf-status');
        if (!isSupervisor()) { toast('رفع ملف PDF متاح للمشرفين فقط', 'info'); return; }
        pdfStatus.textContent = 'جارٍ رفع ملف PDF…';
        try {
          pdfUrl = await uploadFileToCloud(pdfFile);
          pdfStatus.textContent = 'تم رفع الملف بنجاح.';
        } catch (error) {
          /* لا نحفظ الكتاب بدون ملفه — وإلا سيضاف بلا PDF بلا سبب */
          pdfStatus.textContent = error.message || 'تعذر رفع الملف';
          pdfStatus.style.color = 'var(--clay)';
          setBtnBusy(submitBtn, false);
          toast('تعذر رفع ملف PDF — لم يُحفظ الكتاب. حاول مرة أخرى أو تجاوز الملف بحفظ بدون PDF.', 'info');
          return;
        }
      }

      /* منع التكرار: لو الكتاب موجود بنفس العنوان والمؤلف نُحدّثه بدل إضافته */
      const key = bookKey(title, author);
      const existing = (state.clubBooks || []).find((book) => bookKey(book.title, book.author) === key);
      if (existing) {
        openConfirm({
          title: 'الكتاب موجود مسبقًا',
          text: `«${title}» موجود بالفعل في مكتبة النادي. هل تريد تحديث بياناته بدل إضافته مرة أخرى؟`,
          confirmLabel: 'تحديث الكتاب',
          danger: false,
          onConfirm: async () => {
            const updated = {
              ...existing, title, author, category, report, pages, year, coverColor,
              coverImage: finalCover || existing.coverImage || '',
              coverColor2: shadeHex(color, 0.3) || existing.coverColor2 || '',
              pdfUrl: pdfUrl || existing.pdfUrl || '',
              updatedAt: Date.now()
            };
            state.clubBooks = (state.clubBooks || []).map((book) => (String(book.id) === String(existing.id) ? updated : book));
            await saveState();
            closeSheet();
            renderLibrary();
            renderHome();
            const result = await updateClubBookToCloud(updated);
            toast(result && result.success !== false ? 'تم تحديث الكتاب' : 'حُفظ محليًا وتعذّرت المزامنة', result && result.success !== false ? 'check' : 'info');
          }
        });
        setBtnBusy(submitBtn, false);
        return;
      }
      const newBook = {
        id: `club-${Date.now()}`,
        title,
        author,
        category,
        report,
        pages,
        year,
        coverColor: color,
        coverImage: finalCover,
        coverColor2: shadeHex(color, 0.3) || '#14291D',
        pdfUrl,
        createdAt: Date.now(),
        memberId: chosenMember.id,
        memberName: chosenMember.name,
        available: 1,
        borrowable: 1,
        rating: 0
      };

      state.clubBooks.unshift(newBook);
      saveState();
      closeSheet();
      renderClubBooks();
      renderHome();
      updateNavBadges();
      // حفظ فوري في الشيت حتى لا تضيع السنة
      try {
        const result = await saveClubBookToCloud(chosenMember, newBook);
        if (result && result.success === true) {
          syncState.clubBooks.add(newBook.id);
          persistSyncState(chosenMember.id);
          toast(`تمت إضافة «${title}» لمكتبة النادي باسم ${chosenMember.name}`, 'book');
        } else {
          toast('تعذر حفظ الكتاب في السحابة — حُفظ على هذا الجهاز وسيُرفع عند عودة الاتصال', 'info');
        }
      } catch (e) {
        toast('تعذر حفظ الكتاب في السحابة — حُفظ على هذا الجهاز وسيُرفع عند عودة الاتصال', 'info');
      } finally {
        setBtnBusy(submitBtn, false);
      }
      celebrate();
    });
  });
}

function openEditClubBook(bookId) {
  if (!isSupervisor()) { toast('تعديل كتب النادي للمشرفين فقط', 'info'); return; }
  const book = (state.clubBooks || []).find((item) => String(item.id) === String(bookId));
  if (!book) { toast('لم أجد الكتاب في مكتبة النادي', 'info'); return; }

  const categories = getLibraryCategoryOptions();
  if (book.category && !categories.some((name) => normalizeName(name) === normalizeName(book.category))) {
    categories.unshift(book.category);
  }
  const initialColor = /^#[0-9a-f]{6}$/i.test(book.coverColor || '')
    ? book.coverColor
    : /^#[0-9a-f]{6}$/i.test(book.c1 || '') ? book.c1 : '#1E3A2B';

  openSheet(`
    ${sheetHead('تعديل بيانات الكتاب', book.title)}
    <form id="edit-club-book-form" class="meeting-form" novalidate>
      <div class="field"><label for="edit-club-book-title">عنوان الكتاب</label><input class="input" id="edit-club-book-title" maxlength="120" value="${esc(book.title)}" required></div>
      <div class="field"><label for="edit-club-book-author">المؤلف</label><input class="input" id="edit-club-book-author" maxlength="100" value="${esc(book.author || '')}"></div>
      <div class="field"><label for="edit-club-book-category">رف / تصنيف الكتاب</label><select class="input" id="edit-club-book-category">${categories.map((category) => `<option value="${esc(category)}" ${normalizeName(category) === normalizeName(book.category) ? 'selected' : ''}>${esc(category)}</option>`).join('')}</select></div>
      <div class="field"><label for="edit-club-book-report">تفاصيل الكتاب</label><textarea class="input" id="edit-club-book-report" rows="12" maxlength="30000" placeholder="اكتب الوصف، واترك سطرًا فارغًا بين الفقرات.">${esc(book.report || '')}</textarea></div>
      <div class="field-row"><div class="field"><label for="edit-club-book-pages">عدد الصفحات</label><input class="input" id="edit-club-book-pages" type="number" min="0" max="5000" value="${Number(book.pages) || ''}"></div><div class="field"><label for="edit-club-book-year">سنة النشر</label><input class="input" id="edit-club-book-year" type="number" min="1" max="2100" value="${Number(book.year) || ''}" placeholder="مثال: 2020"></div></div>
      <div class="field"><label for="edit-club-book-color">لون الغلاف</label><input class="input" id="edit-club-book-color" type="color" value="${initialColor}"></div>
      <div class="field">
        <label for="edit-club-book-borrowable"><input id="edit-club-book-borrowable" type="checkbox" ${borrowableEnabled(book) ? 'checked' : ''}> قابل للاستعارة</label>
        <small class="meeting-image-status">إلغاء التفعيل يخفي شارة ورابط الاستعارة عن الأعضاء.</small>
      </div>
      <div class="field">
        <label for="edit-club-book-image">صورة الغلاف</label>
        <label class="meeting-upload" for="edit-club-book-image"><svg class="ic"><use href="#i-article"/></svg><span>اختر صورة غلاف جديدة</span><small>اختيار صورة جديدة يستبدل الحالية</small></label>
        <input id="edit-club-book-image" class="meeting-file-input" type="file" accept="image/*">
        <div id="edit-club-book-image-preview-wrap" class="meeting-image-preview-wrap" ${book.coverImage ? '' : 'hidden'}>${book.coverImage ? `<img id="edit-club-book-image-preview" src="${esc(book.coverImage)}" alt="غلاف ${esc(book.title)}">` : '<img id="edit-club-book-image-preview" alt="معاينة الغلاف">'}<button type="button" class="meeting-image-remove" id="edit-club-book-image-remove" aria-label="إزالة الصورة">×</button></div>
        <small id="edit-club-book-image-status" class="meeting-image-status"></small>
      </div>
      <div class="field">
        <label for="edit-club-book-pdf">ملف الكتاب (PDF)</label>
        <input class="input" id="edit-club-book-pdf" type="file" accept="application/pdf,.pdf">
        ${book.pdfUrl ? `<div class="book-pdf-current">
          <a href="${esc(book.pdfUrl)}" target="_blank" rel="noopener noreferrer"><svg class="ic"><use href="#i-article"/></svg> عرض الملف المرفوع حاليًا</a>
          <button type="button" class="btn btn-sm btn-ghost danger" id="edit-club-book-pdf-remove">إزالة الملف</button>
        </div>` : ''}
        <small id="edit-club-book-pdf-status" class="meeting-image-status">${book.pdfUrl ? 'ارفع ملفًا جديدًا لاستبدال الحالي.' : 'يمكن للأعضاء فتح الكتاب مباشرة من التطبيق.'}</small>
      </div>
      <button class="btn btn-gold btn-block" type="submit"><svg class="ic"><use href="#i-check"/></svg> حفظ التعديلات</button>
    </form>`, (root) => {
    let imageData = book.coverImage || '';
    let removePdf = false;
    const pdfRemoveBtn = root.querySelector('#edit-club-book-pdf-remove');
    if (pdfRemoveBtn) pdfRemoveBtn.addEventListener('click', () => {
      removePdf = !removePdf;
      pdfRemoveBtn.textContent = removePdf ? 'تراجع عن الإزالة' : 'إزالة الملف';
      pdfRemoveBtn.classList.toggle('active', removePdf);
      const pdfStatus = root.querySelector('#edit-club-book-pdf-status');
      if (pdfStatus) pdfStatus.textContent = removePdf ? 'سيُحذف الملف عند الحفظ.' : 'ارفع ملفًا جديدًا لاستبدال الحالي.';
    });
    const fileInput = root.querySelector('#edit-club-book-image');
    const previewWrap = root.querySelector('#edit-club-book-image-preview-wrap');
    const preview = root.querySelector('#edit-club-book-image-preview');
    const status = root.querySelector('#edit-club-book-image-status');

    fileInput.addEventListener('change', async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        toast('اختر ملف صورة صالحًا', 'info');
        fileInput.value = '';
        return;
      }
      status.textContent = 'جارٍ تجهيز الصورة…';
       try {
         imageData = await prepareUploadImage(file);
        preview.src = imageData;
        previewWrap.hidden = false;
        status.textContent = 'الصورة الجديدة جاهزة';
      } catch (error) {
        fileInput.value = '';
        status.textContent = error.message;
      }
    });

    root.querySelector('#edit-club-book-image-remove').addEventListener('click', () => {
      imageData = '';
      fileInput.value = '';
      preview.removeAttribute('src');
      previewWrap.hidden = true;
      status.textContent = 'ستُحذف صورة الغلاف عند الحفظ';
    });

    root.querySelector('#edit-club-book-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!isSupervisor()) { toast('تعديل كتب النادي للمشرفين فقط', 'info'); return; }
      const title = root.querySelector('#edit-club-book-title').value.trim();
      if (!title) { toast('أدخل عنوان الكتاب', 'info'); return; }

      let pdfUrl = removePdf ? '' : (book.pdfUrl || '');
      const pdfFile = root.querySelector('#edit-club-book-pdf').files && root.querySelector('#edit-club-book-pdf').files[0];
      if (pdfFile) {
        const pdfStatus = root.querySelector('#edit-club-book-pdf-status');
        pdfStatus.textContent = 'جارٍ رفع ملف PDF…';
        try {
          pdfUrl = await uploadFileToCloud(pdfFile);
          pdfStatus.textContent = 'تم رفع الملف بنجاح.';
        } catch (error) {
          pdfStatus.textContent = error.message || 'تعذر رفع الملف';
          pdfStatus.style.color = 'var(--clay)';
          toast('تعذر رفع ملف PDF — لم تُحفظ التعديلات. حاول مرة أخرى.', 'info');
          return;
        }
      }

      const updatedBook = {
        ...book,
        title,
        author: root.querySelector('#edit-club-book-author').value.trim() || 'مؤلف غير محدد',
        category: root.querySelector('#edit-club-book-category').value,
        report: root.querySelector('#edit-club-book-report').value,
        pages: Number(root.querySelector('#edit-club-book-pages').value) || 0,
        year: Number(root.querySelector('#edit-club-book-year').value) || '',
        coverColor: root.querySelector('#edit-club-book-color').value,
        coverColor2: shadeHex(root.querySelector('#edit-club-book-color').value, 0.3) || '#14291D',
        coverImage: imageData,
        pdfUrl,
        borrowable: root.querySelector('#edit-club-book-borrowable').checked ? 1 : 0,
        updatedAt: Date.now()
      };

      state.clubBooks = (state.clubBooks || []).map((item) => String(item.id) === String(bookId) ? updatedBook : item);
      await saveState();
      closeSheet();
      renderLibrary();
      renderHome();

      const result = await updateClubBookToCloud(updatedBook);
      if (!result || result.success === false) {
        toast('حُفظت التعديلات على هذا الجهاز، وتعذرت مزامنتها مع الشيت.', 'info');
        return;
      }
      refreshLibraryCategoriesFromCloud();
      toast('تم تحديث بيانات الكتاب ومزامنتها', 'check');
    });
  });
}

/* إضافة كتاب خاص بمكتبتي — مستقل تماماً عن مكتبة النادي */
function openAddMyBook() {
  openSheet(`
    ${sheetHead('أضف كتاباً إلى مكتبتي', 'كتابك الخاص يظهر لك وحدك، ولا يُضاف إلى مكتبة النادي.')}
    <form id="add-my-book-form" novalidate>
      <div class="field">
        <label for="my-book-title">عنوان الكتاب <span class="label-opt">مطلوب</span></label>
        <input class="input" id="my-book-title" maxlength="120" placeholder="مثال: الخيميائي" required>
      </div>
      <div class="field">
        <label for="my-book-author">المؤلف</label>
        <input class="input" id="my-book-author" maxlength="100" placeholder="مثال: باولو كويلو">
      </div>
      <div class="field">
        <label for="my-book-pages">عدد الصفحات</label>
        <input class="input" id="my-book-pages" type="number" min="1" max="5000" placeholder="مثال: 208" required>
      </div>
      <div class="field">
        <label for="my-book-current">آخر صفحة وصلت إليها</label>
        <input class="input" id="my-book-current" type="number" min="0" max="5000" placeholder="0">
      </div>
      <div class="field">
        <label for="my-book-status">الحالة</label>
        <select class="input" id="my-book-status">
          <option value="reading">أقرأ الآن</option>
          <option value="want">أريد قراءتها</option>
          <option value="finished">أنهيتها</option>
        </select>
      </div>
      <div class="field">
        <label for="my-book-cover">صورة غلاف الكتاب (اختياري)</label>
        <label class="meeting-upload" for="my-book-cover">
          <svg class="ic"><use href="#i-article"/></svg><span>اختر صورة الغلاف</span>
          <small>تظهر في مكتبتك وتنتقل معك إلى كل أجهزتك</small>
        </label>
        <input id="my-book-cover" class="meeting-file-input" type="file" accept="image/*">
        <div id="my-book-cover-preview-wrap" class="meeting-image-preview-wrap" hidden>
          <img id="my-book-cover-preview" alt="معاينة غلاف الكتاب">
          <button type="button" class="meeting-image-remove" id="my-book-cover-remove" aria-label="إزالة الصورة">×</button>
        </div>
        <small id="my-book-cover-status" class="meeting-image-status"></small>
      </div>
      <div class="field">
        <label for="my-book-color">لون الغلاف (إذا لم تختر صورة)</label>
        <input class="input" id="my-book-color" type="color" value="#1E3A2B">
      </div>
      <button class="btn btn-primary btn-block" type="submit">
        <svg class="ic"><use href="#i-plus"/></svg> أضف إلى مكتبتي
      </button>
    </form>`, (root) => {
    /* صورة غلاف الكتاب */
    let coverData = '';
    const coverInput = root.querySelector('#my-book-cover');
    const coverWrap = root.querySelector('#my-book-cover-preview-wrap');
    const coverPreview = root.querySelector('#my-book-cover-preview');
    const coverStatus = root.querySelector('#my-book-cover-status');
    if (coverInput) coverInput.addEventListener('change', async () => {
      const file = coverInput.files && coverInput.files[0];
      if (!file) return;
      coverStatus.textContent = 'جارٍ تجهيز الصورة…';
      try {
        coverData = await compressMeetingImage(file);
        coverPreview.src = coverData;
        coverWrap.hidden = false;
        coverStatus.textContent = 'الصورة جاهزة.';
      } catch (error) {
        coverData = '';
        coverWrap.hidden = true;
        coverStatus.textContent = error.message || 'تعذر قراءة الصورة';
      }
    });
    const coverRemove = root.querySelector('#my-book-cover-remove');
    if (coverRemove) coverRemove.addEventListener('click', () => {
      coverData = '';
      coverInput.value = '';
      coverPreview.removeAttribute('src');
      coverWrap.hidden = true;
      coverStatus.textContent = '';
    });

    root.querySelector('#add-my-book-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const title = root.querySelector('#my-book-title').value.trim();
      const author = root.querySelector('#my-book-author').value.trim() || 'مؤلف غير محدد';
      const pages = Number(root.querySelector('#my-book-pages').value) || 0;
      const current = Number(root.querySelector('#my-book-current').value) || 0;
      const status = root.querySelector('#my-book-status').value;
      const color = root.querySelector('#my-book-color').value;

      if (!title) {
        toast('يرجى إدخال عنوان الكتاب', 'info');
        return;
      }
      if (!pages) {
        toast('يرجى إدخال عدد الصفحات', 'info');
        return;
      }

      let pdfUrl = '';

      const id = `my-${Date.now()}`;
      const personalBook = {
        id,
        title,
        author,
        category: 'مكتبتي',
        pages,
        c1: color,
        c2: shadeHex(color, 0.3) || '#14291D',
        coverColor: color,
        coverColor2: shadeHex(color, 0.3) || '#14291D',
        coverImage: coverData || '',
        pdfUrl,
        rating: 0,
        available: 0,
        createdAt: Date.now()
      };
      state.personalBooks.unshift(personalBook);
      state.myBooks.push({
        bookId: id,
        status,
        currentPage: clamp(current, 0, pages)
      });

      state.myFilter = status;
      saveState();
      closeSheet();
      renderLibrary();
      renderHome();
      renderProfile();
      toast(`أُضيف «${title}» إلى مكتبتك`, 'book');
      celebrate();
      /* حفظ في السحابة حتى تظهر في جهازك الجديد */
      savePersonalBookToCloud(personalBook).then((result) => {
        if (result && result.success === true) {
          syncState.personalBooks.add(String(id));
          persistSyncState(currentMember.id);
        }
      });
    });
  });
}

const STATUS_LABEL = {
  reading: 'أقرأ الآن',
  want: 'أريد قراءتها',
  finished: 'أنهيتها'
};

function renderMyBooks() {
  const counts = { reading: 0, want: 0, finished: 0 };
  state.myBooks.forEach((item) => { counts[item.status] = (counts[item.status] || 0) + 1; });
  const stats = weekStats();

  $('#my-summary').innerHTML = `
    <div class="rs-item"><strong>${toAr(counts.reading)}</strong><span>أقرأ الآن</span></div>
    <div class="rs-item"><strong>${toAr(counts.finished)}</strong><span>أنهيتها</span></div>
    <div class="rs-item"><strong>${toAr(stats.pages)}</strong><span>صفحة هذا الأسبوع</span></div>`;

  const list = state.myBooks.filter((item) => item.status === state.myFilter);
  if (!list.length) {
    const messages = {
      reading: ['لا كتاب مفتوح الآن', 'اختر كتاباً من مكتبة النادي وابدأ القراءة.'],
      want: ['قائمة الأمنيات فارغة', 'أضف ما تنوي قراءته من مكتبة النادي.'],
      finished: ['لم تُنهِ كتاباً بعد', 'كل كتاب تنهيه سيظهر هنا كوسام.']
    };
    $('#my-books').innerHTML = emptyHTML('book', messages[state.myFilter][0], messages[state.myFilter][1]);
    return;
  }

  $('#my-books').innerHTML = list.map((item) => {
    const book = getBook(item.bookId);
    if (!book) return '';
    const percent = clamp(Math.round((Number(item.currentPage) / book.pages) * 100), 0, 100);
    const progress = item.status === 'reading' ? `
      <div class="my-progress">
        <div class="my-progress-head">
          <span>${toAr(item.currentPage)} من ${toAr(book.pages)} صفحة</span>
          <b>٪${toAr(percent)}</b>
        </div>
        <input type="range" min="0" max="${book.pages}" step="1" value="${item.currentPage}" data-progress="${book.id}" style="--p:${percent}%" aria-label="تقدم قراءة ${esc(book.title)}">
      </div>
      <div class="page-entry">
        <label for="page-input-${book.id}">آخر صفحة وصلت إليها</label>
        <div class="page-entry-row">
          <button class="page-step page-step-plus" type="button" data-pagestep="1" data-id="${book.id}" aria-label="صفحة أكثر" title="صفحة أكثر"><svg class="ic"><use href="#i-chevron-left"/></svg></button>
          <input class="input page-input" id="page-input-${book.id}" type="number" inputmode="numeric" min="0" max="${book.pages}" step="1" value="${item.currentPage}" data-pageinput="${book.id}" aria-label="اكتب آخر صفحة وصلت إليها في ${esc(book.title)}">
          <button class="page-step page-step-minus" type="button" data-pagestep="-1" data-id="${book.id}" aria-label="صفحة أقل" title="صفحة أقل"><svg class="ic"><use href="#i-chevron-right"/></svg></button>
          <span class="page-total">من ${toAr(book.pages)}</span>
          <button class="btn btn-primary page-save" type="button" data-action="save-page" data-id="${book.id}">حفظ</button>
        </div>
      </div>` : '';
    const finished = item.status === 'finished'
      ? '<div class="my-finished-note">أتممت القراءة · ٪١٠٠</div>'
      : '';
    const want = item.status === 'want'
      ? `<button class="btn btn-sm btn-ghost" type="button" data-action="start-book" data-id="${book.id}" style="margin-top:8px">ابدأ القراءة</button>`
      : '';
    const pdf = '';
    const cover = bookCoverColors(book);
    const isPersonal = (state.personalBooks || []).some((entry) => String(entry.id) === String(book.id));
    const coverMarkup = book.coverImage
      ? `<div class="my-book-cover my-book-cover-image"><img src="${esc(imageThumb(book.coverImage, 320))}" alt="غلاف ${esc(book.title)}" loading="lazy" decoding="async"></div>`
      : `<div class="my-book-cover" style="background:linear-gradient(150deg, ${cover.start}, ${cover.end})">${esc(book.title)}</div>`;
    return `
      <article class="my-book">
        ${coverMarkup}
        <div class="my-book-body">
          <div class="my-book-top">
            <div>
              <h4>${esc(book.title)}</h4>
              <span>${esc(book.author)}</span>
            </div>
            <button class="my-book-delete" type="button" data-action="remove-book" data-id="${esc(book.id)}" aria-label="إزالة ${esc(book.title)} من مكتبتي" title="إزالة من مكتبتي فقط">
              <svg class="ic"><use href="#i-trash"/></svg>
            </button>
          </div>
          <span class="my-status ${item.status}">${STATUS_LABEL[item.status]}</span>
          ${progress}${finished}${want}${pdf}
          ${isPersonal ? '<span class="my-book-own">كتاب خاص بك</span>' : ''}
        </div>
      </article>`;
  }).join('');

  /* أزرار زيادة/إنقاص الصفحة (صغيران) — ثم زر حفظ بالضغط على «حفظ» */
  const myBooksList = $('#my-books');
  if (myBooksList) {
    myBooksList.querySelectorAll('[data-pagestep]').forEach((button) => {
      button.addEventListener('click', () => {
        const bookId = button.dataset.id;
        const delta = Number(button.dataset.pagestep) || 0;
        const input = document.getElementById(`page-input-${bookId}`);
        if (!input) return;
        const max = Number(input.max) || 9999;
        const nextValue = Math.max(0, Math.min(max, (Number(input.value) || 0) + delta));
        input.value = String(nextValue);
        const range = myBooksList.querySelector(`[data-progress="${CSS.escape(bookId)}"]`);
        if (range) {
          range.value = String(nextValue);
          range.style.setProperty('--p', (max ? Math.round((nextValue / max) * 100) : 0) + '%');
        }
      });
    });
  }
}

/* --------------------------------------------------------------------------
   9. مقالات الأعضاء
   -------------------------------------------------------------------------- */
function renderArticles() {
  if (!state) return;
  const visibleArticles = visibleMemberArticles();
  const counts = (state.likeCounts && state.likeCounts.articles) || {};
  let filtered = visibleArticles.filter((article) => {
    /* الكل = جميع مقالات الأعضاء — يظهر للجميع */
    if (state.articleFilter !== 'mine' && state.articleFilter !== 'saved' && state.articleFilter !== 'popular') {
      const cat = state.articleCategory || ARTICLE_CATEGORIES[0];
      if (cat !== ARTICLE_CATEGORIES[0] && cat !== 'all' && article.category !== cat) return false;
      return true;
    }
    /* الفلاتر «مقالاتي» و«محفوظاتي» = خاصة بعضوك فقط */
    const isOwn = isMine(article);
    const isSaved = state.savedArticles.includes(article.id);
    if (state.articleFilter === 'saved' && !state.savedArticles.includes(article.id)) return false;
    if (state.articleFilter === 'mine' && !isOwn) return false;
    const cat = state.articleCategory || ARTICLE_CATEGORIES[0];
    if (cat !== ARTICLE_CATEGORIES[0] && cat !== 'all' && article.category !== cat) return false;
    return true;
  });
  if (state.articleFilter === 'popular') {
    filtered = filtered.slice().sort((a, b) => {
      const likesA = Number(counts[a.id] || 0);
      const likesB = Number(counts[b.id] || 0);
      return likesB - likesA || (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0);
    });
  }

  $('#articles-list').innerHTML = filtered.length ? filtered.map((article) => {
    const saved = state.savedArticles.includes(article.id);
    const liked = state.likedArticles.includes(article.id);
    const likes = Number(counts[article.id] || 0);
    const ownSize = Number((state.articleFontSizes || {})[article.id] || 0);
    const excerptStyle = ownSize ? ` style="font-size:${Math.min(16, Math.max(9, ownSize - 2))}px"` : '';
    return `
      <article class="article-row" data-action="open-article" data-id="${article.id}">
        <div class="ar-topline">
          <span class="chip chip-soft">${esc(article.category)}</span>
        </div>
        <h3 class="ar-title">${esc(article.title)}</h3>
        <p class="ar-excerpt"${excerptStyle}>${esc(article.excerpt || article.body || '')}</p>
        <div class="ar-bottomline">
          <div class="ar-meta"><button class="ar-author" type="button" data-action="open-member-profile" data-name="${esc(authorNameOf(article))}">${esc(authorNameOf(article))}</button><span>·</span><span>${esc(articleDateLabel(article))}</span></div>
          <div class="ar-actions">
            <button class="ar-comment-btn" type="button" data-action="open-article-comments" data-id="${article.id}">تعليق على المقال</button>
            <button class="ar-save ar-like${liked ? ' liked' : ''}" type="button" data-action="like-article" data-id="${article.id}" aria-label="إعجاب بالمقال" aria-pressed="${liked ? 'true' : 'false'}">
              <svg class="ic"><use href="#i-heart"/></svg><span class="like-count">${toAr(likes)}</span>
            </button>
            <button class="ar-save" type="button" data-action="save-article" data-id="${article.id}" aria-label="حفظ المقال">
              <svg class="ic"><use href="#i-bookmark"/></svg>
            </button>
            <button class="ar-save" type="button" data-action="share-article" data-id="${article.id}" aria-label="مشاركة المقال">
              <svg class="ic"><use href="#i-share"/></svg>
            </button>
            ${(isSupervisor() || isMine(article)) ? `<button class="ar-save" type="button" data-action="delete-article" data-id="${article.id}" aria-label="حذف المقال">
              <svg class="ic"><use href="#i-trash"/></svg>
            </button>` : ''}
          </div>
        </div>
      </article>`;
  }).join('') : emptyHTML('article', 'لا مقالات متاحة', 'ستظهر هنا أحدث مقالات أعضاء جليس.');
  renderArticleFilters();
}

function getArticleCategoryOptions() {
  const options = [];
  const seen = new Set();
  const add = (value) => {
    const name = String(value || '').replace(/\s+/g, ' ').trim();
    if (!name) return;
    const key = normalizeName(name);
    if (seen.has(key)) return;
    seen.add(key);
    options.push(name);
  };
  ARTICLE_CATEGORIES.forEach(add);
  ((state && state.articleCategories) || []).forEach(add);
  ((state && state.articles) || []).forEach((article) => add(article && article.category));
  return options;
}

function renderArticleFilters() {
  const container = $('#article-filters');
  if (!container) return;
  $$('#article-filters button').forEach((button) => {
    const active = button.dataset.afilter === state.articleFilter;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', active ? 'true' : 'false');
  });

  const catContainer = $('#article-categories');
  if (!catContainer) return;

  const articleCats = new Set(visibleMemberArticles().map((a) => a.category));
  const categories = getArticleCategoryOptions();
  const allCategory = categories[0] || 'الكل';
  const selected = !state.articleCategory || state.articleCategory === 'all'
    ? allCategory
    : state.articleCategory;

  catContainer.innerHTML = `<span class="eyebrow">التصنيفات العامة</span>` + categories.map((category, index) => {
    const active = selected === category;
    const hasArticles = articleCats.has(category);
    const isAll = index === 0;
    return `<button class="chip-filter ${active ? 'active' : ''}${hasArticles ? '' : ' cat-empty'}" type="button" data-acat="${esc(category)}" aria-selected="${active}">
      ${esc(category)}${isAll || hasArticles ? '' : ' <span class="cat-count">—</span>'}</button>`;
  }).join('');
}

/* --------------------------------------------------------------------------
   10. الملف الشخصي
   -------------------------------------------------------------------------- */
function renderProfile() {
  if (!state) return;
  const finished = state.myBooks.filter((item) => item.status === 'finished').length;
  const stats = weekStats();
  const myQuotes = state.quotes.filter((quote) => isMine(quote)).length;
  const myArticles = visibleMemberArticles().filter((article) => isMine(article)).length;
  const streak = streakDays();

  $('#profile-name').textContent = state.profile.name;
  const profileRole = state.profile.memberType === 'friend'
    ? 'صديق'
    : (state.profile.role === 'consultant' ? 'مستشار' : (state.profile.role === 'supervisor' ? 'مشرف' : 'عضو'));
  $('#profile-role').textContent = `${profileRole} · منذ ${state.profile.joined}`;
  setAvatarContent($('#profile-avatar'), state.profile.name, state.profile.photo || (currentMember && currentMember.photo));
  const photoButton = $('#profile-photo-change');
  if (photoButton) photoButton.hidden = isGuest();
  $('#profile-badges').innerHTML = [
    `<span><svg class="ic"><use href="#i-sparkles"/></svg> قارئ نشط</span>`,
    streak ? `<span><svg class="ic"><use href="#i-flame"/></svg> ${toAr(streak)} أيام متتالية</span>` : '',
    finished ? `<span><svg class="ic"><use href="#i-star"/></svg> ${toAr(finished)} كتب مكتملة</span>` : '',
    `<span><svg class="ic"><use href="#i-users"/></svg> عضو منذ ${esc(state.profile.joined)}</span>`
  ].join('');

  $('#profile-stats').innerHTML = `
    <div class="ps-item"><strong>${toAr(finished)}</strong><span>كتاب مكتمل</span></div>
    <div class="ps-item"><strong>${toAr(stats.pages)}</strong><span>صفحة الأسبوع</span></div>
    <div class="ps-item"><strong>${toAr(myQuotes)}</strong><span>اقتباس</span></div>
    <div class="ps-item"><strong>${toAr(myArticles)}</strong><span>مقال</span></div>`;

  const goal = Number(state.profile.goal) || 200;
  const range = $('#goal-range');
  range.value = clamp(goal, 50, 500);
  range.style.setProperty('--p', `${((range.value - 50) / 450) * 100}%`);
  $('#goal-output').textContent = toAr(goal);
  $('#notif-toggle').checked = Boolean(state.profile.notifications);

  updateHeaderAvatar();
}

function updateHeaderAvatar() {
  const avatar = $('#header-avatar');
  if (avatar) {
    setAvatarContent(avatar, state.profile.name, state.profile.photo || (currentMember && currentMember.photo));
    avatar.title = state.profile.name;
  }
}

/* رئيس النادي */
const CLUB_CHAIR_NAME = 'محمد صالح الدبيخي';

async function openMemberProfileSheet(name) {
  const target = String(name || '').trim();
  if (!target) return;
  const member = MEMBERS.find((m) => normalizeName(m.name) === normalizeName(target));
  let approved = null;
  try {
    const result = await cloudRequest('getApprovedMembers');
    if (result && result.success === true && Array.isArray(result.data)) {
      approved = result.data.find((m) => normalizeName(m.name) === normalizeName(target)) || null;
    }
  } catch (error) {}
  const isSelf = currentMember && normalizeName(currentMember.name) === normalizeName(target);
  const profileName = isSelf ? state.profile.name : target;
  /* الصفة تُقرأ من اختيار المشرف عند القبول: عضو / صديق — وتُزامن تلقائيًا */
  const clubRoleOf = (entry) => {
    if (!entry) return '';
    if (entry.role === 'supervisor') return 'مشرف النادي';
    if (entry.role === 'consultant') return 'مستشار';
    if (entry.memberType === 'friend') return 'صديق جليس';
    return 'عضو جليس';
  };
  const role = isSelf
    ? (state.profile.role === 'consultant' ? 'مستشار' : (state.profile.memberType === 'friend' ? 'صديق جليس' : 'عضو جليس'))
    : (approved ? clubRoleOf(approved) : (member ? (member.role === 'consultant' ? 'مستشار' : 'عضو جليس') : 'عضو جليس'));
  /* رئيس النادي: محمد صالح الدبيخي فقط */
  const isClubChair = normalizeName(target) === normalizeName(CLUB_CHAIR_NAME);
   const joined = isSelf ? state.profile.joined : '';
  const photo = isSelf
    ? (state.profile.photo || (currentMember && currentMember.photo) || '')
    : (approved && approved.photo ? approved.photo : '');
  const myArticles = (state && state.articles ? state.articles : []).filter((a) => normalizeName(authorNameOf(a)) === normalizeName(target));
  const myQuotes = (state && state.quotes ? state.quotes : []).filter((q) => normalizeName(authorNameOf(q)) === normalizeName(target));
  const articlesCount = myArticles.length;
  const quotesCount = myQuotes.length;
  const finished = isSelf ? state.myBooks.filter((item) => item.status === 'finished').length : 0;
  const color = isSelf ? '#C59B63' : (member ? member.color : (approved && approved.role === 'supervisor' ? '#1E3A2B' : '#C59B63'));

  openSheet(`
    <div class="member-profile-sheet">
      <div class="sheet-head">
        <span class="chip chip-soft">ملف عضو</span>
        <button class="sheet-close" type="button" data-close-sheet aria-label="إغلاق">
          <svg class="ic"><use href="#i-close"/></svg>
        </button>
      </div>
      <div class="member-profile-hero">
        ${avatarHTML(profileName, color, 'member-profile-avatar', photo)}
        <h2>${esc(profileName)}${isClubChair ? ' <span class="member-profile-chair">رئيس النادي</span>' : ''}</h2>
        <p>${esc(role)}${joined ? ` · منذ ${esc(joined)}` : ''}</p>
      </div>
      <div class="member-profile-stats">
        <div><strong>${toAr(articlesCount)}</strong><span>مقال</span></div>
        <div><strong>${toAr(quotesCount)}</strong><span>اقتباس</span></div>
        ${isSelf ? `<div><strong>${toAr(finished)}</strong><span>كتاب مكتمل</span></div>` : ''}
      </div>
      <section class="member-contributions">
        <div class="member-contrib-tabs" role="tablist">
          <button class="active" type="button" data-contrib-tab="quotes" role="tab" aria-selected="true">الاقتباسات <span>${toAr(quotesCount)}</span></button>
          <button type="button" data-contrib-tab="articles" role="tab" aria-selected="false">المقالات <span>${toAr(articlesCount)}</span></button>
        </div>
        <div class="member-contrib-panel active" data-contrib-panel="quotes">
          ${myQuotes.length ? myQuotes.map((q) => `
            <blockquote class="member-contribution-quote">
              <p>«${esc(q.text)}»</p>
              <footer>${esc(q.book || 'من هامش القراءة')}${q.bookAuthor ? ` — ${esc(q.bookAuthor)}` : ''}${q.page ? ` · ص ${esc(q.page)}` : ''} · ${esc(quoteDateLabel(q))}</footer>
            </blockquote>`).join('') : '<p class="member-contribution-empty">لا اقتباسات بعد</p>'}
        </div>
        <div class="member-contrib-panel" data-contrib-panel="articles" hidden>
          ${myArticles.length ? myArticles.map((a) => `
            <article class="member-contribution-article" data-action="open-article" data-id="${esc(a.id)}" role="button" tabindex="0">
              <span class="chip chip-soft">${esc(a.category || 'قراءة')}</span>
              <h5>${esc(a.title)}</h5>
              <p>${esc(a.excerpt || a.body || '').slice(0, 120)}</p>
              <small>${esc(articleDateLabel(a))} · ${toAr(a.read || 3)} دقائق</small>
            </article>`).join('') : '<p class="member-contribution-empty">لا مقالات بعد</p>'}
        </div>
      </section>
      ${isSelf ? `<button class="btn btn-sm btn-primary" type="button" data-action="open-profile">عرض ملفي الشخصي</button>` : ''}
    </div>`, (root) => {
    const btn = root.querySelector('[data-action="open-profile"]');
    if (btn) btn.addEventListener('click', () => { closeSheet(); go('profile'); });
    root.querySelectorAll('[data-contrib-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        const key = tab.dataset.contribTab;
        root.querySelectorAll('[data-contrib-tab]').forEach((t) => {
          const on = t === tab;
          t.classList.toggle('active', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        root.querySelectorAll('[data-contrib-panel]').forEach((panel) => {
          const on = panel.dataset.contribPanel === key;
          panel.hidden = !on;
          panel.classList.toggle('active', on);
        });
      });
    });
  });
}

async function refreshMemberProfileFromCloud() {
  const member = currentMember;
  if (!member || isGuest()) return;
  const result = await cloudRequest('getMemberProfile', null, member.id);
  if (!result || result.success !== true || !result.member || currentMember !== member) return;
  const photo = String(result.member.photo || '');
  member.photo = photo;
  if (state && state.profile && state.profile.photo !== photo) {
    state.profile.photo = photo;
    try { saveState(); } catch (error) {}
    renderProfile();
    updateHeaderAvatar();
  }
  const account = readAccount();
  if (account && String(account.id) === String(member.id) && account.photo !== photo) {
    persistAccount({ ...account, photo });
  }
}

function setAvatarContent(element, name, photo) {
  if (!element) return;
  const src = String(photo || '');
  if (/^data:image\/(?:jpeg|png|webp);base64,/i.test(src)) {
    element.innerHTML = `<img class="avatar-photo-image" src="${esc(src)}" alt="صورة ${esc(name || 'عضو جليس')}">`;
  } else {
    element.textContent = initials(name);
  }
}

/* --------------------------------------------------------------------------
   11. النوافذ السفلية والتنبيهات
   -------------------------------------------------------------------------- */
let toastTimer = null;

/* --------------------------------------------------------------------------
   حجم خط القراءة — ظاهر في شاشة الاقتباسات وشاشة المقالات ويؤثر فعليًا
   -------------------------------------------------------------------------- */
function applyReadingFontSizes() {
  const quoteSize = clamp(Math.round(Number(state && state.quoteFontSize) || 19), 14, 28);
  const articleSize = clamp(Math.round(Number(state && state.articleReadFontSize) || 12), 10, 20);
  const root = document.documentElement;
  root.style.setProperty('--quote-font', `${quoteSize}px`);
  root.style.setProperty('--article-font', `${Math.max(9, articleSize - 2)}px`);
  root.style.setProperty('--reader-font', `${articleSize}px`);
}

function toast(message, icon = 'sparkles', duration = 2800) {
  const el = $('#toast');
  el.innerHTML = `<svg class="ic"><use href="#i-${icon}"/></svg><span>${esc(message)}</span>`;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), duration);
}

function celebrate() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = $('#confetti');
  const colors = ['#C59B63', '#2A4F3B', '#A3503B', '#D6B27C', '#1E3A2B'];
  for (let i = 0; i < 26; i += 1) {
    const bit = document.createElement('span');
    bit.className = 'confetti-bit';
    bit.style.left = `${8 + Math.random() * 84}%`;
    bit.style.background = colors[i % colors.length];
    bit.style.setProperty('--dx', `${(Math.random() - 0.5) * 190}px`);
    bit.style.setProperty('--rot', `${Math.random() * 720 - 360}deg`);
    bit.style.animationDelay = `${Math.random() * 0.3}s`;
    bit.style.opacity = '0.95';
    layer.appendChild(bit);
  }
  setTimeout(() => { layer.innerHTML = ''; }, 2200);
}

function sheetHead(title, subtitle = '', opts = {}) {
  return `
    <div class="sheet-head">
      <div>
        <h2>${esc(title)}</h2>
        ${subtitle ? `<p>${esc(subtitle)}</p>` : ''}
      </div>
      <div class="sheet-head-actions">
        ${opts.back === false ? '' : '<button class="sheet-back" type="button" data-sheet-back aria-label="رجوع"><svg class="ic"><use href="#i-back"/></svg></button>'}
        <button class="sheet-close" type="button" data-close-sheet aria-label="إغلاق">
          <svg class="ic"><use href="#i-close"/></svg>
        </button>
      </div>
    </div>`;
}

let sheetGeneration = 0;
/* مكدس رجوع النوافذ: السهم يعود للقائمة/العرض السابق بدل سلوك × */
let sheetBacks = [];

function openSheet(html, onOpen, options = {}) {
  const root = $('#sheet-root');
  const fullscreen = Boolean(options.fullscreen);
  sheetGeneration += 1;
  if (typeof options.backTo === 'function') sheetBacks.push(options.backTo);
  root.innerHTML = `
    <div class="sheet-backdrop" data-close-sheet></div>
    <div class="sheet ${fullscreen ? 'sheet-full' : ''}" role="dialog" aria-modal="true">
      ${fullscreen ? '' : '<div class="sheet-grabber" aria-hidden="true"></div>'}
      ${html}
    </div>`;
  root.hidden = false;
  requestAnimationFrame(() => root.classList.add('open'));
  setTimeout(() => {
    const first = root.querySelector('.sheet textarea, .sheet input:not([type="range"]):not([type="checkbox"]), .sheet select');
    if (first) first.focus({ preventScroll: true });
  }, 260);
  if (typeof onOpen === 'function') onOpen(root);
}

function closeSheet() {
  sheetBacks = [];
  closeSheetInner();
}

function closeSheetInner() {
  const root = $('#sheet-root');
  const generation = sheetGeneration;
  root.classList.remove('open');
  setTimeout(() => {
    /* لا نمسح لوحة جديدة فُتحت بعد هذا الإغلاق */
    if (!root.classList.contains('open') && sheetGeneration === generation) {
      root.hidden = true;
      root.innerHTML = '';
    }
  }, 320);
}

/* الرجوع لنافذة سابقة: أغلق الحالية ثم أعد فتح السابقة بدل الخروج للرئيسية */
function stepBackSheet() {
  const prev = sheetBacks.pop();
  closeSheetInner();
  if (prev) setTimeout(prev, 80);
}

function openConfirm({ title, text, confirmLabel = 'تأكيد', danger = true, onConfirm }) {
  openSheet(`
    ${sheetHead(title)}
    <p style="font-size:11.5px;line-height:1.95;color:var(--muted);margin-bottom:4px">${esc(text)}</p>
    <div class="confirm-actions">
      <button class="btn btn-ghost" type="button" data-close-sheet>إلغاء</button>
      <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" type="button" id="confirm-action">${esc(confirmLabel)}</button>
    </div>`, (root) => {
    root.querySelector('#confirm-action').addEventListener('click', () => {
      closeSheet();
      setTimeout(onConfirm, 120);
    });
  });
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      return true;
    } catch (err) {
      return false;
    }
  }
}

/* --------------------------------------------------------------------------
   12. نوافذ المحتوى
   -------------------------------------------------------------------------- */
function openBookSheet(id) {
  const book = getBook(id) || (state.clubBooks || []).find((b) => b.id === id);
  if (!book) return;
  const isClubBook = (state.clubBooks || []).some((item) => String(item.id) === String(book.id));
  const mine = getMyBook(id);
  const ratings = getBookRatings(id).slice().sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
  const average = Number(getAverageRating(id, book.rating)) || 0;
  const relatedQuotes = (state.quotes || []).filter((quote) =>
    (quote.bookId && String(quote.bookId) === String(book.id))
    || normalizeBookTitle(quote.book) === normalizeBookTitle(book.title)
  ).slice(0, 8);
  const ratingCounts = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: ratings.filter((item) => Number(item.rating) === stars).length
  }));
  const progress = mine && mine.status === 'reading' && Number(book.pages) > 0
    ? `<div class="book-detail-progress"><div><span>${toAr(mine.currentPage)} من ${toAr(book.pages)} صفحة</span><b>٪${toAr(Math.round((mine.currentPage / book.pages) * 100))}</b></div><span class="progress"><span style="width:${clamp(Math.round((mine.currentPage / book.pages) * 100), 0, 100)}%"></span></span></div>`
    : '';
  const mainAction = mine
    ? `<button class="btn btn-gold btn-block" type="button" data-action="start-book" data-id="${esc(book.id)}">${mine.status === 'finished' ? 'أعد القراءة' : mine.status === 'want' ? 'ابدأ القراءة' : 'أكمل القراءة'}</button>`
    : !isGuest() ? `<button class="btn btn-gold btn-block" type="button" data-action="add-book" data-id="${esc(book.id)}" data-status="reading">ابدأ القراءة</button>` : `<button class="btn btn-gold btn-block" type="button" data-action="open-gate">دخول الأعضاء للقراءة</button>`;
  const secondaryAction = mine
    ? `<div class="book-detail-secondary-actions"><button class="btn btn-ghost" type="button" data-action="go-my-library">الانتقال إلى مكتبتي</button><button class="btn btn-ghost" type="button" data-action="remove-book" data-id="${esc(book.id)}">إزالة من مكتبتي</button></div>`
    : !isGuest() ? `<button class="btn btn-ghost btn-block" type="button" data-action="add-book" data-id="${esc(book.id)}" data-status="want">أضفه إلى قائمة القراءة</button>` : '';
  const reviewMarkup = ratings.length ? ratings.map((rating) => `
    <article class="book-review-card">
      <div class="book-review-head"><button class="book-review-author" type="button" data-action="open-member-profile" data-name="${esc(rating.memberName || 'عضو جليس')}">${esc(rating.memberName || 'عضو جليس')}</button><span class="book-review-stars">${'★'.repeat(clamp(Number(rating.rating) || 0, 0, 5))}${'☆'.repeat(5 - clamp(Number(rating.rating) || 0, 0, 5))}</span></div>
      ${rating.review ? `<p>${esc(rating.review)}</p>` : '<p class="book-review-empty">قيّم الكتاب دون كتابة مراجعة.</p>'}
    </article>`).join('') : emptyHTML('star', 'لا توجد مراجعات بعد', 'كن أول من يشارك رأيه عن هذا الكتاب.');
  const quotesMarkup = relatedQuotes.length ? relatedQuotes.map((quote) => `
    <blockquote class="book-related-quote"><p>«${esc(quote.text)}»</p><footer>${esc(quote.page ? `ص ${quote.page} · ` : '')}${esc(authorNameOf(quote))}</footer></blockquote>`).join('')
    : emptyHTML('quote', 'لا توجد اقتباسات من هذا الكتاب', 'ستظهر هنا الاقتباسات المرتبطة به.');

  openSheet(`
    ${sheetHead('تفاصيل الكتاب', book.category || 'من مكتبة جليس')}
    <section class="book-detail-hero">
      <div class="book-sheet-cover">${coverHTML(book, 420)}</div>
      <div class="book-detail-hero-info">
        <span class="chip chip-soft">${esc(book.category || 'مكتبة جليس')}</span>
        <h2>${esc(book.title)}</h2>
        <p class="book-detail-author">${esc(book.author || 'مؤلف غير محدد')}</p>
        <button class="book-detail-rating" type="button" data-book-panel="reviews" aria-label="عرض التقييمات">
          <strong>${toAr(average.toFixed(1))}</strong>
          <span class="book-detail-stars">${'★'.repeat(Math.round(average))}${'☆'.repeat(5 - Math.round(average))}</span>
          <small>${toAr(ratings.length)} تقييمات ومراجعات</small>
        </button>
      </div>
    </section>
    ${progress}
    <div class="book-detail-actions">${mainAction}${secondaryAction}${book.pdfUrl ? `<a class="btn btn-ghost btn-block book-pdf-open" href="${esc(book.pdfUrl)}" target="_blank" rel="noopener noreferrer"><svg class="ic"><use href="#i-article"/></svg> فتح ملف الكتاب (PDF)</a>` : ''}${isClubBook && borrowableEnabled(book) ? `<a class="book-borrow-badge" href="${BORROW_FORM_URL}" target="_blank" rel="noopener noreferrer" aria-label="قابل للاستعارة">متاح للاستعارة</a>` : ''}${isSupervisor() && isClubBook ? `<button class="btn btn-ghost btn-block book-admin-edit" type="button" data-action="edit-club-book" data-id="${esc(book.id)}"><svg class="ic"><use href="#i-edit"/></svg> تعديل بيانات الكتاب</button>` : ''}${isSupervisor() && isClubBook && borrowableEnabled(book) ? `<a class="btn btn-gold btn-block book-borrow-open" href="${BORROW_FORM_URL}" target="_blank" rel="noopener noreferrer"><svg class="ic"><use href="#i-book"/></svg> قابل للاستعارة</a>` : ''}</div>
    <div class="book-detail-tabs" role="tablist" aria-label="تفاصيل الكتاب">
      <button class="active" type="button" data-book-panel="details" role="tab" aria-selected="true">تفاصيل الكتاب</button>
      <button type="button" data-book-panel="reviews" role="tab" aria-selected="false">تقييمات ومراجعات <span>${toAr(ratings.length)}</span></button>
      <button type="button" data-book-panel="quotes" role="tab" aria-selected="false">اقتباسات <span>${toAr(relatedQuotes.length)}</span></button>
    </div>
    <section class="book-detail-panel active" id="book-detail-details">
      <div class="book-detail-facts">
        <div><span>المؤلف</span><b>${esc(book.author || '—')}</b></div>
        <div><span>التصنيف</span><b>${esc(book.category || '—')}</b></div>
        ${book.year || book.publicationYear ? `<div><span>سنة النشر</span><b>${toAr(book.year || book.publicationYear)}</b></div>` : ''}
        ${Number(book.pages) > 0 ? `<div><span>الصفحات</span><b>${toAr(book.pages)}</b></div>` : ''}
        ${book.isbn ? `<div class="book-fact-wide"><span>ISBN</span><b>${esc(book.isbn)}</b></div>` : ''}
      </div>
      <div class="book-detail-description">
        <span>عن الكتاب</span>
        <p>${esc(book.report || 'لا يتوفر وصف لهذا الكتاب بعد.')}</p>
      </div>
    </section>
    <section class="book-detail-panel" id="book-detail-reviews" hidden>
      <div class="book-review-summary">
        <div><strong>${toAr(average.toFixed(1))}</strong><span>${'★'.repeat(Math.round(average))}${'☆'.repeat(5 - Math.round(average))}</span><small>${toAr(ratings.length)} تقييمات</small></div>
        <div class="book-rating-bars">${ratingCounts.map(({ stars, count }) => `<div><span>${toAr(stars)} ★</span><i><b style="width:${ratings.length ? Math.round(count / ratings.length * 100) : 0}%"></b></i><small>${toAr(count)}</small></div>`).join('')}</div>
      </div>
      ${!isGuest() ? `<button class="btn btn-ghost btn-block book-review-add" type="button" data-action="rate-book" data-id="${esc(book.id)}"><svg class="ic"><use href="#i-star"/></svg> أضف تقييمك ومراجعتك</button>` : ''}
      <div class="book-reviews-list">${reviewMarkup}</div>
    </section>
    <section class="book-detail-panel" id="book-detail-quotes" hidden>
      ${!isGuest() ? `<button class="btn btn-gold btn-block book-quote-add" type="button" data-action="add-quote-from-book" data-id="${esc(book.id)}"><svg class="ic"><use href="#i-quote"/></svg> أضف اقتباسًا من «${esc(book.title)}»</button>` : ''}
      <div class="book-related-quotes">${quotesMarkup}</div>
    </section>
  `, (root) => {
    root.querySelectorAll('[data-book-panel]').forEach((button) => {
      button.addEventListener('click', () => {
        const activePanel = button.dataset.bookPanel;
        root.querySelectorAll('[data-book-panel]').forEach((tab) => {
          const active = tab === button;
          tab.classList.toggle('active', active);
          tab.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        root.querySelectorAll('.book-detail-panel').forEach((panel) => {
          panel.hidden = panel.id !== `book-detail-${activePanel}`;
          panel.classList.toggle('active', !panel.hidden);
        });
      });
    });
  });
}

/* ---- استخراج النص من صورة (Tesseract.js) ---- */
let tesseractLoader = null;
function loadTesseractEngine() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (tesseractLoader) return tesseractLoader;
  tesseractLoader = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
    script.async = true;
    script.onload = () => (window.Tesseract ? resolve(window.Tesseract) : reject(new Error('تعذر تحميل محرك استخراج النص')));
    script.onerror = () => reject(new Error('تعذر تحميل محرك استخراج النص — تأكد من وجود إنترنت'));
    document.head.appendChild(script);
  });
  return tesseractLoader;
}

/* تهيئة الصورة قبل القراءة: تدرّج رمادي + تباين أعلى (يحسّن دقة العربي) */
async function preprocessImageForOcr(file) {
  if (typeof createImageBitmap !== 'function') return file;
  let bitmap = null;
  try { bitmap = await createImageBitmap(file); } catch (error) { return file; }
  if (!bitmap || !bitmap.width) return file;
  const scale = Math.min(1, 1600 / bitmap.width);
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return file;
  context.drawImage(bitmap, 0, 0, width, height);
  try { bitmap.close(); } catch (error) { /* تجاهل */ }
  try {
    const image = context.getImageData(0, 0, width, height);
    const pixels = image.data;
    for (let i = 0; i < pixels.length; i += 4) {
      const gray = pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114;
      const value = gray > 145 ? 255 : 0;
      pixels[i] = value;
      pixels[i + 1] = value;
      pixels[i + 2] = value;
    }
    context.putImageData(image, 0, 0);
  } catch (error) { /* تجاهل */ }
  return canvas;
}

async function extractTextFromImage(file, onProgress) {
  const engine = await loadTesseractEngine();
  const options = {
    logger: (message) => {
      if (!onProgress || !message) return;
      if (message.status === 'recognizing text' && typeof message.progress === 'number') {
        onProgress(`جارٍ قراءة النص… ${toAr(Math.round(message.progress * 100))}٪`);
      } else if (message.status && message.status !== 'recognizing text') {
        onProgress('جارٍ تجهيز المحرك…');
      }
    }
  };
  let prepared = file;
  try { prepared = await preprocessImageForOcr(file); } catch (error) { prepared = file; }
  let result = await engine.recognize(prepared, 'ara+eng', options);
  let text = String((result && result.data && result.data.text) || '').trim();
  if (!text) {
    result = await engine.recognize(file, 'ara+eng', options);
    text = String((result && result.data && result.data.text) || '').trim();
  }
  return text.replace(/\n{3,}/g, '\n\n');
}

function openQuoteComposer(presetBookId = '', presetBookTitle = '') {
  const presetBook = presetBookId ? (getBook(presetBookId) || (state.clubBooks || []).find((b) => String(b.id) === String(presetBookId))) : null;
  const initialBook = presetBook ? presetBook.title : (presetBookTitle || '');
  const initialBookId = presetBook ? String(presetBook.id) : '';
  const quoteBookOptions = [...new Map(
    [...BOOKS, ...((state && state.clubBooks) || [])]
      .filter((book) => book && book.title)
      .map((book) => [normalizeBookTitle(book.title), book.title])
  ).values()];
  if (initialBook && !quoteBookOptions.some((t) => normalizeBookTitle(t) === normalizeBookTitle(initialBook))) {
    quoteBookOptions.push(initialBook);
  }
  openSheet(`
    ${sheetHead('اقتبس ما ألهمك', `جملة واحدة قد تفتح باباً لكتاب كامل.${initialBook ? ` — من «${esc(initialBook)}»` : ''}`)}
    <form id="quote-form" novalidate>
      <div class="field">
        <label for="quote-text">نص الاقتباس</label>
        <textarea class="input" id="quote-text" rows="8" maxlength="10000" placeholder="اكتب الجملة التي توقفت عندها…" required></textarea>
        <small class="field-hint" id="quote-counter" dir="ltr"></small>
      </div>
      <div class="quote-dropzone" id="quote-dropzone">
        <svg class="ic"><use href="#i-article"/></svg>
        <strong>أسقط صورة هنا</strong>
        <span>نستخرج نص الاقتباس من الصورة تلقائيًا (عربي أو إنجليزي)</span>
        <button type="button" class="btn btn-sm btn-ghost" id="quote-image-pick">أو اختر صورة</button>
        <input type="file" id="quote-image-input" accept="image/*" hidden>
        <small id="quote-image-status" class="meeting-image-status"></small>
      </div>
      <div class="field-grid">
        <div class="field">
          <label for="quote-book">الكتاب</label>
          <input class="input" id="quote-book" list="quote-books" maxlength="80" placeholder="اسم الكتاب" value="${esc(initialBook)}" ${initialBookId ? `data-book-id="${esc(initialBookId)}"` : ''}>
          <datalist id="quote-books">${quoteBookOptions.map((title) => `<option value="${esc(title)}"></option>`).join('')}</datalist>
        </div>
        <div class="field">
          <label for="quote-book-author">اسم مؤلف الكتاب</label>
          <input class="input" id="quote-book-author" maxlength="80" placeholder="مثال: غازي القصيبي" value="${esc(presetBook ? (presetBook.author || '') : '')}">
        </div>
      </div>
      <div class="field">
        <label for="quote-page">الصفحة</label>
        <input class="input" id="quote-page" inputmode="numeric" maxlength="8" placeholder="اختياري">
      </div>
      <div class="quote-preview-label"><svg class="ic"><use href="#i-quote"/></svg> معاينة الاقتباس</div>
      <div class="quote-preview">
        <p id="quote-preview-text" class="is-empty">سيظهر اقتباسك هنا…</p>
        <span id="quote-preview-source">—</span>
      </div>
      <button class="btn btn-gold btn-block" type="submit">
        <svg class="ic"><use href="#i-send"/></svg> انشر الاقتباس في قائمة الاقتباسات
      </button>
    </form>`, (root) => {
    const text = root.querySelector('#quote-text');
    const book = root.querySelector('#quote-book');
    const bookAuthor = root.querySelector('#quote-book-author');
    const page = root.querySelector('#quote-page');
    const preview = root.querySelector('#quote-preview-text');
    const source = root.querySelector('#quote-preview-source');
    const form = root.querySelector('#quote-form');
    const dropzone = root.querySelector('#quote-dropzone');
    const imageInput = root.querySelector('#quote-image-input');
    const imageStatus = root.querySelector('#quote-image-status');
    let presetId = initialBookId;

    const update = () => {
      const value = text.value.trim();
      preview.textContent = value || 'سيظهر اقتباسك هنا…';
      preview.classList.toggle('is-empty', !value);
      source.textContent = [
        book.value.trim() || 'هامش الكتاب',
        bookAuthor.value.trim() ? `تأليف: ${bookAuthor.value.trim()}` : '',
        page.value.trim() ? `ص ${page.value.trim()}` : '',
        state.profile.name
      ].filter(Boolean).join(' · ');
      const counter = root.querySelector('#quote-counter');
      if (counter) {
        const chars = value.length;
        const words = value ? value.split(/\s+/).filter(Boolean).length : 0;
        counter.textContent = words ? `${toAr(words)} كلمة · ${toAr(chars)} حرف` : '';
      }
    };
    [text, book, bookAuthor, page].forEach((field) => field.addEventListener('input', () => {
      // إذا غيّر العضو اسم الكتاب يدويًا نعيد البحث عن المعرف، وإلا نحتفظ بالمعرّف المضبوط من صفحة الكتاب
      if (presetId && normalizeBookTitle(book.value.trim()) !== normalizeBookTitle(initialBook)) presetId = '';
      update();
    }));
    update();

    /* ---- استخراج نص الاقتباس من صورة ---- */
    const handleQuoteImage = async (file) => {
      if (!file) return;
      if (!file.type || !file.type.startsWith('image/')) { toast('اختر ملف صورة صالحًا', 'info'); return; }
      imageStatus.textContent = 'جارٍ تحليل الصورة…';
      try {
        const extracted = await extractTextFromImage(file, (message) => { imageStatus.textContent = message; });
        if (!extracted) {
          imageStatus.textContent = 'لم أتعرّف على نص في الصورة — اكتب الاقتباس يدويًا.';
          return;
        }
        text.value = extracted.slice(0, 1500);
        update();
        imageStatus.textContent = 'تم استخراج النص — راجعه وعدّل ما تشاء قبل النشر.';
        toast('تم استخراج نص الاقتباس من الصورة', 'check');
      } catch (error) {
        imageStatus.textContent = (error && error.message) || 'تعذر استخراج النص — اكتبه يدويًا.';
      }
    };

    if (dropzone) {
      ['dragenter', 'dragover'].forEach((type) => dropzone.addEventListener(type, (event) => {
        event.preventDefault();
        event.stopPropagation();
        dropzone.classList.add('is-over');
      }));
      ['dragleave', 'drop'].forEach((type) => dropzone.addEventListener(type, (event) => {
        event.preventDefault();
        event.stopPropagation();
        dropzone.classList.remove('is-over');
      }));
      dropzone.addEventListener('drop', (event) => {
        const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
        handleQuoteImage(file);
      });
    }
    const pickButton = root.querySelector('#quote-image-pick');
    if (pickButton && imageInput) pickButton.addEventListener('click', () => imageInput.click());
    if (imageInput) imageInput.addEventListener('change', () => {
      const file = imageInput.files && imageInput.files[0];
      handleQuoteImage(file);
    });

    if (form) form.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = text.value.trim();
      if (value.length < 4) {
        toast('اكتب اقتباساً أطول قليلاً', 'info');
        text.focus();
        return;
      }
      const newQuote = {
        id: `q-${Date.now()}`,
        text: value,
        book: book.value.trim() || 'من هامش القراءة',
        bookAuthor: bookAuthor.value.trim(),
        bookId: presetId || (() => {
          const match = [...BOOKS, ...((state && state.clubBooks) || [])]
            .find((item) => normalizeBookTitle(item.title) === normalizeBookTitle(book.value.trim()));
          return match ? match.id : '';
        })(),
        page: page.value.trim(),
        authorId: 'me',
        authorName: state.profile.name,
        color: '#C59B63',
        time: 'الآن',
        likes: 0,
        createdAt: Date.now()
      };
      const savedBookId = newQuote.bookId;
      state.quotes = mergeQuoteLists([newQuote], state.quotes);
      saveLocalSharedQuotes(state.quotes);
      state.quoteFilter = 'all';
      saveState();
      saveQuoteToSheet(newQuote).then(() => syncQuotesFromSheet());
      closeSheet();
      renderQuotes();
      renderHome();
      updateNavBadges();
      toast('نُشر الاقتباس وظهر في قائمة الاقتباسات وفي صفحة الكتاب', 'quote');
      celebrate();
      if (savedBookId) {
        // إعادة فتح صفحة الكتاب لعرض التزامن فورًا
        setTimeout(() => openBookSheet(savedBookId), 250);
      }
    });
  });
}

function articleShareUrl(article) {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('article', String(article.id));
  return url.toString();
}

function wrapCanvasText(context, value, maxWidth, maxLines) {
  const words = String(value || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  words.forEach((word) => {
    const next = line ? `${line} ${word}` : word;
    if (line && context.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  });
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const clipped = lines.slice(0, maxLines);
  let last = clipped[maxLines - 1];
  while (last && context.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1).trim();
  clipped[maxLines - 1] = `${last}…`;
  return clipped;
}

function loadShareImage(src) {
  return new Promise((resolve, reject) => {
    if (!src) { resolve(null); return; }
    const image = new Image();
    image.crossOrigin = 'anonymous'; /* بدونها تتلوث اللوحة ويفشل toBlob */
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

function drawCoverImage(context, image, x, y, size) {
  const scale = Math.max(size / image.width, size / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  context.drawImage(image, x + (size - width) / 2, y + (size - height) / 2, width, height);
}

async function createArticleShareCard(article) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('تعذر تجهيز بطاقة المشاركة');
  context.fillStyle = '#F8F5EE';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#14281E';
  context.fillRect(0, 0, canvas.width, 112);
  context.fillStyle = '#C59B63';
  context.fillRect(0, 108, canvas.width, 4);
  context.direction = 'rtl';
  context.textAlign = 'right';
  context.fillStyle = '#F8F5EE';
  context.font = '700 30px "IBM Plex Sans Arabic", sans-serif';
  context.fillText('مقال من مدونة جليس الإلكترونية', 1090, 69);

  context.fillStyle = '#9A7440';
  context.font = '700 23px "IBM Plex Sans Arabic", sans-serif';
  context.fillText(String(article.category || 'مقالات القراءة').slice(0, 48), 1080, 165);
  context.fillStyle = '#1E3A2B';
  context.font = '800 54px "IBM Plex Sans Arabic", sans-serif';
  const titleLines = wrapCanvasText(context, article.title || 'مقال من جليس', 1000, 3);
  titleLines.forEach((line, index) => context.fillText(line, 1080, 250 + index * 68));

  context.strokeStyle = 'rgba(30,58,43,.15)';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(120, 470);
  context.lineTo(1080, 470);
  context.stroke();

  const author = authorNameOf(article);
  const photo = articleAuthorPhoto(article);
  const avatarSize = 82;
  const avatarX = 998;
  const avatarY = 500;
  context.save();
  context.beginPath();
  context.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
  context.clip();
  let authorImage = null;
  try {
    authorImage = await loadShareImage(photo);
  } catch (imageError) {
    /* إذا فشلت الصورة — نعرض الحروف بدل أن يتعطل كل شيء */
    authorImage = null;
  }
  if (authorImage) {
    drawCoverImage(context, authorImage, avatarX, avatarY, avatarSize);
  } else {
    context.fillStyle = authorColorOf(article);
    context.fillRect(avatarX, avatarY, avatarSize, avatarSize);
    context.direction = 'rtl';
    context.textAlign = 'center';
    context.fillStyle = '#F8F5EE';
    context.font = '800 30px "IBM Plex Sans Arabic", sans-serif';
    context.fillText(initials(author), avatarX + avatarSize / 2, avatarY + 52);
  }
  context.restore();

  context.direction = 'rtl';
  context.textAlign = 'right';
  context.fillStyle = '#9A7440';
  context.font = '600 21px "IBM Plex Sans Arabic", sans-serif';
  context.fillText('بقلم', 895, 532);
  context.fillStyle = '#1E3A2B';
  context.font = '800 27px "IBM Plex Sans Arabic", sans-serif';
  context.fillText(String(author).slice(0, 45), 895, 570);
  context.textAlign = 'left';
  context.fillStyle = '#667269';
  context.font = '600 20px "IBM Plex Sans Arabic", sans-serif';
  context.fillText('نادي جليس · أصدقاء القراءة', 120, 558);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('تعذر إنشاء صورة المقال')), 'image/png');
  });
}

function downloadArticleShareCard(blob, article) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `jalees-article-${String(article.id || 'share').replace(/[^a-zA-Z0-9-_]/g, '-')}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function shareArticle(article) {
  const shareUrl = articleShareUrl(article);
  const author = authorNameOf(article);
  const shareText = `${article.title}\nبقلم ${author}\n#نادي_جليس`;
  try {
    const blob = await createArticleShareCard(article);
    const file = new File([blob], 'مقال-جليس.png', { type: 'image/png' });
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        /* الرابط ضمن النص لأن كروم أندرويد يرفض files + url معًا في بعض الأجهزة */
        await navigator.share({ title: article.title, text: shareText + '\n' + shareUrl, files: [file] });
        return;
      } catch (filesError) {
        if (filesError && filesError.name === 'AbortError') return;
        /* إذا فشلت المشاركة بالوسائط نكمل بمشاركة نص/رابط أو نسخ */
      }
    }
    if (navigator.share) {
      try {
        await navigator.share({ title: article.title, text: shareText, url: shareUrl });
        downloadArticleShareCard(blob, article);
        toast('تمت مشاركة رابط المقال، وحُمّلت بطاقته لإرفاقها', 'share');
        return;
      } catch (shareError) {
        if (shareError && shareError.name === 'AbortError') return;
      }
    }
    const copied = await copyText(`${shareText}\n${shareUrl}`);
    downloadArticleShareCard(blob, article);
    toast(copied ? 'نُسخ رابط المقال وحُمّلت بطاقة المشاركة' : 'حُمّلت بطاقة المقال للمشاركة', 'share');
  } catch (error) {
    const copied = await copyText(`${shareText}\n${shareUrl}`);
    toast(copied ? 'نُسخ رابط المقال للمشاركة' : 'تعذرت المشاركة', copied ? 'share' : 'info');
  }
}

/* ---- مشاركة الاقتباس: بطاقة صورة + رابط، مثل المقالات ---- */
function quoteShareUrl(quote) {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('quote', String(quote.id));
  return url.toString();
}

/* يحسب مقاس الخط وارتفاع البطاقة بحيث يظهر الاقتباس كاملًا مهما طال */
function layoutQuoteShareText(text) {
  const measure = document.createElement('canvas').getContext('2d');
  const top = 380;
  const reserve = 350;
  const baseHeight = 1350;
  const fit = (size) => {
    measure.font = `700 ${size}px "Amiri", "IBM Plex Sans Arabic", serif`;
    return wrapCanvasText(measure, text, 880, 999);
  };
  for (let size = 60; size >= 30; size -= 2) {
    const lines = fit(size);
    const needed = lines.length * Math.round(size * 1.5);
    if (top + needed + reserve <= baseHeight) return { size, lines, top, height: baseHeight };
  }
  const size = 30;
  const lines = fit(size);
  const needed = lines.length * Math.round(size * 1.5);
  return { size, lines, top, height: Math.max(baseHeight, Math.ceil(top + needed + reserve)) };
}

async function createQuoteShareCard(quote) {
  const layout = layoutQuoteShareText(quote.text || '');
  const H = layout.height;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = H;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('تعذر تجهيز بطاقة المشاركة');

  const backdrop = context.createLinearGradient(0, 0, 1080, H);
  backdrop.addColorStop(0, '#FBF8F1');
  backdrop.addColorStop(1, '#EEE4D0');
  context.fillStyle = backdrop;
  context.fillRect(0, 0, 1080, H);

  /* الشريط العلوي */
  context.fillStyle = '#14281E';
  context.fillRect(0, 0, 1080, 152);
  context.fillStyle = '#C59B63';
  context.fillRect(0, 148, 1080, 4);
  context.direction = 'rtl';
  context.textAlign = 'right';
  context.fillStyle = '#F8F5EE';
  context.font = '700 32px "IBM Plex Sans Arabic", sans-serif';
  context.fillText('اقتباسات أعضاء نادي جليس', 1020, 66);
  context.fillStyle = '#C59B63';
  context.font = '600 22px "IBM Plex Sans Arabic", sans-serif';
  context.fillText('من هامش الكتب', 1020, 112);

  /* علامة الاقتباس */
  context.fillStyle = 'rgba(197,155,99,.32)';
  context.font = '700 170px "Amiri", "IBM Plex Sans Arabic", serif';
  context.textAlign = 'right';
  context.fillText('”', 1000, 330);

  /* نص الاقتباس — مقاس وارتفاع تلقائيان */
  context.fillStyle = '#1E3A2B';
  context.font = `700 ${layout.size}px "Amiri", "IBM Plex Sans Arabic", serif`;
  const lineHeight = Math.round(layout.size * 1.5);
  let y = layout.top + layout.size;
  layout.lines.forEach((line) => { context.fillText(line, 1000, y); y += lineHeight; });

  /* المصدر */
  const source = `${quote.book || 'من هامش القراءة'}${quote.bookAuthor ? ` — ${quote.bookAuthor}` : ''}${quote.page ? ` — ص ${quote.page}` : ''}`;
  context.fillStyle = '#9A7440';
  context.font = '600 28px "IBM Plex Sans Arabic", sans-serif';
  context.fillText(source.slice(0, 70), 1000, y + 24);

  /* الفاصل */
  const footY = H - 270;
  context.strokeStyle = 'rgba(30,58,43,.18)';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(140, footY);
  context.lineTo(940, footY);
  context.stroke();

  /* صاحب الاقتباس */
  const author = authorNameOf(quote);
  const avatarSize = 96;
  const avatarX = 880;
  const avatarY = footY + 30;
  context.save();
  context.beginPath();
  context.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
  context.clip();
  let authorImage = null;
  try {
    authorImage = await loadShareImage(photoByName(author) || memberPhoto(author, ''));
  } catch (imageError) {
    authorImage = null;
  }
  if (authorImage) {
    drawCoverImage(context, authorImage, avatarX, avatarY, avatarSize);
  } else {
    context.fillStyle = authorColorOf(quote);
    context.fillRect(avatarX, avatarY, avatarSize, avatarSize);
    context.direction = 'rtl';
    context.textAlign = 'center';
    context.fillStyle = '#F8F5EE';
    context.font = '800 34px "IBM Plex Sans Arabic", sans-serif';
    context.fillText(initials(author), avatarX + avatarSize / 2, avatarY + 58);
  }
  context.restore();

  context.direction = 'rtl';
  context.textAlign = 'right';
  context.fillStyle = '#9A7440';
  context.font = '600 22px "IBM Plex Sans Arabic", sans-serif';
  context.fillText('(اختيار)', 840, footY + 84);
  context.fillStyle = '#1E3A2B';
  context.font = '800 30px "IBM Plex Sans Arabic", sans-serif';
  context.fillText(String(author).slice(0, 40), 840, footY + 122);

  context.textAlign = 'left';
  context.fillStyle = '#667269';
  context.font = '600 22px "IBM Plex Sans Arabic", sans-serif';
  context.fillText('نادي جليس · أصدقاء القراءة', 140, footY + 90);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('تعذر إنشاء بطاقة الاقتباس')), 'image/png');
  });
}

function downloadQuoteShareCard(blob, quote) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `jalees-quote-${String(quote.id || 'share').replace(/[^a-zA-Z0-9-_]/g, '-')}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function shareQuote(quote) {
  const shareUrl = quoteShareUrl(quote);
  const author = authorNameOf(quote);
  const shareText = `«${quote.text}»\n${quote.book || ''}${quote.page ? ` — ص ${quote.page}` : ''}\n— ${author}\n#نادي_جليس`;
  try {
    const blob = await createQuoteShareCard(quote);
    const file = new File([blob], 'اقتباس-جليس.png', { type: 'image/png' });
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ title: 'اقتباس من جليس', text: shareText + '\n' + shareUrl, files: [file] });
        return;
      } catch (filesError) {
        if (filesError && filesError.name === 'AbortError') return;
      }
    }
    if (navigator.share) {
      try {
        await navigator.share({ title: 'اقتباس من جليس', text: shareText, url: shareUrl });
        downloadQuoteShareCard(blob, quote);
        toast('تمت مشاركة الاقتباس، وحُمّلت بطاقته لإرفاقها', 'share');
        return;
      } catch (shareError) {
        if (shareError && shareError.name === 'AbortError') return;
      }
    }
    const copied = await copyText(`${shareText}\n${shareUrl}`);
    downloadQuoteShareCard(blob, quote);
    toast(copied ? 'نُسخ الاقتباس وحُمّلت بطاقة المشاركة' : 'حُمّلت بطاقة الاقتباس للمشاركة', 'share');
  } catch (error) {
    const copied = await copyText(shareText);
    toast(copied ? 'نُسخ الاقتباس للمشاركة' : 'تعذرت المشاركة', copied ? 'share' : 'info');
  }
}

async function openSharedQuotePage(quoteId) {
  if (!quoteId) return;
  await syncQuotesFromSheet();
  const quote = (state && state.quotes || []).find((item) => String(item.id) === String(quoteId));
  if (!quote) {
    go('quotes');
    toast('لم أجد الاقتباس المطلوب', 'info');
    return;
  }
  const shareTitle = `اقتباس من جليس | ${authorNameOf(quote)}`;
  const shareDescription = quote.text || '';
  document.title = shareTitle;
  const titleMeta = document.querySelector('meta[property="og:title"]');
  const descriptionMeta = document.querySelector('meta[property="og:description"]');
  const twitterTitleMeta = document.querySelector('meta[name="twitter:title"]');
  if (titleMeta) titleMeta.content = shareTitle;
  if (descriptionMeta) descriptionMeta.content = shareDescription;
  if (twitterTitleMeta) twitterTitleMeta.content = shareTitle;
  go('quotes');
  openSheet(`
    <div class="article-reader article-reader-full">
      <div class="sheet-head reader-head">
        <span class="chip chip-soft">اقتباس</span>
        <div class="reader-head-actions">
          <button class="reader-home-btn" type="button" data-action="reader-home">
            <svg class="ic"><use href="#i-home"/></svg>
            <span>القائمة الرئيسية</span>
          </button>
          <button class="sheet-close" type="button" data-close-sheet aria-label="إغلاق">
            <svg class="ic"><use href="#i-close"/></svg>
          </button>
        </div>
      </div>
      <blockquote class="shared-quote">
        <p>«${esc(quote.text)}»</p>
        <footer>${esc(quote.book || 'من هامش القراءة')}${quote.page ? ` · ص ${esc(quote.page)}` : ''} — ${esc(authorNameOf(quote))}</footer>
      </blockquote>
      <div class="reader-actions">
        <button class="btn btn-ghost btn-sm" type="button" data-action="share-quote" data-id="${esc(quote.id)}">
          <svg class="ic"><use href="#i-share"/></svg> مشاركة
        </button>
      </div>
    </div>`, null, { fullscreen: true });
}

async function openSharedArticlePage(articleId) {  if (!articleId) return;
  await refreshArticlesFromCloud();
  const article = (state && state.articles || []).find(item => String(item.id) === String(articleId));
  if (!article) {
    go('articles');
    toast('لم أجد المقال المطلوب أو ربما نُقل إلى السلة', 'info');
    return;
  }
  const shareTitle = `${article.title} | جليس`;
  const shareDescription = article.excerpt || `مقال بقلم ${authorNameOf(article)} في مجلة جليس الإلكترونية.`;
  document.title = shareTitle;
  const titleMeta = document.querySelector('meta[property="og:title"]');
  const descriptionMeta = document.querySelector('meta[property="og:description"]');
  const twitterTitleMeta = document.querySelector('meta[name="twitter:title"]');
  const twitterDescriptionMeta = document.querySelector('meta[name="twitter:description"]');
  if (titleMeta) titleMeta.content = shareTitle;
  if (descriptionMeta) descriptionMeta.content = shareDescription;
  if (twitterTitleMeta) twitterTitleMeta.content = shareTitle;
  if (twitterDescriptionMeta) twitterDescriptionMeta.content = shareDescription;
  go('articles');
  openArticleSheet(article.id);
}

async function openArticleSheet(id) {
  const article = state.articles.find((item) => item.id === id);
  if (!article) return;
  try {
    const result = await cloudRequest('getArticleComments', { articleId: id }, currentMember && currentMember.id);
    if (result && result.success === true && Array.isArray(result.data)) {
      if (!state.articleComments) state.articleComments = {};
      state.articleComments[id] = result.data.map((c) => ({ name: c.memberName, text: c.text, ts: c.ts }));
    }
  } catch (e) {}
  const saved = state.savedArticles.includes(article.id);
  const liked = (state.likedArticles || []).includes(String(article.id));
  const likeCount = Number((state.likeCounts && state.likeCounts.articles && state.likeCounts.articles[String(article.id)]) || 0);
  const body = article.body.split(/\n{2,}/).map((paragraph) => `<p>${esc(paragraph).replace(/\n/g, '<br>')}</p>`).join('');
  const readerSize = clamp(Number((state.articleFontSizes || {})[article.id] || state.articleReadFontSize || 16), 12, 30);

  openSheet(`
    <div class="article-reader article-reader-full">
      <div class="sheet-head reader-head">
        <span class="chip chip-soft">${esc(article.category)}</span>
        <div class="reader-head-actions">
          <button class="reader-home-btn" type="button" data-action="reader-home">
            <svg class="ic"><use href="#i-home"/></svg>
            <span>القائمة الرئيسية</span>
          </button>
          <button class="sheet-close" type="button" data-close-sheet aria-label="إغلاق">
            <svg class="ic"><use href="#i-close"/></svg>
          </button>
        </div>
      </div>
      <h2 class="reader-title">${esc(article.title)}</h2>
      <div class="reader-meta">
        <span><svg class="ic"><use href="#i-clock"/></svg> ${toAr(article.read || 3)} دقائق قراءة</span>
        <span><svg class="ic"><use href="#i-article"/></svg> ${esc(article.category)}</span>
        <span><svg class="ic"><use href="#i-calendar"/></svg> ${esc(articleDateLabel(article, { withTime: true }))}</span>
        <span class="font-size-controls reader-font-controls" role="group" aria-label="حجم خط المقال">
          <button type="button" class="font-size-btn" data-font-article="${esc(article.id)}" data-font-step="-1" aria-label="تصغير خط المقال">أ−</button>
          <button type="button" class="font-size-btn" data-font-article="${esc(article.id)}" data-font-step="1" aria-label="تكبير خط المقال">أ+</button>
        </span>
      </div>
      <div class="reader-author">
        ${avatarHTML(authorNameOf(article), authorColorOf(article), 'avatar-mini reader-author-avatar', articleAuthorPhoto(article))}
        <div>
          <button class="reader-author-name" type="button" data-action="open-member-profile" data-name="${esc(authorNameOf(article))}">
            <strong>${esc(authorNameOf(article))}</strong>
          </button>
          <small>عضو في نادي جليس</small>
        </div>
      </div>
      <div class="reader-body" data-reader-article="${esc(article.id)}" style="--reader-font:${readerSize}px">${body}</div>
      <div class="reader-actions">
        <button class="btn btn-ghost btn-sm${liked ? ' liked' : ''}" type="button" data-action="like-article" data-id="${article.id}" aria-pressed="${liked ? 'true' : 'false'}">
          <svg class="ic"><use href="#i-heart"/></svg> ${liked ? 'أعجبت' : 'إعجاب'} ${likeCount ? `(${toAr(likeCount)})` : ''}
        </button>
        <button class="btn btn-ghost btn-sm" type="button" data-action="save-article" data-id="${article.id}">
          <svg class="ic"><use href="#i-bookmark"/></svg> ${saved ? 'محفوظ' : 'حفظ المقال'}
        </button>
        <button class="btn btn-ghost btn-sm" type="button" data-action="share-article" data-id="${article.id}">
          <svg class="ic"><use href="#i-share"/></svg> مشاركة
        </button>
      </div>
      <div class="article-comments">
        <h4>التعليقات <span id="article-comments-count">${toAr((state.articleComments && state.articleComments[article.id] || []).length)}</span></h4>
        <div id="article-comments-list" class="article-comments-list"></div>
        <form id="article-comment-form" class="article-comment-form">
          <textarea class="input" id="article-comment-text" rows="2" maxlength="500" placeholder="اكتب تعليقك على المقال…"></textarea>
          <button class="btn btn-gold btn-sm" type="submit">إرسال التعليق</button>
        </form>
      </div>
  </div>`, (root) => {
    const list = root.querySelector('#article-comments-list');
    const countEl = root.querySelector('#article-comments-count');
    const renderComments = () => {
      const comments = (state.articleComments && state.articleComments[article.id]) || [];
      if (countEl) countEl.textContent = toAr(comments.length);
      if (!list) return;
      if (!comments.length) { list.innerHTML = '<p class="muted sm">لا توجد تعليقات بعد. كن أول من يعلّق.</p>'; return; }
      list.innerHTML = comments.map((c) => `
        <div class="article-comment">
          <b>${esc(c.name || 'عضو جليس')}</b>
          <p>${esc(c.text || '')}</p>
          <small>${esc(articleDateLabel({ createdAt: c.ts }, { withTime: true }))}</small>
        </div>`).join('');
    };
    renderComments();
    const form = root.querySelector('#article-comment-form');
    if (form) form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!currentMember || currentMember.id === 'guest') { showGate('login'); return; }
      const text = root.querySelector('#article-comment-text').value.trim();
      if (!text) return;
      const ts = Date.now();
      if (!state.articleComments) state.articleComments = {};
      if (!state.articleComments[article.id]) state.articleComments[article.id] = [];
      state.articleComments[article.id].push({ name: currentMember.name, text, ts });
      saveState();
      await cloudRequest('saveArticleComment', { articleId: article.id, memberName: currentMember.name, text, ts });
      root.querySelector('#article-comment-text').value = '';
      renderComments();
      toast('تم إضافة تعليقك', 'check');
    });
  }, { fullscreen: true });
}

function openArticleComposer() {
  openSheet(`
    ${sheetHead('اكتب مقالاً', 'شارك تجربة قراءة، فكرة، أو خاطرة من هامش كتابك.')}
    <form id="article-form" novalidate>
      <div class="field">
        <label for="article-title">عنوان المقال</label>
        <input class="input" id="article-title" maxlength="300" placeholder="" required>
      </div>
      <div class="field">
        <label for="article-category">التصنيف</label>
        <select class="input" id="article-category">
          ${getArticleCategoryOptions().filter((c) => c !== 'الكل').map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
          ${isSupervisor() ? '<option value="__new__">＋ تصنيف جديد…</option>' : ''}
        </select>
      </div>
      ${isSupervisor() ? `<div class="field" id="article-new-category-field" hidden>
        <label for="article-new-category">اسم التصنيف الجديد</label>
        <input class="input" id="article-new-category" maxlength="40" placeholder="مثال: رحلات">
      </div>` : ''}
      <div class="field">
        <div class="article-font-row">
          <label for="article-body">نص المقال</label>
        </div>
        <textarea class="input" id="article-body" rows="14" maxlength="30000" placeholder="اكتب هنا… اترك سطراً فارغاً بين الفقرات." required></textarea>
        <small class="field-hint" id="article-counter" dir="ltr"></small>
      </div>
      <button class="btn btn-gold btn-block" type="submit">
        <svg class="ic"><use href="#i-send"/></svg> انشر المقال
      </button>
    </form>`, (root) => {
    const categorySelect = root.querySelector('#article-category');
    const newCategoryField = root.querySelector('#article-new-category-field');
    if (categorySelect && newCategoryField) {
      categorySelect.addEventListener('change', () => {
        newCategoryField.hidden = categorySelect.value !== '__new__';
        if (!newCategoryField.hidden) root.querySelector('#article-new-category').focus();
      });
    }
    const bodyInput = root.querySelector('#article-body');
    const fontValue = root.querySelector('#article-font-value');
    const clampFont = (value) => Math.min(24, Math.max(12, value));
    let fontSize = clampFont(Number(state.articleFontSize) || 16);
    const applyFont = (value, persist) => {
      fontSize = clampFont(value);
      if (bodyInput) bodyInput.style.fontSize = `${fontSize}px`;
      if (fontValue) fontValue.textContent = String(fontSize);
      if (persist) {
        state.articleFontSize = fontSize;
        saveState();
      }
    };
    applyFont(fontSize, false);
    const bodyCounter = root.querySelector('#article-counter');
    const refreshCounter = () => {
      if (!bodyCounter) return;
      const raw = bodyInput ? bodyInput.value.trim() : '';
      const words = raw ? raw.split(/\s+/).filter(Boolean).length : 0;
      const chars = raw.length;
      const minutes = Math.max(1, Math.round(words / 180));
      bodyCounter.textContent = words
        ? `${toAr(words)} كلمة · ${toAr(chars)} حرف · ${toAr(minutes)} ${minutes === 1 ? 'دقيقة' : 'دقائق'} قراءة`
        : '';
    };
    if (bodyInput) {
      bodyInput.addEventListener('input', refreshCounter);
      refreshCounter();
    }
    root.querySelectorAll('[data-font-step]').forEach((button) => {
      button.addEventListener('click', () => applyFont(fontSize + Number(button.dataset.fontStep), true));
    });
    root.querySelector('#article-form').addEventListener('submit', (event) => {
      event.preventDefault();
      const title = root.querySelector('#article-title').value.trim();
      let category = root.querySelector('#article-category').value;
      if (category === '__new__') {
        const custom = root.querySelector('#article-new-category') ? root.querySelector('#article-new-category').value.replace(/\s+/g, ' ').trim() : '';
        if (custom.length < 2) {
          toast('اكتب اسم التصنيف الجديد', 'info');
          return;
        }
        const existing = getArticleCategoryOptions().find((name) => normalizeName(name) === normalizeName(custom));
        category = existing || custom;
        if (!existing) {
          state.articleCategories = Array.isArray(state.articleCategories) ? state.articleCategories : [];
          state.articleCategories.push(category);
          saveState();
        }
      }
      const body = root.querySelector('#article-body').value.trim();
      if (title.length < 4) {
        toast('العنوان قصير جداً', 'info');
        return;
      }
      if (body.length < 30) {
        toast('اكتب فقرة أطول قليلاً', 'info');
        return;
      }
      const words = body.split(/\s+/).filter(Boolean).length;
      const excerpt = body.replace(/\s+/g, ' ').slice(0, 118).trim();
      const newArticle = {
        id: `a-${Date.now()}`,
        title,
        category,
        body,
        excerpt: `${excerpt}${body.length > 118 ? '…' : ''}`,
        authorId: 'me',
        authorName: state.profile.name,
        authorPhoto: state.profile.photo || (currentMember && currentMember.photo) || '',
        color: '#C59B63',
        time: 'الآن',
        read: Math.max(1, Math.ceil(words / 180)),
        createdAt: Date.now()
      };
      state.articles.unshift(newArticle);
      const articleMember = currentMember;
      const shouldSaveArticleToCloud = articleMember && articleMember.id !== 'guest';
      if (shouldSaveArticleToCloud) {
        // احجز المقال من مزامنة الخلفية حتى لا يرسل مرتين أثناء الحفظ المباشر.
        syncState.articles.add(newArticle.id);
        persistSyncState(articleMember.id);
      }
      saveState();
      if (shouldSaveArticleToCloud) {
        saveArticleToCloud(articleMember, newArticle).then((result) => {
          if (result && result.success !== false) {
            toast('تم حفظ المقال', 'article');
            return;
          }
          syncState.articles.delete(newArticle.id);
          persistSyncState(articleMember.id);
          scheduleCloudSync(1000);
          toast('حُفظ المقال على الجهاز، تعذرت المزامنة وستتم إعادة المحاولة', 'info');
        });
      }
      closeSheet();
      renderArticles();
      renderHome();
      renderProfile();
      go('articles');
      updateNavBadges();
      toast('نُشر مقالك في مساحة الأعضاء', 'article');
      celebrate();
    });
  });
}

/* ============================================================================
   التنبيهات: تغذية داخل الموقع + إشعار فعلي على جوال المشرف
   ============================================================================ */
const notifyState = { items: [], unread: 0, lastSeenId: '', timer: null, permission: 'default' };

const NOTIFY_ICONS = {
  register: 'user', join: 'user', consultation: 'chat', article: 'article',
  book: 'book', weekly: 'calendar', archive: 'library', window: 'quote',
  selection: 'quote', quote: 'quote', like: 'heart', summary: 'book', member: 'user'
};

/* Never persist provider credentials in browser storage. Keep only non-secret preferences. */
const NOTIFY_LOCAL_SAFE_FIELDS = [
  'channel', 'emailProvider', 'telegramChat', 'resendFrom', 'brevoFrom',
  'brevoName', 'mailjetFrom', 'pushoverUser', 'siteUrl', 'types'
];
function saveSafeNotifySettingsLocal(settings) {
  try {
    const safe = {};
    NOTIFY_LOCAL_SAFE_FIELDS.forEach((key) => {
      if (settings && Object.prototype.hasOwnProperty.call(settings, key)) safe[key] = settings[key];
    });
    localStorage.setItem('jalees-notify-settings', JSON.stringify(safe));
  } catch (error) { /* storage may be unavailable */ }
}
function readSafeNotifySettingsLocal() {
  try {
    const parsed = JSON.parse(localStorage.getItem('jalees-notify-settings') || '{}');
    const safe = {};
    NOTIFY_LOCAL_SAFE_FIELDS.forEach((key) => {
      if (parsed && Object.prototype.hasOwnProperty.call(parsed, key)) safe[key] = parsed[key];
    });
    /* Also overwrites any legacy localStorage entry that contained API credentials. */
    saveSafeNotifySettingsLocal(safe);
    return safe;
  } catch (error) {
    try { localStorage.removeItem('jalees-notify-settings'); } catch (ignore) {}
    return {};
  }
}

function notifyTimeAgo(ts) {
  const diff = Date.now() - (Number(ts) || 0);
  if (!diff || diff < 0) return 'الآن';
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'الآن';
  if (minutes < 60) return `قبل ${toAr(minutes)} دقيقة`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `قبل ${toAr(hours)} ساعة`;
  const days = Math.floor(hours / 24);
  return `قبل ${toAr(days)} يوم`;
}

function updateNotifyBadge() {
  const dot = document.querySelector('.notif-dot');
  const button = document.querySelector('[data-action="notifications"]');
  if (button) button.setAttribute('aria-label', notifyState.unread ? `التنبيهات (${notifyState.unread} جديد)` : 'التنبيهات');
  if (dot) dot.style.display = notifyState.unread > 0 ? '' : 'none';
  const counter = document.getElementById('notify-count');
  if (counter) {
    counter.textContent = notifyState.unread > 99 ? '99+' : toAr(notifyState.unread);
    counter.hidden = notifyState.unread === 0;
  }
}

function showSystemNotification(item) {
  if (typeof Notification === 'undefined') return;
  if (Notification.permission !== 'granted') return;
  try {
    const options = {
      body: String(item.body || ''),
      icon: 'logo-icon.png?v=1',
      badge: 'logo-icon.png?v=1',
      tag: 'jalees-' + String(item.id || ''),
      data: { link: item.link || '' }
    };
    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      navigator.serviceWorker.ready.then((reg) => {
        if (reg && reg.showNotification) reg.showNotification(String(item.title || 'جليس'), options);
        else new Notification(String(item.title || 'جليس'), options);
      }).catch(() => {});
    } else {
      new Notification(String(item.title || 'جليس'), options);
    }
  } catch (error) { /* المتصفح لا يدعم */ }
}

async function loadNotifications(silent = false) {
  if (!currentMember || currentMember.id === 'guest') return null;
  const result = await cloudRequest('getNotifications', null, currentMember.id);
  if (!result || result.success !== true || !Array.isArray(result.data)) return null;
  /* إشعارات الإعجاب تظهر فقط لصاحب المقال/الاقتباس */
  const myId = String((currentMember && currentMember.id) || '');
  const visibleItems = (result.data || []).filter((item) => {
    if (!item) return false;
    if (String(item.type) === 'like') {
      const target = String(item.memberId || '');
      return Boolean(target) && target === myId;
    }
    /* طلبات التسجيل/الانضمام: للمشرفين فقط */
    if (String(item.type) === 'register' || String(item.type) === 'join') {
      return isSupervisor();
    }
    return true;
  });
  notifyState.items = visibleItems;
  notifyState.unread = visibleItems.filter((item) => item && !item.read).length;

  /* إشعار جديد أثناء التصفح */
  /* استخدم القائمة المصرّح بعرضها نفسها؛ لا تعرض Toast لإعجاب يخص عضوًا آخر. */
  const fresh = visibleItems.filter((item) => item && !item.read && item.id !== notifyState.lastSeenId);
  if (!silent && notifyState.lastSeenId && fresh.length) {
    const freshLikes = fresh.filter((it) => String(it.type) === 'like');
    const otherFresh = fresh.filter((it) => String(it.type) !== 'like');
    if (freshLikes.length === 1) {
      const liker = String(freshLikes[0].body || '').split(' أعجب ')[0].trim() || 'عضو';
      const isArticle = String(freshLikes[0].body || '').includes('بمقالتك') || String(freshLikes[0].body || '').includes('بمقالك');
      toast(`${liker} أعجب ${isArticle ? 'بمقالك' : 'باقتباسك'}`, 'heart', 10000);
    } else if (freshLikes.length > 1) {
      const hasArticle = freshLikes.some((it) => String(it.body || '').includes('بمقال'));
      const hasQuote = freshLikes.some((it) => String(it.body || '').includes('باقتباس'));
      let msg = 'أعجب الأعضاء ';
      if (hasArticle && hasQuote) msg += 'بمقالاتك واقتباساتك';
      else if (hasArticle) msg += 'بمقالاتك';
      else msg += 'باقتباساتك';
      toast(msg, 'heart', 10000);
    }
    if (otherFresh.length) {
      const newest = otherFresh[0];
      toast(newest.title + ' — ' + String(newest.body || '').slice(0, 70), 'bell');
    }
    showSystemNotification(fresh[0]);
  }
  if (visibleItems.length) notifyState.lastSeenId = String(visibleItems[0].id || '');
  updateNotifyBadge();
  return result;
}

function startNotificationPolling() {
  if (notifyState.timer) clearInterval(notifyState.timer);
  notifyState.timer = setInterval(() => {
    if (document.hidden && notifyState.permission !== 'granted') return;
    loadNotifications(true).catch(() => {});
  }, 30000);
}

function notificationItemHTML(item) {
  const icon = NOTIFY_ICONS[item.type] || 'bell';
  return `<article class="notif-item${item.read ? '' : ' is-new'}" data-notif-id="${esc(String(item.id || ''))}">
    <span class="notif-icon"><svg class="ic"><use href="#i-${esc(icon)}"/></svg></span>
    <div class="notif-body">
      <strong>${esc(String(item.title || 'تنبيه'))}</strong>
      <p>${esc(String(item.body || ''))}</p>
      <small>${esc(notifyTimeAgo(item.createdAt))}</small>
    </div>
  </article>`;
}

function openNotificationsSheet() {
  openSheet(`
    ${sheetHead('التنبيهات', 'آخر ما يحدث في مجلس جليس')}
    <div class="notify-toolbar">
      <span id="notify-summary">جارٍ التحميل…</span>
      <div class="notify-toolbar-actions">
        <button class="btn btn-sm btn-ghost" type="button" id="notify-permission-btn">فعّل تنبيهات الجوال</button>
        <button class="btn btn-sm btn-ghost" type="button" id="notify-read-all">تعليم الكل كمقروء</button>
        ${isSupervisor() ? '<button class="btn btn-sm btn-ghost" type="button" id="notify-settings-btn">إعدادات الإرسال</button>' : ''}
      </div>
    </div>
    <div class="notif-list" id="notify-list"><p class="notif-loading">جارٍ التحميل…</p></div>
    ${isSupervisor() ? `
    <div class="pending-registrations" id="pending-registrations" hidden>
      <div class="notify-toolbar">
        <span>طلبات تسجيل تنتظر موافقتك</span>
        <button class="btn btn-sm btn-ghost" type="button" id="pending-refresh">تحديث</button>
      </div>
      <div id="pending-registrations-list" class="pending-list"></div>
      <small class="field-hint">لو لم يصل العضو رمزه بالبريد، أرسل له الرمز من هنا على واتساب.</small>
    </div>` : ''}
  `, async (root) => {
    const list = root.querySelector('#notify-list');
    const summary = root.querySelector('#notify-summary');
    const paint = (data) => {
      const items = data || [];
      if (!items.length) {
        list.innerHTML = emptyHTML('bell', 'لا تنبيهات بعد', 'سيصلك هنا إشعار فور حدوث أي جديد في النادي.');
        summary.textContent = 'لا يوجد جديد';
        return;
      }
      const unread = items.filter((i) => !i.read).length;
      summary.textContent = unread ? `${toAr(unread)} تنبيه جديد` : `${toAr(items.length)} تنبيه`;
      list.innerHTML = items.map(notificationItemHTML).join('');
    };

    const result = await loadNotifications();
    paint(result && result.data ? result.data : notifyState.items);

    const permissionBtn = root.querySelector('#notify-permission-btn');
    if (permissionBtn) {
      const refreshPermission = () => {
        const p = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';
        notifyState.permission = p;
        permissionBtn.textContent = p === 'granted' ? 'تنبيهات الجوال مفعّلة ✅' : (p === 'denied' ? 'التنبيهات محظورة من المتصفح' : 'فعّل تنبيهات الجوال');
        permissionBtn.disabled = p === 'granted' || p === 'unsupported';
      };
      refreshPermission();
      permissionBtn.addEventListener('click', async () => {
        if (typeof Notification === 'undefined') { toast('المتصفح لا يدعم التنبيهات', 'info'); return; }
        try {
          const perm = await Notification.requestPermission();
          refreshPermission();
          if (perm === 'granted') {
            toast('فُعّلت تنبيهات الجوال ✅', 'check');
            showSystemNotification({ id: 'test-' + Date.now(), title: 'جليس', body: 'هكذا ستظهر التنبيهات على جوالك.' });
          }
        } catch (error) {
          toast('تعذر طلب إذن التنبيهات', 'info');
        }
      });
    }

    const readAll = root.querySelector('#notify-read-all');
    if (readAll) {
      readAll.addEventListener('click', async () => {
        await cloudRequest('markNotificationsRead', {}, currentMember ? currentMember.id : '');
        notifyState.unread = 0;
        updateNotifyBadge();
        const fresh = await loadNotifications();
        paint(fresh && fresh.data ? fresh.data : []);
        toast('تم تعليم التنبيهات كمقروءة', 'check');
      });
    }

    const settingsBtn = root.querySelector('#notify-settings-btn');
    if (settingsBtn) settingsBtn.addEventListener('click', () => openNotifySettingsSheet());

    /* طلبات التسجيل المعلّقة مع رموزها */
    const pendingBox = root.querySelector('#pending-registrations');
    const pendingList = root.querySelector('#pending-registrations-list');
    const loadPending = async () => {
      if (!pendingBox || !pendingList) return;
      const result = await cloudRequest('getPendingRegistrations', { requesterName: (currentMember && currentMember.name) || 'مشرف' });
      const items = (result && result.success && Array.isArray(result.data)) ? result.data : [];
      pendingBox.hidden = false;
      if (!items.length) {
        pendingList.innerHTML = '<p class="pending-empty">لا توجد طلبات معلّقة الآن.</p>';
        return;
      }
      pendingList.innerHTML = items.map((item) => `
        <div class="pending-row">
          <div class="pending-main">
            <strong>${esc(item.name || 'عضو جديد')}</strong>
            <small dir="ltr">${esc(item.email || '')}${item.phone ? ' · ' + esc(item.phone) : ''}</small>
          </div>
        </div>`).join('');
    };
    const pendingRefresh = root.querySelector('#pending-refresh');
    if (pendingRefresh) pendingRefresh.addEventListener('click', () => loadPending());
    loadPending();
  });
}

/* ---- إعدادات قناة الإرسال (للمشرف) ---- */
function openNotifySettingsSheet() {
  if (!isSupervisor()) { toast('الإعدادات للمشرفين فقط', 'info'); return; }
  openSheet(`
    ${sheetHead('إعدادات تنبيهات الجوال', 'أين تريد أن تصلك التنبيهات')}
    <div class="notify-loading" id="notify-settings-loading">
      <span class="notify-loading-dot"></span>
      <span>جارٍ التحقق من الإعدادات المحفوظة…</span>
    </div>
    <form id="notify-settings-form" class="meeting-form" novalidate hidden>
      <div class="field">
        <label for="notify-channel">قناة الإرسال</label>
        <select class="input" id="notify-channel">
          <option value="telegram">تيليجرام (على الجوال مباشرة)</option>
          <option value="ntfy">ntfy (تطبيق مجاني على الجوال)</option>
          <option value="pushover">Pushover (تطبيق iOS/Android)</option>
          <option value="email">بريد النادي (يعمل فورًا)</option>
          <option value="off">إيقاف الإرسال</option>
        </select>
        <small class="field-hint">هذه القناة = **تحديثات المشرف** (تسجيل، انضمام، مقال، كتاب، etc.)</small>
      </div>
      <div class="field">
        <label for="notify-email-provider">مزوّد البريد (رموز الأعضاء)</label>
        <select class="input" id="notify-email-provider">
          <option value="email">بريد النادي (MailApp)</option>
          <option value="brevo">Brevo / Sendinblue — ٣٠٠ رسالة/يوم بلا phone</option>
          <option value="mailjet">Mailjet — ٦,٠٠٠ رسالة/شهر (يحتاج توثيق النطاق)</option>
          <option value="resend">Resend — وصول مضمون (يحتاج domain)</option>
          <option value="off">إيقاف (لا رموز)</option>
        </select>
        <small class="field-hint">هذا المزوّد = **رموز الأعضاء** (registration codes) — مستقل عن قناة التحديثات</small>
      </div>
      <div class="field" data-ch="telegram">
        <label for="notify-tg-token">١) توكن البوت</label>
        <input class="input" id="notify-tg-token" dir="ltr" placeholder="123456:ABC-DEF...">
        <div class="notify-guide">
          <p>افتح <b>@BotFather</b> ← أرسل <b>/newbot</b> ← اختر اسمًا للبوت ← سيعطيك <b>Token</b> (انسخه).</p>
        </div>
      </div>
      <div class="field" data-ch="telegram">
        <label for="notify-tg-chat">٢) معرّفات المحادثات (افصل بينها بفاصلة)</label>
        <input class="input" id="notify-tg-chat" dir="ltr" placeholder="6584082937, 123456789">
        <div class="notify-guide">
          <p>احسب لكل مشرف رقمه من <b>https://t.me/userinfobot</b> (رقمك: <b id="notify-my-chat">6584082937</b>) — وضع الأرقام كلها هنا.</p>
          <p><b>أو استخدم مجموعة/قناة:</b> أنشئ مجموعة في تيليجرام ← أضف بوتك <b>مشرفًا</b> فيها ← خذ رقم المجموعة (يبدأ بـ <code>-100</code>) ← ضعه هنا ← تصلك التنبيهات لكل المشرفين دفعة واحدة.</p>
        </div>
      </div>
      <div class="field" data-ch="brevo">
        <label for="notify-brevo-key">مفتاح Brevo (Sendinblue)</label>
        <input class="input" id="notify-brevo-key" dir="ltr" placeholder="xsmtpsib-xxxxxxxxxxxx">
        <small class="field-hint">حساب مجاني على brevo.com — ٣٠٠ رسالة/يوم. توثّق بريد النادي فقط (بلا نطاق).</small>
      </div>
      <div class="field" data-ch="brevo">
        <label for="notify-brevo-from">البريد المرسل (موثّق في Brevo)</label>
        <input class="input" id="notify-brevo-from" dir="ltr" placeholder="jjalees.com@gmail.com">
        <small class="field-hint">هذا العنوان تضبطه في Brevo: <b>Senders &amp; IPs → Senders</b> ثم توثّقه بالضغط على الرابط المُرسل.</small>
      </div>
      <div class="field" data-ch="brevo">
        <label for="notify-brevo-name">الاسم الظاهر للمرسل</label>
        <input class="input" id="notify-brevo-name" placeholder="نادي جليس">
      </div>
      <div class="field" data-ch="mailjet">
        <label for="notify-mailjet-public">Mailjet Public Key</label>
        <input class="input" id="notify-mailjet-public" dir="ltr" placeholder="xxxxxxxxxxxxxxxxxxxxxxxx">
        <small class="field-hint">من Mailjet → Account → API Keys → Public key</small>
      </div>
      <div class="field" data-ch="mailjet">
        <label for="notify-mailjet-private">Mailjet Private Key (Secret)</label>
        <input class="input" id="notify-mailjet-private" dir="ltr" placeholder="xxxxxxxxxxxxxxxxxxxxxxxx">
        <small class="field-hint">من Mailjet → Account → API Keys → Private/Secret key</small>
      </div>
      <div class="field" data-ch="mailjet">
        <label for="notify-mailjet-from">البريد المرسل (موثّق في Mailjet)</label>
        <input class="input" id="notify-mailjet-from" dir="ltr" placeholder="no-reply@jjalees.com">
        <small class="field-hint">استخدم عنوانًا على نطاق النادي بعد توثيقه: <b>no-reply@jjalees.com</b>. لا تستخدم بريدًا مجانيًا مثل Gmail — الرسائل منه تصل للمهملات.</small>
      </div>
      <div class="field" data-ch="mailjet">
        <button class="btn btn-sm btn-ghost" type="button" id="notify-mailjet-check"><svg class="ic"><use href="#i-check"/></svg> فحص جاهزية الإرسال</button>
        <div class="notify-health" id="notify-mailjet-health" hidden></div>
      </div>
      <div class="field" data-ch="resend">
        <label for="notify-resend-key">مفتاح مزوّد البريد (Resend)</label>
        <input class="input" id="notify-resend-key" dir="ltr" placeholder="re_xxxxxxxxxxxx">
        <small class="field-hint">حساب مجاني على resend.com — يُنشئ قائمة بريد موثّقة (SPF/DKIM) فلا يصل للب المهملات.</small>
      </div>
      <div class="field" data-ch="resend">
        <label for="notify-resend-from">عنوان المرسل</label>
        <input class="input" id="notify-resend-from" dir="ltr" placeholder="notifications@yourdomain.com">
      </div>
      <div class="field" data-ch="ntfy">
        <label for="notify-ntfy">مجلد ntfy</label>
        <input class="input" id="notify-ntfy" dir="ltr" placeholder="jalees-club-9x2">
        <small class="field-hint">اختر اسمًا سريًا للمجلد — نفس الاسم في تطبيق ntfy على جوالك.</small>
      </div>
      <div class="field" data-ch="pushover">
        <label for="notify-po-token">توكن Pushover</label>
        <input class="input" id="notify-po-token" dir="ltr" placeholder="xxxxxxxxxxxxxxxxxxxx">
      </div>
      <div class="field" data-ch="pushover">
        <label for="notify-po-user">معرّف مستخدم Pushover</label>
        <input class="input" id="notify-po-user" dir="ltr" placeholder="uXXXXXXX">
      </div>
      <div class="field">
        <label for="notify-url">رابط الموقع (اختياري)</label>
        <input class="input" id="notify-url" dir="ltr" placeholder="https://example.com">
      </div>
      <div class="field">
        <label>أنواع التنبيهات</label>
        <div class="notify-types" id="notify-types"></div>
      </div>
      <p class="form-error" id="notify-settings-error" role="alert" hidden></p>
      <div class="notify-actions">
        <button class="btn btn-primary" type="submit"><svg class="ic"><use href="#i-check"/></svg> حفظ</button>
        <button class="btn btn-ghost" type="button" id="notify-test-btn"><svg class="ic"><use href="#i-send"/></svg> إرسال تجريبي</button>
      </div>
    </form>`, (root) => {
    const error = root.querySelector('#notify-settings-error');
    const fail = (message) => { error.textContent = message; error.hidden = false; };
    const channel = root.querySelector('#notify-channel');
    const typesBox = root.querySelector('#notify-types');

    const emailProvider = root.querySelector('#notify-email-provider');
    const applyChannel = () => {
      root.querySelectorAll('[data-ch]').forEach((block) => {
        const ch = block.dataset.ch;
        // telegram/ntfy/pushover/email fields depend on the main channel
        if (['telegram', 'ntfy', 'pushover', 'email', 'off'].indexOf(ch) >= 0) {
          block.hidden = ch !== channel.value;
        }
      });
    };
    const applyEmailProvider = () => {
      const prov = emailProvider.value;
      root.querySelectorAll('[data-ch]').forEach((block) => {
        const ch = block.dataset.ch;
        if (['brevo', 'mailjet', 'resend'].indexOf(ch) >= 0) {
          block.hidden = ch !== prov;
        }
      });
    };
    applyChannel();
    applyEmailProvider();
    channel.addEventListener('change', applyChannel);
    emailProvider.addEventListener('change', applyEmailProvider);

    const readPayload = () => {
      const types = [...typesBox.querySelectorAll('input:checked')].map((i) => i.value);
      return {
        channel: channel.value,
        emailProvider: root.querySelector('#notify-email-provider').value,
        telegramToken: root.querySelector('#notify-tg-token').value.trim(),
        telegramChat: root.querySelector('#notify-tg-chat').value.trim(),
        ntfyTopic: root.querySelector('#notify-ntfy').value.trim(),
        resendKey: root.querySelector('#notify-resend-key').value.trim(),
        resendFrom: root.querySelector('#notify-resend-from').value.trim(),
        brevoKey: root.querySelector('#notify-brevo-key').value.trim(),
        brevoFrom: root.querySelector('#notify-brevo-from').value.trim(),
        brevoName: root.querySelector('#notify-brevo-name').value.trim(),
        mailjetPublic: root.querySelector('#notify-mailjet-public').value.trim(),
        mailjetPrivate: root.querySelector('#notify-mailjet-private').value.trim(),
        mailjetFrom: root.querySelector('#notify-mailjet-from').value.trim(),
        pushoverToken: root.querySelector('#notify-po-token').value.trim(),
        pushoverUser: root.querySelector('#notify-po-user').value.trim(),
        siteUrl: root.querySelector('#notify-url').value.trim(),
        types: types
      };
    };

    root.querySelector('#notify-settings-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      error.hidden = true;
      const payload = readPayload();
      const result = await cloudRequest('saveNotifySettings', payload);
      if (!result || result.success !== true) { fail('تعذر حفظ الإعدادات'); return; }
      saveSafeNotifySettingsLocal(payload);
      toast('تم حفظ إعدادات التنبيهات', 'check');
      closeSheet();
    });

    root.querySelector('#notify-test-btn').addEventListener('click', async () => {
      error.hidden = true;
      const payload = readPayload();
      await cloudRequest('saveNotifySettings', payload);
      saveSafeNotifySettingsLocal(payload);
      const test = await cloudRequest('testNotification', {});
      if (test && test.pushed) {
        toast('وصل التنبيه التجريبي ✅ (' + test.channel + ')', 'check');
      } else {
        fail('لم يصل التنبيه: ' + ((test && test.detail) || 'تحقق من الإعدادات'));
      }
    });

    /* فحص جاهزية الإرسال: يُظهر سبب وصول الرسائل للمهملات بدل التخمين */
    const healthBox = root.querySelector('#notify-mailjet-health');
    const checkBtn = root.querySelector('#notify-mailjet-check');
    if (checkBtn && healthBox) checkBtn.addEventListener('click', async () => {
      healthBox.hidden = false;
      healthBox.innerHTML = '<p class="notify-health-loading">جارٍ فحص Mailjet والنطاق…</p>';
      checkBtn.disabled = true;
      const payload = readPayload();
      await cloudRequest('saveNotifySettings', payload);
      saveSafeNotifySettingsLocal(payload);
      const result = await cloudRequest('mailjetHealth', {});
      checkBtn.disabled = false;
      const health = result && result.success === true ? result.health : null;
      if (!health) {
        healthBox.innerHTML = '<p class="notify-health-bad">تعذّر الفحص — تحقق من المفاتيح والاتصال</p>';
        return;
      }
      const line = (label, ok, extra) => `<li class="${ok ? 'ok' : 'bad'}"><span>${ok ? '✓' : '✕'}</span> ${esc(label)}${extra ? ` <small>${esc(extra)}</small>` : ''}</li>`;
      healthBox.innerHTML = `
        <div class="notify-health-head ${health.ok ? 'ok' : 'bad'}">${health.ok ? 'الإرسال جاهز' : 'الإرسال غير جاهز — الرسائل ستصل للمهملات'}</div>
        <ul class="notify-health-list">
          ${line('البريد المرسل: ' + (health.from || '—'), health.senderActive, health.senderStatus || (health.senderFound ? '' : 'غير مضاف في Mailjet'))}
          ${line('توثيق النطاق ' + (health.domain || ''), health.domainAuthenticated, (health.authenticatedDomains || []).join('، '))}
          ${line('سجل SPF', health.spf)}
          ${line('سجل DKIM من Mailjet', health.dkim)}
          ${line('سجل DMARC', health.dmarc)}
        </ul>
        ${health.issues && health.issues.length ? `<ul class="notify-health-issues">${health.issues.map((issue) => `<li>${esc(issue)}</li>`).join('')}</ul>` : ''}`;
    });
    /* تحميل الإعدادات المحفوظة (من الخادم + ما ذُكر على هذا الجهاز)
       لا نُظهر النموذج قبل وصع القيم — حتى لا تظهر القناة الافتراضية ثم تتغيّر أمام المشرف */
    (async () => {
      const loading = root.querySelector('#notify-settings-loading');
      const form = root.querySelector('#notify-settings-form');
      const reveal = () => {
        if (loading) loading.hidden = true;
        if (form) form.hidden = false;
      };
      let settings = null;
      try { settings = await cloudRequest('getNotifySettings'); } catch (e) { settings = null; }
      const loaded = settings && settings.success === true ? settings : {};
      const local = readSafeNotifySettingsLocal();
      const pick = (key, serverValue) => String((local && local[key]) || serverValue || '');
      /* الحقول غير السرية: الخادم هو المرجع — حتى لا تطغى نسخة قديمة في المتصفح على ما حفظه المشرف */
      const pickServer = (key, serverValue) => String(serverValue || (local && local[key]) || '');
      if (loaded.channel) channel.value = loaded.channel;
      if (loaded.emailProvider) root.querySelector('#notify-email-provider').value = loaded.emailProvider;
      root.querySelector('#notify-tg-token').value = '';
      if (loaded.hasTelegram) root.querySelector('#notify-tg-token').placeholder = 'مخزّن بأمان على الخادم — أدخل قيمة جديدة للاستبدال';
      const chatIds = String((loaded.telegramChats || []).join(', ') || loaded.telegramChat || (local && local.telegramChat) || '');
      root.querySelector('#notify-tg-chat').value = chatIds;
      root.querySelector('#notify-ntfy').value = '';
      if (loaded.hasNtfy) root.querySelector('#notify-ntfy').placeholder = 'مخزّن بأمان على الخادم — أدخل قيمة جديدة للاستبدال';
      root.querySelector('#notify-resend-key').value = '';
      if (loaded.hasResend) root.querySelector('#notify-resend-key').placeholder = 'مخزّن بأمان على الخادم — أدخل قيمة جديدة للاستبدال';
      root.querySelector('#notify-resend-from').value = pickServer('resendFrom', loaded.resendFrom);
      root.querySelector('#notify-brevo-key').value = '';
      if (loaded.hasBrevo) root.querySelector('#notify-brevo-key').placeholder = 'مخزّن بأمان على الخادم — أدخل قيمة جديدة للاستبدال';
      root.querySelector('#notify-brevo-from').value = pickServer('brevoFrom', loaded.brevoFrom);
      root.querySelector('#notify-brevo-name').value = pickServer('brevoName', loaded.brevoName);
      root.querySelector('#notify-mailjet-public').value = '';
      root.querySelector('#notify-mailjet-private').value = '';
      if (loaded.hasMailjet) {
        root.querySelector('#notify-mailjet-public').placeholder = 'مخزّن بأمان على الخادم — أدخل قيمة جديدة للاستبدال';
        root.querySelector('#notify-mailjet-private').placeholder = 'مخزّن بأمان على الخادم — أدخل قيمة جديدة للاستبدال';
      }
      root.querySelector('#notify-mailjet-from').value = pickServer('mailjetFrom', loaded.mailjetFrom);
      root.querySelector('#notify-po-token').value = '';
      if (loaded.hasPushover) root.querySelector('#notify-po-token').placeholder = 'مخزّن بأمان على الخادم — أدخل قيمة جديدة للاستبدال';
      root.querySelector('#notify-po-user').value = pick('pushoverUser', '');
      root.querySelector('#notify-url').value = pickServer('siteUrl', loaded.siteUrl);
      const allTypes = loaded.allTypes || Object.keys(NOTIFY_ICONS);
      const enabled = new Set(loaded.types && loaded.types.length ? loaded.types : allTypes);
      typesBox.innerHTML = allTypes.map((type) => {
        const label = (loaded.labels && loaded.labels[type] && loaded.labels[type].label) || type;
        return `<label class="notify-type"><input type="checkbox" value="${esc(type)}" ${enabled.has(type) ? 'checked' : ''}> ${esc(label)}</label>`;
      }).join('');
      applyChannel();
      applyEmailProvider();
      if (!loaded.success) fail('لم أستطع قراءة الإعدادات من الخادم — القيم المعروضة محفوظة على هذا الجهاز فقط');
      reveal();
      /* عند اختيار Mailjet: نفحص الجاهزية تلقائيًا — حتى لا يكتشف العضو المهملات بالصدفة */
      if (root.querySelector('#notify-email-provider').value === 'mailjet') {
        const autoCheck = root.querySelector('#notify-mailjet-check');
        if (autoCheck) autoCheck.click();
      }
    })();
  });
}

function openJoinSheet() {
  openSheet(`
    ${sheetHead('انضم للنادي', 'أرسل طلب انضمامك، وسيتواصل معك مشرف جليس.')}
    <form id="join-form" novalidate>
      <div class="field">
        <label for="join-name">الاسم (كما في السجل)</label>
        <input class="input" id="join-name" type="text" maxlength="60" required>
      </div>
      <div class="field">
        <label for="join-phone">رقم الجوال</label>
        <input class="input" id="join-phone" type="tel" maxlength="20" placeholder="05xxxxxxxx">
      </div>
      <div class="field">
        <label for="join-note">ملاحظة (اختياري)</label>
        <textarea class="input" id="join-note" rows="4" maxlength="1000" placeholder="لماذا تود الانضمام؟"></textarea>
      </div>
      <div class="whatsapp-contact">
        <svg class="ic" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
        <div class="whatsapp-body">
          <strong>للاستفسار والتواصل:</strong>
          <a href="https://wa.me/966545946169" target="_blank" rel="noopener" class="whatsapp-link">054 594 6169</a>
        </div>
      </div>
      <button class="btn btn-gold btn-block" type="submit">
        <svg class="ic"><use href="#i-send"/></svg> إرسال طلب الانضمام
      </button>
    </form>`, (root) => {
    root.querySelector('#join-form').addEventListener('submit', (event) => {
      event.preventDefault();
      const name = root.querySelector('#join-name').value.trim();
      const phone = root.querySelector('#join-phone').value.trim();
      const note = root.querySelector('#join-note').value.trim();
      if (!name) { toast('يرجى إدخال الاسم', 'info'); return; }
      // Save request locally
      const requests = JSON.parse(localStorage.getItem('jalees-join-requests') || '[]');
      requests.push({ name, phone, note, ts: Date.now() });
      localStorage.setItem('jalees-join-requests', JSON.stringify(requests));
      // Save to sheet
      saveJoinRequestToSheet({ name, phone, note });
      closeSheet();
      toast('تم إرسال طلب انضمامك، سنتواصل معك قريباً', 'check');
    });
  });
}

function joinStatusMeta(status) {
  if (status === 'accepted') return { label: 'مقبول', className: 'accepted' };
  if (status === 'rejected') return { label: 'مرفوض', className: 'rejected' };
  return { label: 'معلق', className: 'pending' };
}

function memberAccountStatusMeta(status) {
  if (status === 'rejected') return { label: 'مرفوض', className: 'rejected' };
  return { label: 'بانتظار الموافقة', className: 'pending' };
}

function renderPendingMembers(accounts) {
  const list = document.getElementById('pending-members-list');
  if (!list) return;
  if (!accounts.length) {
    list.innerHTML = '<div class="empty"><svg class="ic"><use href="#i-check"/></svg><h4>لا حسابات بانتظار الموافقة</h4><p>كل الحسابات المسجلة تمت مراجعتها.</p></div>';
    return;
  }
  list.innerHTML = accounts.map((account) => {
    const meta = memberAccountStatusMeta(account.status);
    const isConsultant = (account.role === 'consultant');
    const memberType = account.memberType || 'member';
    return `
      <div class="join-request-card ${meta.className}">
        <span class="notif-icon"><svg class="ic"><use href="#i-user"/></svg></span>
        <div class="notif-body">
          <div class="join-request-head">
            <strong>${esc(account.name || 'بدون اسم')}</strong>
            <span class="join-status ${meta.className}">${meta.label}</span>
          </div>
          <p dir="ltr" style="text-align:right">${esc(account.email || '')}</p>
          ${account.phone ? `<p dir="ltr" style="text-align:right">${esc(account.phone)}</p>` : ''}
          <small>${account.createdAt ? new Date(Number(account.createdAt)).toLocaleDateString('ar-SA') : ''}</small>
          ${meta.className === 'pending' ? `
          <div class="member-type-row">
            <label>نوع العضوية:
              <select class="member-type-select" data-row="${esc(String(account.row))}">
                <option value="member" ${memberType === 'member' ? 'selected' : ''}>عضو جليس</option>
                <option value="friend" ${memberType === 'friend' ? 'selected' : ''}>صديق جليس</option>
              </select>
            </label>
          </div>` : ''}
          <div class="join-request-actions">
            <button class="join-decision accept" type="button" data-action="member-accept" data-row="${esc(String(account.row))}" ${meta.className === 'accepted' ? 'disabled' : ''}>قبول</button>
            <button class="join-decision reject" type="button" data-action="member-reject" data-row="${esc(String(account.row))}" ${meta.className === 'rejected' ? 'disabled' : ''}>رفض</button>
            ${meta.className === 'accepted' ? `
            <button class="join-decision consultant-toggle" type="button" data-action="toggle-consultant" data-row="${esc(String(account.row))}" data-consultant="${isConsultant ? 'true' : 'false'}">${isConsultant ? 'إلغاء ترقية مستشار' : 'ترقية إلى مستشار'}</button>` : ''}
          </div>
        </div>
      </div>`;
  }).join('');
}

function renderJoinRequestsList(requests) {
  const list = document.getElementById('join-requests-list');
  if (!list) return;
  if (!requests.length) {
    list.innerHTML = '<div class="empty"><svg class="ic"><use href="#i-users"/></svg><h4>لا توجد طلبات</h4><p>لم يُرسل أي طلب انضمام بعد.</p></div>';
    return;
  }
  list.innerHTML = requests.slice().reverse().map((request) => {
    const meta = joinStatusMeta(request.status);
    return `
      <div class="join-request-card ${meta.className}">
        <span class="notif-icon"><svg class="ic"><use href="#i-user"/></svg></span>
        <div class="notif-body">
          <div class="join-request-head">
            <strong>${esc(request.name || 'بدون اسم')}</strong>
            <span class="join-status ${meta.className}">${meta.label}</span>
          </div>
          <p>${esc(request.phone || '')} ${request.note ? '· ' + esc(request.note) : ''}</p>
          <small>${request.ts ? new Date(Number(request.ts)).toLocaleDateString('ar-SA') : ''}</small>
          <div class="join-request-actions">
            <button class="join-decision accept" type="button" data-action="join-accept" data-row="${esc(String(request.row))}" ${meta.className === 'accepted' ? 'disabled' : ''}>قبول</button>
            <button class="join-decision reject" type="button" data-action="join-reject" data-row="${esc(String(request.row))}" ${meta.className === 'rejected' ? 'disabled' : ''}>رفض</button>
          </div>
        </div>
      </div>`;
  }).join('');
}

async function refreshJoinRequests() {
  const list = document.getElementById('join-requests-list');
  const membersList = document.getElementById('pending-members-list');
  if (!list && !membersList) return;
  try {
    const session = readAccount();
    const authToken = String((currentMember && currentMember.sessionToken) || (session && session.authToken) || '');
    const joinRequestUrl = new URL(CLUB_BOOKS_URL);
    joinRequestUrl.searchParams.set('action', 'getJoinRequests');
    joinRequestUrl.searchParams.set('_', String(Date.now()));
    if (authToken) joinRequestUrl.searchParams.set('authToken', authToken);
    const results = await Promise.all([
      fetch(joinRequestUrl.toString()),
      cloudRequest('getPendingMembers')
    ]);
    const data = await results[0].json();
    const requests = (data && data.success && Array.isArray(data.data)) ? data.data : [];
    renderJoinRequestsList(requests);
    const pendingAccounts = (results[1] && results[1].success && Array.isArray(results[1].data)) ? results[1].data : [];
    renderPendingMembers(pendingAccounts);
  } catch (error) {
    if (list) list.innerHTML = '<div class="empty"><svg class="ic"><use href="#i-users"/></svg><h4>تعذّر التحميل</h4><p>تحقق من نشر Apps Script المحدّث.</p></div>';
    if (membersList) membersList.innerHTML = '<div class="empty"><svg class="ic"><use href="#i-user"/></svg><h4>تعذّر التحميل</h4><p>تحقق من نشر Apps Script المحدّث.</p></div>';
  }
}

async function setMemberAccountStatus(button, status) {
  if (!isSupervisor()) { toast('غير مصرح', 'info'); return; }
  const row = Number(button.dataset.row);
  if (!row) return;
  button.disabled = true;
  const card = button.closest('.join-request-card');
  if (card) card.classList.add('busy');
  const memberTypeSelect = card ? card.querySelector('.member-type-select') : null;
  const memberType = memberTypeSelect ? memberTypeSelect.value : 'member';
  try {
    const result = await cloudRequest('setMemberStatus', {
      row,
      status,
      memberType: status === 'active' ? memberType : undefined,
      by: (currentMember && currentMember.name) || 'مشرف'
    });
    if (!result || result.success !== true) {
      toast(cleanServerError(result, 'تعذر تحديث حالة الحساب'), 'info');
      button.disabled = false;
      return;
    }
    toast(status === 'active' ? `تم قبول العضو كـ${memberType === 'friend' ? 'صديق جليس' : 'عضو جليس'}` : 'تم رفض طلب العضوية', status === 'active' ? 'check' : 'info');
    await refreshJoinRequests();
  } catch (error) {
    toast('تعذر تحديث حالة الحساب', 'info');
    button.disabled = false;
  }
}

async function setJoinRequestStatus(button, status) {
  if (!isSupervisor()) { toast('غير مصرح', 'info'); return; }
  const row = Number(button.dataset.row);
  if (!row) return;
  button.disabled = true;
  const card = button.closest('.join-request-card');
  if (card) card.classList.add('busy');
  try {
    const result = await cloudRequest('setJoinRequestStatus', {
      row,
      status,
      by: (currentMember && currentMember.name) || 'مشرف'
    });
    if (!result || result.success !== true) {
      toast(cleanServerError(result, 'تعذر تحديث حالة الطلب'), 'info');
      button.disabled = false;
      return;
    }
    toast(status === 'accepted' ? 'تم قبول الطلب' : 'تم رفض الطلب', status === 'accepted' ? 'check' : 'info');
    await refreshJoinRequests();
  } catch (error) {
    toast('تعذر تحديث حالة الطلب', 'info');
    button.disabled = false;
  }
}

function openJoinRequestsSheet() {
  if (!isSupervisor()) { toast('غير مصرح', 'info'); return; }
  openSheet(`
    ${sheetHead('طلبات الانضمام', 'حسابات الأعضاء الجدد وطلبات الزوار', { back: true })}
    <div class="join-section">
      <h3 class="join-section-title">حسابات بانتظار الموافقة</h3>
      <div class="notif-list" id="pending-members-list"><div class="empty"><svg class="ic"><use href="#i-user"/></svg><h4>جارٍ التحميل…</h4></div></div>
    </div>
    <div class="join-section">
      <h3 class="join-section-title">طلبات الزوار للانضمام</h3>
      <div class="notif-list" id="join-requests-list"><div class="empty"><svg class="ic"><use href="#i-users"/></svg><h4>جارٍ التحميل…</h4></div></div>
    </div>`, null, { backTo: openMoreSheet });
  refreshJoinRequests();
}

function openRateBookSheet(bookId) {
  const book = getBook(bookId) || (state.clubBooks || []).find((b) => b.id === bookId);
  if (!book) return;
  const existing = getBookRatings(bookId).find((r) => r.memberId === (currentMember ? currentMember.id : ''));
  const currentRating = existing ? existing.rating : 0;
  const currentReview = existing ? existing.review : '';
  openSheet(`
    ${sheetHead('تقييم الكتاب', esc(book.title))}
    <form id="rate-book-form" novalidate>
      <div class="field">
        <span class="field-label">التقييم</span>
        <div class="star-rating" id="star-rating">
          ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-btn ${n <= currentRating ? 'active' : ''}" data-star="${n}" aria-label="${n} نجوم">★</button>`).join('')}
        </div>
        <input type="hidden" id="rate-value" value="${currentRating}">
      </div>
      <div class="field">
        <label for="rate-review">المراجعة (اختياري)</label>
        <textarea class="input" id="rate-review" rows="5" maxlength="3000" placeholder="ما رأيك في هذا الكتاب؟">${esc(currentReview)}</textarea>
      </div>
      <button class="btn btn-gold btn-block" type="submit">
        <svg class="ic"><use href="#i-star"/></svg> حفظ التقييم
      </button>
    </form>`, (root) => {
    let selectedRating = currentRating;
    const stars = root.querySelectorAll('.star-btn');
    const hidden = root.querySelector('#rate-value');
    stars.forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedRating = Number(btn.dataset.star);
        hidden.value = selectedRating;
        stars.forEach((s) => s.classList.toggle('active', Number(s.dataset.star) <= selectedRating));
      });
      btn.addEventListener('mouseenter', () => {
        const hover = Number(btn.dataset.star);
        stars.forEach((s) => s.classList.toggle('hover', Number(s.dataset.star) <= hover));
      });
      btn.addEventListener('mouseleave', () => {
        stars.forEach((s) => s.classList.remove('hover'));
      });
    });
    root.querySelector('#rate-book-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!selectedRating) { toast('يرجى اختيار تقييم', 'info'); return; }
      const review = root.querySelector('#rate-review').value.trim();
      const result = await saveBookRating(bookId, selectedRating, review);
      closeSheet();
      renderLibrary();
      renderHome();
      toast(result && result.success !== false ? 'تم حفظ تقييمك ومزامنته للأعضاء' : 'حُفظ التقييم على الجهاز، وتعذرت مزامنته الآن', result && result.success !== false ? 'star' : 'info');
    });
  });
}

function openViewRatingsSheet(bookId) {
  const book = getBook(bookId) || (state.clubBooks || []).find((b) => b.id === bookId);
  if (!book) return;
  const ratings = getBookRatings(bookId);
  const avg = getAverageRating(bookId, book.rating);
  const html = ratings.length
    ? ratings.map((r) => `
        <div class="notif-item">
          <span class="notif-icon"><svg class="ic"><use href="#i-star"/></svg></span>
          <div class="notif-body">
            <strong>${esc(r.memberName)} · ${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</strong>
            ${r.review ? `<p>${esc(r.review)}</p>` : ''}
            <small>${new Date(r.createdAt).toLocaleDateString('ar-SA')}</small>
          </div>
        </div>`).join('')
    : '<div class="empty"><svg class="ic"><use href="#i-star"/></svg><h4>لا توجد تقييمات</h4><p>كن أول من يقيّم هذا الكتاب.</p></div>';
  openSheet(`
    ${sheetHead('تقييمات الكتاب', `${esc(book.title)} · متوسط ${avg}`)}
    <div class="notif-list">${html}</div>`);
}

function openGuideSheet() {
  openSheet(`
    ${sheetHead('الدليل التعريفي', 'نادي جليس · 1445هـ - 2024م')}
    <div class="guide-sheet">
      <div class="guide-hero">
        <div class="guide-hero-logo"><img src="logo.png?v=1" alt="شعار جليس"></div>
        <h3>الدليل التعريفي بنادي جليس</h3>
        <p>جمعية التنمية الأهلية بالمريدسية · القصيم – بريدة<br><small>ترخيص رقم 4373 · وزارة الموارد البشرية والتنمية الاجتماعية · المركز الوطني لتنمية القطاع غير الربحي</small></p>
        <div class="guide-hero-contacts">
          <a href="https://wa.me/966545946169" target="_blank" rel="noopener noreferrer">واتساب: 054 594 6169</a>
          <a href="https://x.com/jalees1444?s=20" target="_blank" rel="noopener noreferrer">إكس: @jalees1444</a>
          <a href="https://youtube.com/@jalees1444?si=EYllTqOxysKkoIqW" target="_blank" rel="noopener noreferrer">يوتيوب: @jalees1444</a>
        </div>
      </div>

      <section class="guide-section">
        <h4>مقدمة</h4>
        <p>الحمد لله العظيم العليم الذي قال في أول آيات نزلت: ﴿اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ (1) خَلَقَ الْإِنسَانَ مِنْ عَلَقٍ (2) اقْرَأْ وَرَبُّكَ الْأَكْرَمُ (3) الَّذِي عَلَّمَ بِالْقَلَمِ (4) عَلَّمَ الْإِنسَانَ مَا لَمْ يَعْلَمْ﴾، والصلاة والسلام على خير البشر القائل: «من سلك طريقاً يلتمس فيه علماً سهّل الله له به طريقاً إلى الجنة».</p>
        <p>أما بعد، فلا شك أن للقراءة أثراً عظيماً على الفرد والمجتمع؛ فهي تغذي عقلاً، وترفع وعياً، وتعدّل سلوكاً، وتثري لفظاً، وتحيي روحاً، وتشرح صدراً، وتوسع أفقاً، وتملأ وقتاً، وترفع همةً، وتشد عزيمةً، وتبني ثقافة، إلى غير ذلك مما يدركه من سبر أغوارها وقطف من ثمارها.</p>
        <p>ثم إن لنوادي القراءة دوراً مجتمعياً وأثراً تحفيزياً على أعضائها، بغرس محبة القراءة والمداومة عليها، وهي أيضاً تنمي مهارات الحوار والنقد، ومجال رحب للتعرف على من يشاركك الاهتمام في مجال القراءة ويضيف لك المزيد والمفيد من خلاله.</p>
        <p>ويسرنا في نادي جليس أن نقدّم لكم هذا الدليل التعريفي بأنشطة النادي الذي انطلق بفضل الله يوم الأربعاء 1444/5/20هـ في مقر جمعية التنمية الأهلية بالمريدسية، ويمثل أحد برامجها، وما زال ينمو ويشتد ولله الحمد والمنة. سائلين الله تعالى أن يوفقنا وإياكم، وأن ينير بصائرنا ويعلمنا ما ينفعنا وينفعنا بما علمنا.</p>
      </section>

      <section class="guide-section guide-cols">
        <div>
          <h4>الرؤية</h4>
          <p>التميّز في نشر ثقافة القراءة.</p>
        </div>
        <div>
          <h4>الرسالة</h4>
          <p>نشر ثقافة القراءة، وبناء عادة القراءة المستمرة.</p>
        </div>
      </section>

      <section class="guide-section">
        <h4>أهداف النادي</h4>
        <ol class="guide-list">
          <li>نشر ثقافة القراءة بين أفراد المجتمع.</li>
          <li>تنمية مهارات القراءة والحوار.</li>
          <li>نشر العلم والمعرفة.</li>
        </ol>
      </section>

      <section class="guide-section">
        <h4>برامج النادي وأنشطته (بشكل مُجمَل)</h4>
        <p>يمكن تقسيم أنشطة النادي إلى:</p>
        <div class="guide-sub">
          <strong>أ. أنشطة عن بُعد وتشمل:</strong>
          <ol class="guide-list">
            <li>مجموعة النادي على الواتساب.</li>
            <li>المسابقات القرائية.</li>
            <li>برامج المجموعات المخصصة لقراءة كتاب محدد.</li>
          </ol>
        </div>
        <div class="guide-sub">
          <strong>ب. الأنشطة الحضورية وتشمل:</strong>
          <ol class="guide-list">
            <li>جلسات مناقشة الكتب (قراءة الكتاب على مدى زمني محدد ثم الاجتماع لمناقشة ما فيه).</li>
            <li>جلسات حضورية متنوعة مثل: الاستضافات والزيارات ولقاء القرّاء وغيرها.</li>
          </ol>
        </div>
        <div class="guide-diagram">
          <div class="guide-diagram-root">أنشطة النادي</div>
          <div class="guide-diagram-branches">
            <div>
              <div class="guide-diagram-node">البرامج غير الحضورية</div>
              <div class="guide-diagram-leaves"><span>مجموعة الواتساب</span><span>برامج متنوعة مثل المسابقات</span></div>
            </div>
            <div>
              <div class="guide-diagram-node">البرامج الحضورية</div>
              <div class="guide-diagram-leaves"><span>لقاءات مناقشة الكتب</span><span>لقاءات متنوعة مثل: الاستضافة</span></div>
            </div>
          </div>
        </div>
      </section>

      <section class="guide-section">
        <h4>أولاً: الأنشطة غير الحضورية</h4>
        <div class="guide-sub">
          <strong>أ. مجموعة النادي على الواتساب:</strong>
          <p>هدف المجموعة: إيجاد بيئة محفّزة على القراءة من خلال مجموعة الواتساب التفاعلية التي يكتب فيها الأعضاء ما يقرؤونه.</p>
          <p>محتوى المجموعة:</p>
          <ol class="guide-list">
            <li>تقارير الكتب: عند الانتهاء من قراءة الكتاب يكتب العضو تقريراً يشمل العنوان، والمؤلف، وعدد الصفحات، وفكرة الكتاب.</li>
            <li>الاقتباسات من الكتب المقروءة.</li>
            <li>المشاركات والاستشارات في مجال القراءة.</li>
            <li>الإعلان عن أنشطة النادي المختلفة.</li>
            <li>التقرير الأسبوعي: في نهاية كل أسبوع يصدر مشرف المجموعة تقريراً عن الأعضاء الذين شاركونا قراءتهم خلال الأسبوع، مرتباً على حسب عدد الصفحات التي قرأت.</li>
          </ol>
        </div>
        <div class="guide-sub">
          <strong>ب. المسابقات القرائية:</strong>
          <p>وتكون إما خاصة للأعضاء أو عامة للمجتمع. ومن المسابقات التي تم تنفيذها: مسابقة قراءة خمسة كتب في عشرة أيام، والتي شارك فيها 66 متسابقاً قرؤوا ما يزيد عن 300 كتاب.</p>
        </div>
        <div class="guide-sub">
          <strong>ج. برامج مجموعات مخصصة لقراءة كتاب في فترة طويلة:</strong>
          <p>فكرة البرنامج: أن يتم تحديد كتاب ويُنشأ لأجله مجموعة على الواتساب، ثم يتم متابعة قراءة الكتاب في فترة زمنية محددة.</p>
          <p>وللنادي تجربتين في ذلك:</p>
          <ol class="guide-list">
            <li>مجال كتب السنة النبوية: قراءة كتاب جامع السنة في 14 شهراً بمعدل خمس صفحات في اليوم.</li>
            <li>مجال تكوين الملكة اللغوية بقراءة كتاب البخلاء للجاحظ في سبعة أسابيع، ثم قراءة كتاب البيان والتبيين في تسعة أسابيع مع التسجيل الصوتي لمن يرغب وكتابة الفوائد والاقتباسات.</li>
          </ol>
        </div>
      </section>

      <section class="guide-section">
        <h4>ثانياً: الأنشطة الحضورية</h4>
        <div class="guide-sub">
          <strong>أ. جلسات نقاش الكتب:</strong>
          <p>الفكرة: قراءة الكتاب على مدى زمني محدد ثم الاجتماع لمناقشة ما فيه.</p>
          <p>الكتب التي تم مناقشتها خلال السنة الأولى من عمر النادي:</p>
          <div class="guide-table-wrap">
            <table class="guide-table">
              <thead><tr><th>الكتاب</th><th>المجال</th><th>الكتاب</th><th>المجال</th></tr></thead>
              <tbody>
                <tr><td>اقرأ وارق</td><td>القراءة</td><td>تعزيز الرقابة الذاتية</td><td>تربوي</td></tr>
                <tr><td>إلى الظل</td><td>تطوير</td><td>صحتك في المشي</td><td>الصحة</td></tr>
                <tr><td>الهشاشة النفسية</td><td>نفسي</td><td>مختصر المغالطات المنطقية</td><td>التفكير</td></tr>
                <tr><td>مفاتيح تدبر القرآن</td><td>إيماني</td><td>تكوين الملكة اللغوية</td><td>اللغة</td></tr>
                <tr><td>روائع الطنطاوي</td><td>أدبي</td><td>الوسائل المفيدة للحياة السعيدة</td><td>عام</td></tr>
              </tbody>
            </table>
          </div>
        </div>
        <div class="guide-sub">
          <strong>ب. البرامج الحضورية الأخرى:</strong>
          <p><strong>1- الاستضافات:</strong> للشخصيات البارزة في مجال القراءة والثقافة وللمؤلفين والمتخصصين في مجالاتهم.</p>
          <p><strong>2- الزيارات:</strong> وتكون للشخصيات العلمية أو لمكتبات المؤلفين والمراكز الثقافية، ومن أمثلة الزيارات التي نفذت: زيارة د. عبد العزيز المقبل، زيارة د. عبد الله البريدي، زيارة معرض نفائس الكتب، زيارة مؤسسة الشيخ محمد بن صالح العثيمين الخيرية.</p>
          <p><strong>3- الجلسة القرائية:</strong> فكرة الجلسة هي الاتفاق على كتاب محدد، ثم الاجتماع حضورياً وقراءته قراءة جهرية بالتداول بين الأعضاء بدون قراءة مسبقة للكتاب، ويتخلل الجلسة تعليقات بسيطة.</p>
          <p>ب. من الكتب التي قرئت في النادي: ذوق الصلاة، و300 كلمة قرآنية قد تُقرأ خطأً (كل كتاب استغرق خمس جلسات تقريباً).</p>
          <p><strong>4- لقاء القرّاء، وطريقته كالتالي:</strong></p>
          <ol class="guide-list">
            <li>تخصيص وقت للقراءة، بأن يحضر كل مشارك الكتاب الذي يرغب بقراءته.</li>
            <li>يعرض كل مشارك ما قرأه بطريقة الاقتباسات، أو تلخيص فكرة ما قرأ.</li>
            <li>أثناء عرض الكتاب يتاح للحضور التعليق والاستفسارات في موضوع الكتاب.</li>
          </ol>
          <p><strong>5- لقاء عرض الكتب، وآليته كالتالي:</strong></p>
          <ol class="guide-list">
            <li>يعلن عن البرنامج قبل وقت كافٍ.</li>
            <li>كل من يرغب بالمشاركة يعد عرضاً عن كتاب أعجبه (فكرة الكتاب والاقتباسات الجميلة فيه).</li>
            <li>يقوم كل مشارك بعرض الكتاب في اللقاء.</li>
            <li>يتاح للحضور طرح الاستفسارات والتعليقات.</li>
          </ol>
          <p><strong>6- تخصص وقارئ:</strong> فكرة اللقاء: استضافة أحد أعضاء جليس ممن له اطلاع على تخصص قرائي معين، فيقدم خلاصة تجربته، ويفيد في مجاله، مع عرض الكتب المهمة في هذا التخصص، ثم يتاح المجال للحضور في الاستفسارات والتعليقات حول التخصص.</p>
          <p>أمثلة للقاءات تخصص وقارئ التي أقامها النادي: تاريخ الأندلس، السير الذاتية، كتب الفقه، تخصص القانون، كتب العقيدة.</p>
        </div>
      </section>

      <section class="guide-section">
        <h4>التسجيل في النادي</h4>
        <p>متطلبات الدخول في مجموعة النادي:</p>
        <ol class="guide-list">
          <li>الالتزام بالحد الأدنى للمشاركة وهو مشاركة قرائية واحدة في الشهر (تقرير عن كتاب).</li>
          <li>البيانات المطلوبة في تقرير الكتاب:
            <ul>
              <li>البيانات الأساسية: اسم الكتاب، اسم المؤلف، عدد الصفحات المقروءة.</li>
              <li>بيانات إضافية اختيارية: صورة الغلاف، نبذة عن الكتاب، مقتطفات أعجبتك في الكتاب.</li>
            </ul>
          </li>
          <li>جميع المشاركات تخضع للضوابط الدينية، والأطر التنظيمية المعمول بها في البلد، ومن ذلك عدم المشاركة في تقارير الكتب التي تخص مؤلفين موقوفين أمنياً أو منتمين لجماعات محظورة.</li>
          <li>المجموعة أنشئت لتحقيق أهداف نادي جليس ونشر أنشطته، فلا يسمح بنشر الموضوعات التي هي خارج تخصص المجموعة.</li>
          <li>تجنب مخالفات أنظمة حماية الملكية الفكرية، ومن ذلك عدم نشر مصورات الكتب PDF بدون إذن المؤلف والناشر.</li>
        </ol>
        <div class="guide-cta">
          <a class="btn btn-primary" href="https://wa.me/966545946169?text=%D8%A3%D8%B1%D8%BA%D8%A8%20%D8%A8%D8%A7%D9%84%D8%AA%D8%B3%D8%AC%D9%8A%D9%84%20%D9%81%D9%8A%20%D9%86%D8%A7%D8%AF%D9%8A%20%D8%AC%D9%84%D9%8A%D8%B3" target="_blank" rel="noopener noreferrer">رابط التسجيل عبر واتساب</a>
        </div>
      </section>
    </div>`);
}

function openClubActivitiesSheet() {
  closeSheet();
  openGuideSheet();
}

/* ===== الأنشطة والبرامج ===== */
const CLUB_ACTIVITY_GROUPS = [
  {
    id: 'offline',
    label: 'أنشطة عن بُعد',
    items: [
      { id: 'offline-1', number: 'غير حضوري ١', title: 'مجموعة النادي على الواتساب', details: 'بيئة محفزة على القراءة: تقارير كتب، اقتباسات، مشاركات واستشارات، وإعلانات أنشطة النادي.', items: [] },
      { id: 'offline-2', number: 'غير حضوري ٢', title: 'المسابقات القرائية', details: 'مسابقات خاصة أو عامة، منها مسابقة ٥ كتب في ١٠ أيام (٦٦ متسابقًا، أكثر من ٣٠٠ كتاب).', items: [] },
      { id: 'offline-3', number: 'غير حضوري ٣', title: 'برامج مجموعات مخصصة لقراءة كتاب', details: '', items: [] }
    ]
  },
  {
    id: 'onsite',
    label: 'أنشطة حضورية',
    items: [
      { id: 'onsite-1', number: 'حضوري ١', title: 'جلسات مناقشة الكتب', details: 'قراءة الكتاب على مدى زمني محدد ثم الاجتماع لمناقشة ما فيه — ١٠ كتب في السنة الأولى.', items: [] },
      { id: 'onsite-2', number: 'حضوري ٢', title: 'جلسات حضورية متنوعة', details: 'الاستضافات، الزيارات، الجلسة القرائية، لقاء القرّاء، لقاء عرض الكتب، وتخصص وقارئ.', items: [] }
    ]
  }
];

function clubActivityRequester() {
  return (currentMember && currentMember.name) || '';
}

async function saveClubActivity(payload) {
  const requesterName = clubActivityRequester();
  const result = await cloudRequest('saveActivity', Object.assign({ requesterName, by: requesterName }, payload));
  if (!result || result.success === false) {
    toast((result && result.error) ? result.error : 'تعذر حفظ الأنشطة', 'info');
    return false;
  }
  return true;
}

async function loadClubActivities() {
  const result = await cloudRequest('getActivities');
  if (!result || result.success === false) return { activities: [], groups: [] };
  return {
    activities: Array.isArray(result.activities) ? result.activities : [],
    groups: Array.isArray(result.groups) ? result.groups : []
  };
}

function openClubProgramsSheet() {
  openSheet(`
    ${sheetHead('الأنشطة', 'اضغط أي نشاط لقراءة تعريفه وتفاصيله', { back: true })}
    <div id="club-activities" class="club-activities">
      <p class="club-loading">جارٍ تحميل الأنشطة…</p>
    </div>`, (root) => {
    renderClubActivitiesSheet(root);
  }, { backTo: openMoreSheet });
}

async function renderClubActivitiesSheet(root) {
  const host = root.querySelector('#club-activities');
  if (!host) return;
  const { activities, groups } = await loadClubActivities();
  if (!host.isConnected) return;

  const overrides = {};
  activities.forEach((row) => { overrides[row.id] = row; });
  const supervisor = isSupervisor();

  const activityCard = (item, index) => {
    const row = overrides[item.id] || null;
    const title = (row && row.title) || item.title;
    const details = (row && row.details) || item.details;
    const joinUrl = (row && Array.isArray(row.items) && row.items.length)
      ? (parseActivityItem(row.items[0]).whatsapp || PROGRAM_WHATSAPP_URL) : PROGRAM_WHATSAPP_URL;
    return `
      <article class="club-program-card" role="button" tabindex="0" data-activity="${esc(item.id)}">
        <span class="club-program-index">${toAr(index + 1)}</span>
        <div>
          <small>${esc(item.number)}</small>
          <h3>${esc(title)}</h3>
          <p>${esc(details)}</p>
        </div>
        ${item.id === 'offline-3' ? `<a class="activity-join-link activity-join-card" href="${esc(joinUrl)}" target="_blank" rel="noopener noreferrer" data-join-program>انضم</a>` : ''}
        <svg class="ic"><use href="#i-chevron-left"/></svg>
      </article>`;
  };

  const programCard = (group, program) => `
    <div class="club-program-item"${supervisor ? ` role="button" tabindex="0" data-edit-program="${esc(program.id)}" data-group="${esc(group.id)}"` : ''}>
      <div class="club-program-item-head">
        <strong>${esc(program.title || 'برنامج')}</strong>
        <span class="club-percent">${toAr(program.percent)}٪</span>
      </div>
      ${program.details ? `<p>${esc(program.details)}</p>` : ''}
      <div class="club-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${clamp(Number(program.percent) || 0, 0, 100)}"><span style="width:${clamp(Number(program.percent) || 0, 0, 100)}%"></span></div>
    </div>`;

  const groupCard = (group) => `
    <article class="club-group-card">
      <div class="club-group-head">
        <div>
          <h4>${esc(group.title || 'مجموعة')}</h4>
          ${group.details ? `<p>${esc(group.details)}</p>` : ''}
        </div>
        ${supervisor ? `<div class="club-group-tools">
          <button class="icon-btn" type="button" data-edit-group="${esc(group.id)}" aria-label="تعديل المجموعة"><svg class="ic"><use href="#i-edit"/></svg></button>
          <button class="icon-btn danger" type="button" data-delete-group="${esc(group.id)}" aria-label="حذف المجموعة"><svg class="ic"><use href="#i-trash"/></svg></button>
        </div>` : ''}
      </div>
      <div class="club-group-programs">
        ${(group.programs || []).length
          ? group.programs.map((program) => programCard(group, program)).join('')
          : '<p class="club-empty">لم تُضف برامج لهذه المجموعة بعد.</p>'}
      </div>
      ${supervisor ? `<button class="btn btn-sm btn-ghost club-add-program" type="button" data-add-program="${esc(group.id)}"><svg class="ic"><use href="#i-plus"/></svg> إضافة برنامج</button>` : ''}
    </article>`;

  host.innerHTML = `
    ${CLUB_ACTIVITY_GROUPS.map((group) => `
      <section class="club-activity-section">
        <h3 class="club-section-title">${esc(group.label)}</h3>
        <div class="club-programs-list">${group.items.map(activityCard).join('')}</div>
      </section>`).join('')}

    <section class="club-activity-section">
      <h3 class="club-section-title">المجموعات والبرامج</h3>
      <p class="club-section-hint">ينشئ المشرف المجموعات، ويضيف لكل مجموعة برامجها ونسبة الإنجاز.</p>
      ${groups.length ? `<div class="club-groups-list">${groups.map(groupCard).join('')}</div>` : '<p class="club-empty">لا توجد مجموعات بعد.</p>'}
      ${supervisor ? `<button class="btn btn-gold btn-block" type="button" id="club-add-group"><svg class="ic"><use href="#i-plus"/></svg> إضافة مجموعة</button>` : ''}
    </section>`;

  host.querySelectorAll('[data-activity]').forEach((card) => {
    const open = () => {
      const item = CLUB_ACTIVITY_GROUPS
        .reduce((all, group) => all.concat(group.items), [])
        .find((entry) => entry.id === card.dataset.activity);
      if (item) openActivityDetails(item, overrides[item.id] || null);
    };
    card.addEventListener('click', open);
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); }
    });
  });

  host.querySelectorAll('[data-join-program]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      closeSheet();
      toast('تم فتح رابط الانضمام إلى البرنامج', 'check');
      window.open(link.href, '_blank', 'noopener,noreferrer');
    });
  });

  host.querySelectorAll('[data-add-program]').forEach((button) => {
    button.addEventListener('click', () => {
      const group = groups.find((entry) => entry.id === button.dataset.addProgram);
      if (group) openProgramEditor(group, null);
    });
  });

  host.querySelectorAll('[data-edit-group]').forEach((button) => {
    button.addEventListener('click', () => {
      const group = groups.find((entry) => entry.id === button.dataset.editGroup);
      if (group) openGroupEditor(group);
    });
  });

  host.querySelectorAll('[data-delete-group]').forEach((button) => {
    button.addEventListener('click', () => {
      const group = groups.find((entry) => entry.id === button.dataset.deleteGroup);
      if (!group) return;
      openConfirm({
        title: 'حذف المجموعة',
        text: `سيتم حذف «${group.title}» مع برامجها من العرض. هل تريد المتابعة؟`,
        confirmLabel: 'حذف',
        onConfirm: async () => {
          const result = await cloudRequest('deleteActivity', { id: group.id, requesterName: clubActivityRequester(), by: clubActivityRequester() });
          if (!result || result.success === false) { toast('تعذر حذف المجموعة', 'info'); return; }
          toast('حُذفت المجموعة', 'check');
          openClubProgramsSheet();
        }
      });
    });
  });

  host.querySelectorAll('[data-edit-program]').forEach((item) => {
    const open = () => {
      const group = groups.find((entry) => entry.id === item.dataset.group);
      const program = group && group.programs.find((entry) => entry.id === item.dataset.editProgram);
      if (group && program) openProgramEditor(group, program);
    };
    item.addEventListener('click', open);
    item.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); }
    });
  });

  const addGroup = host.querySelector('#club-add-group');
  if (addGroup) addGroup.addEventListener('click', () => openGroupEditor(null));
}

function activityIconFor(index) {
  const icons = ['i-book', 'i-article', 'i-quote', 'i-calendar', 'i-users', 'i-award', 'i-pin', 'i-clock'];
  return icons[index % icons.length];
}

function parseActivityItem(line) {
  const text = String(line || '');
  if (text.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(text);
      if (parsed && parsed.title) return { title: parsed.title, details: parsed.details || '', image: parsed.image || '', whatsapp: parsed.whatsapp || '' };
    } catch (e) { /* تجاهل */ }
  }
  return { title: text.split(/[—:：-]/)[0].trim().slice(0, 80) || 'برنامج', details: text, image: '', whatsapp: '' };
}

function openActivityDetails(item, row) {
  const title = (row && row.title) || item.title;
  const details = (row && row.details) || item.details || '';
  let list = (row && Array.isArray(row.items)) ? row.items : [];
  if (item.id === 'offline-3') {
    list = list.filter((line) => {
      const p = parseActivityItem(line);
      return normalizeName(p.title || '') === normalizeName('خلاصات الكتب');
    });
  }
  const isCompetitions = item.id === 'offline-2';
  openSheet(`
    ${sheetHead(title, item.number)}
    <div class="activity-detail">
      ${details ? `<p class="activity-detail-text">${esc(details)}</p>` : ''}
      ${list.length ? `
        <h4 class="activity-detail-title">برامج هذا النشاط — اضغط الأيقونة لعرض التفاصيل</h4>
        <div class="activity-icon-grid">
          ${list.map((line, index) => {
            const program = parseActivityItem(line);
            const name = program.title || `برنامج ${toAr(index + 1)}`;
            return `<div class="activity-icon-wrap">
              <button class="activity-icon-card" type="button" data-action="open-activity-program" data-index="${index}">
                <span class="activity-icon-badge">${program.image ? `<img src="${esc(imageThumb(program.image, 420))}" alt="">` : `<svg class="ic"><use href="#${activityIconFor(index)}"/></svg>`}</span>
                <strong>${esc(name)}</strong>
                <small>اضغط للتفاصيل</small>
              </button>
              ${item.id === 'offline-3' ? `<a class="activity-join-link" href="${esc(program.whatsapp || PROGRAM_WHATSAPP_URL)}" target="_blank" rel="noopener noreferrer" data-action="join-reading-program">انضم</a>` : ''}
            </div>`;
          }).join('')}
        </div>` : ''}
      ${isSupervisor() ? `<button class="btn btn-gold btn-block" type="button" id="activity-edit"><svg class="ic"><use href="#i-edit"/></svg> تعديل التعريف والأنشطة</button>` : ''}
      ${isSupervisor() ? `<button class="btn btn-sm btn-ghost btn-block" type="button" id="activity-add-program"><svg class="ic"><use href="#i-plus"/></svg> إضافة برنامج/كتاب للقراءة</button>` : ''}
    </div>`, (root) => {
    const edit = root.querySelector('#activity-edit');
    if (edit) edit.addEventListener('click', () => openActivityEditor(item, row));
    const addProg = root.querySelector('#activity-add-program');
    if (addProg) addProg.addEventListener('click', () => openActivityProgramComposer(item, row));
    if (isCompetitions) {
      renderCompetitions(root, item);
      const add = root.querySelector('#comp-add');
      if (add) add.addEventListener('click', () => openCompetitionComposer(null, item));
    }
  });
}

/* ====== المسابقات القرائية ====== */
function competitionStatusLabel(status) {
  return status === 'started' ? 'بدأت' : status === 'finished' ? 'انتهت' : 'ستبدأ';
}
function competitionStatusClass(status) {
  return status === 'started' ? 'is-live' : status === 'finished' ? 'is-done' : 'is-soon';
}

async function loadCompetitions() {
  const result = await cloudRequest('getCompetitions');
  return result && result.success === true && Array.isArray(result.data) ? result.data : [];
}

function competitionRangeLabel(comp) {
  const fmt = (v) => {
    const d = new Date(String(v || ''));
    if (Number.isNaN(d.getTime())) return String(v || '');
    return new Intl.DateTimeFormat('ar-u-ca-gregory-nu-arab', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  };
  if (comp.startDate && comp.endDate) return `من ${fmt(comp.startDate)} إلى ${fmt(comp.endDate)}`;
  if (comp.startDate) return `تبدأ ${fmt(comp.startDate)}`;
  if (comp.endDate) return `تنتهي ${fmt(comp.endDate)}`;
  return '';
}

function guestCompetitorId() {
  let id = '';
  try { id = localStorage.getItem('jalees-guest-comp-id') || ''; } catch (e) { id = ''; }
  if (!id) { id = 'guest-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8); try { localStorage.setItem('jalees-guest-comp-id', id); } catch (e) {} }
  return id;
}
function guestCompetitorName() {
  try { return localStorage.getItem('jalees-guest-comp-name') || ''; } catch (e) { return ''; }
}
function setGuestCompetitorName(name) {
  try { localStorage.setItem('jalees-guest-comp-name', String(name || '').trim()); } catch (e) {}
}

function competitionCardHTML(comp) {
  const status = String(comp.status || 'upcoming');
  const label = competitionStatusLabel(status);
  return `
    <div class="competition-icon-wrap">
      <button class="competition-icon-card" type="button" data-action="open-competition-detail" data-id="${esc(comp.id)}">
        <span class="competition-icon-media">
          ${comp.image ? `<img src="${esc(imageThumb(comp.image, 520))}" alt="${esc(comp.title)}" loading="lazy" decoding="async">` : '<svg class="ic"><use href="#i-sparkles"/></svg>'}
        </span>
        <strong>${esc(comp.title)}</strong>
        <small class="competition-status ${competitionStatusClass(status)}">${esc(label)}</small>
      </button>
      ${status === 'started' ? `<button class="competition-join-link" type="button" data-action="open-competition-join" data-id="${esc(comp.id)}">شارك في المسابقة</button>` : ''}
    </div>`;
}

function openCompetitionDetail(id) {
  const comp = (competitionsCache || []).find((item) => String(item.id) === String(id));
  if (!comp) return;
  const status = String(comp.status || 'upcoming');
  const range = competitionRangeLabel(comp);
  openSheet(`
    ${sheetHead(comp.title || 'مسابقة', competitionStatusLabel(status), { back: true })}
    <div class="activity-detail competition-detail">
      ${comp.image ? `<img class="competition-detail-image" src="${esc(imageThumb(comp.image, 900))}" alt="${esc(comp.title)}">` : ''}
      ${range ? `<p class="muted sm">${esc(range)}</p>` : ''}
      ${comp.description ? `<p class="activity-detail-text">${esc(comp.description)}</p>` : ''}
      ${comp.details ? `<p class="activity-detail-text">${esc(comp.details)}</p>` : ''}
      ${comp.prize ? `<div class="competition-prize"><svg class="ic"><use href="#i-sparkles"/></svg><span>الجائزة: ${esc(comp.prize)}</span></div>` : ''}
      ${isSupervisor() ? `<button class="btn btn-sm btn-ghost btn-block" type="button" data-comp-edit="${esc(comp.id)}">تعديل المسابقة</button>` : ''}
    </div>`, null, { backTo: () => openActivityDetails(CLUB_ACTIVITY_GROUPS[0].items[1], null) });
}

function openCompetitionJoinSheet(id) {
  const comp = (competitionsCache || []).find((item) => String(item.id) === String(id));
  if (!comp) return;
  openSheet(`
    ${sheetHead('المشاركة في المسابقة', comp.title || 'مسابقة قرائية', { back: true })}
    <form id="competition-join-form" novalidate>
      <div class="field"><label for="comp-join-name">الاسم</label><input class="input" id="comp-join-name" maxlength="100" value="${esc((currentMember && currentMember.name) || '')}" required></div>
      <div class="field"><label for="comp-join-age">العمر</label><input class="input" id="comp-join-age" type="number" min="1" max="120" required></div>
      <div class="field"><label for="comp-join-gender">الجنس</label><select class="input" id="comp-join-gender"><option value="ذكر">ذكر</option><option value="أنثى">أنثى</option></select></div>
      <div class="field"><label for="comp-join-phone">رقم الجوال</label><input class="input" id="comp-join-phone" type="tel" maxlength="20" placeholder="05xxxxxxxx" required></div>
      <button class="btn btn-gold btn-block" type="submit">إرسال المشاركة</button>
    </form>`, (root) => {
    root.querySelector('#competition-join-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const payload = {
        competitionId: String(comp.id),
        name: root.querySelector('#comp-join-name').value.trim(),
        age: root.querySelector('#comp-join-age').value,
        gender: root.querySelector('#comp-join-gender').value,
        phone: root.querySelector('#comp-join-phone').value.trim()
      };
      const result = await cloudRequest('joinCompetition', {
        id: payload.competitionId,
        memberId: (currentMember && currentMember.id) || guestCompetitorId(),
        memberName: payload.name,
        note: `العمر: ${payload.age} · الجنس: ${payload.gender} · الجوال: ${payload.phone}`
      });
      if (!result || result.success !== true) { toast('تعذر إرسال المشاركة', 'info'); return; }
      toast('تم إرسال مشاركتك', 'check');
      closeSheet();
    });
  }, { backTo: () => openCompetitionDetail(String(comp.id)) });
}

function openCompetitionsSheet() {
  openSheet(`
    ${sheetHead('المسابقات القرائية', 'نظام مستقل عن برامج القراءة — شارك في المسابقات الجارية', { back: true })}
    <div class="competitions"><div id="competitions-list" class="competitions-list"><p class="deleted-items-loading">جارٍ تحميل المسابقات…</p></div></div>`, null, { backTo: openMoreSheet });
  const root = document.querySelector('#sheet-root .sheet');
  if (root) renderCompetitions(root, CLUB_ACTIVITY_GROUPS[0].items[1]);
}

async function renderCompetitions(root, item) {
  const host = root.querySelector('#competitions-list');
  if (!host) return;
  host.innerHTML = '<p class="deleted-items-loading">جارٍ تحميل المسابقات…</p>';
  const competitions = await loadCompetitions();
  competitionsCache = competitions;
  if (!host.isConnected) return;
  if (!competitions.length) {
    host.innerHTML = emptyHTML('sparkles', 'لا توجد مسابقات بعد', isSupervisor() ? 'أضف أول مسابقة من الزر أعلاه.' : 'ستظهر مسابقات النادي هنا عند إطلاقها.');
  } else {
    host.innerHTML = `<div class="competition-icon-grid">${competitions.map(competitionCardHTML).join('')}</div>`;
  }
  host.querySelectorAll('[data-comp-toggle]').forEach((button) => {
    button.addEventListener('click', async () => {
      const joining = button.dataset.joined !== '1';
      const isGuest = !currentMember || currentMember.id === 'guest';
      let memberId = currentMember ? currentMember.id : '';
      let memberName = currentMember && currentMember.name ? currentMember.name : '';
      if (isGuest) {
        memberId = guestCompetitorId();
        if (joining) {
          let name = guestCompetitorName();
          if (!name) {
            name = window.prompt('أدخل اسمك للاشتراك في المسابقة:') || '';
            name = name.trim();
            if (!name) { button.disabled = false; return; }
            setGuestCompetitorName(name);
          }
          memberName = name;
        } else {
          memberName = guestCompetitorName() || 'ضيف';
        }
      }
      button.disabled = true;
      const result = await cloudRequest(joining ? 'joinCompetition' : 'leaveCompetition', {
        id: button.dataset.compToggle,
        memberId: memberId,
        memberName: memberName
      });
      if (!result || result.success !== true) {
        button.disabled = false;
        toast(cleanServerError(result, joining ? 'تعذر الاشتراك' : 'تعذر إلغاء الاشتراك'), 'info');
        return;
      }
      toast(result.message || (joining ? 'انضممت إلى المسابقة' : 'ألغيت اشتراكك'), 'check');
      renderCompetitions(root, item);
    });
  });
  host.querySelectorAll('[data-comp-share]').forEach((button) => {
    button.addEventListener('click', async () => {
      const compId = button.dataset.compShare;
      const comps = await loadCompetitions();
      const comp = comps.find((c) => String(c.id) === String(compId));
      const title = comp ? comp.title : 'مسابقة قرائية';
      const text = `${title} — مسابقة قرائية في نادي جليس\nhttps://jjalees.com/`;
      try {
        if (navigator.share) {
          await navigator.share({ title: title, text: text, url: 'https://jjalees.com/' });
        } else {
          await navigator.clipboard.writeText(text);
          toast('نُسخ رابط/نص المسابقة للمشاركة', 'share');
        }
      } catch (e) {
        try { await navigator.clipboard.writeText(text); toast('نُسخ رابط/نص المسابقة للمشاركة', 'share'); }
        catch (e2) { toast('تعذر المشاركة', 'info'); }
      }
    });
  });

  host.querySelectorAll('[data-comp-edit]').forEach((button) => {
    button.addEventListener('click', async () => {
      const comps = await loadCompetitions();
      const comp = comps.find((c) => String(c.id) === String(button.dataset.compEdit));
      if (comp) openCompetitionComposer(comp, item);
    });
  });
  host.querySelectorAll('[data-comp-delete]').forEach((button) => {
    button.addEventListener('click', () => {
      openConfirm({
        title: 'حذف المسابقة',
        text: 'ستُحذف هذه المسابقة وكل مشاركيها. هل تريد المتابعة؟',
        confirmLabel: 'حذف المسابقة',
        onConfirm: async () => {
          const requesterName = (currentMember && currentMember.name) || '';
          const result = await cloudRequest('deleteCompetition', { id: button.dataset.compDelete, requesterName: requesterName, by: requesterName });
          if (!result || result.success !== true) { toast('تعذر حذف المسابقة', 'info'); return; }
          toast('حُذفت المسابقة', 'check');
          renderCompetitions(root, item);
        }
      });
    });
  });
}

function openCompetitionComposer(comp, item) {
  if (!isSupervisor()) { toast('إضافة المسابقات للمشرفين فقط', 'info'); return; }
  const editing = Boolean(comp);
  openSheet(`
    ${sheetHead(editing ? 'تعديل المسابقة' : 'إضافة مسابقة قرائية', editing ? 'حدّث بيانات المسابقة' : 'أدخل تفاصيل المسابقة وصورتها')}
    <form id="competition-form" novalidate>
      <div class="field"><label for="comp-title">عنوان المسابقة</label><input class="input" id="comp-title" maxlength="160" required placeholder="مسابقة ٥ كتب في ١٠ أيام" value="${esc(editing ? comp.title : '')}"></div>
      <div class="field"><label for="comp-desc">نبذة مختصرة</label><textarea class="input" id="comp-desc" rows="2" maxlength="400">${esc(editing ? comp.description : '')}</textarea></div>
      <div class="field"><label for="comp-details">تفاصيل المسابقة والقواعد</label><textarea class="input" id="comp-details" rows="6" maxlength="3000" placeholder="عدد الكتب، المدة، كيفية المشاركة…">${esc(editing ? comp.details : '')}</textarea></div>
      <div class="field"><label for="comp-prize">الجائزة</label><input class="input" id="comp-prize" maxlength="300" placeholder="كتاب + هدية…" value="${esc(editing ? comp.prize : '')}"></div>
      <div class="field-row">
        <div class="field"><label for="comp-start">تاريخ البدء</label><input class="input" id="comp-start" type="date" dir="ltr" value="${esc(editing ? comp.startDate : '')}"></div>
        <div class="field"><label for="comp-end">تاريخ الانتهاء</label><input class="input" id="comp-end" type="date" dir="ltr" value="${esc(editing ? comp.endDate : '')}"></div>
      </div>
      <div class="field">
        <label for="comp-status">حالة المسابقة</label>
        <select class="input" id="comp-status">
          <option value="upcoming" ${(!comp || comp.status === 'upcoming') ? 'selected' : ''}>ستبدأ</option>
          <option value="started" ${comp && comp.status === 'started' ? 'selected' : ''}>بدأت</option>
          <option value="finished" ${comp && comp.status === 'finished' ? 'selected' : ''}>منتهية</option>
        </select>
      </div>
      <div class="field">
        <label for="comp-image">صورة المسابقة (اختياري)</label>
        <label class="meeting-upload" for="comp-image"><svg class="ic"><use href="#i-article"/></svg><span>اختر صورة الإعلان</span></label>
        <input id="comp-image" class="meeting-file-input" type="file" accept="image/*">
        <div id="comp-image-preview" class="meeting-image-preview-wrap" hidden><img alt="معاينة صورة المسابقة"></div>
      </div>
      <button class="btn btn-gold btn-block" type="submit">${editing ? 'حفظ التعديل' : 'إضافة المسابقة'}</button>
    </form>`, (root) => {
    const imageInput = root.querySelector('#comp-image');
    const previewWrap = root.querySelector('#comp-image-preview');
    const previewImg = previewWrap ? previewWrap.querySelector('img') : null;
    let imageData = editing && comp.image ? comp.image : null;
    if (imageInput) imageInput.addEventListener('change', async () => {
      const file = imageInput.files && imageInput.files[0];
      if (!file) return;
      try {
         imageData = await prepareUploadImage(file);
        if (previewImg) { previewImg.src = imageData; previewWrap.hidden = false; }
      } catch (error) { toast('تعذر تجهيز الصورة', 'info'); }
    });
    root.querySelector('#competition-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const value = root.querySelector('#comp-title').value.trim();
      if (!value) { toast('اكتب عنوان المسابقة', 'info'); return; }
      const requesterName = (currentMember && currentMember.name) || '';
      const result = await cloudRequest('saveCompetition', {
        id: editing ? comp.id : '',
        title: value,
        description: root.querySelector('#comp-desc').value.trim(),
        details: root.querySelector('#comp-details').value.trim(),
        prize: root.querySelector('#comp-prize').value.trim(),
        startDate: root.querySelector('#comp-start').value,
        endDate: root.querySelector('#comp-end').value,
        status: root.querySelector('#comp-status').value,
        image: imageData || '',
        requesterName: requesterName,
        createdBy: requesterName,
        createdAt: editing ? comp.createdAt : Date.now()
      });
      if (!result || result.success !== true) { toast(cleanServerError(result, 'تعذر حفظ المسابقة'), 'info'); return; }
      toast(result.message || 'تم حفظ المسابقة', 'check');
      closeSheet();
      const activity = CLUB_ACTIVITY_GROUPS.reduce((all, group) => all.concat(group.items), []).find((entry) => entry.id === 'offline-2');
      if (item) setTimeout(() => openActivityDetails(item, null), 120);
    });
  });
}

function openActivityEditor(item, row) {
  if (!isSupervisor()) { toast('تعديل الأنشطة متاح للمشرفين فقط', 'info'); return; }
  const title = (row && row.title) || item.title;
  const details = (row && row.details) || item.details || '';
  const listText = ((row && Array.isArray(row.items)) ? row.items : []).join('\n');
  openSheet(`
    ${sheetHead('تعديل النشاط', item.number)}
    <form id="activity-form" novalidate>
      <div class="field"><label for="activity-title">عنوان النشاط</label><input class="input" id="activity-title" maxlength="200" required value="${esc(title)}"></div>
      <div class="field"><label for="activity-details">التعريف والتفاصيل</label><textarea class="input" id="activity-details" rows="7" maxlength="5000">${esc(details)}</textarea></div>
      <div class="field"><label for="activity-list">الأنشطة التي يضمها <span class="field-hint">(كل سطر نشاط مستقل)</span></label><textarea class="input" id="activity-list" rows="6" maxlength="3000" placeholder="مثال: قراءة كتاب شهريًا&#10;مناقشة أسبوعية">${esc(listText)}</textarea></div>
      <button class="btn btn-gold btn-block" type="submit">حفظ التعديل</button>
    </form>`, (root) => {
    root.querySelector('#activity-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const value = root.querySelector('#activity-title').value.trim();
      if (!value) { toast('اكتب عنوان النشاط', 'info'); return; }
      const saved = await saveClubActivity({
        id: item.id,
        type: 'activity',
        parentId: '',
        title: value,
        details: root.querySelector('#activity-details').value,
        items: root.querySelector('#activity-list').value.split('\n')
      });
      if (!saved) return;
      toast('تم حفظ النشاط', 'check');
      openClubProgramsSheet();
    });
  });
}

function openActivityProgramComposer(item, row) {
  if (!isSupervisor()) { toast('إضافة البرامج متاحة للمشرفين فقط', 'info'); return; }
  const currentItems = (row && Array.isArray(row.items)) ? row.items.slice() : [];
  openSheet(`
    ${sheetHead('إضافة برنامج/كتاب للقراءة', item.number || '')}
    <form id="activity-program-form" novalidate>
      <div class="field"><label for="ap-title">عنوان البرنامج/الكتاب</label><input class="input" id="ap-title" maxlength="200" required placeholder="مثال: جامع السنة في ١٤ شهرًا"></div>
      <div class="field"><label for="ap-details">التفاصيل</label><textarea class="input" id="ap-details" rows="5" maxlength="2000" placeholder="خطة القراءة، المدة، الصفحات يوميًا…"></textarea></div>
      <div class="field"><label for="ap-image">صورة البرنامج (اختياري)</label><input class="input" id="ap-image" type="file" accept="image/*"></div>
      <div class="field"><label for="ap-whatsapp">رابط واتساب للانضمام (اختياري)</label><input class="input" id="ap-whatsapp" type="url" placeholder="https://chat.whatsapp.com/..."></div>
      <button class="btn btn-gold btn-block" type="submit">إضافة</button>
    </form>`, (root) => {
    root.querySelector('#activity-program-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const title = root.querySelector('#ap-title').value.trim();
      if (!title) { toast('اكتب عنوان البرنامج', 'info'); return; }
      const details = root.querySelector('#ap-details').value.trim();
      const whatsapp = root.querySelector('#ap-whatsapp').value.trim();
      const imgFile = root.querySelector('#ap-image').files && root.querySelector('#ap-image').files[0];
      let image = '';
      if (imgFile) {
        try { image = await prepareUploadImage(imgFile); } catch (e) { toast('تعذر قراءة الصورة', 'info'); return; }
      }
      const line = JSON.stringify({ title, details, image, whatsapp });
      const newItems = currentItems.concat([line]);
      const saved = await saveClubActivity({
        id: item.id,
        type: 'activity',
        parentId: '',
        title: (row && row.title) || item.title,
        details: (row && row.details) || item.details || '',
        items: newItems,
        sortOrder: (row && row.sortOrder) || Date.now()
      });
      if (!saved) { toast('تعذر إضافة البرنامج — تحقق من نشر Apps Script', 'info'); return; }
      toast('أُضيف البرنامج', 'check');
      openClubProgramsSheet();
    });
  });
}

function openGroupEditor(group) {
  if (!isSupervisor()) { toast('تعديل المجموعات متاح للمشرفين فقط', 'info'); return; }
  const editing = Boolean(group);
  openSheet(`
    ${sheetHead(editing ? 'تعديل المجموعة' : 'مجموعة جديدة', 'المجموعة وعاء يجمع عدة برامج')}
    <form id="group-form" novalidate>
      <div class="field"><label for="group-title">عنوان المجموعة</label><input class="input" id="group-title" maxlength="120" required value="${esc(editing ? group.title : '')}" placeholder="مثال: مجموعة القراءة الحرة"></div>
      <div class="field"><label for="group-details">وصف المجموعة</label><textarea class="input" id="group-details" rows="4" maxlength="1000" placeholder="نبذة مختصرة عن المجموعة وأهدافها">${esc(editing ? group.details : '')}</textarea></div>
      <button class="btn btn-gold btn-block" type="submit">${editing ? 'حفظ التعديل' : 'إضافة المجموعة'}</button>
    </form>`, (root) => {
    root.querySelector('#group-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const title = root.querySelector('#group-title').value.trim();
      if (!title) { toast('اكتب عنوان المجموعة', 'info'); return; }
      const saved = await saveClubActivity({
        id: editing ? group.id : `group-${Date.now()}`,
        type: 'group',
        title,
        details: root.querySelector('#group-details').value,
        items: editing ? group.items : [],
        sortOrder: editing ? group.sortOrder : Date.now()
      });
      if (!saved) return;
      toast(editing ? 'تم تحديث المجموعة' : 'أُضيفت المجموعة', 'check');
      openClubProgramsSheet();
    });
  });
}

function openProgramEditor(group, program) {
  if (!isSupervisor()) { toast('تعديل البرامج متاح للمشرفين فقط', 'info'); return; }
  const editing = Boolean(program);
  const percent = editing ? clamp(Number(program.percent) || 0, 0, 100) : 0;
  openSheet(`
    ${sheetHead(editing ? 'تعديل البرنامج' : 'برنامج جديد', group.title || '')}
    <form id="program-form" novalidate>
      <div class="field"><label for="program-title">عنوان البرنامج</label><input class="input" id="program-title" maxlength="200" required value="${esc(editing ? program.title : '')}" placeholder="مثال: قراءة ٥ كتب في ١٠ أيام"></div>
      <div class="field"><label for="program-details">تفاصيل البرنامج</label><textarea class="input" id="program-details" rows="6" maxlength="3000" placeholder="ماذا يشمل البرنامج؟ وما خطته؟">${esc(editing ? program.details : '')}</textarea></div>
      <div class="field">
        <label for="program-percent">نسبة الإنجاز: <strong id="program-percent-label">${toAr(percent)}٪</strong></label>
        <input id="program-percent" type="range" min="0" max="100" step="1" value="${percent}" class="range-input">
      </div>
      <button class="btn btn-gold btn-block" type="submit">${editing ? 'حفظ التعديل' : 'إضافة البرنامج'}</button>
    </form>`, (root) => {
    const range = root.querySelector('#program-percent');
    const label = root.querySelector('#program-percent-label');
    range.addEventListener('input', () => { label.textContent = toAr(Number(range.value)) + '٪'; });
    root.querySelector('#program-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const title = root.querySelector('#program-title').value.trim();
      if (!title) { toast('اكتب عنوان البرنامج', 'info'); return; }
      const saved = await saveClubActivity({
        id: editing ? program.id : `program-${Date.now()}`,
        type: 'program',
        parentId: group.id,
        title,
        details: root.querySelector('#program-details').value,
        percent: Number(range.value) || 0,
        items: editing ? program.items : [],
        sortOrder: editing ? program.sortOrder : Date.now()
      });
      if (!saved) return;
      toast(editing ? 'تم تحديث البرنامج' : 'أُضيف البرنامج', 'check');
      openClubProgramsSheet();
    });
  });
}


/* مقاس النافذة القرائية الثابت (كما في تصميم المشرف) */
const READING_WINDOW_WIDTH = 1080;
const READING_WINDOW_HEIGHT = 1115;
let readingTipsCache = [];

function readingWindowDate(value) {
  const long = formatLongDate(value);
  if (long) return long;
  const date = value instanceof Date ? value : new Date(Number(value) || 0);
  if (!Number.isFinite(date.getTime()) || date.getTime() <= 0) return '';
  return new Intl.DateTimeFormat('ar-SA', { dateStyle: 'medium' }).format(date);
}

/* ===== تنظيم الشيت: فحص + توحيد الأسماء + حذف المكرّر ===== */
async function openSheetsOrganizer() {
  if (!isSupervisor()) { toast('التنظيم متاح للمشرفين فقط', 'info'); return; }
  openSheet(`
    ${sheetHead('تنظيم الشيت', 'توحيد أسماء التبويبات وترتيبها وحذف الفارغ والمكرّر — بلا فقدان بيانات')}
    <div id="sheets-organizer" class="sheets-organizer">
      <p class="deleted-items-loading">جارٍ فحص التبويبات…</p>
    </div>`);
  const root = document.getElementById('sheet-root');
  const box = root ? root.querySelector('#sheets-organizer') : null;
  if (!box) return;

  let lastReport = [];

  const render = (sheets, report) => {
    const rows = sheets.map((sheet) => `
      <div class="sheet-row${sheet.empty ? ' is-empty' : ''}">
        <span class="sheet-row-name">${esc(sheet.name)}</span>
        <span class="sheet-row-count">${toAr(sheet.dataRows)} صف</span>
        <span class="sheet-row-cols">${toAr(sheet.cols)} عمود</span>
        ${sheet.empty ? '<span class="sheet-row-tag">فارغ</span>' : ''}
      </div>`).join('');
    box.innerHTML = `
      <div class="sheet-organizer-actions">
        <button class="btn btn-sm btn-gold" type="button" data-action="run-organize"><svg class="ic"><use href="#i-check"/></svg> تنظيم الآن</button>
        <button class="btn btn-sm btn-ghost" type="button" data-action="refresh-sheets">تحديث</button>
      </div>
      ${report && report.length ? `<div class="sheet-organizer-report">${report.map((line) => `<p>${esc(line)}</p>`).join('')}</div>` : ''}
      <div class="sheet-organizer-list">${rows}</div>`;
    const run = box.querySelector('[data-action="run-organize"]');
    if (run) run.addEventListener('click', async () => {
      setBtnBusy(run, true, 'جارٍ التنظيم…');
      const result = await cloudRequest('organizeSheets', { requesterName: (currentMember && currentMember.name) || '' });
      setBtnBusy(run, false);
      if (!result || result.success !== true) {
        toast(cleanServerError(result, 'تعذر تنظيم الشيت'), 'info');
        return;
      }
      const lines = [];
      if (Array.isArray(result.renamed) && result.renamed.length) lines.push('أُعيدت تسمية: ' + result.renamed.join('، '));
      if (Array.isArray(result.deleted) && result.deleted.length) lines.push('حُذف: ' + result.deleted.join('، '));
      if (Array.isArray(result.keptUnknown) && result.keptUnknown.length) lines.push('أُبقيت (غير معروفة): ' + result.keptUnknown.join('، '));
      if (Array.isArray(result.report) && result.report.length) lines.push(...result.report);
      lastReport = lines.length ? lines : ['لا تغييرات — الشيت منظّم بالفعل'];
      toast('تم تنظيم الشيت', 'check');
      await loadSheetsOverview();
    });
    const refresh = box.querySelector('[data-action="refresh-sheets"]');
    if (refresh) refresh.addEventListener('click', () => loadSheetsOverview());
  };

  const loadSheetsOverview = async () => {
    const result = await cloudRequest('describeSpreadsheet');
    const sheets = (result && result.success === true && Array.isArray(result.sheets)) ? result.sheets : [];
    if (box.isConnected) render(sheets, lastReport);
  };

  await loadSheetsOverview();
}

/* ===== ملخصات الكتب — قائمة مستقلة ينشر فيها الأعضاء ملخصاتهم ===== */
function openBookSummariesSheet() {
  openSheet(`
    ${sheetHead('ملخصات الكتب', 'قائمة مستقلة ينشر فيها الأعضاء ملخصاتهم للكتب التي قرؤوها', { back: true })}
    <div class="book-summaries-toolbar">
      <p>قرأت كتابًا؟ شارك ملخصك مع أعضاء النادي.</p>
      <button class="btn btn-sm btn-primary" type="button" data-action="add-book-summary"><svg class="ic"><use href="#i-plus"/></svg> نشر ملخص</button>
    </div>
    <div id="book-summaries-list" class="book-summaries-list"><div class="recorded-meetings-loading">جارٍ تحميل الملخصات…</div></div>`, (root) => {
    const list = root.querySelector('#book-summaries-list');
    if (bookSummariesCache.length) renderBookSummaries(list, bookSummariesCache);
    loadBookSummaries(list);
    const addBtn = root.querySelector('[data-action="add-book-summary"]');
    if (addBtn) addBtn.addEventListener('click', () => {
      closeSheet();
      openBookSummaryComposer();
    });
  }, { backTo: openMoreSheet });
}

let bookSummariesCache = [];
function renderBookSummaries(container, summaries) {
  if (!container) return;
  bookSummariesCache = Array.isArray(summaries) ? summaries : [];
  if (!bookSummariesCache.length) {
    container.innerHTML = emptyHTML('book', 'لا توجد ملخصات بعد', 'كن أول من يشارك ملخص كتاب قرأه مع النادي.');
    return;
  }
  container.innerHTML = bookSummariesCache.map((item) => {
    return `
      <article class="article-row book-summary-row" data-summary-id="${esc(item.id)}">
        <div class="ar-topline">
          <span class="chip chip-soft">ملخص كتاب</span>
          <span class="ar-reading-time"><svg class="ic"><use href="#i-article"/></svg>${esc(formatLongDate(item.createdAt) || '')}</span>
        </div>
        <div class="summary-title-row">
          <div class="summary-title-block">
            <h3 class="ar-title">${esc(item.bookTitle || 'كتاب')}</h3>
            ${item.bookAuthor ? `<p class="book-summary-author">${esc(item.bookAuthor)}</p>` : ''}
          </div>
          ${item.image ? `<div class="summary-cover"><img src="${esc(imageThumb(item.image, 900))}" alt="غلاف ${esc(item.bookTitle || 'كتاب')}" loading="lazy"></div>` : ''}
        </div>
        ${item.summary ? `<div class="book-summary-excerpt">${esc(item.summary)}</div>` : ''}
        ${item.pdfUrl ? `<a class="btn btn-ghost btn-sm book-summary-pdf" href="${esc(item.pdfUrl)}" target="_blank" rel="noopener noreferrer"><svg class="ic"><use href="#i-article"/></svg> قراءة الملخص PDF</a>` : ''}
        <div class="ar-bottomline">
          <div class="ar-meta"><b>${esc(item.memberName || 'عضو جليس')}</b></div>
          <div class="ar-actions">
            <button class="ar-save book-summary-share" type="button" data-action="share-book-summary" data-id="${esc(item.id)}" aria-label="مشاركة الملخص"><svg class="ic"><use href="#i-share"/></svg></button>
            ${isSupervisor() ? `<button class="ar-save book-summary-delete" type="button" data-action="delete-book-summary" data-id="${esc(item.id)}" aria-label="حذف الملخص"><svg class="ic"><use href="#i-trash"/></svg></button>` : ''}
          </div>
        </div>
      </article>`;
  }).join('');
  container.querySelectorAll('[data-action="delete-book-summary"]').forEach((button) => {
    button.addEventListener('click', async () => {
      const result = await cloudRequest('deleteBookSummary', { id: button.dataset.id, by: (currentMember && currentMember.name) || 'مشرف' });
      if (result && result.success === true) {
        toast('تم حذف الملخص', 'trash');
        bookSummariesCache = bookSummariesCache.filter((s) => String(s.id) !== String(button.dataset.id));
        [...document.querySelectorAll('#book-summaries-list')].forEach((box) => renderBookSummaries(box, bookSummariesCache));
      } else {
        toast('تعذر حذف الملخص', 'info');
      }
    });
  });
}
async function loadBookSummaries(container) {
  if (!container) return;
  try {
    const result = await cloudRequest('getBookSummaries');
    if (!result || result.success !== true || !Array.isArray(result.data)) throw new Error('failed');
    const pending = bookSummariesCache.filter((s) => s.pending);
    bookSummariesCache = [...pending, ...result.data];
    [...document.querySelectorAll('#book-summaries-list')].forEach((box) => renderBookSummaries(box, bookSummariesCache));
  } catch (error) {
    container.innerHTML = '<div class="reading-tip-empty">تعذر تحميل الملخصات</div>';
  }
}

function openBookSummaryComposer() {
  if (isGuest()) { showGate('login'); toast('سجّل دخولك لنشر ملخص', 'user'); return; }
  const bookTitles = [...new Map(
    [...BOOKS, ...((state && state.clubBooks) || [])]
      .filter((book) => book && book.title)
      .map((book) => [normalizeBookTitle(book.title), book.title])
  ).values()];
  openSheet(`
    ${sheetHead('نشر ملخص كتاب', 'شارك ملخصك للكتاب الذي قرأته مع أعضاء النادي')}
    <form id="book-summary-form" novalidate>
      <div class="field">
        <label for="summary-book-title">اسم الكتاب</label>
        <input class="input" id="summary-book-title" list="summary-books" maxlength="120" placeholder="مثال: الخيميائي" required>
        <datalist id="summary-books">${bookTitles.map((title) => `<option value="${esc(title)}"></option>`).join('')}</datalist>
      </div>
      <div class="field">
        <label for="summary-book-author">المؤلف</label>
        <input class="input" id="summary-book-author" maxlength="100" placeholder="اختياري">
      </div>
      <div class="field">
        <label for="summary-text">الملخص (اختياري)</label>
        <textarea class="input" id="summary-text" rows="10" maxlength="10000" placeholder="اكتب ملخصك للكتاب: الفكرة الأساسية وما أعجبك فيه…"></textarea>
      </div>
      <div class="field">
        <label for="summary-image">صورة الملخص / غلاف الكتاب (اختياري)</label>
        <label class="meeting-upload" for="summary-image"><svg class="ic"><use href="#i-article"/></svg><span>اختر صورة للملخص</span></label>
        <input id="summary-image" class="meeting-file-input" type="file" accept="image/*">
        <div id="summary-image-preview" class="meeting-image-preview-wrap" hidden><img alt="معاينة صورة الملخص"></div>
      </div>
      <div class="field">
        <label for="summary-pdf">ملخص PDF (اختياري)</label>
        <input class="input" id="summary-pdf" type="file" accept="application/pdf,.pdf">
        <small class="meeting-image-status" id="summary-pdf-status">اكتب ملخصًا أو أرفق ملف PDF — واحد منهما على الأقل.</small>
      </div>
      <button class="btn btn-gold btn-block" type="submit"><svg class="ic"><use href="#i-send"/></svg> نشر الملخص</button>
    </form>`, (root) => {
    let imageData = '';
    const imageInput = root.querySelector('#summary-image');
    const previewWrap = root.querySelector('#summary-image-preview');
    const previewImg = previewWrap ? previewWrap.querySelector('img') : null;
    if (imageInput) imageInput.addEventListener('change', async () => {
      const file = imageInput.files && imageInput.files[0];
      if (!file) return;
      try {
        imageData = await prepareUploadImage(file);
        if (previewImg) previewImg.src = imageData;
        if (previewWrap) previewWrap.hidden = false;
      } catch (error) {
        imageData = '';
        toast(error.message || 'تعذر قراءة الصورة', 'info');
      }
    });
    root.querySelector('#book-summary-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const bookTitle = root.querySelector('#summary-book-title').value.trim();
      const summary = root.querySelector('#summary-text').value.trim();
      if (!bookTitle) { toast('اكتب اسم الكتاب', 'info'); return; }
      const pdfFile = root.querySelector('#summary-pdf').files && root.querySelector('#summary-pdf').files[0];
      if (!summary && !pdfFile) { toast('اكتب ملخصا أو أرفق ملف PDF', 'info'); return; }
      if (pdfFile && !/pdf/i.test(pdfFile.type || '') && !/\.pdf$/i.test(pdfFile.name || '')) { toast('ارفق ملف PDF فقط', 'info'); return; }
      const submitBtn = event.target.querySelector('button[type="submit"]');
      setBtnBusy(submitBtn, true, 'جارٍ النشر…');
      const optimistic = {
        id: `local-${Date.now()}`,
        memberId: currentMember.id,
        memberName: (currentMember && currentMember.name) || 'عضو جليس',
        bookTitle,
        bookAuthor: root.querySelector('#summary-book-author').value.trim(),
        summary,
        pdfUrl: '',
        image: imageData,
        createdAt: Date.now(),
        pending: true
      };
      const previous = bookSummariesCache.slice();
      bookSummariesCache = [optimistic, ...previous];
      closeSheet();
      openBookSummariesSheet();
      toast('تمت إضافة ملخصك — جارٍ المزامنة', 'check');
      (async () => {
        try {
          const pdfUrl = pdfFile ? await uploadFileToCloud(pdfFile) : '';
          const result = await cloudRequest('saveBookSummary', {
            memberId: optimistic.memberId,
            memberName: optimistic.memberName,
            bookTitle: optimistic.bookTitle,
            bookAuthor: optimistic.bookAuthor,
            summary: optimistic.summary,
            pdfUrl,
            image: optimistic.image,
            createdAt: optimistic.createdAt
          });
          if (!result || result.success !== true) throw new Error(cleanServerError(result, 'تعذر نشر الملخص'));
          optimistic.id = result.id || optimistic.id;
          optimistic.pdfUrl = pdfUrl;
          delete optimistic.pending;
        } catch (error) {
          bookSummariesCache = previous;
          [...document.querySelectorAll('#book-summaries-list')].forEach((box) => renderBookSummaries(box, bookSummariesCache));
          toast(error.message || 'تعذر نشر الملخص — أُلغي الإضافة', 'info');
        } finally {
          setBtnBusy(submitBtn, false);
          [...document.querySelectorAll('#book-summaries-list')].forEach((box) => renderBookSummaries(box, bookSummariesCache));
        }
      })();
    });
  });
}

/* ===== التقرير الأسبوعي ===== */
/* ===== منتقي الصور: ترتيب الصور — الأولى هي التي تظهر أولاً ===== */
function bindGalleryPicker(gallery, images, onChange) {
  if (!gallery) return;
  gallery.innerHTML = images.map((item, index) => `
    <span class="gallery-thumb${index === 0 ? ' is-first' : ''}" data-gallery-index="${index}" title="اضغط على الصورة لتجعلها الأولى">
      <img src="${esc(item)}" alt="صورة ${toAr(index + 1)}">
      ${index === 0 ? '<span class="gallery-first">الأولى</span>' : ''}
      <button type="button" data-gallery-remove="${index}" aria-label="إزالة الصورة">×</button>
    </span>`).join('');
  gallery.querySelectorAll('[data-gallery-remove]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      images.splice(Number(button.dataset.galleryRemove), 1);
      onChange();
    });
  });
  gallery.querySelectorAll('[data-gallery-index]').forEach((thumb) => {
    thumb.addEventListener('click', () => {
      const index = Number(thumb.dataset.galleryIndex);
      if (index <= 0) return;
      const moved = images.splice(index, 1)[0];
      images.unshift(moved);
      onChange();
    });
  });
}

/* ===== التقارير الأسبوعية: صور بملء شاشة الجوال ===== */
async function openWeeklyReportSheet() {
  weeklyReportsMode = 'recent';
  openSheet(`
    ${sheetHead('التقارير الأسبوعية', 'تقارير النادي الأسبوعية — أحدث ٣ تقارير أولًا', { back: true })}
    <div class="weekly-extra-lists">
      ${canUseReadingLog() ? `<button class="weekly-hero-card weekly-log-card" type="button" data-action="open-reading-log">
        <span class="weekly-hero-icon"><svg class="ic"><use href="#i-book"/></svg></span>
        <span class="weekly-hero-body">
          <span class="weekly-hero-kicker">سجل قراءتك</span>
          <strong>سجّل ما قرأت هذا الأسبوع</strong>
          <small>صفحاتك، كتابك، فكرتك… اضغط للإضافة</small>
        </span>
        <span class="weekly-hero-arrow"><svg class="ic"><use href="#i-chevron-left"/></svg></span>
      </button>` : ''}
      <button class="weekly-hero-card weekly-rank-card" type="button" data-action="open-week-leaderboard">
        <span class="weekly-hero-icon"><svg class="ic"><use href="#i-users"/></svg></span>
        <span class="weekly-hero-body">
          <span class="weekly-hero-kicker">قائمة الاسبوع</span>
          <strong>تقرير قراءة أعضاء نادي جليس الاسبوعي</strong>

        </span>
        <span class="weekly-hero-arrow"><svg class="ic"><use href="#i-chevron-left"/></svg></span>
      </button>
    </div>
    <div id="weekly-report" class="weekly-report"><div class="recorded-meetings-loading">جارٍ تحميل التقارير…</div></div>`, null, { backTo: openMoreSheet });
  await loadWeeklyReports();
  renderWeeklyExtraLists();
}

let weeklyReportsCache = [];
let weeklyReportsMode = 'recent';
let competitionsCache = [];

async function loadWeeklyReports() {
  const result = await cloudRequest('getWeeklyReports');
  weeklyReportsCache = (result && result.success === true && Array.isArray(result.data)) ? result.data : [];
  renderWeeklyReports();
}

function openReadingLogSheet() {
  if (!canUseReadingLog()) {
    if (String((state && state.profile && state.profile.memberType) || '') === 'friend') toast('سجل القراءة مخصص للأعضاء فقط', 'info');
    return;
  }
  const entries = weekEntries();
  openSheet(`
    ${sheetHead('سجل قراءتك', 'سجّل ما قرأت هذا الأسبوع', { back: true })}
    <div class="sheet-head-actions" style="margin-bottom:8px">
      <button class="btn btn-sm btn-ghost" type="button" data-action="share-sheet" data-sheet="reading-log">مشاركة رابط الاستبيان</button>
    </div>
    <form id="reading-log-form" novalidate>
      <div class="field">
        <label for="log-pages">عدد الصفحات المقروءة</label>
        <input class="input" id="log-pages" type="number" min="1" placeholder="عدد الصفحات" required>
      </div>
      <div class="field">
        <label for="log-book">عنوان الكتاب (اختياري)</label>
        <input class="input" id="log-book" placeholder="عنوان الكتاب">
      </div>
      <div class="field">
        <label for="log-author">اسم المؤلف (اختياري)</label>
        <input class="input" id="log-author" placeholder="اسم المؤلف">
      </div>
      <div class="field">
        <label for="log-idea">فكرة الكتاب (اختياري)</label>
        <textarea class="input" id="log-idea" rows="3" placeholder="نبذة عن الكتاب أو الفكرة"></textarea>
      </div>
      <div class="field">
        <label for="log-image">صورة الغلاف (اختياري)</label>
        <input class="input" id="log-image" type="file" accept="image/*">
      </div>
      <p class="muted sm" style="margin-top:8px;line-height:1.9">نرجو منك تكرما نقل ماكتبته إلى مجموعة النادي، لتثرينا معرفيا وتحفزنا على القراءة.</p>
      <button class="btn btn-gold btn-block" type="submit"><svg class="ic"><use href="#i-check"/></svg> حفظ في سجل قراءتك</button>
    </form>
    <div class="reading-log-list" id="reading-log-list"></div>`, (root) => {
    const list = root.querySelector('#reading-log-list');
    const renderLog = () => {
      const week = weekEntries();
      if (!list) return;
      if (!week.length) { list.innerHTML = '<p class="muted sm">لا توجد قراءات هذا الأسبوع.</p>'; return; }
      list.innerHTML = week.map((e) => `<div class="reading-log-item"><b>${esc(e.bookTitle || 'كتاب')}</b><small>${toAr(e.pages || 0)} صفحة</small></div>`).join('');
    };
    renderLog();
    root.querySelector('#reading-log-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const pages = Number(root.querySelector('#log-pages').value);
      if (!Number.isFinite(pages) || pages < 1) { toast('أدخل عدد صفحات صحيح', 'info'); return; }
      const title = root.querySelector('#log-book').value.trim();
      const author = root.querySelector('#log-author').value.trim();
      const idea = root.querySelector('#log-idea').value.trim();
      const file = root.querySelector('#log-image').files && root.querySelector('#log-image').files[0];
      let imageData = '';
      if (file) {
        try { imageData = await prepareUploadImage(file); } catch (e) { toast(e.message || 'تعذر قراءة الصورة', 'info'); return; }
      }
      const now = new Date();
      state.entries.push({
        id: `e-${Date.now()}`,
        bookId: null,
        bookTitle: title || 'قراءة',
        author,
        idea,
        image: imageData,
        pages,
        date: toISO(now),
        note: idea,
        ts: now.getTime()
      });
      saveState();
      await cloudRequest('saveEntry', {
        id: state.entries[state.entries.length - 1].id,
        memberId: currentMember && currentMember.id,
        memberName: (currentMember && currentMember.name) || 'عضو جليس',
        bookId: '',
        bookTitle: title || 'قراءة',
        pages,
        date: toISO(now),
        createdAt: now.getTime(),
        author,
        idea,
        image: imageData
      });
      try { localStorage.removeItem(ENTRIES_CACHE_KEY); } catch (e) {}
      toast('تم حفظ قراءتك', 'check');
      root.querySelector('#reading-log-form').reset();
      renderLog();
      renderWeeklyExtraLists();
    });
  }, { backTo: openWeeklyReportSheet });
}

const WEEK_ANCHOR_KEY = 'jalees-week-anchor-v1';

async function weekAnchor() {
  try {
    const result = await cloudRequest('getWeekState');
    if (result && result.success === true && result.state && result.state.date) {
      return { date: result.state.date, number: Number(result.state.number) || 205 };
    }
  } catch (e) {}
  try {
    const raw = localStorage.getItem(WEEK_ANCHOR_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.date) return { date: parsed.date, number: Number(parsed.number) || 205 };
    }
  } catch (e) {}
  return { date: toISO(startOfWeek()), number: 205 };
}

async function clubWeekNumber() {
  const anchor = await weekAnchor();
  return anchor.number || 205;
}

function openSharedSheet(name) {
  const key = String(name || '').trim();
  if (key === 'weekly' || key === 'report') {
    openWeeklyReportSheet();
    setTimeout(() => openWeekLeaderboardSheet(), 500);
    return true;
  }
  if (key === 'leaderboard' || key === 'week') {
    openWeekLeaderboardSheet();
    return true;
  }
  if (key === 'reading-log' || key === 'log') {
    if (canUseReadingLog()) openReadingLogSheet();
    return true;
  }
  if (key === 'selections') {
    openClubSelectionsSheet('quotes');
    return true;
  }
  if (key === 'summaries') {
    openBookSummariesSheet();
    return true;
  }
  if (key === 'activities') {
    openClubProgramsSheet();
    return true;
  }
  if (key === 'meeting') {
    openMeetingSheet();
    return true;
  }
  return false;
}

async function openWeekLeaderboardSheet() {
  const anchor = weekAnchor();
  const weekNum = (anchor && anchor.number) || 205;
  openSheet(`
    ${sheetHead('قائمة الاسبوع', `ترتيب الأكثر قراءة هذا الأسبوع · ٠ عضو`, { back: true })}
    <div class="weekly-board">
      <div class="weekly-board-head">
        <span class="weekly-board-kicker">لوحة المتصدرين</span>
        <button class="weekly-participants" type="button" data-action="week-participants"><svg class="ic"><use href="#i-users"/></svg> المشاركون</button>
        <button class="weekly-share" type="button" data-action="share-sheet" data-sheet="week">مشاركة الرابط</button>
        ${isSupervisor() ? `<button class="weekly-new-week" type="button" data-action="start-new-week">بدء أسبوع جديد</button>` : ''}
        ${isSupervisor() ? `<button class="weekly-new-week" type="button" data-action="reset-week-data" style="inset-inline-end:14px;inset-block-start:82px;background:rgba(227,100,100,.16);border-color:rgba(227,100,100,.5);color:#F3A6A6">صفر البيانات</button>` : ''}
        ${isSupervisor() ? `<button class="weekly-new-week weekly-prev-week" type="button" data-action="previous-week">الرجوع للاسبوع الماضي</button>` : ''}
        <div class="weekly-week-number"><strong>${weekNum}</strong><span>الأسبوع القرائي</span></div>
        <h3>تقرير قراءة أعضاء نادي جليس الاسبوعي</h3>
        <p>يُحدَّث من البيانات التي ينقلها المشرف عند بدء أسبوع جديد</p>
      </div>
      <div class="weekly-loading"><p class="deleted-items-loading">جارٍ تحميل الترتيب…</p></div>
    </div>`, null, { backTo: openWeeklyReportSheet });
  (async () => {
    const anchor = await weekAnchor();
    const weekNum = anchor.number || 205;
    // نافذة منزلقة: الأسبوع المفتوح أولًا، ثم الثلاثة قبله بالترتيب
    const openWeekStart = toISO(startOfWeek(fromISO(anchor.date)));
    const weekStarts = [0, -1, -2, -3].map((o) => toISO(startOfWeek(addDays(fromISO(openWeekStart), o * 7))));
    const weekNumbers = [weekNum, weekNum - 1, weekNum - 2, weekNum - 3];
    const members = (approvedMembersCache || []).filter((m) => m && m.name && String(m.role || '').toLowerCase() !== 'friend' && String(m.memberType || '').toLowerCase() !== 'friend');
    // اللوحة تقرأ فقط مما نقله المشرف عبر «بدء أسبوع جديد» — لا قراءات مباشرة من الأعضاء
    const archiveRows = await loadWeekArchive();
    const archivedByMember = new Map();
    archiveRows.forEach((r) => {
      const idx = weekStarts.indexOf(String(r.weekStart || ''));
      if (idx < 0) return;
      const key = normalizeName(r.memberName || '');
      if (!archivedByMember.has(key)) archivedByMember.set(key, [0, 0, 0, 0]);
      archivedByMember.get(key)[idx] += Number(r.pages || 0);
    });
    const rows = members.map((m) => {
      const weeks = archivedByMember.get(normalizeName(m.name)) || [0, 0, 0, 0];
      const total = weeks.reduce((sum, pages) => sum + pages, 0);
      return { name: m.name, total, weeks, average: (total / 4).toFixed(1) };
    }).sort((a, b) => b.total - a.total || String(a.name).localeCompare(String(b.name), 'ar'));
    const podiumOrder = rows.length >= 2 ? [rows[1], rows[0], rows[2]].filter(Boolean) : rows;
    const placeOf = (m) => rows.indexOf(m) + 1;
    const root = document.querySelector('#sheet-root');
    const board = root && root.querySelector('.weekly-board');
    if (board) {
      const loading = board.querySelector('.weekly-loading');
      if (loading) loading.remove();
      const sub = root.querySelector('.sheet-head p');
      if (sub) sub.textContent = `تقرير قراءة أعضاء نادي جليس الاسبوعي · الأسبوع ${weekNum} · ${rows.length} عضو`;
      const badge = root.querySelector('.weekly-board-head .weekly-week-number strong');
      if (badge) badge.textContent = await clubWeekNumber();
      board.insertAdjacentHTML('beforeend', `
        <div class="weekly-podium">
          ${podiumOrder.map((m) => {
            const place = placeOf(m);
            return `<div class="weekly-podium-item place-${place}">
              <span class="weekly-podium-avatar">${esc((m.name || 'ج').trim().charAt(0))}</span>
              <b>${esc(m.name)}</b>
              <span class="weekly-podium-pages"><strong>${m.total}</strong> صفحة</span>
            </div>`;
          }).join('')}
        </div>
        <div class="weekly-rank-title">الترتيب الكامل — تقرير قراءة الأعضاء</div>
        <div class="weekly-table">
          <div class="weekly-table-head">
            <span>م</span><span>الاسم</span>${[0, 1, 2, 3].map((i) => `<span title="بداية الأسبوع ${weekStarts[i]}">الأسبوع ${toAr(weekNumbers[i])}</span>`).join('')}<span>المجموع</span><span title="المجموع ÷ ٤">المعدل</span>
          </div>
          ${rows.map((m, i) => `
            <div class="weekly-table-row${i < 3 ? ' top' : ''}">
              <span class="weekly-rank-num">${i + 1}</span>
              <span class="weekly-table-name"><i>${esc((m.name || 'ج').trim().charAt(0))}</i><b>${esc(m.name)}</b></span>
              <span class="weekly-table-cell">${m.weeks[0]}</span>
              <span class="weekly-table-cell">${m.weeks[1]}</span>
              <span class="weekly-table-cell">${m.weeks[2]}</span>
              <span class="weekly-table-cell">${m.weeks[3]}</span>
              <span class="weekly-table-cell strong">${m.total}</span>
              <span class="weekly-table-cell">${m.average}</span>
            </div>`).join('') || '<p class="muted sm">لا توجد بيانات</p>'}
        </div>
        <div class="weekly-print-wrap">
          <button class="btn btn-ghost btn-block weekly-print-btn" type="button" data-action="print-weekly-report">طباعة التقرير</button>
        </div>`);
    }
  })();
}

function weeklyEntryCardHTML(entry, source = 'entries', weekNo = '') {
  const image = entry.image
    ? `<div class="weekly-entry-media"><img src="${esc(entry.image)}" alt="صورة كتاب"></div>`
    : '';
  return `<div class="weekly-entry-card">
    ${image}
    <div class="weekly-entry-body">
      <div class="weekly-entry-top"><b>${esc(entry.memberName || 'عضو جليس')}</b><span><strong>${Number(entry.pages) || 0}</strong> صفحة</span></div>
      <strong class="weekly-entry-book">${esc(entry.bookTitle || 'كتاب')}</strong>
      ${entry.author ? `<small class="weekly-entry-author">المؤلف: ${esc(entry.author)}</small>` : ''}
      ${entry.idea ? `<p class="weekly-entry-idea">${esc(entry.idea)}</p>` : ''}
    </div>
    ${isSupervisor() ? `<button class="weekly-entry-delete" type="button" data-action="delete-weekly-entry" data-id="${esc(entry.id)}" data-source="${source}" data-week="${weekNo}" aria-label="حذف القراءة"><svg class="ic"><use href="#i-trash"/></svg></button>` : ''}
  </div>`;
}

function openWeekParticipantsSheet() {
  openSheet(`
    ${sheetHead('مشاركو هذا الأسبوع', 'جاهزون لترحيل بياناتهم إلى الأسبوع الجديد', { back: true })}
    <div class="weekly-entry-list"><p class="deleted-items-loading">جارٍ التحميل…</p></div>
    <div class="weekly-week-archives"><span class="muted sm">جارٍ تحميل الأرشيف…</span></div>`, null, { backTo: openWeekLeaderboardSheet });
  const render = async () => {
    const anchor = await weekAnchor();
    const ws = toISO(startOfWeek(fromISO(anchor.date)));
    const we = toISO(addDays(fromISO(anchor.date), 6));
    const entries = (await collectAllMemberEntries()).filter((e) => e.date >= ws && e.date <= we);
    const root = document.querySelector('#sheet-root');
    const listBox = root && root.querySelector('.weekly-entry-list');
    if (listBox) {
      listBox.innerHTML = entries.length
        ? entries.map((e) => weeklyEntryCardHTML(e, 'entries')).join('')
        : '<p class="muted sm">لا يوجد مشاركون بعد هذا الأسبوع.</p>';
      const sub = root.querySelector('.sheet-head p');
      if (sub) sub.textContent = `جاهزون لترحيل بياناتهم إلى الأسبوع الجديد · ${toAr(entries.length)} تسجيل`;
    }
    const archiveBox = root && root.querySelector('.weekly-week-archives');
    if (archiveBox) {
      const rows = await loadWeekArchive();
      const weeks = [...new Set(rows.map((r) => Number(r.weekNo) || 0))].filter(Boolean).sort((a, b) => b - a);
      archiveBox.innerHTML = weeks.length
        ? `<div class="weekly-archive-title"><svg class="ic"><use href="#i-library"/></svg> أرشيف بيانات الأعضاء</div>` + weeks.map((week) => `<button class="weekly-archive-chip" type="button" data-action="open-week-archive" data-week="${week}">بيانات الأسبوع ${toAr(week)}</button>`).join('')
        : '<span class="muted sm">لا توجد أسابيع مؤرشفة بعد</span>';
    }
  };
  render();
}

function openWeekArchiveSheet(weekNo) {
  const week = Number(weekNo) || 0;
  openSheet(`
    ${sheetHead(`بيانات الأسبوع ${toAr(week)}`, 'قراءات الأعضاء المؤرشفة', { back: true })}
    <div class="weekly-entry-list"><p class="deleted-items-loading">جارٍ التحميل…</p></div>`, null, { backTo: openWeekParticipantsSheet });
  (async () => {
    const rows = (await loadWeekArchive()).filter((r) => Number(r.weekNo) === week);
    const root = document.querySelector('#sheet-root');
    const box = root && root.querySelector('.weekly-entry-list');
    if (!box) return;
    box.innerHTML = rows.length ? rows.map((r) => weeklyEntryCardHTML(r, 'archive', week)).join('') : '<p class="muted sm">لا توجد بيانات مؤرشفة لهذا الأسبوع.</p>';
    const sub = root.querySelector('.sheet-head p');
    if (sub) sub.textContent = `${toAr(rows.length)} قراءة مؤرشفة`;
  })();
}

function buildWeeklyPrintReport() {
  const board = document.querySelector('.weekly-board');
  if (!board) return '';
  const weekNo = toAr(Number((board.querySelector('.weekly-week-number strong') || {}).textContent) || 205);
  const hijriDate = new Intl.DateTimeFormat('ar-u-ca-islamic-umalqura-nu-arab', {
    weekday: 'long', day: 'numeric', month: 'numeric', year: 'numeric'
  }).format(new Date());
  const podium = [...board.querySelectorAll('.weekly-podium-item')].map((card) => {
    const place = Number((card.className.match(/place-(\d+)/) || [])[1]) || 0;
    return {
      place,
      avatar: (card.querySelector('.weekly-podium-avatar') || {}).textContent || 'ج',
      name: (card.querySelector('b') || {}).textContent || '',
      pages: (card.querySelector('.weekly-podium-pages strong') || {}).textContent || '0'
    };
  });
  const head = [...(board.querySelectorAll('.weekly-table-head span') || [])].map((s) => s.textContent.trim());
  const rows = [...board.querySelectorAll('.weekly-table-row')].map((row) => {
    const cells = [...row.children].map((c) => c.textContent.trim());
    const nameCell = row.querySelector('.weekly-table-name b');
    return {
      rank: cells[0] || '',
      name: nameCell ? nameCell.textContent.trim() : (cells[1] || ''),
      values: cells.slice(2, 8),
      top: row.classList.contains('top')
    };
  });
  const th = head.map((label) => `<th>${esc(label)}</th>`).join('');
  const tr = rows.map((row, i) => `
    <tr class="${i < 3 ? 'is-top' : ''}">
      <td class="print-rank"><span>${esc(row.rank)}</span></td>
      <td class="print-name"><span class="print-avatar">${esc((row.name || 'ج').trim().charAt(0))}</span><span>${esc(row.name)}</span></td>
      ${row.values.map((v, j) => `<td class="${j === 4 ? 'print-total' : (j === 5 ? 'print-average' : '')}">${esc(v)}</td>`).join('')}
    </tr>`).join('');
  return `
    <div class="print-report">
      <header class="print-brand">
        <img class="print-logo" src="logo-dark.png" alt="شعار جليس">
        <div class="print-brand-copy">
          <strong>نادي جليس القرائي</strong>
          <span>مساحة ثقافية تجمع محبي القراءة</span>
        </div>
        <div class="print-brand-week">الأسبوع ${weekNo}</div>
      </header>
      <div class="print-gold-rule"></div>
      <div class="print-kicker"><span class="print-dash"></span><span>قائمة الاسبوع</span></div>
      <div class="print-hero">
        <div class="print-hero-eyebrow">التقرير الأسبوعي</div>
        <h1>تقرير قراءة أعضاء نادي جليس</h1>
        <div class="print-week-chip">الاسبوع القرائي ${weekNo}</div>
        <div class="print-date">${esc(hijriDate)}</div>
      </div>
      <div class="print-lead">لوحة المتصدرين <span>${toAr(podium.length)} أعضاء</span></div>
      <div class="print-podium">
        ${podium.map((p) => `<div class="print-podium-card place-${p.place}${p.place === 1 ? ' is-first' : ''}">
          <span class="print-place">${toAr(p.place)}</span>
          <span class="print-podium-avatar">${esc(p.avatar)}</span>
          <b>${esc(p.name)}</b>
          <span class="print-pages"><strong>${esc(p.pages)}</strong> صفحة</span>
        </div>`).join('')}
      </div>
      <div class="print-section-head">
        <h2>الترتيب الكامل</h2>
        <span>تقرير قراءة الأعضاء · ${toAr(rows.length)} عضوًا</span>
      </div>
      <table class="print-table">
        <thead><tr>${th}</tr></thead>
        <tbody>${tr}</tbody>
      </table>
      <footer class="print-foot">
        <span>نادي جليس القرائي</span>
        <span>مخطط توضيحي - ${toAr(rows.length)} عضوًا</span>
      </footer>
    </div>`;
}

const ENTRIES_CACHE_KEY = 'jalees-entries-cache-v1';
const ENTRIES_CACHE_TTL = 60000;

function readEntriesCache() {
  try {
    const raw = localStorage.getItem(ENTRIES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.data) && Date.now() - Number(parsed.ts || 0) < ENTRIES_CACHE_TTL) return parsed.data;
  } catch (e) {}
  return null;
}

function writeEntriesCache(data) {
  try { localStorage.setItem(ENTRIES_CACHE_KEY, JSON.stringify({ ts: Date.now(), data })); } catch (e) {}
}

const WEEK_ARCHIVE_CACHE_KEY = 'jalees-week-archive-cache-v1';
const WEEK_ARCHIVE_CACHE_TTL = 60000;

function readWeekArchiveCache() {
  try {
    const raw = localStorage.getItem(WEEK_ARCHIVE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.data) && Date.now() - Number(parsed.ts || 0) < WEEK_ARCHIVE_CACHE_TTL) return parsed.data;
  } catch (e) {}
  return null;
}

function writeWeekArchiveCache(data) {
  try { localStorage.setItem(WEEK_ARCHIVE_CACHE_KEY, JSON.stringify({ ts: Date.now(), data })); } catch (e) {}
}

function clearWeekArchiveCache() {
  try { localStorage.removeItem(WEEK_ARCHIVE_CACHE_KEY); } catch (e) {}
}

async function loadWeekArchive() {
  const cached = readWeekArchiveCache();
  if (cached) return cached;
  let rows = [];
  try {
    const result = await cloudRequest('getWeekArchive');
    if (result && result.success === true && Array.isArray(result.data)) rows = result.data;
  } catch (e) {}
  writeWeekArchiveCache(rows);
  return rows;
}

async function collectAllMemberEntries() {
  const cached = readEntriesCache();
  if (cached && cached.length) return cached;
  let out = [];
  try {
    const result = await cloudRequest('getAllEntries');
    if (result && result.success === true && Array.isArray(result.data)) {
      out = result.data.filter((e) => String(e.memberType || '').toLowerCase() !== 'friend').map((e) => ({
        id: e.id, bookId: e.bookId, bookTitle: e.bookTitle, pages: e.pages, date: e.date, ts: e.ts,
        memberId: e.memberId, memberName: e.memberName || 'عضو جليس', role: '',
        author: e.author || '', idea: e.idea || '', image: e.image || ''
      }));
    }
  } catch (e) {}
  if (out.length) { writeEntriesCache(out); return out; }
  try {
    Object.keys(localStorage).forEach((key) => {
      if (!key.startsWith(MEMBER_KEY_PREFIX)) return;
      let parsed = null;
      try { parsed = JSON.parse(localStorage.getItem(key)); } catch (e) { parsed = null; }
      if (!parsed || !Array.isArray(parsed.entries)) return;
      const memberId = parsed.memberId || key.slice(MEMBER_KEY_PREFIX.length);
      const memberName = (parsed.profile && parsed.profile.name) ? parsed.profile.name : (parsed.memberName || memberId);
      const role = (parsed.profile && parsed.profile.role) ? String(parsed.profile.role).toLowerCase() : '';
      const memberType = (parsed.profile && parsed.profile.memberType) ? String(parsed.profile.memberType).toLowerCase() : '';
      if (role === 'friend' || memberType === 'friend') return;
      parsed.entries.forEach((entry) => {
        if (!entry) return;
        out.push({ ...entry, memberId, memberName, role });
      });
    });
  } catch (e) {}
  if (out.length) writeEntriesCache(out);
  return out;
}

async function renderWeeklyExtraLists() {
  const logBox = document.getElementById('weekly-reading-log');
  const weekBox = document.getElementById('weekly-week-list');
  if (logBox) {
    const week = weekEntries();
    if (!week.length) {
      logBox.innerHTML = '<span class="reading-list-book"><b>لا توجد قراءات هذا الأسبوع</b></span>';
    } else {
      logBox.innerHTML = week.map((e) => `<span class="reading-list-book"><b>${esc(e.bookTitle || 'كتاب')}</b><small>${toAr(e.pages || 0)} صفحة</small></span>`).join('');
    }
  }
  if (weekBox) {
    const start = toISO(startOfWeek());
    const end = toISO(addDays(startOfWeek(), 6));
    const all = (await collectAllMemberEntries()).filter((e) => e.date >= start && e.date <= end);
    const byMember = new Map();
    all.forEach((e) => {
      const key = e.memberId || e.memberName;
      if (!byMember.has(key)) byMember.set(key, { name: e.memberName, pages: 0 });
      byMember.get(key).pages += Number(e.pages || 0);
    });
    const ranked = [...byMember.values()].sort((a, b) => b.pages - a.pages);
    if (!ranked.length) {
      weekBox.innerHTML = '<span class="reading-list-book"><b>لا توجد قراءات هذا الأسبوع</b></span>';
    } else {
      weekBox.innerHTML = ranked.map((m, i) => `<span class="reading-list-book"><b>${toAr(i + 1)}. ${esc(m.name)}</b><small>${toAr(m.pages)} صفحة</small></span>`).join('');
    }
  }
}

function weeklyReportLabel(report) {
  return `الأسبوع ${toAr(report.weekNo)}`;
}

function weeklyRangeLabel(report) {
  const from = report.weekStart ? formatLongDate(fromISO(report.weekStart)) : '';
  const to = report.weekEnd ? formatLongDate(fromISO(report.weekEnd)) : '';
  return from && to ? `من ${from} إلى ${to}` : (from || '');
}

function weeklyReportImages(report) {
  const list = Array.isArray(report.images) ? report.images.filter(Boolean) : [];
  /* بعض المداخل حُفظت نفس الصورة مرتين — نعرض كل صورة مرة واحدة فقط */
  const unique = [];
  const seen = new Set();
  list.forEach((src) => {
    const key = String(src);
    if (key && !seen.has(key)) { seen.add(key); unique.push(src); }
  });
  return unique.length ? unique : (report.image ? [report.image] : []);
}

function weeklyReportCardHTML(report) {
  const label = weeklyReportLabel(report);
  const images = weeklyReportImages(report);
  return `
    <article class="weekly-report-card">
      <button class="weekly-report-open" type="button" data-action="open-weekly-report" data-id="${esc(report.id)}" aria-label="عرض ${esc(label)}">
        <span class="weekly-report-media">
          ${images.length
            ? `<img src="${esc(imageThumb(images[0], 520))}" alt="${esc(label)}" loading="lazy" decoding="async">`
            : '<span class="weekly-report-placeholder"></span>'}
          <span class="weekly-report-week">${toAr(report.weekNo)}</span>
        </span>
        <span class="weekly-report-caption">
          <strong>${esc(report.title || label)}</strong>
          <small>${esc(weeklyRangeLabel(report) || label)}</small>
        </span>
      </button>
      ${isSupervisor() ? `<button class="weekly-report-delete" type="button" data-action="delete-weekly-report" data-id="${esc(report.id)}" aria-label="حذف ${esc(label)}"><svg class="ic"><use href="#i-trash"/></svg></button>` : ''}
    </article>`;
}

function renderWeeklyReports() {
  const box = document.getElementById('weekly-report');
  if (!box) return;
  const reports = weeklyReportsCache.slice().sort((a, b) => (Number(b.weekNo) || 0) - (Number(a.weekNo) || 0));
  const toolbar = `
    <div class="weekly-report-toolbar">
      <div class="weekly-report-toolbar-text">
        <span class="eyebrow">تقارير النادي — الماضية</span>
        <strong>${toAr(reports.length)} تقرير أسبوعي</strong>
      </div>
      <div class="weekly-report-tools">
        ${isSupervisor() ? `<button class="btn btn-sm btn-gold" type="button" data-action="add-weekly-report"><svg class="ic"><use href="#i-plus"/></svg> إضافة</button>` : ''}
      </div>
    </div>`;
  if (!reports.length) {
    box.innerHTML = toolbar + emptyHTML('calendar', 'لا توجد تقارير بعد', isSupervisor() ? 'أضف أول تقرير أسبوعي بالزر أعلاه.' : 'ستظهر هنا التقارير الأسبوعية للنادي.');
    return;
  }
  if (weeklyReportsMode === 'archive') {
    box.innerHTML = toolbar
      + `<div class="weekly-report-grid">${reports.map((report) => weeklyReportCardHTML(report)).join('')}</div>`
      + `<button class="btn btn-ghost btn-block weekly-report-back" type="button" data-action="weekly-archive">رجوع لآخر ٣ تقارير</button>`;
    return;
  }
  const latest = reports.slice(0, 3);
  box.innerHTML = toolbar
    + `<div class="weekly-report-latest">${latest.map((report) => weeklyReportCardHTML(report)).join('')}</div>`
    + (reports.length > 3
      ? `<button class="btn btn-ghost btn-block weekly-report-archive-btn" type="button" data-action="weekly-archive">انظر إلى التقارير السابقة (${toAr(reports.length - 3)})</button>`
      : '');
}

function openWeeklyReportViewer(id) {
  const report = weeklyReportsCache.find((item) => String(item.id) === String(id));
  if (!report) { toast('تعذر فتح التقرير', 'info'); return; }
  const images = weeklyReportImages(report);
  const range = weeklyRangeLabel(report);
  openSheet(`
    <div class="sheet-head reading-window-viewer-head">
      <div>
        <h2>${esc(weeklyReportLabel(report))}</h2>
        ${range ? `<p>${esc(range)}</p>` : ''}
      </div>
      <div class="sheet-head-actions">
        <button class="sheet-back" type="button" data-sheet-back aria-label="رجوع"><svg class="ic"><use href="#i-back"/></svg></button>
        <button class="sheet-close" type="button" data-close-sheet aria-label="إغلاق">
          <svg class="ic"><use href="#i-close"/></svg>
        </button>
      </div>
    </div>
    <div class="archive-photos-viewer">
      ${images.map((src, index) => `<img src="${esc(src)}" alt="${esc(weeklyReportLabel(report))} — ${toAr(index + 1)}" loading="lazy" decoding="async">`).join('')}
    </div>`, null, { fullscreen: true, backTo: openWeeklyReportSheet });
}

function openWeeklyReportComposer() {
  if (!isSupervisor()) { toast('إضافة التقارير للمشرفين فقط', 'info'); return; }
  const nextNo = weeklyReportsCache.reduce((max, report) => Math.max(max, Number(report.weekNo) || 0), 0) + 1;
  openSheet(`
    ${sheetHead('إضافة تقرير أسبوعي', 'رقم الأسبوع وصور التقرير (صور بمقاس شاشة الجوال)')}
    <form id="weekly-report-form" novalidate>
      <div class="field">
        <label for="weekly-no">رقم الأسبوع</label>
        <input class="input" id="weekly-no" type="number" min="1" max="9999" value="${nextNo}" required>
      </div>
      <div class="field">
        <label>صور التقرير</label>
        <label class="meeting-upload" for="weekly-image"><svg class="ic"><use href="#i-article"/></svg><span>اختر صور التقرير</span><small>يمكنك اختيار عدة صور (حتى ١٢ صورة) — تظهر كما هي</small></label>
        <input id="weekly-image" class="meeting-file-input" type="file" accept="image/*" multiple>
        <div id="weekly-gallery" class="archive-gallery-picker"></div>
        <small id="weekly-status" class="meeting-image-status"></small>
      </div>
      <button class="btn btn-gold btn-block" type="submit"><svg class="ic"><use href="#i-send"/></svg> حفظ التقرير</button>
    </form>`, (root) => {
    let galleryImages = [];
    const fileInput = root.querySelector('#weekly-image');
    const gallery = root.querySelector('#weekly-gallery');
    const status = root.querySelector('#weekly-status');

    const renderGallery = () => {
      bindGalleryPicker(gallery, galleryImages, renderGallery);
    };

    fileInput.addEventListener('change', async () => {
      const files = [...(fileInput.files || [])].slice(0, 12);
      if (!files.length) return;
      status.textContent = 'جارٍ تجهيز الصور…';
      for (const file of files) {
        try {
          galleryImages.push(await compressMeetingImage(file));
        } catch (error) {
          /* تجاهل الصورة الفاشلة */
        }
      }
      renderGallery();
      status.textContent = galleryImages.length
        ? `${toAr(galleryImages.length)} صورة جاهزة — اضغط على الصورة لتجعلها الأولى`
        : 'تعذر تجهيز الصور';
    });

    root.querySelector('#weekly-report-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const weekNo = Number(root.querySelector('#weekly-no').value) || 0;
      if (!weekNo) { toast('أدخل رقم الأسبوع', 'info'); return; }
      if (!galleryImages.length) { toast('أضف صورة واحدة على الأقل', 'info'); return; }
      const result = await cloudRequest('saveWeeklyReport', {
        weekNo,
        weekStart: '',
        weekEnd: '',
        image: galleryImages[0],
        images: galleryImages.slice(),
        createdAt: Date.now(),
        by: (currentMember && currentMember.name) || 'مشرف'
      });
      if (!result || result.success !== true) {
        toast(cleanServerError(result, 'تعذر حفظ التقرير'), 'info');
        return;
      }
      /* تحقّق: هل حُفظت كل الصور؟ (تحتاج الخادم r27+) */
      let stored = 0;
      try {
        const check = await cloudRequest('getWeeklyReports');
        const saved = (check && check.data && Array.isArray(check.data)) ? check.data.find((item) => String(item.id) === String(result.id)) : null;
        if (saved) stored = weeklyReportImages(saved).length;
      } catch (error) { stored = 0; }
      closeSheet();
      setTimeout(() => openWeeklyReportSheet(), 340);
      if (stored && stored < galleryImages.length) {
        toast('حُفظت صورة واحدة فقط — انشر الخادم المحدّث (r27) لحفظ كل صور التقرير', 'info');
      } else {
        toast('تم حفظ التقرير', 'check');
      }
    });
  });
}

const SELECTIONS_TABS = [
  { key: 'quotes', label: 'اقتباسات' },
  { key: 'windows', label: 'نوافذ قرائية' },
  { key: 'lists', label: 'قوائم قرائية مختارة' }
];
let readingListsCache = [];
let selectionQuotesCache = [];
const selectionFolderCache = {
  quotes: { items: [], page: 0, total: 0, hasMore: true, loading: false },
  windows: { items: [], page: 0, total: 0, hasMore: true, loading: false }
};

function selectionImageFileId(url) {
  const s = String(url || '');
  const m = s.match(/\/d\/([\w-]{20,})/) || s.match(/[?&]id=([\w-]{20,})/);
  return m ? m[1] : '';
}

function invalidateSelectionImages(key) {
  if (!selectionFolderCache[key]) return;
  selectionFolderCache[key] = { items: [], page: 0, total: 0, hasMore: true, loading: false };
}

async function fetchSelectionImages(key, page) {
  const result = await cloudRequest('getSelectionImages', { key, page });
  if (!result || result.success !== true) return { items: [], hasMore: false, total: 0 };
  return {
    items: Array.isArray(result.data) ? result.data : [],
    hasMore: Boolean(result.hasMore),
    total: Number(result.total) || 0
  };
}

async function ensureSelectionImages(key, { reset = false } = {}) {
  const bucket = selectionFolderCache[key];
  if (bucket.loading) return bucket;
  if (reset) { bucket.items = []; bucket.page = 0; bucket.hasMore = true; }
  if (!bucket.hasMore && bucket.page > 0) return bucket;
  bucket.loading = true;
  const nextPage = bucket.page + 1;
  const res = await fetchSelectionImages(key, nextPage);
  bucket.loading = false;
  if (reset) bucket.items = res.items;
  else bucket.items = bucket.items.concat(res.items);
  bucket.page = nextPage;
  bucket.total = res.total || bucket.items.length;
  bucket.hasMore = res.hasMore;
  return bucket;
}

/* اقتباسات اختارها المشرف (مختارات النادي) */
async function refreshSelectionQuotes() {
  const result = await cloudRequest('getSelectionQuotes');
  selectionQuotesCache = (result && result.success === true && Array.isArray(result.data)) ? result.data : [];
  renderQuotes();
  return selectionQuotesCache;
}

function openReadingWindowSheet() {
  openClubSelectionsSheet('windows');
}

function openClubSelectionsSheet(activeTab = 'quotes') {
  openSheet(`
    ${sheetHead('مختارات النادي', 'اقتباسات مختارة ونوافذ قرائية وقوائم قراءة يختارها المشرف', { back: true })}
    <div class="selections">
      <div class="chips-row selections-tabs" id="selections-tabs" role="tablist">
        ${SELECTIONS_TABS.map((tab) => `<button class="chip-filter${tab.key === activeTab ? ' active' : ''}" type="button" data-selection-tab="${tab.key}" role="tab" aria-selected="${tab.key === activeTab}">${esc(tab.label)}</button>`).join('')}
      </div>
      <div class="selections-panel" id="selections-panel"><p class="deleted-items-loading">جارٍ التحميل…</p></div>
    </div>`, (root) => {
    const panel = root.querySelector('#selections-panel');
    const render = (tab) => {
      root.querySelectorAll('[data-selection-tab]').forEach((button) => {
        const active = button.dataset.selectionTab === tab;
        button.classList.toggle('active', active);
        button.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      if (tab === 'windows') renderSelectionsWindows(panel);
      else if (tab === 'lists') renderSelectionsLists(panel);
      else {
        panel.innerHTML = '<p class="deleted-items-loading">جارٍ تحميل الاقتباسات المختارة…</p>';
        refreshSelectionQuotes().then(() => renderSelectionsQuotes(panel));
      }
    };
    root.querySelectorAll('[data-selection-tab]').forEach((button) => {
      button.addEventListener('click', () => render(button.dataset.selectionTab));
    });
    render(activeTab);
  }, { backTo: openMoreSheet });
}

function selectionQuoteCardHTML(item) {
  const hasImage = Boolean(item.image);
  return `
    <article class="selection-quote-card${hasImage ? ' has-image' : ''}">
      ${isSupervisor() ? `<label class="selection-select"><input type="checkbox" data-selection-id="${esc(item.id)}"><span>تحديد</span></label>` : ''}
      ${hasImage
        ? `<img class="selection-quote-image" src="${esc(imageThumb(item.image, 520))}" alt="اقتباس مختار${item.book ? ` من ${esc(item.book)}` : ''}" loading="lazy" decoding="async">`
        : `<blockquote class="selection-quote-text"><p>«${esc(item.text || '')}»</p><footer>${esc(item.book || '')}${item.bookAuthor ? ` — ${esc(item.bookAuthor)}` : ''}${item.authorName ? ` · ${esc(item.authorName)}` : ''}</footer></blockquote>`}
      ${isSupervisor() ? `<button class="selection-quote-delete" type="button" data-action="delete-selection-quote" data-id="${esc(item.id)}">حذف</button>` : ''}
    </article>`;
}

function selectionFolderCardHTML(item, key) {
  return `
    <article class="selection-quote-card has-image selection-folder-card">
      <button class="selection-folder-open" type="button" data-action="open-selection-image" data-src="${esc(item.full)}" aria-label="عرض الصورة">
        <img class="selection-quote-image" src="${esc(item.thumb)}" alt="" loading="lazy" decoding="async">
      </button>
      ${isSupervisor() ? `<button class="selection-quote-delete" type="button" data-action="delete-selection-image" data-id="${esc(item.id)}" data-key="${esc(key)}">حذف</button>` : ''}
    </article>`;
}

function openSelectionImageViewer(src, section = '') {
  if (!src) return;
  const activeSection = section || document.querySelector('#selections-tabs .chip-filter.active')?.dataset.selectionTab || 'quotes';
  openSheet(`
    <div class="sheet-head">
      <div><h2>صورة</h2></div>
      <div class="sheet-head-actions">
        <button class="sheet-back" type="button" data-sheet-back aria-label="رجوع"><svg class="ic"><use href="#i-back"/></svg></button>
        <button class="sheet-close" type="button" data-close-sheet aria-label="إغلاق"><svg class="ic"><use href="#i-close"/></svg></button>
      </div>
    </div>
    <div class="selection-image-viewer">
      <img src="${esc(src)}" alt="" loading="eager" decoding="async">
    </div>`, (root) => {}, {
      fullscreen: true,
      backTo: () => {
        if (activeSection === 'windows') openReadingWindowSheet();
        else openClubSelectionsSheet(activeSection === 'lists' ? 'lists' : 'quotes');
      }
    });
}

async function downloadImagesBulk(urls) {
  const list = (urls || []).filter(Boolean);
  if (!list.length) { toast('لا توجد صور للتنزيل', 'info'); return; }
  toast('جاري تنزيل ' + toAr(list.length) + ' صورة…', 'check');
  for (let i = 0; i < list.length; i++) {
    const src = list[i];
    const name = 'jalees-image-' + (i + 1) + '.jpg';
    try {
      const res = await fetch(src, { mode: 'cors' });
      if (!res.ok) throw new Error('fail');
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 2000);
    } catch (e) {
      const a = document.createElement('a');
      a.href = src;
      a.download = name;
      a.target = '_blank';
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
}

function renderSelectionsQuotes(panel) {
  panel.innerHTML = `
    <div class="selections-head-row">
      <div><span class="eyebrow">اقتباسات مختارة</span><p>صور الاقتباسات التي يختارها المشرفون</p></div>
      ${isSupervisor() ? `<div class="selections-head-actions">
        <button class="btn btn-sm btn-ghost" type="button" data-action="download-selection-images" data-key="quotes">تنزيل صور</button>
        <button class="btn btn-sm btn-ghost" type="button" data-action="delete-selected-items" data-key="quotes">حذف المحدد</button>
      </div>` : ''}
    </div>
    <div class="selections-quotes" id="selections-quotes-list"></div>`;
  const list = panel.querySelector('#selections-quotes-list');

  const draw = () => {
    const sheetItems = selectionQuotesCache || [];
    list.innerHTML = sheetItems.map((item) => selectionQuoteCardHTML(item)).join('')
      || emptyHTML('quote', 'لا توجد اقتباسات مختارة', 'يضيف المشرف هنا صور الاقتباسات المختارة.');
  };

  refreshSelectionQuotes().then(() => draw());
}

/* قبول صورة بالإسقاط أو الاختيار وتحويلها لنص يرفع إلى Drive */
function bindImageDropzone(zone, input, onFile) {
  if (zone) {
    ['dragenter', 'dragover'].forEach((type) => zone.addEventListener(type, (event) => {
      event.preventDefault();
      event.stopPropagation();
      zone.classList.add('is-over');
    }));
    ['dragleave', 'drop'].forEach((type) => zone.addEventListener(type, (event) => {
      event.preventDefault();
      event.stopPropagation();
      zone.classList.remove('is-over');
    }));
    zone.addEventListener('drop', (event) => {
      const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
      if (file) onFile(file);
    });
  }
  if (input) input.addEventListener('change', () => {
    const file = input.files && input.files[0];
    if (file) onFile(file);
  });
}

async function prepareUploadImage(file) {
  if (!file || !file.type || !file.type.startsWith('image/')) throw new Error('اختر ملف صورة صالحًا');
  if (['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && file.size <= 20 * 1024 * 1024) {
    return readFileAsDataUrl(file);
  }
  return compressMeetingImage(file);
}

function openSelectionQuoteComposer() {
  if (!isSupervisor()) { toast('إضافة الاقتباسات المختارة للمشرفين فقط', 'info'); return; }
  const options = (state.quotes || []).slice(0, 300).map((quote) =>
    `<option value="${esc(quote.id)}">${esc(String(quote.text || '').slice(0, 70))}</option>`).join('');
  openSheet(`
    ${sheetHead('إضافة اقتباس مختار', 'أسقط صورة الاقتباس — تظهر في مختارات النادي كما هي')}
    <form id="selection-quote-form" novalidate>
      <div class="quote-dropzone" id="selection-dropzone">
        <svg class="ic"><use href="#i-article"/></svg>
        <strong>أسقط صورة الاقتباس هنا</strong>
        <span>تُعرض كاملة كما صممتها، وتصلح للنشر في مواقع التواصل</span>
        <button type="button" class="btn btn-sm btn-ghost" id="selection-pick">أو اختر صورة</button>
        <input type="file" id="selection-image" accept="image/*" hidden>
        <small id="selection-status" class="meeting-image-status"></small>
      </div>
      <div class="field" id="selection-preview-wrap" hidden><img id="selection-preview" class="selection-preview" alt="معاينة الاقتباس"></div>
      <div class="field">
        <label for="selection-quote">ربطها باقتباس من القائمة (اختياري)</label>
        <select class="input" id="selection-quote"><option value="">— بدون ربط —</option>${options}</select>
      </div>
      <button class="btn btn-gold btn-block" type="submit"><svg class="ic"><use href="#i-send"/></svg> نشر في مختارات النادي</button>
    </form>`, (root) => {
    let imageData = '';
    const status = root.querySelector('#selection-status');
    const previewWrap = root.querySelector('#selection-preview-wrap');
    const preview = root.querySelector('#selection-preview');
    const handleFile = async (file) => {
      status.textContent = 'جارٍ تجهيز الصورة…';
      try {
        imageData = await prepareUploadImage(file);
        preview.src = imageData;
        previewWrap.hidden = false;
        status.textContent = 'الصورة جاهزة — اضغط النشر.';
      } catch (error) {
        imageData = '';
        previewWrap.hidden = true;
        status.textContent = error.message || 'تعذر قراءة الصورة';
      }
    };
    bindImageDropzone(root.querySelector('#selection-dropzone'), root.querySelector('#selection-image'), handleFile);
    const pick = root.querySelector('#selection-pick');
    const input = root.querySelector('#selection-image');
    if (pick && input) pick.addEventListener('click', () => input.click());

    root.querySelector('#selection-quote-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!imageData) { toast('أضف صورة الاقتباس أولًا', 'info'); return; }
      const selectId = root.querySelector('#selection-quote').value;
      const linked = selectId ? (state.quotes || []).find((quote) => String(quote.id) === String(selectId)) : null;
      const result = await cloudRequest('saveSelectionQuote', {
        id: `sel-${Date.now()}`,
        quoteId: linked ? linked.id : '',
        text: linked ? linked.text : '',
        book: linked ? (linked.book || '') : '',
        bookAuthor: linked ? (linked.bookAuthor || '') : '',
        authorName: linked ? authorNameOf(linked) : '',
        image: imageData,
        createdAt: Date.now(),
        by: (currentMember && currentMember.name) || 'مشرف'
      });
      if (!result || result.success !== true) { toast(cleanServerError(result, 'تعذر نشر الاقتباس المختار'), 'info'); return; }
      toast('نُشر الاقتباس في مختارات النادي', 'check');
      invalidateSelectionImages('quotes');
      closeSheet();
      setTimeout(() => openClubSelectionsSheet('quotes'), 340);
    });
  });
}

async function renderSelectionsWindows(panel) {
  panel.innerHTML = `
    <div class="selections-head-row">
      <div><span class="eyebrow">نوافذ قرائية</span><p>صور ونصائح يضيفها المشرف</p></div>
      ${isSupervisor() ? `<div class="selections-head-actions">
        <button class="btn btn-sm btn-ghost" type="button" data-action="download-selection-images" data-key="windows">تنزيل صور</button>
        <button class="btn btn-sm btn-ghost" type="button" data-action="delete-selected-items" data-key="windows">حذف المحدد</button>
      </div>` : ''}
    </div>
    <div class="reading-windows-gallery" id="selections-windows"><p class="deleted-items-loading">جارٍ تحميل النوافذ القرائية…</p></div>`;
  const box = panel.querySelector('#selections-windows');
  await loadReadingTips(box);

  const addBtn = panel.querySelector('[data-action="add-reading-tip"]');
  if (addBtn) addBtn.addEventListener('click', () => {
    closeSheet();
    openReadingTipComposer();
  });
}

async function renderSelectionsLists(panel) {
  panel.innerHTML = `
    <div class="selections-head-row">
      <div><span class="eyebrow">قوائم قرائية مختارة</span><p>قوائم يختارها المشرف من مكتبة النادي</p></div>
      ${isSupervisor() ? `<div class="selections-head-actions">
        <button class="btn btn-sm btn-ghost" type="button" data-action="download-selection-images" data-key="lists">تنزيل صور</button>
        <button class="btn btn-sm btn-ghost" type="button" data-action="delete-selected-items" data-key="lists">حذف المحدد</button>
      </div>` : ''}
    </div>
    <div id="selections-lists"><p class="deleted-items-loading">جارٍ تحميل القوائم…</p></div>`;
  const box = panel.querySelector('#selections-lists');
  const result = await cloudRequest('getReadingLists');
  const lists = (result && result.success === true && Array.isArray(result.data)) ? result.data : [];
  readingListsCache = lists;
  if (!lists.length) {
    box.innerHTML = '<div class="reading-tip-empty">لا توجد قوائم قرائية بعد.</div>';
  } else {
    box.innerHTML = lists.map((list) => `
      <article class="reading-list-card">
        ${isSupervisor() ? `<label class="selection-select"><input type="checkbox" data-selection-id="${esc(list.id)}"><span>تحديد</span></label>` : ''}
        ${list.cover ? `<img class="reading-list-cover" src="${esc(imageThumb(list.cover, 900))}" alt="${esc(list.title || 'قائمة قرائية')}" loading="lazy" decoding="async">` : ''}
        <div class="reading-list-head">
          <div>
            <h4>${esc(list.title || 'قائمة قرائية')}</h4>
            ${list.description ? `<p>${esc(list.description)}</p>` : ''}
          </div>
          ${isSupervisor() ? `<button class="reading-window-card-delete" type="button" data-action="delete-reading-list" data-id="${esc(list.id)}" aria-label="حذف القائمة">حذف</button>` : ''}
        </div>
        <div class="reading-list-books">
          ${(list.books || []).map((book) => `<span class="reading-list-book"><b>${esc(book.title || '')}</b>${book.author ? `<small>${esc(book.author)}</small>` : ''}</span>`).join('')}
        </div>
        <div class="reading-list-meta">
          <span>${toAr((list.books || []).length)} كتاب</span>
          ${list.createdBy ? `<span>${esc(list.createdBy)}</span>` : ''}
          ${list.createdAt ? `<span>${esc(readingWindowDate(list.createdAt))}</span>` : ''}
        </div>
      </article>`).join('');
    box.querySelectorAll('[data-action="delete-reading-list"]').forEach((button) => {
      button.addEventListener('click', async (event) => {
        event.stopPropagation();
        const result = await cloudRequest('deleteReadingList', { id: button.dataset.id, by: (currentMember && currentMember.name) || 'مشرف' });
        if (result && result.success === true) {
          toast('تم حذف القائمة القرائية', 'trash');
          renderSelectionsLists(panel);
        } else {
          toast('تعذر حذف القائمة', 'info');
        }
      });
    });
  }
  const addBtn = panel.querySelector('[data-action="add-reading-list"]');
  if (addBtn) addBtn.addEventListener('click', () => {
    closeSheet();
    openReadingListComposer();
  });
}

function openReadingListComposer() {
  if (!isSupervisor()) { toast('إضافة القوائم القرائية للمشرفين فقط', 'info'); return; }
  const books = [...new Map(
    [...BOOKS, ...((state && state.clubBooks) || [])]
      .filter((book) => book && book.title)
      .map((book) => [String(book.id), book])
  ).values()];
  openSheet(`
    ${sheetHead('قائمة قرائية مختارة', 'اختر عناوين الكتب التي تريد ضمّها للقائمة')}
    <form id="reading-list-form" novalidate>
      <div class="field">
        <label for="reading-list-title">عنوان القائمة</label>
        <input class="input" id="reading-list-title" maxlength="80" placeholder="مثال: البداية في القراءة" required>
      </div>
      <div class="field">
        <label for="reading-list-description">نبذة قصيرة</label>
        <textarea class="input" id="reading-list-description" rows="4" maxlength="3000" placeholder="لماذا اخترت هذه الكتب؟"></textarea>
      </div>
      <div class="field">
        <label>الكتب في القائمة (<span id="reading-list-count">٠</span>)</label>
        <div class="reading-list-picker">
          ${books.map((book) => `
            <label class="reading-list-option">
              <input type="checkbox" value="${esc(String(book.id))}" data-title="${esc(book.title)}" data-author="${esc(book.author || '')}">
              <span><b>${esc(book.title)}</b>${book.author ? `<small>${esc(book.author)}</small>` : ''}</span>
            </label>`).join('')}
        </div>
      </div>
      <button class="btn btn-gold btn-block" type="submit"><svg class="ic"><use href="#i-plus"/></svg> حفظ القائمة</button>
    </form>`, (root) => {
    const countLabel = root.querySelector('#reading-list-count');
    const updateCount = () => {
      const count = root.querySelectorAll('.reading-list-option input:checked').length;
      if (countLabel) countLabel.textContent = toAr(count);
    };
    root.querySelectorAll('.reading-list-option input').forEach((input) => {
      input.addEventListener('change', updateCount);
    });
    updateCount();
    root.querySelector('#reading-list-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const title = root.querySelector('#reading-list-title').value.trim();
      if (!title) { toast('اكتب عنوان القائمة', 'info'); return; }
      const selected = [...root.querySelectorAll('.reading-list-option input:checked')].map((input) => ({
        id: input.value,
        title: input.dataset.title || '',
        author: input.dataset.author || ''
      }));
      if (!selected.length) { toast('اختر كتابًا واحدًا على الأقل', 'info'); return; }
      const result = await cloudRequest('saveReadingList', {
        title,
        description: root.querySelector('#reading-list-description').value.trim(),
        books: selected,
        createdAt: Date.now(),
        createdBy: (currentMember && currentMember.name) || 'مشرف'
      });
      if (!result || result.success !== true) { toast(cleanServerError(result, 'تعذر حفظ القائمة'), 'info'); return; }
      toast('تم حفظ القائمة القرائية', 'check');
      closeSheet();
      setTimeout(() => openClubSelectionsSheet('lists'), 340);
    });
  });
}

async function deleteReadingWindow(tipId, onDone) {
  const result = await cloudRequest('deleteReadingTip', { id: tipId, by: (currentMember && currentMember.name) || 'مشرف' });
  if (result && result.success) {
    toast('تم حذف النافذة القرائية', 'trash');
    if (typeof onDone === 'function') onDone();
    return true;
  }
  toast('تعذر حذف النافذة', 'info');
  return false;
}

function openReadingWindowViewer(id) {
  const tip = readingTipsCache.find((item) => item.id === id);
  if (!tip) { toast('تعذر فتح النافذة', 'info'); return; }
  openSheet(`
    <div class="sheet-head reading-window-viewer-head">
      <div>
        <h2>${esc(tip.title || 'نافذة قرائية')}</h2>
        <p>${esc(readingWindowDate(tip.createdAt) || 'نافذة قرائية')}</p>
      </div>
      <div class="sheet-head-actions">
        <button class="sheet-back" type="button" data-sheet-back aria-label="رجوع"><svg class="ic"><use href="#i-back"/></svg></button>
        <button class="sheet-close" type="button" data-close-sheet aria-label="إغلاق">
          <svg class="ic"><use href="#i-close"/></svg>
        </button>
      </div>
    </div>
    <div class="reading-window-viewer">
      ${tip.image ? `<img class="reading-window-viewer-image" src="${esc(tip.image)}" alt="${esc(tip.title || 'نافذة قرائية')}">` : ''}
      ${tip.body ? `<p class="reading-window-viewer-text">${esc(tip.body)}</p>` : ''}
      ${isSupervisor() ? `<button class="btn btn-ghost btn-block reading-window-viewer-delete" type="button" data-action="delete-reading-window" data-id="${esc(tip.id)}">حذف النافذة</button>` : ''}
    </div>`, (root) => {
    const del = root.querySelector('[data-action="delete-reading-window"]');
    if (del) del.addEventListener('click', async () => {
      const ok = await deleteReadingWindow(del.dataset.id);
      if (ok) { closeSheet(); setTimeout(() => openReadingWindowSheet(), 340); }
    });
  }, { fullscreen: true, backTo: openReadingWindowSheet });
}

async function loadReadingTips(container) {
  if (!container) return;
  try {
    const result = await cloudRequest('getReadingTips');
    const tips = (result && result.success && Array.isArray(result.data)) ? result.data : [];
    readingTipsCache = tips;
    const counter = document.getElementById('reading-window-count');
    if (counter) counter.textContent = toAr(tips.length);
    if (!tips.length) {
      container.innerHTML = '<div class="reading-tip-empty">لا توجد نوافذ قرائية بعد. يمكن للمشرف إضافة أول نافذة.</div>';
      return;
    }
    container.innerHTML = tips.map((tip) => `
      <article class="reading-window-card${tip.image ? '' : ' is-text'}">
        ${isSupervisor() ? `<label class="selection-select"><input type="checkbox" data-selection-id="${esc(tip.id)}"><span>تحديد</span></label>` : ''}
        <button class="reading-window-card-open" type="button" data-action="open-reading-window" data-id="${esc(tip.id)}" aria-label="عرض ${esc(tip.title || 'نافذة قرائية')}">
          <span class="reading-window-card-media">
            ${tip.image
              ? `<img class="reading-window-card-image" src="${esc(imageThumb(tip.image, 520))}" alt="${esc(tip.title || 'نافذة قرائية')}" loading="lazy" decoding="async">`
              : '<span class="reading-window-card-quote" aria-hidden="true">“</span>'}
            <span class="reading-window-card-tag">${tip.image ? 'نافذة مصوّرة' : 'نصيحة نصية'}</span>
          </span>
          <span class="reading-window-card-body">
            <strong>${esc(tip.title || 'نصيحة قرائية')}</strong>
            ${tip.body ? `<span class="reading-window-card-text">${esc(tip.body)}</span>` : ''}
          </span>
        </button>
        ${isSupervisor() ? `<button class="reading-window-card-delete" type="button" data-action="delete-reading-tip" data-id="${esc(tip.id)}" aria-label="حذف النافذة">حذف</button>` : ''}
      </article>`).join('');
    container.querySelectorAll('[data-action="delete-reading-tip"]').forEach((btn) => {
      btn.addEventListener('click', async (event) => {
        event.stopPropagation();
        await deleteReadingWindow(btn.dataset.id, () => loadReadingTips(container));
      });
    });
  } catch (error) {
    container.innerHTML = '<div class="reading-tip-empty">تعذر تحميل النوافذ القرائية</div>';
  }
}

function openMemberStatsSheet() {
  const map = new Map();
  const ensure = (name) => {
    const key = normalizeName(name);
    if (!key || !name) return null;
    if (!map.has(key)) map.set(key, { name, quotes: 0, articles: 0, color: '#C59B63', photo: '' });
    const entry = map.get(key);
    if (!entry.photo) entry.photo = photoByName(name) || '';
    return entry;
  };
  /* الأعضاء الحقيقيون فقط (المعتمدون في قاعدة البيانات) */
  const approved = (approvedMembersCache || []).filter((m) => m && String(m.name || '').trim());
  const approvedNames = new Set(approved.map((m) => normalizeName(m.name)));
  approved.forEach((m) => {
    const e = ensure(m.name);
    if (e) e.photo = m.photo || e.photo;
  });
  /* المساهمون من الاقتباسات والمقالات — إن كانون ضمن الأعضاء المعتمدين */
  (state && state.quotes ? state.quotes : []).forEach((q) => {
    const n = authorNameOf(q);
    if (!approvedNames.has(normalizeName(n))) return;
    const e = ensure(n);
    if (e) e.quotes += 1;
  });
  (state && state.articles ? state.articles : []).forEach((a) => {
    const n = authorNameOf(a);
    if (!approvedNames.has(normalizeName(n))) return;
    const e = ensure(n);
    if (e) e.articles += 1;
  });
  const list = [...map.values()].map((e) => ({ ...e, total: e.quotes + e.articles }));
  const sorted = list.sort((a, b) => b.total - a.total || b.quotes - a.quotes);
  const html = sorted.length ? sorted.map((e) => {
    const known = MEMBERS.find((m) => normalizeName(m.name) === normalizeName(e.name));
    const color = known ? known.color : '#C59B63';
    const isMe = currentMember && normalizeName(currentMember.name) === normalizeName(e.name);
    return `
      <div class="member-stat-row">
        <button class="member-profile-trigger" type="button" data-action="open-member-profile" data-name="${esc(e.name)}">${avatarHTML(e.name, color, 'member-avatar', e.photo)}</button>
        <div class="member-stat-main">
          <button class="member-name-trigger" type="button" data-action="open-member-profile" data-name="${esc(e.name)}">${esc(e.name)}${isMe ? ' · أنت' : ''}</button>
          <small>اقتباسات: ${toAr(e.quotes)} · مقالات: ${toAr(e.articles)}</small>
        </div>
        <span class="member-stat-total"><strong>${toAr(e.total)}</strong><span>مساهمة</span></span>
      </div>`;
  }).join('') : emptyHTML('chart', 'لا إحصائيات بعد', 'ستظهر مساهمات الأعضاء هنا.');

  openSheet(`
    ${sheetHead('إحصائيات الأعضاء', 'عدد مساهمات الأعضاء من اقتباسات ومقالات — يظهر للجميع')}
    <div class="member-stats-list">${html}</div>`);
}

function openReadingTipComposer() {
  if (!isSupervisor()) { toast('إضافة النصائح للمشرفين فقط', 'info'); return; }
  openSheet(`
    ${sheetHead('إضافة نافذة قرائية', `نص أو صورة — أحدهما يكفي · مقاس الصورة ${toAr(READING_WINDOW_WIDTH)}×${toAr(READING_WINDOW_HEIGHT)} بكسل`)}
    <form id="reading-tip-form" novalidate>
      <div class="field">
        <label for="tip-title">العنوان (اختياري)</label>
        <input class="input" id="tip-title" maxlength="80" placeholder="مثال: ٢٠ دقيقة يوميًا">
      </div>
      <div class="field">
        <label for="tip-body">النص</label>
        <textarea class="input" id="tip-body" rows="8" maxlength="8000" placeholder="اكتب نصيحة قرائية أو فائدة… (اتركه فارغًا إن أضفت صورة فقط)"></textarea>
      </div>
      <div class="field">
        <label for="tip-image-input">أو أضف صورة فقط (اختياري)</label>
        <label class="meeting-upload" for="tip-image-input">
          <svg class="ic"><use href="#i-article"/></svg><span>اختر صورة</span><small>مقاسها ${toAr(READING_WINDOW_WIDTH)}×${toAr(READING_WINDOW_HEIGHT)} بكسل — اسحب الإطار لاختيار الجزء</small>
        </label>
        <input id="tip-image-input" class="meeting-file-input" type="file" accept="image/*">
        <div id="tip-image-preview-wrap" class="meeting-image-preview-wrap crop-preview-wrap" hidden><img id="tip-image-preview" alt="معاينة"><button type="button" class="meeting-image-remove" id="tip-image-remove" aria-label="إزالة">×</button></div>
        <small id="tip-image-status" class="meeting-image-status"></small>
      </div>
      <button class="btn btn-gold btn-block" type="submit"><svg class="ic"><use href="#i-plus"/></svg> نشر النصيحة</button>
    </form>`, (root) => {
    let imageData = '';
    let cropState = { width: READING_WINDOW_WIDTH, height: READING_WINDOW_HEIGHT, locked: true };
    const fileInput = root.querySelector('#tip-image-input');
    const previewWrap = root.querySelector('#tip-image-preview-wrap');
    const preview = root.querySelector('#tip-image-preview');
    const status = root.querySelector('#tip-image-status');
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) { toast('اختر ملف صورة صالحًا', 'info'); fileInput.value = ''; return; }
       status.textContent = 'جارٍ تجهيز الصورة…';
       try {
         imageData = await prepareUploadImage(file);
         preview.src = imageData;
        previewWrap.hidden = false;
         if (!previewWrap.dataset.cropInit) {
          previewWrap.dataset.cropInit = '1';
          cropState = createCropControls(previewWrap, preview, { fixedWidth: READING_WINDOW_WIDTH, fixedHeight: READING_WINDOW_HEIGHT });
        }
        status.textContent = `الصورة جاهزة — اسحب الإطار لتحديد الجزء الذي سيظهر (المقاس ثابت ${toAr(READING_WINDOW_WIDTH)}×${toAr(READING_WINDOW_HEIGHT)})`;
      } catch (error) {
        imageData = '';
        fileInput.value = '';
        previewWrap.hidden = true;
        status.textContent = error.message;
      }
    });
    root.querySelector('#tip-image-remove').addEventListener('click', () => {
      imageData = '';
      fileInput.value = '';
      preview.removeAttribute('src');
      previewWrap.hidden = true;
      status.textContent = '';
    });
    root.querySelector('#reading-tip-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const title = root.querySelector('#tip-title').value.trim();
      const body = root.querySelector('#tip-body').value.trim();
      const hasImage = Boolean(imageData);
      if (!hasImage && (!title || !body)) {
        toast('أضف نصًا (عنوان ونص) أو صورة — أحدهما يكفي', 'info');
        return;
      }
      const finalImage = hasImage ? await cropImageDataUrl(imageData, cropState) : '';
      const result = await cloudRequest('saveReadingTip', {
        title, body, image: finalImage,
        createdAt: Date.now(),
        createdBy: (currentMember && currentMember.name) || 'مشرف'
      });
      if (!result || result.success !== true) { toast(cleanServerError(result, 'تعذر حفظ النصيحة'), 'info'); return; }
      toast('تم نشر النصيحة في النافذة القرائية', 'check');
      invalidateSelectionImages('windows');
      closeSheet();
      openReadingWindowSheet();
    });
  });
}

function openMoreSheet() {
  openSheet(`
    ${sheetHead('المزيد', 'خدمات وبرامج النادي', { back: true })}
    <div class="more-list">
      <button class="more-item" type="button" data-action="meeting-archive">
        <span class="more-icon"><svg class="ic"><use href="#i-calendar"/></svg></span>
        <div class="more-body"><strong>أرشيف النادي</strong><p>لقاءات جليس السابقة: مناقشات كتب، زيارات، واستضافات</p></div>
        <svg class="ic chev"><use href="#i-chevron-left"/></svg>
      </button>
      <button class="more-item" type="button" data-action="view-members">
        <span class="more-icon"><svg class="ic"><use href="#i-users"/></svg></span>
        <div class="more-body"><strong>أعضاء جليس</strong><p id="more-members-count">الأعضاء المسجلون رسميًا</p></div>
        <svg class="ic chev"><use href="#i-chevron-left"/></svg>
      </button>
      <button class="more-item" type="button" data-action="reading-window">
        <span class="more-icon"><svg class="ic"><use href="#i-book"/></svg></span>
        <div class="more-body"><strong>مختارات النادي</strong><p>اقتباسات النادي المختارة ، نوافذ قرائية ، قوائم قرائية مختارة</p></div>
        <svg class="ic chev"><use href="#i-chevron-left"/></svg>
      </button>
      <button class="more-item" type="button" data-action="weekly-report">
        <span class="more-icon"><svg class="ic"><use href="#i-chart"/></svg></span>
        <div class="more-body"><strong>التقرير الأسبوعي</strong><p>التقرير الأسبوعي لقراءة أعضاء النادي</p></div>
        <svg class="ic chev"><use href="#i-chevron-left"/></svg>
      </button>
      <button class="more-item" type="button" data-action="book-summaries">
        <span class="more-icon"><svg class="ic"><use href="#i-article"/></svg></span>
        <div class="more-body"><strong>ملخصات الكتب</strong><p>ملخصات الكتب التي كتبها أعضاء النادي</p></div>
        <svg class="ic chev"><use href="#i-chevron-left"/></svg>
      </button>
      <button class="more-item" type="button" data-action="club-programs">
        <span class="more-icon"><svg class="ic"><use href="#i-sparkles"/></svg></span>
        <div class="more-body"><strong>الأنشطة</strong><p>أنشطة النادي الحضورية والأنشطة التي عن بعد ومجموعات النادي القرائية</p></div>
        <svg class="ic chev"><use href="#i-chevron-left"/></svg>
      </button>
      ${isSupervisor() ? `
      <button class="more-item" type="button" data-action="view-join-requests">
        <span class="more-icon"><svg class="ic"><use href="#i-users"/></svg></span>
        <div class="more-body"><strong>طلبات الانضمام</strong><p>مراجعة طلبات الزوار والموافقة عليها</p></div>
        <svg class="ic chev"><use href="#i-chevron-left"/></svg>
      </button>` : ''}
      ${isSupervisor() ? `
      <button class="more-item" type="button" data-action="open-trash">
        <span class="more-icon"><svg class="ic"><use href="#i-trash"/></svg></span>
        <div class="more-body"><strong>سلة المحذوفات</strong><p>استعادة الاقتباسات والمقالات والكتب والرفوف واللقاءات</p></div>
        <svg class="ic chev"><use href="#i-chevron-left"/></svg>
      </button>` : ''}
    </div>`, (root) => {
    const programsButton = root.querySelector('[data-action="club-programs"]');
    if (programsButton) programsButton.addEventListener('click', () => {
      closeSheet();
      openClubProgramsSheet();
    });
    const readingButton = root.querySelector('[data-action="reading-window"]');
    if (readingButton) readingButton.addEventListener('click', () => {
      closeSheet();
      openReadingWindowSheet();
    });
    refreshMembersCount(root);
  });
}

async function refreshMembersCount(root) {
  const target = (root || document).querySelector('#more-members-count');
  if (!target) return;
  try {
    const result = await cloudRequest('getApprovedMembers');
    if (result && result.success === true && Array.isArray(result.data)) {
      cacheApprovedMembers(result.data);
      target.textContent = result.data.length
        ? `${toAr(result.data.length)} عضوًا مسجلًا`
        : 'لا أعضاء مسجلين بعد';
    }
  } catch (error) { /* تجاهل */ }
}

function renderApprovedMembers(root, members) {
  const list = root.querySelector('#members-list');
  if (!list) return;
  const countEl = root.querySelector('#members-count');
  if (countEl) countEl.textContent = members.length ? `${toAr(members.length)} عضوًا مسجلًا` : '';
  if (!members.length) {
    list.innerHTML = emptyHTML('users', 'لا أعضاء مسجلين بعد', 'ستظهر أسماء الأعضاء هنا بعد قبول حساباتهم.');
    return;
  }
  const sorted = members.slice().sort((a, b) => {
    const sa = a.role === 'supervisor' ? 0 : 1;
    const sb = b.role === 'supervisor' ? 0 : 1;
    if (sa !== sb) return sa - sb;
    return String(a.name || '').localeCompare(String(b.name || ''), 'ar');
  });
  list.innerHTML = sorted.map((member) => {
    const known = MEMBERS.find((item) => normalizeName(item.name) === normalizeName(member.name));
    const color = known ? known.color : '#C59B63';
    const isSupervisorMember = member.role === 'supervisor';
    const isConsultant = member.role === 'consultant';
     const joined = '';
    const photo = memberPhoto(member.name, member.photo || '');
    const roleLabel = isSupervisorMember ? 'مشرف النادي' : (isConsultant ? 'مستشار' : (member.memberType === 'friend' ? 'صديق جليس' : 'عضو جليس'));
    const canManage = isSupervisor() && member.row && !isSupervisorMember;
    return `<div class="member-row member-row-promote">
      <button class="member-profile-trigger" type="button" data-action="open-member-profile" data-name="${esc(member.name || '')}">${avatarHTML(member.name || 'عضو جليس', color, 'member-avatar', photo)}</button>
      <div class="member-main">
        <button class="member-name-trigger" type="button" data-action="open-member-profile" data-name="${esc(member.name || '')}">${esc(member.name || 'عضو جليس')}</button>
        <small>${roleLabel}${joined ? ' · ' + joined : ''}</small>
      </div>
      ${isSupervisorMember ? '<span class="member-role">مشرف</span>' : (isConsultant ? '<span class="member-role consultant">مستشار</span>' : (member.memberType === 'friend' ? '<span class="member-role friend">صديق</span>' : ''))}
      ${canManage ? `<div class="member-admin-tools">
        <button class="member-tool-btn" type="button" data-action="toggle-consultant" data-row="${esc(String(member.row))}" data-consultant="${isConsultant ? 'true' : 'false'}" title="${isConsultant ? 'إلغاء ترقية المستشار' : 'ترقية إلى مستشار'}">${isConsultant ? '− مستشار' : '+ مستشار'}</button>
        <button class="member-tool-btn" type="button" data-action="toggle-supervisor" data-row="${esc(String(member.row))}" data-supervisor="false" title="ترقية العضو إلى مشرف — يحق له التعديل الكامل">+ مشرف</button>
        <button class="member-tool-btn danger" type="button" data-action="ban-member" data-row="${esc(String(member.row))}" data-name="${esc(member.name || '')}" title="طرد العضو من النادي">طرد</button>
      </div>` : ''}
    </div>`;
  }).join('');
}

async function loadApprovedMembers(root) {
  const list = root.querySelector('#members-list');
  const countEl = root.querySelector('#members-count');
  if (countEl) countEl.textContent = 'جارٍ التحميل…';
  try {
    const result = await cloudRequest('getApprovedMembers');
    if (!result || result.success !== true || !Array.isArray(result.data)) throw new Error('failed');
    renderApprovedMembers(root, result.data);
  } catch (error) {
    if (list) list.innerHTML = emptyHTML('info', 'تعذّر تحميل الأعضاء', 'تحقق من نشر Apps Script المحدّث.');
    if (countEl) countEl.textContent = '';
  }
}

function openMembersSheet() {
  openSheet(`
    ${sheetHead('أعضاء جليس', 'الأعضاء المسجلون رسميًا بعد قبول حساباتهم', { back: true })}
    <div class="members-head">
      <span class="eyebrow" id="members-count">جارٍ التحميل…</span>
      <button class="icon-btn" type="button" id="refresh-members" aria-label="تحديث قائمة الأعضاء">
        <svg class="ic"><use href="#i-refresh"/></svg>
      </button>
    </div>
    <div class="members-list" id="members-list"><div class="empty"><svg class="ic"><use href="#i-users"/></svg><h4>جارٍ التحميل…</h4></div></div>
  `, (root) => {
    const btn = root.querySelector('#refresh-members');
    if (btn) btn.addEventListener('click', () => loadApprovedMembers(root));
    loadApprovedMembers(root);
  }, { backTo: openMoreSheet });
}

function consultationDateLabel(value) {
  const date = value instanceof Date ? value : new Date(value || 0);
  if (!Number.isFinite(date.getTime()) || date.getTime() <= 0) return '';
  return new Intl.DateTimeFormat('ar-SA', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function renderConsultations(root, consultations, mayAnswer, consultantsConfigured) {
  const list = root.querySelector('#consultations-list');
  if (!list) return;
  if (!consultations.length) {
    list.innerHTML = emptyHTML('info', 'لا توجد استشارات بعد', 'كن أول من يطرح سؤالًا عن كتاب أو قراءة.');
    return;
  }
  const canAnswerAll = mayAnswer || isConsultant();
  const myMemberId = currentMember ? String(currentMember.id || '') : '';
  const myName = currentMember ? normalizeName(currentMember.name) : '';
  list.innerHTML = consultations.map((item) => {
    /* صاحب الإجابة: بمعرّفه، أو باسمه لو المعرّف غير متاح */
    const isMyAnswer = Boolean(item.answeredById)
      ? String(item.answeredById) === myMemberId
      : Boolean(myName) && normalizeName(item.answeredBy) === myName;
    return `
    <article class="consultation-card" data-consultation-id="${esc(item.id)}">
      <div class="consultation-meta">
        <strong>${esc(item.memberName || 'عضو جليس')}</strong>
        <span>${esc(consultationDateLabel(item.askedAt))}</span>
        ${isSupervisor() ? `<button class="icon-btn consultation-delete" type="button" data-action="delete-consultation" data-id="${esc(item.id)}" aria-label="حذف الاستشارة" title="حذف الاستشارة — للمشرف فقط"><svg class="ic"><use href="#i-trash"/></svg></button>` : ''}
      </div>
      <p class="consultation-question">${esc(item.question || '')}</p>
      ${item.answer ? `
        <div class="consultation-answer" data-answer-owner="${esc(item.answeredById || '')}">
          <div class="consultation-answer-head">
            <small>إجابة ${esc(item.answeredBy || 'المستشار')}</small>
            ${isMyAnswer ? `<span class="consultation-answer-tools">
              <button class="btn btn-xs btn-ghost" type="button" data-action="edit-consultation-answer" data-id="${esc(item.id)}" title="تعديل إجابتك">تعديل</button>
              <button class="btn btn-xs btn-ghost danger" type="button" data-action="delete-consultation-answer" data-id="${esc(item.id)}" title="حذف إجابتك فقط">حذف الإجابة</button>
            </span>` : ''}
          </div>
          <p>${esc(item.answer)}</p>
          ${item.answeredAt ? `<time>${esc(consultationDateLabel(item.answeredAt))}</time>` : ''}
          <form class="consultation-answer-edit" data-id="${esc(item.id)}" hidden>
            <textarea class="input" name="answer" rows="6" maxlength="20000" required placeholder="عدّل إجابتك…">${esc(item.answer)}</textarea>
            <div class="row-actions">
              <button class="btn btn-sm btn-primary" type="submit"><svg class="ic"><use href="#i-send"/></svg> حفظ التعديل</button>
              <button class="btn btn-sm btn-ghost" type="button" data-action="cancel-edit-answer">إلغاء</button>
            </div>
          </form>
        </div>` : canAnswerAll ? `
        <form class="consultation-answer-form" data-id="${esc(item.id)}">
          <label for="consultation-answer-${esc(item.id)}">${isSupervisor() ? 'إجابتك كمشرف' : 'إجابتك كمستشار'}</label>
          <textarea class="input" id="consultation-answer-${esc(item.id)}" name="answer" rows="6" maxlength="20000" required placeholder="اكتب إجابتك المعرفية…"></textarea>
          <button class="btn btn-sm btn-primary" type="submit"><svg class="ic"><use href="#i-send"/></svg> نشر الإجابة</button>
        </form>` : `
        <div class="consultation-awaiting"><svg class="ic"><use href="#i-clock"/></svg><span>${consultantsConfigured ? 'بانتظار إجابة أحد المستشارين المعتمدين' : 'سيُتاح الرد بعد اعتماد أسماء المستشارين'}</span></div>`}
    </article>`;
  }).join('');

  list.querySelectorAll('.consultation-answer-form').forEach((form) => {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const submit = form.querySelector('button[type="submit"]');
      const answer = form.querySelector('textarea').value.trim();
      if (answer.length < 2) { toast('اكتب الإجابة أولًا', 'info'); return; }
      setBtnBusy(submit, true, 'جارٍ النشر…');
      const result = await cloudRequest('answerConsultation', {
        memberId: currentMember.id,
        id: form.dataset.id,
        answer
      });
      setBtnBusy(submit, false);
      if (!result || result.success !== true) {
        toast(cleanServerError(result, 'تعذر نشر الإجابة'), 'info');
        return;
      }
      toast('تم نشر الإجابة', 'check');
      await loadConsultations(root);
    });
  });

  /* تعديل الإجابة (صاحبها) */
  list.querySelectorAll('[data-action="edit-consultation-answer"]').forEach((button) => {
    button.addEventListener('click', async (event) => {
      event.stopPropagation();
      const card = button.closest('.consultation-card');
      const form = card ? card.querySelector('.consultation-answer-edit') : null;
      if (form) { form.hidden = false; const ta = form.querySelector('textarea'); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } }
    });
  });
  list.querySelectorAll('[data-action="cancel-edit-answer"]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      const form = button.closest('.consultation-answer-edit');
      if (form) form.hidden = true;
    });
  });
  list.querySelectorAll('.consultation-answer-edit').forEach((form) => {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const submit = form.querySelector('button[type="submit"]');
      const answer = form.querySelector('textarea').value.trim();
      if (answer.length < 2) { toast('اكتب الإجابة أولًا', 'info'); return; }
      setBtnBusy(submit, true, 'جارٍ الحفظ…');
      const result = await cloudRequest('answerConsultation', { memberId: currentMember.id, id: form.dataset.id, answer });
      setBtnBusy(submit, false);
      if (!result || result.success !== true) { toast(cleanServerError(result, 'تعذر حفظ التعديل'), 'info'); return; }
      toast('تم تعديل الإجابة', 'check');
      await loadConsultations(root);
    });
  });

  /* حذف الإجابة (صاحبها) */
  list.querySelectorAll('[data-action="delete-consultation-answer"]').forEach((button) => {
    button.addEventListener('click', async (event) => {
      event.stopPropagation();
      openConfirm({
        title: 'حذف الإجابة',
        text: 'ستُحذف إجابتك من هذه الاستشارة وتعود بانتظار إجابة المستشار.',
        confirmLabel: 'حذف الإجابة',
        onConfirm: async () => {
          const result = await cloudRequest('deleteConsultationAnswer', { memberId: currentMember.id, id: button.dataset.id });
          if (!result || result.success !== true) { toast(cleanServerError(result, 'تعذر حذف الإجابة'), 'info'); return; }
          toast('تم حذف الإجابة', 'trash');
          await loadConsultations(root);
        }
      });
    });
  });

  /* حذف الاستشارة (للمشرف) */
  list.querySelectorAll('[data-action="delete-consultation"]').forEach((button) => {
    button.addEventListener('click', async (event) => {
      event.stopPropagation();
      openConfirm({
        title: 'حذف الاستشارة',
        text: 'سيُحذف السؤال وإجابته نهائيًا من الاستشارات.',
        confirmLabel: 'حذف الاستشارة',
        onConfirm: async () => {
          const result = await cloudRequest('deleteConsultation', { id: button.dataset.id, requesterName: (currentMember && currentMember.name) || 'مشرف' });
          if (!result || result.success !== true) { toast(cleanServerError(result, 'تعذر حذف الاستشارة'), 'info'); return; }
          toast('تم حذف الاستشارة', 'trash');
          await loadConsultations(root);
        }
      });
    });
  });
}

async function loadConsultations(root) {
  const list = root.querySelector('#consultations-list');
  if (!list) return;
  list.innerHTML = '<p class="deleted-items-loading">جارٍ تحميل الاستشارات…</p>';
  const result = await cloudRequest('getConsultations', null, currentMember && !isGuest() ? currentMember.id : null);
  if (!root.querySelector('#consultations-list')) return;
  if (!result || result.success !== true || !Array.isArray(result.data)) {
    list.innerHTML = emptyHTML('info', 'تعذر تحميل الاستشارات', 'تحقق من نشر Apps Script المحدّث.');
    return;
  }
  const mayAnswer = result.canAnswer === true || isSupervisor();
  const banner = root.querySelector('#consultation-role-banner');
  if (banner) {
    banner.hidden = !mayAnswer;
    if (mayAnswer) {
      banner.querySelector('strong').textContent = isSupervisor() ? 'أنت مشرف النادي' : 'أنت مستشار معتمد';
      banner.querySelector('span').textContent = 'يمكنك الإجابة على الاستشارات مباشرة من هنا.';
    }
  }
  const headNote = root.querySelector('#consultation-head-note');
  if (headNote) headNote.textContent = mayAnswer ? 'يمكنك الرد على الاستشارات مباشرة' : 'الإجابة للمستشارين المعتمدين فقط';
  renderConsultations(root, result.data, mayAnswer, result.consultantsConfigured === true);
}

function openConsultationsSheet() {
  openSheet(`
    ${sheetHead('استشارة قرائية', 'أسئلة الأعضاء وإجابات المستشارين في الكتب والقراءة')}
    ${isGuest() ? `
      <div class="consultation-signin">
        <p>يمكن للأعضاء طرح الأسئلة. سجّل الدخول لإرسال استشارتك.</p>
        <button class="btn btn-sm btn-primary" type="button" data-action="open-gate">دخول الأعضاء</button>
      </div>` : `
      <form id="consultation-question-form" class="consultation-question-form">
        <label for="consultation-question">اطرح سؤالك</label>
        <textarea class="input" id="consultation-question" name="question" rows="6" maxlength="10000" required placeholder="اكتب سؤالك عن كتاب أو فكرة قرائية…"></textarea>
        <button class="btn btn-gold btn-block" type="submit"><svg class="ic"><use href="#i-send"/></svg> إرسال للمستشارين</button>
      </form>`}
    <div class="consultation-role-banner" id="consultation-role-banner" hidden>
      <svg class="ic"><use href="#i-check"/></svg>
      <div><strong>أنت مستشار معتمد</strong><span>يمكنك الإجابة على الاستشارات مباشرة من هنا.</span></div>
    </div>
    <div class="consultations-section-head"><h3>الاستشارات</h3><span id="consultation-head-note">الإجابة للمستشارين المعتمدين فقط</span></div>
    <div id="consultations-list" class="consultations-list"><p class="deleted-items-loading">جارٍ التحميل…</p></div>
  `, (root) => {
    const form = root.querySelector('#consultation-question-form');
    if (form) form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!currentMember || isGuest()) { toast('سجّل الدخول لإرسال استشارتك', 'info'); return; }
      const question = form.querySelector('textarea').value.trim();
      if (question.length < 8) { toast('اكتب سؤالك بتفصيل أكبر', 'info'); return; }
      const submit = form.querySelector('button[type="submit"]');
      setBtnBusy(submit, true, 'جارٍ الإرسال…');
      const result = await cloudRequest('submitConsultation', {
        memberId: currentMember.id,
        question
      });
      setBtnBusy(submit, false);
      if (!result || result.success !== true) {
        toast(cleanServerError(result, 'تعذر إرسال الاستشارة'), 'info');
        return;
      }
      form.reset();
      toast('وصل سؤالك للمستشارين', 'check');
      await loadConsultations(root);
    });
    loadConsultations(root);
  });
}

function renderDeletedItems(root, items) {
  const list = root.querySelector('#deleted-items-list');
  if (!list) return;
  if (!items.length) {
    list.innerHTML = emptyHTML('check', 'سلة المحذوفات فارغة', 'العناصر المحذوفة تبقى محفوظة هنا ويمكن استعادتها.');
    root.dataset.trashCount = '0';
    return;
  }
  const labels = { quote: 'اقتباس', book: 'كتاب', shelf: 'رف تصنيف', article: 'مقال', recording: 'لقاء' };
  const icons = { quote: 'quote', book: 'book', shelf: 'library', article: 'article', recording: 'play' };
  list.innerHTML = items.map((item) => {
    const title = item.title || item.id || 'عنصر محذوف';
    const detail = item.type === 'quote'
      ? item.text
      : item.type === 'shelf'
        ? `${toAr(item.booksCount || 0)} كتاب مرتبط`
        : (item.type === 'book' ? [item.author, item.category].filter(Boolean).join(' · ') : item.category);
    const deletedAt = Number(item.deletedAt)
      ? new Intl.DateTimeFormat('ar-SA', { dateStyle: 'medium' }).format(new Date(Number(item.deletedAt)))
      : '';
    const icon = icons[item.type] || 'library';
    const key = `${item.type}:${item.id}`;
    return `
      <article class="deleted-item-card" data-trash-key="${esc(key)}" data-book-key="${esc(item.type === 'book' ? (item.key || '') : '')}">
        <div class="deleted-item-head">
          <label class="trash-check">
            <input type="checkbox" data-trash-check value="${esc(key)}" aria-label="تحديد ${esc(title)}">
          </label>
          <span class="deleted-item-icon"><svg class="ic"><use href="#i-${icon}"/></svg></span>
          <div class="deleted-item-body">
            <small>${esc(labels[item.type] || 'عنصر')}</small>
            <strong>${esc(title)}</strong>
            ${detail ? `<p>${esc(String(detail).slice(0, 110))}</p>` : ''}
            <span>${deletedAt ? `حُذف ${esc(deletedAt)}` : ''}${item.deletedBy ? ` · ${esc(item.deletedBy)}` : ''}</span>
          </div>
        </div>
        <div class="deleted-item-actions">
          <button class="btn btn-sm btn-ghost deleted-item-restore" type="button" data-action="restore-deleted" data-type="${esc(item.type)}" data-id="${encodeURIComponent(String(item.id))}">استعادة</button>
          <button class="btn btn-sm btn-ghost deleted-item-purge danger" type="button" data-action="purge-deleted" data-type="${esc(item.type)}" data-id="${encodeURIComponent(String(item.id))}">حذف نهائي</button>
        </div>
      </article>`;
  }).join('');
  root.dataset.trashCount = String(items.length);
  updateTrashBulkBar(root, items);
}

function selectedTrashKeys(root) {
  return [...root.querySelectorAll('[data-trash-check]:checked')].map((input) => input.value);
}

function updateTrashBulkBar(root, items) {
  const bar = root.querySelector('#trash-bulk-bar');
  if (!bar) return;
  const selected = selectedTrashKeys(root);
  const keys = new Set((items || []).map((item) => `${item.type}:${item.id}`));
  const valid = selected.filter((key) => keys.has(key));
  bar.hidden = valid.length === 0;
  const count = bar.querySelector('#trash-selected-count');
  if (count) count.textContent = toAr(valid.length);
}

function renderTrashAudit(root, audit, force) {
  const box = root.querySelector('#trash-audit');
  if (!box) return;
  if (!audit || (!force && audit.ok && !audit.tombstones && !audit.deletedBookRows)) {
    box.hidden = true;
    box.innerHTML = '';
    return;
  }
  const issues = Array.isArray(audit.issues) ? audit.issues : [];
  const ok = audit.ok !== false;
  box.hidden = false;
  box.innerHTML = `
    <div class="trash-audit-head">
      <span class="trash-audit-dot ${ok ? 'ok' : 'warn'}"></span>
      <strong>${ok ? 'السلة متطابقة مع الشيت' : 'تحتاج السلة إلى إصلاح'}</strong>
    </div>
    <p class="trash-audit-meta">صفوف محذوفة: ${toAr(audit.deletedBookRows || 0)} · شواهد الحذف: ${toAr(audit.tombstones || 0)}</p>
    ${issues.length ? `<ul class="trash-audit-issues">${issues.map((line) => `<li>${esc(line)}</li>`).join('')}</ul>` : ''}
    ${ok ? '' : '<button class="btn btn-sm btn-gold" type="button" id="trash-repair">إصلاح التطابق</button>'}`;
  const repair = box.querySelector('#trash-repair');
  if (repair) repair.addEventListener('click', async () => {
    repair.disabled = true;
    const requesterName = (currentMember && currentMember.name) || '';
    const result = await cloudRequest('repairTrash', { requesterName, by: requesterName });
    if (!result || result.success !== true) {
      repair.disabled = false;
      toast(result && result.error ? result.error : 'تعذر إصلاح السلة', 'info');
      return;
    }
    toast(result.message || 'تم إصلاح السلة', 'check');
    const refreshButton = root.querySelector('#refresh-trash');
    if (refreshButton) refreshButton.click();
    try { await refreshClubBooksFromCloud(); } catch (error) {}
  });
}

function openTrashSheet() {
  if (!isSupervisor()) { toast('سلة المحذوفات للمشرفين فقط', 'info'); return; }
  openSheet(`
    ${sheetHead('سلة المحذوفات', 'حدّد عدة عناصر ثم استعدِها أو احذفها دفعة واحدة', { back: true })}
    <div class="trash-toolbar">
      <span>السلة مشتركة بين مشرفي النادي</span>
      <div class="trash-toolbar-actions">
        <button class="btn btn-sm btn-ghost" type="button" id="trash-audit-btn">فحص المطابقة</button>
        <button class="btn btn-sm btn-ghost" type="button" id="trash-select-all">تحديد الكل</button>
        <button class="icon-btn" type="button" id="refresh-trash" aria-label="تحديث سلة المحذوفات">
          <svg class="ic"><use href="#i-refresh"/></svg>
        </button>
      </div>
    </div>
    <div id="trash-audit" class="trash-audit" hidden></div>
    <div id="trash-bulk-bar" class="trash-bulk-bar" hidden>
      <span>محدَّد: <b id="trash-selected-count">٠</b></span>
      <div>
        <button class="btn btn-sm btn-primary" type="button" data-action="bulk-restore"><svg class="ic"><use href="#i-refresh"/></svg> استعادة</button>
        <button class="btn btn-sm btn-ghost danger" type="button" data-action="bulk-purge"><svg class="ic"><use href="#i-trash"/></svg> حذف نهائي</button>
      </div>
    </div>
    <div id="deleted-items-list" class="deleted-items-list"><p class="deleted-items-loading">جارٍ التحميل…</p></div>`, async (root) => {
    let currentItems = [];
    const refresh = async () => {
      const list = root.querySelector('#deleted-items-list');
      if (!list) return;
      list.innerHTML = '<p class="deleted-items-loading">جارٍ تحديث السلة…</p>';
      const result = await cloudRequest('getDeletedItems');
      if (!root.querySelector('#deleted-items-list')) return;
      if (!result || result.success !== true || !Array.isArray(result.data)) {
        list.innerHTML = emptyHTML('info', 'تعذر تحميل السلة', 'تحقق من نشر Apps Script المحدّث.');
        return;
      }
      if (result.data.length && !result.data.some((item) => item && item.type)) {
        list.innerHTML = emptyHTML('info', 'نسخة Apps Script قديمة', 'انشر النسخة المحدّثة من الكود لتفعيل سلة المحذوفات.');
        return;
      }
      currentItems = result.data;
      renderDeletedItems(root, currentItems);
      renderTrashAudit(root, result.audit || null);
    };
    const refreshButton = root.querySelector('#refresh-trash');
    if (refreshButton) refreshButton.addEventListener('click', refresh);

    const auditButton = root.querySelector('#trash-audit-btn');
    if (auditButton) auditButton.addEventListener('click', async () => {
      const result = await cloudRequest('trashAudit');
      if (!result || result.success !== true) { toast('تعذر فحص السلة', 'info'); return; }
      renderTrashAudit(root, result.audit || null, true);
      toast((result.audit && result.audit.ok) ? 'السلة متطابقة مع الشيت' : 'وجدنا اختلافًا بين السلة والشيت', (result.audit && result.audit.ok) ? 'check' : 'info');
    });

    const selectAll = root.querySelector('#trash-select-all');
    if (selectAll) selectAll.addEventListener('click', () => {
      const boxes = [...root.querySelectorAll('[data-trash-check]')];
      const allChecked = boxes.every((box) => box.checked);
      boxes.forEach((box) => { box.checked = !allChecked; });
      updateTrashBulkBar(root, currentItems);
    });

    root.querySelector('#deleted-items-list').addEventListener('change', (event) => {
      if (event.target.matches('[data-trash-check]')) updateTrashBulkBar(root, currentItems);
    });

    await refresh();
  }, { backTo: openMoreSheet });
}

async function restoreDeletedItem(type, encodedId, silent = false, bookKey = '') {
  if (!isSupervisor()) { toast('الاستعادة للمشرفين فقط', 'info'); return false; }
  let id = encodedId || '';
  try { id = decodeURIComponent(id); } catch (error) {}
  const actions = { quote: 'restoreQuote', book: 'restoreClubBook', shelf: 'restoreLibraryCategory', article: 'restoreArticle', recording: 'restoreRecordedMeeting' };
  const action = actions[type];
  if (!action) return false;
  const payload = { id };
  /* الكتب: المفتاح يجعل الاستعادة تعمل حتى لو تغيّر ترتيب الصفوف في الشيت */
  if (type === 'book' && bookKey) payload.key = bookKey;
  const result = await cloudRequest(action, payload);
  if (!result || result.success === false) {
    if (!silent) toast(result && result.error ? result.error : 'تعذرت الاستعادة', 'info');
    return false;
  }

  if (type === 'quote') {
    deletedQuoteIds.delete(String(id));
    await syncQuotesFromSheet();
    renderQuotes();
  } else if (type === 'book') {
    deletedClubBookIds.delete(String(id));
    await refreshClubBooksFromCloud();
  } else if (type === 'shelf') {
    await refreshLibraryCategoriesFromCloud();
    await refreshClubBooksFromCloud();
  } else if (type === 'article') {
    deletedArticleIds.delete(String(id));
    await refreshArticlesFromCloud();
  } else if (type === 'recording') {
    deletedRecordedMeetingIds.delete(String(id));
    const meetings = await loadRecordedMeetingsFromCloud();
    if (Array.isArray(meetings)) state.recordedMeetings = meetings;
  }
  renderHome();
  if (!silent) {
    openTrashSheet();
    toast('تمت الاستعادة بنجاح', 'check');
  }
  return true;
}

function openMeetingSheet(id = '') {
  const meeting = (state.meetings || []).find((item) => String(item.id) === String(id)) || getCurrentMeeting();
  const timeLabel = meetingTimeLabel(meeting.time || meeting.date);
  const locationUrl = meetingLocationUrl(meeting.location);
  const cropStyle = meeting.image
    ? `object-position:${clamp(Number(meeting.imagePosX) || 50, 0, 100)}% ${clamp(Number(meeting.imagePosY) || 50, 0, 100)}%;transform:scale(${(clamp(Number(meeting.imageScale) || 100, 100, 300) / 100).toFixed(2)})`
    : '';
  const image = meeting.image
    ? `<img class="meeting-sheet-poster" style="${cropStyle}" src="${esc(meeting.image)}" alt="إعلان ${esc(meeting.title)}">`
    : '';
  openSheet(`
    ${sheetHead('تفاصيل اللقاء', 'نلتقي على القراءة والحوار')}
    ${image}
    <div class="meeting-sheet-heading">
      <span class="chip chip-soft">لقاء جليس</span>
      <h2>${esc(meeting.title || 'لقاء نادي جليس')}</h2>
      ${meeting.description ? `<p>${esc(meeting.description)}</p>` : ''}
    </div>
    <div class="meeting-sheet-details">
      <div><svg class="ic"><use href="#i-calendar"/></svg><span><small>التاريخ</small><b>${esc(meetingDateLabel(meeting.date))}</b></span></div>
      ${timeLabel ? `<div><svg class="ic"><use href="#i-clock"/></svg><span><small>الوقت</small><b>${esc(timeLabel)}</b></span></div>` : ''}
      ${meeting.location ? `<a class="meeting-sheet-location-link" href="${esc(locationUrl)}" target="_blank" rel="noopener noreferrer"><svg class="ic"><use href="#i-pin"/></svg><span><small>المكان · افتح الخريطة</small><b>${esc(meeting.location)}</b></span></a>` : ''}
    </div>
    <div class="meeting-attendance-note"><svg class="ic"><use href="#i-users"/></svg><span>${state.rsvp ? 'تم تأكيد حضورك على هذا الجهاز' : 'يسعدنا تأكيد حضورك في اللقاء'}</span></div>
    <button class="btn ${state.rsvp ? 'btn-primary' : 'btn-gold'} btn-block" type="button" id="meeting-rsvp">
      <svg class="ic"><use href="#i-${state.rsvp ? 'check' : 'calendar'}"/></svg>
      ${state.rsvp ? 'حضورك مؤكد — نراك هناك' : 'أؤكد الحضور'}
    </button>`);
}

function openMeetingComposer() {
  if (!isSupervisor()) { toast('إضافة اللقاءات للمشرفين فقط', 'info'); return; }
  openSheet(`
    ${sheetHead('إضافة لقاء جديد', 'أضف إعلان اللقاء ومعلوماته ليظهر لجميع أعضاء جليس')}
    <form id="meeting-form" class="meeting-form" novalidate>
      <div class="field">
        <label for="meeting-title-input">عنوان اللقاء</label>
        <input class="input" id="meeting-title-input" maxlength="100" placeholder="مثال: مناقشة كتاب ابني حبيبي" required>
      </div>
      <div class="field">
        <label for="meeting-description-input">التعليق أو وصف اللقاء</label>
        <textarea class="input" id="meeting-description-input" rows="6" maxlength="5000" placeholder="اكتب نبذة قصيرة عن اللقاء…"></textarea>
      </div>
      <div class="meeting-form-row">
        <div class="field"><label>التاريخ (سنة / شهر / يوم)</label>${dateYMDField('meeting-date', 'تاريخ اللقاء')}</div>
        <div class="field"><label for="meeting-time-input">الوقت</label><input class="input" id="meeting-time-input" type="time" required dir="ltr"></div>
      </div>
      <div class="field">
        <label for="meeting-location-input">المكان</label>
        <input class="input" id="meeting-location-input" maxlength="160" placeholder="الموقع أو رابط اللقاء">
      </div>
      <div class="field">
        <label for="meeting-image-input">صورة الإعلان</label>
        <label class="meeting-upload" for="meeting-image-input">
          <svg class="ic"><use href="#i-article"/></svg><span>اختر صورة اللقاء</span><small>ستظهر للأعضاء في الصفحة الرئيسية</small>
        </label>
        <input id="meeting-image-input" class="meeting-file-input" type="file" accept="image/*">
        <div id="meeting-image-preview-wrap" class="meeting-image-preview-wrap crop-preview-wrap" hidden>
          <img id="meeting-image-preview" alt="معاينة صورة اللقاء">
          <button type="button" class="meeting-image-remove" id="meeting-image-remove" aria-label="إزالة الصورة">×</button>
        </div>
        <small id="meeting-image-status" class="meeting-image-status"></small>
      </div>
      <button class="btn btn-gold btn-block" type="submit"><svg class="ic"><use href="#i-calendar"/></svg> نشر اللقاء للأعضاء</button>
    </form>`, (root) => {
    let imageData = '';
    initYMDField('meeting-date', '');
    let crop = { width: 397, height: 320, locked: true };
    const fileInput = root.querySelector('#meeting-image-input');
    const previewWrap = root.querySelector('#meeting-image-preview-wrap');
    const preview = root.querySelector('#meeting-image-preview');
    const status = root.querySelector('#meeting-image-status');

    fileInput.addEventListener('change', async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        toast('اختر ملف صورة صالحًا', 'info');
        fileInput.value = '';
        return;
      }
      status.textContent = 'جارٍ تجهيز الصورة…';
      try {
         imageData = await prepareUploadImage(file);
         preview.src = imageData;
         previewWrap.hidden = false;
         if (!previewWrap.dataset.cropInit) {
          previewWrap.dataset.cropInit = '1';
          crop = createCropControls(previewWrap, preview, { fixedWidth: 397, fixedHeight: 320 });
        }
        status.textContent = 'الصورة جاهزة — اسحب الإطار لتحديد الجزء الذي سيظهر (المقاس ثابت ٣٩٧×٣٢٠)';
      } catch (error) {
        imageData = '';
        fileInput.value = '';
        previewWrap.hidden = true;
        status.textContent = error.message;
      }
    });

    root.querySelector('#meeting-image-remove').addEventListener('click', () => {
      imageData = '';
      crop = { width: 397, height: 320, locked: true };
      fileInput.value = '';
      preview.removeAttribute('src');
      previewWrap.hidden = true;
      status.textContent = '';
    });

    root.querySelector('#meeting-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!isSupervisor()) { toast('إضافة اللقاءات للمشرفين فقط', 'info'); return; }
      const title = root.querySelector('#meeting-title-input').value.trim();
      const date = readYMD('meeting-date');
      const time = root.querySelector('#meeting-time-input').value;
      if (!title || !date || !time) { toast('أكمل العنوان والتاريخ والوقت', 'info'); return; }

       // نحفظ الصورة الأصلية؛ القصّ يطبّق بصريًا في البطاقة حتى لا تنخفض الجودة.
       const finalImage = imageData;
      const meeting = {
        id: `meeting-${Date.now()}`,
        title,
        description: root.querySelector('#meeting-description-input').value.trim(),
        date,
        time,
        location: root.querySelector('#meeting-location-input').value.trim(),
        image: finalImage,
         imagePosX: crop && crop.x !== undefined ? clamp(Number(crop.x) * 100, 0, 100) : 50,
         imagePosY: crop && crop.y !== undefined ? clamp(Number(crop.y) * 100, 0, 100) : 50,
         imageScale: crop && crop.zoom ? clamp(100 + (1 - Number(crop.zoom)) * 100, 100, 300) : 100,
        createdAt: Date.now(),
        createdBy: currentMember.name
      };

      state.meetings = [meeting, ...(state.meetings || []).filter((item) => item.id !== meeting.id)];
      state.rsvp = false;
      await saveState();
      renderMeetingCard();
      closeSheet();
      const result = await saveMeetingToCloud(meeting);
      if (!result || result.success === false) {
        toast('نُشر اللقاء على هذا الجهاز، لكن تعذرت مزامنته لبقية الأعضاء. تحقق من نشر Apps Script المحدّث.', 'info');
        return;
      }
      toast('تم نشر اللقاء للأعضاء', 'calendar');
    });
  });
}

/* --------------------------------------------------------------------------
   13. عمليات المكتبة
   -------------------------------------------------------------------------- */
function addMyBook(bookId, status) {
  if (!getBook(bookId)) return;
  if (getMyBook(bookId)) return;
  state.myBooks.unshift({
    bookId,
    status: status === 'want' ? 'want' : 'reading',
    currentPage: 0,
    addedAt: toISO(new Date())
  });
  saveState();
}

function startBook(bookId) {
  const book = getBook(bookId);
  const item = getMyBook(bookId);
  if (!book) return;
  if (!item) {
    addMyBook(bookId, 'reading');
  } else {
    item.status = 'reading';
    if (Number(item.currentPage) >= book.pages) item.currentPage = 0;
    saveState();
  }
  closeSheet();
  state.libraryPane = 'mine';
  state.myFilter = 'reading';
  saveState();
  renderLibrary();
  renderHome();
  renderProfile();
  toast('الكتاب بين يديك الآن… قراءة ممتعة', 'book');
}

function commitProgress(bookId, value) {
  const book = getBook(bookId);
  const item = getMyBook(bookId);
  if (!book || !item) return;
  item.currentPage = clamp(Number(value) || 0, 0, book.pages);
  let completed = false;
  if (item.currentPage >= book.pages) {
    if (item.status !== 'finished') completed = true;
    item.status = 'finished';
    item.currentPage = book.pages;
  } else if (item.status === 'finished') {
    item.status = 'reading';
  }
  saveState();
  renderMyBooks();
  renderHome();
  renderProfile();
  if (completed) {
    toast(`أتممت «${book.title}»… مبارك!`, 'trophy');
    celebrate();
  }
}

/* --------------------------------------------------------------------------
   14. التنقل وتسجيل الدخول
   -------------------------------------------------------------------------- */
let currentScreen = 'home';
let profileReturn = 'home';

function go(name) {
  const allowed = ['home', 'quotes', 'library', 'articles', 'profile'];
  if (!allowed.includes(name)) name = 'home';
  currentScreen = name;

  $$('.screen').forEach((screen) => {
    screen.classList.toggle('active', screen.dataset.screen === name);
  });
  $$('.tab').forEach((tab) => {
    const active = tab.dataset.nav === name;
    tab.classList.toggle('active', active);
    if (active) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  });

  $('#app-main').scrollTop = 0;

  if (name === 'home') renderHome();
  if (name === 'readings') renderReadings();
  if (name === 'quotes') {
    renderQuotes();
    /* جلب دوري خفيف من الشيت حتى تنعكس الإضافات والحذفات السحابية */
    const now = Date.now();
    if (now - lastQuoteSyncAt > 30000) {
      lastQuoteSyncAt = now;
      syncQuotesFromSheet();
    }
  }
  if (name === 'library') renderLibrary();
  if (name === 'articles') renderArticles();
  if (name === 'profile') renderProfile();

  if (state) {
    if (name === 'quotes') state.seenQuotes = (state.quotes || []).length;
    if (name === 'library') state.seenClubBooks = (state.clubBooks || []).length;
    if (name === 'articles') state.seenArticles = visibleMemberArticles().length;
  }
  updateNavBadges();
}

function renderAll() {
  applyReadingFontSizes();
  renderHome();
  renderQuotes();
  renderLibrary();
  renderArticles();
  renderProfile();
  updateNavBadges();
}

function showReadingsPane(name) {
  const pane = name === 'board' ? 'board' : 'log';
  $('#pane-log').hidden = pane !== 'log';
  $('#pane-board').hidden = pane !== 'board';
  $('#pane-log').classList.toggle('active', pane === 'log');
  $('#pane-board').classList.toggle('active', pane === 'board');
  $$('#readings-seg button').forEach((button) => {
    const active = button.dataset.seg === `pane-${pane}`;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', active ? 'true' : 'false');
  });
}

function showLibraryPane(name) {
  state.libraryPane = name === 'mine' ? 'mine' : 'club';
  saveState();
  renderLibrary();
}

async function setSessionMember(member) {
  currentMember = member;
  state = await loadStateFor(member);
  resetSyncState(member.id);
  if (loadedFromCloud) {
    /* البيانات جلبت من الشيت — لا داعي لإعادة رفعها */
    syncState.profile = true;
    state.entries.forEach((entry) => syncState.entries.add(entry.id));
    state.myBooks.forEach((book) => syncState.myBooks.add(myBookSyncKey(book)));
    state.clubBooks.forEach((book) => syncState.clubBooks.add(book.id));
    state.articles.forEach((article) => { if (article && article.id) syncState.articles.add(article.id); });
    persistSyncState(member.id);
  }
  try {
    localStorage.setItem(SESSION_KEY, member.id);
  } catch (error) {
    /* التخزين غير متاح */
  }
  await saveState();
  /* التنبيهات: تحميل أول مرة ثم استطلاع كل ٣٠ ثانية */
  notifyState.lastSeenId = '';
  notifyState.unread = 0;
  updateNotifyBadge();
  loadNotifications(true).then(() => { notifyState.lastSeenId = notifyState.items.length ? String(notifyState.items[0].id || '') : ''; }).catch(() => {});
  startNotificationPolling();
}

function showGate(view = 'register') {
  closeSheet();
  try { localStorage.removeItem(SESSION_KEY); } catch (error) { /* تجاهل */ }
  persistAccount(null);
  pendingResetEmail = '';
  pendingRegister = null;
  currentMember = null;
  state = null;
  $('#gate').hidden = false;
  $('#shell').hidden = true;
  ['login-email', 'login-password', 'register-name', 'register-email', 'register-password',
    'register-confirm', 'verify-code', 'forgot-email', 'reset-code', 'reset-password'].forEach((id) => {
    const input = document.getElementById(id);
    if (input) input.value = '';
  });
  showGateView(view);
  currentScreen = 'home';
  hideSplash();
}

function applyGuestVisibility() {
  const isGuest = !currentMember || currentMember.id === 'guest';
  const blocked = new Set(['go-log', 'go-add-book-report', 'open-quote', 'open-article-compose', 'open-add-book', 'open-add-my-book', 'add-book', 'start-book', 'save-page', 'remove-book', 'reset-demo', 'like-quote', 'like-article', 'save-quote', 'save-article', 'manage-library-categories']);
  document.querySelectorAll('[data-action]').forEach((el) => {
    if (blocked.has(el.dataset.action)) el.style.display = isGuest ? 'none' : '';
  });
  const logForm = document.getElementById('log-form');
  if (logForm) logForm.style.display = isGuest ? 'none' : '';
  const goalCard = document.querySelector('.goal-card');
  if (goalCard) goalCard.style.display = isGuest ? 'none' : '';
  const categoryManager = document.getElementById('manage-library-categories-btn');
  if (categoryManager) categoryManager.hidden = !isSupervisor();
}

function showPublicHome() {
  pendingRegister = null;
  pendingResetEmail = '';
  try {
    localStorage.removeItem(ACCOUNT_KEY);
    localStorage.removeItem(SESSION_KEY);
  } catch (error) { /* تجاهل */ }

  currentMember = { id: 'guest', name: 'زائر', role: 'زائر', lastWeek: 0, color: '#1E3A2B' };
  const base = createInitialState(null);
  state = {
    ...base,
    memberId: 'guest',
    profile: { ...base.profile, name: 'زائر', role: 'زائر' },
    quotes: getLocalSharedQuotes(),
    articles: [],
    seenQuotes: getLocalSharedQuotes().length,
    seenArticles: 0,
    seenClubBooks: 0
  };
  enterApp(false);
  try { localStorage.removeItem(SESSION_KEY); } catch (error) { /* تجاهل */ }
}

function hideSplash() {
  const splash = document.getElementById('splash');
  if (!splash) return;
  splash.classList.add('hidden');
  setTimeout(() => { if (splash.parentNode) splash.remove(); }, 520);
}

function updateNavBadges() {
  if (!state) return;
  const badges = {
    quotes: Math.max(0, (state.quotes || []).length - (state.seenQuotes || 0)),
    library: Math.max(0, (state.clubBooks || []).length - (state.seenClubBooks || 0)),
    articles: Math.max(0, visibleMemberArticles().length - (state.seenArticles || 0))
  };
  Object.entries(badges).forEach(([key, count]) => {
    const el = document.getElementById(`badge-${key}`);
    if (!el) return;
    if (count > 0) {
      el.textContent = count > 9 ? '9+' : String(count);
      el.hidden = false;
    } else {
      el.hidden = true;
    }
  });
}

async function showBackendVersion() {
  const el = document.getElementById('app-version');
  if (!el) return;
  el.textContent = '· 2024';
  el.title = 'نادي جليس — 2024';
  try {
    const result = await cloudRequest('getVersion');
    if (result && result.version) el.title = `نادي جليس — 2024 (نسخة الخادم: ${result.version})`;
  } catch (error) {
    /* لا نعرض أي خطأ في التذييل */
  }
}

async function enterApp(welcome = false) {
  if (!currentMember || !state) return;
  try {
    localStorage.setItem(SESSION_KEY, currentMember.id);
  } catch (error) {
    /* التخزين غير متاح */
  }
  $('#gate').hidden = true;
  $('#shell').hidden = false;
  renderAll();
  applyGuestVisibility();
  setTimeout(hideSplash, 2500);
  go('home');
  /* جلب المقالات والكتب من الشيت في الخلفية (لا تُبطئ الدخول) */
  try { refreshArticlesFromCloud(); } catch (e) { /* تجاهل */ }
  try { refreshClubBooksFromCloud(); } catch (e) { /* تجاهل */ }
  try { refreshLibraryCategoriesFromCloud(); } catch (e) { /* تجاهل */ }
  /* إظهار زر «التسجيل في النادي/دخول» فقط في وضع الزائر */
  const guestRegisterBtn = $('#guest-register-btn');
  const guestLoginBtn = $('#guest-login-btn');
  const isGuest = currentMember && currentMember.id === 'guest';
  [guestRegisterBtn, guestLoginBtn].forEach((btn) => {
    if (btn) {
      btn.hidden = !isGuest;
      btn.style.display = isGuest ? '' : 'none';
    }
  });
  /* سحب اقتباسات الأعضاء من الشيت المشترك في الخلفية */
  if (typeof syncQuotesFromSheet === 'function') syncQuotesFromSheet();
  /* تحديث الصورة الشخصية من الحساب المشترك على أي جهاز */
  refreshMemberProfileFromCloud();
  /* جلب اللقاءات المشتركة من الشيت */
  refreshMeetingsFromCloud();
  /* جلب صور الأعضاء حتى تظهر صورتك عند الكل في كل مكان */
  refreshApprovedMembersCache().then(() => {
    if (state && currentMember) {
      renderHome();
      renderQuotes();
      renderArticles();
      renderReadings();
    }
  });
  /* مزامنة مكتبتي من الشيت حتى لا تضيع الكتب عند تغيير الجهاز */
  loadMyBooksFromCloud(currentMember ? currentMember.id : null).then((cloudBooks) => {
    if (!Array.isArray(cloudBooks) || !state || !currentMember) return;
    const map = new Map();
    (state.myBooks || []).forEach((b) => { if (b && b.bookId) map.set(String(b.bookId), b); });
    cloudBooks.forEach((b) => { if (b && b.bookId) map.set(String(b.bookId), b); });
    const merged = [...map.values()];
    const changed = merged.length !== (state.myBooks || []).length;
    if (changed) {
      state.myBooks = merged;
      saveState();
      renderLibrary();
      renderHome();
      renderProfile();
    }
    merged.forEach((b) => syncState.myBooks.add(myBookSyncKey(b)));
    persistSyncState(currentMember.id);
  });
  /* جلب «مكتبتي الخاصة» من السحابة حتى لا تضيع عند تغيير الجهاز */
  if (currentMember && currentMember.id !== 'guest') {
    loadPersonalBooksFromCloud(currentMember.id).then(async (cloudPersonal) => {
      if (!Array.isArray(cloudPersonal) || !state || !currentMember) return;
      const map = new Map();
      (state.personalBooks || []).forEach((book) => { if (book && book.id) map.set(String(book.id), book); });
      cloudPersonal.forEach((book) => {
        if (!book || !book.id) return;
        const local = map.get(String(book.id)) || {};
        map.set(String(book.id), {
          ...local,
          ...book,
          coverColor: book.coverColor || local.coverColor || '',
          pdfUrl: book.pdfUrl || local.pdfUrl || ''
        });
        syncState.personalBooks.add(String(book.id));
      });
      const merged = [...map.values()];
      const changed = merged.length !== (state.personalBooks || []).length;
      state.personalBooks = merged;
      if (changed) await saveState();
      persistSyncState(currentMember.id);
      if (changed) {
        renderLibrary();
        renderHome();
        renderProfile();
      }
    });
  }
  /* الإعجابات الحقيقية المحفوظة في الشيت — متاحة للجميع حتى الزائر */
  refreshLikesFromCloud();
  /* اقتباسات مختارات النادي */
  refreshSelectionQuotes();
  /* جلب آراء الكتب المشتركة وتحديث متوسطات المكتبة */
  refreshBookRatingsFromCloud().then(() => {
    if (state && currentMember) {
      renderLibrary();
      renderHome();
    }
  });
  if (welcome) {
    const firstName = state.profile.name.trim().split(/\s+/)[0];
    setTimeout(() => toast(`أهلاً ${firstName}… مجلسك جاهز`, 'sparkles'), 550);
  }
  showBackendVersion();
}

function toggleRsvp() {
  state.rsvp = !state.rsvp;
  saveState();
  renderHome();
  const button = $('#meeting-rsvp');
  if (button) {
    button.className = `btn ${state.rsvp ? 'btn-primary' : 'btn-gold'} btn-block`;
    button.innerHTML = `<svg class="ic"><use href="#i-${state.rsvp ? 'check' : 'calendar'}"/></svg>${state.rsvp ? 'حضورك مؤكد — نراك هناك' : 'أؤكد الحضور'}`;
  }
  const count = $('#meeting-attendees-sheet');
  if (count) count.textContent = toAr(13 + (state.rsvp ? 1 : 0));
  toast(state.rsvp ? 'سجّلنا حضورك… نراك هناك' : 'أُلغي تأكيد الحضور', 'calendar');
}

/* --------------------------------------------------------------------------
   15. معالجة الأحداث
   -------------------------------------------------------------------------- */
async function handleGlobalClick(event) {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const closer = target.closest('[data-close-sheet]');
  if (closer) { closeSheet(); return; }

  const back = target.closest('[data-sheet-back]');
  if (back) { stepBackSheet(); return; }

  const nav = target.closest('[data-nav]');
  if (nav) { closeSheet(); go(nav.dataset.nav); return; }

  const seg = target.closest('[data-seg]');
  if (seg) { showReadingsPane(seg.dataset.seg === 'pane-board' ? 'board' : 'log'); return; }

  const lseg = target.closest('[data-lseg]');
  if (lseg) { showLibraryPane(lseg.dataset.lseg === 'pane-mine' ? 'mine' : 'club'); return; }

  const period = target.closest('[data-period]');
  if (period) {
    state.boardPeriod = period.dataset.period === 'last' ? 'last' : 'week';
    saveState();
    renderBoard();
    return;
  }

  const category = target.closest('[data-category]');
  if (category) {
    state.libraryCategory = category.dataset.category;
    saveState();
    renderCategoryChips();
    renderClubBooks();
    return;
  }

  const qfilter = target.closest('[data-qfilter]');
  if (qfilter) {
    state.quoteFilter = qfilter.dataset.qfilter;
    saveState();
    renderQuotes();
    return;
  }

  const mfilter = target.closest('[data-mfilter]');
  if (mfilter) {
    state.myFilter = mfilter.dataset.mfilter;
    saveState();
    renderMyBooks();
    $$('#my-filters button').forEach((button) => {
      const active = button.dataset.mfilter === state.myFilter;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    return;
  }

  if (target.closest('#meeting-rsvp')) { toggleRsvp(); return; }

  /* التحكم بحجم الخط في شاشة الاقتباسات والمقالات */
  const fontBtn = target.closest('[data-font-target]');
  if (fontBtn) {
    const step = Number(fontBtn.dataset.fontStep) || 0;
    if (fontBtn.dataset.fontTarget === 'quote') {
      state.quoteFontSize = clamp((Number(state.quoteFontSize) || 19) + step, 14, 28);
    } else {
      state.articleReadFontSize = clamp((Number(state.articleReadFontSize) || 12) + step, 10, 20);
    }
    applyReadingFontSizes();
    saveState();
    return;
  }

  /* التحكم بحجم خط اقتباس بعينه (داخل كل اقتباس) */
  const fontQuote = target.closest('[data-font-quote]');
  if (fontQuote) {
    const quoteId = fontQuote.dataset.fontQuote;
    const step = Number(fontQuote.dataset.fontStep) || 0;
    const sizes = state.quoteFontSizes || {};
    const base = Number(sizes[quoteId] || state.quoteFontSize || 19);
    state.quoteFontSizes = { ...sizes, [quoteId]: clamp(base + step, 14, 28) };
    saveState();
    renderQuotes();
    renderHome();
    return;
  }

  /* التحكم بحجم خط مقال بعينه (داخل كل مقال وداخل القارئ) */
  const fontArticle = target.closest('[data-font-article]');
  if (fontArticle) {
    const articleId = fontArticle.dataset.fontArticle;
    const step = Number(fontArticle.dataset.fontStep) || 0;
    const sizes = state.articleFontSizes || {};
    const base = Number(sizes[articleId] || state.articleReadFontSize || 12);
    const next = clamp(base + step, 12, 30);
    state.articleFontSizes = { ...sizes, [articleId]: next };
    saveState();
    renderArticles();
    const reader = document.querySelector(`[data-reader-article="${CSS.escape(String(articleId))}"]`);
    if (reader) reader.style.setProperty('--reader-font', `${next}px`);
    return;
  }

  const actionEl = target.closest('[data-action]');
  if (!actionEl) return;
  const action = actionEl.dataset.action;
  const id = actionEl.dataset.id;

  const isGuest = !currentMember || currentMember.id === 'guest';
  const guestBlocked = new Set(['go-log', 'go-add-book-report', 'open-quote', 'open-article-compose', 'open-add-book', 'open-add-my-book', 'add-book', 'start-book', 'save-page', 'remove-book', 'reset-demo', 'like-quote', 'like-article', 'save-quote', 'save-article']);
  if (isGuest && guestBlocked.has(action)) {
    showGate();
    toast('سجّل دخولك بالبريد والرمز للتعديل والإضافة', 'user');
    return;
  }

  switch (action) {
    case 'open-gate':
    case 'open-gate-login':
      showGate('login');
      toast('سجّل دخولك بالبريد والرمز للتعديل والإضافة', 'user');
      break;
    case 'open-gate-register':
      showGate('register');
      toast('أنشئ حسابك الجديد للانضمام إلى نادي جليس', 'user');
      break;
    case 'open-join':
      openJoinSheet();
      break;
    case 'open-more':
      openMoreSheet();
      break;
    case 'open-guide':
      closeSheet();
      openGuideSheet();
      break;
    case 'reading-window':
      closeSheet();
      openReadingWindowSheet();
      break;
    case 'book-summaries':
      closeSheet();
      openBookSummariesSheet();
      break;
    case 'view-archive-photos':
      openArchivePhotosViewer(id);
      break;
    case 'edit-recorded-meeting':
      openRecordedMeetingComposer(id);
      break;
    case 'expand-meeting-description':
    case 'toggle-meeting-description': {
      const card = actionEl.closest('article');
      const paragraph = card ? card.querySelector('.recorded-meeting-description') : null;
      if (!paragraph) break;
      const expanded = paragraph.classList.toggle('is-expanded');
      const wrap = card.querySelector('.rm-desc');
      if (wrap) wrap.classList.toggle('is-expanded', expanded);
      const more = card.querySelector('.recorded-meeting-more');
      if (more) {
        more.textContent = expanded ? 'أقل' : 'اقرأ المزيد';
        more.classList.toggle('is-open', expanded);
      }
      paragraph.title = expanded ? 'اضغط للاختصار' : 'اضغط لعرض النص كاملًا';
      if (!expanded && card.scrollIntoView) card.scrollIntoView({ block: 'nearest' });
      break;
    }
    case 'organize-sheets':
      /* الإزالة من قائمة المزيد — يبقى الإجراء متاحًا من الخادم مباشرة */
      openSheetsOrganizer();
      break;
    case 'weekly-report':
      closeSheet();
      openWeeklyReportSheet();
      break;
    case 'open-reading-log':
      openReadingLogSheet();
      break;
    case 'open-week-leaderboard':
      openWeekLeaderboardSheet();
      break;
    case 'print-weekly-report': {
      const previous = document.getElementById('weekly-print-report');
      if (previous) previous.remove();
      const html = buildWeeklyPrintReport();
      if (!html) { toast('افتح قائمة الاسبوع أولًا', 'info'); break; }
      const host = document.createElement('div');
      host.id = 'weekly-print-report';
      host.innerHTML = html;
      document.body.appendChild(host);
      const cleanup = () => {
        window.removeEventListener('afterprint', cleanup);
        host.remove();
      };
      window.addEventListener('afterprint', cleanup, { once: true });
      window.print();
      setTimeout(cleanup, 2000);
      break;
    }
    case 'reset-week-data': {
      if (!isSupervisor()) { toast('غير مصرح', 'info'); break; }
      openConfirm({
        title: 'صفر أرقام الأسبوع الحالي',
        text: 'سيتم حذف قراءات الأسبوع الحالي فقط. الأسابيع المؤرشفة ورقم الأسبوع تبقى كما هي.',
        confirmLabel: 'نعم، صفر الأسبوع الحالي',
        danger: true,
        onConfirm: async () => {
          const anchor = await weekAnchor();
          const ws = toISO(startOfWeek(fromISO(anchor.date)));
          const we = toISO(addDays(fromISO(anchor.date), 6));
          const result = await cloudRequest('clearCurrentWeekEntries', { weekStart: ws, weekEnd: we, by: (currentMember && currentMember.name) || 'مشرف' });
          if (!result || result.success !== true) { toast('تعذر صفر الأسبوع الحالي', 'info'); return; }
          try { localStorage.removeItem(ENTRIES_CACHE_KEY); } catch (e) {}
          if (state) { state.entries = state.entries.filter((e) => !(e.date >= ws && e.date <= we)); saveState(); }
          toast('تم صفر أرقام الأسبوع الحالي فقط', 'check');
          closeSheet();
          setTimeout(() => openWeekLeaderboardSheet(), 340);
        }
      });
      break;
    }
    case 'previous-week': {
      if (!isSupervisor()) { toast('غير مصرح', 'info'); break; }
      openConfirm({
        title: 'الرجوع للاسبوع الماضي',
        text: 'سيصبح الأسبوع السابق هو الأسبوع المفتوح الحالي. الأسابيع المؤرشفة لا تتأثر.',
        confirmLabel: 'نعم، الرجوع',
        danger: false,
        onConfirm: async () => {
          const anchor = await weekAnchor();
          const currentNumber = anchor.number || 205;
          if (currentNumber <= 205) { toast('لا يوجد أسبوع سابق', 'info'); return; }
          const prevStart = toISO(addDays(fromISO(toISO(startOfWeek(fromISO(anchor.date)))), -7));
          const by = (currentMember && currentMember.name) || 'مشرف';
          await cloudRequest('saveWeekState', { date: prevStart, number: currentNumber - 1, by });
          try {
            localStorage.setItem(WEEK_ANCHOR_KEY, JSON.stringify({ date: prevStart, number: currentNumber - 1 }));
            localStorage.removeItem(ENTRIES_CACHE_KEY);
          } catch (e) {}
          clearWeekArchiveCache();
          toast('تم الرجوع للأسبوع الماضي', 'check');
          closeSheet();
          setTimeout(() => openWeekLeaderboardSheet(), 340);
        }
      });
      break;
    }
    case 'week-participants': {
      openWeekParticipantsSheet();
      break;
    }
    case 'open-week-archive': {
      openWeekArchiveSheet(actionEl.dataset.week);
      break;
    }
    case 'delete-weekly-entry': {
      if (!isSupervisor()) { toast('غير مصرح', 'info'); break; }
      const entryId = actionEl.dataset.id;
      const source = actionEl.dataset.source || 'entries';
      const card = actionEl.closest('.weekly-entry-card');
      openConfirm({
        title: 'حذف القراءة',
        text: 'هل أنت متأكد من الحذف',
        confirmLabel: 'نعم، حذف',
        danger: true,
        onConfirm: async () => {
          const result = await cloudRequest('deleteWeeklyEntry', {
            id: entryId, source, weekNo: actionEl.dataset.week || '',
            by: (currentMember && currentMember.name) || 'مشرف'
          });
          if (!result || result.success !== true) { toast('تعذر الحذف', 'info'); return; }
          if (source === 'archive') clearWeekArchiveCache();
          else { try { localStorage.removeItem(ENTRIES_CACHE_KEY); } catch (e) {} }
          toast('تم حذف القراءة', 'trash');
          if (card) card.remove();
        }
      });
      break;
    }
    case 'share-sheet': {
      const sheetKey = actionEl.dataset.sheet || 'weekly';
      const url = location.href.split('?')[0] + '?sheet=' + encodeURIComponent(sheetKey);
      await copyText(url);
      toast('تم نسخ رابط الصفحة', 'check');
      break;
    }
    case 'join-reading-program': {
      event.preventDefault();
      const href = actionEl.getAttribute('href') || PROGRAM_WHATSAPP_URL;
      closeSheet();
      toast('تم فتح رابط الانضمام إلى البرنامج', 'check');
      window.open(href, '_blank', 'noopener,noreferrer');
      break;
    }
function wrapCanvasText(ctx, text, maxWidth) {
  const out = [];
  String(text || '').split('\n').forEach((paragraph) => {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (!words.length) { out.push(''); return; }
    let line = '';
    words.forEach((word) => {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxWidth && line) { out.push(line); line = word; }
      else line = test;
    });
    if (line) out.push(line);
  });
  return out;
}

function canvasRoundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function loadShareImage(src) {
  return new Promise((resolve) => {
    if (!src) { resolve(null); return; }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function loadRemoteImage(url) {
  return new Promise((resolve) => {
    fetch(url).then((res) => res.blob()).then((blob) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(blob);
      img.onload = () => { resolve(img); URL.revokeObjectURL(objectUrl); };
      img.onerror = () => { resolve(null); URL.revokeObjectURL(objectUrl); };
      img.src = objectUrl;
    }).catch(() => resolve(null));
  });
}

function formatSummaryParagraphs(text) {
  const lines = String(text || '').split(/\n+/).map((line) => line.trim()).filter(Boolean);
  const out = [];
  lines.forEach((line) => {
    if (/^[•●\-]/.test(line)) {
      if (out.length && out[out.length - 1] !== '') out.push('');
      out.push(line);
      out.push('');
    } else {
      out.push(line);
    }
  });
  return out.join('\n');
}

async function buildSummaryShareCard(entry) {
  const W = 809;
  const PX = 2;
  const pad = 40;
  const cream = '#F4EBD6';
  const green = '#1E3A2B';
  const gold = '#C59B63';
  const ink = '#1E3A2B';
  if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (e) {} }

  const wantedTitle = normalizeName(entry.bookTitle || '');
  const matchedBook = (state && (state.clubBooks || []).find((b) => normalizeName(b.title || '') === wantedTitle))
    || BOOKS.find((b) => normalizeName(b.title || '') === wantedTitle) || null;
  const author = String(
    entry.bookAuthor
    || (((state && state.clubBooks) || []).find((b) => normalizeName(b.title || '') === wantedTitle) || {}).author
    || (BOOKS.find((b) => normalizeName(b.title || '') === wantedTitle) || {}).author
    || (((state && state.myBooks) || []).find((b) => normalizeName(b.title || '') === wantedTitle) || {}).author
    || ''
  ).trim();
  const qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=12&data=' + encodeURIComponent('https://jjalees.com/');
  const [logo, enmaaLogo, cover, qrImage] = await Promise.all([
    loadShareImage('logo-dark.png'),
    loadShareImage('assets/images/enmaa-logo.png?v=r175'),
    loadShareImage((entry.image || (matchedBook && matchedBook.coverImage)) ? imageThumb(entry.image || (matchedBook && matchedBook.coverImage), 1200) : ''),
    loadRemoteImage(qrUrl)
  ]);

  const titleFont = '800 52px "IBM Plex Sans Arabic", Tajawal, Tahoma, sans-serif';
  const bodyFont = '400 23px "IBM Plex Sans Arabic", Tajawal, Tahoma, sans-serif';
  const headingFont = '800 30px "IBM Plex Sans Arabic", Tajawal, Tahoma, sans-serif';
  const measure = document.createElement('canvas').getContext('2d');
  const coverW = 180;
  const titleLines = wrapCanvasText(Object.assign(measure, { font: titleFont }), entry.bookTitle || 'كتاب', W - pad * 2 - coverW - 40).slice(0, 2);
  const bodyLines = wrapCanvasText(Object.assign(measure, { font: bodyFont }), formatSummaryParagraphs(entry.summary || ''), W - pad * 2);

  const headerH = 150;
  const heroY = headerH + 24;
  const heroH = Math.max(cover ? 470 : 300, 170 + titleLines.length * 70 + (author ? 110 : 0));
  const coverH = Math.round(heroH * 0.6);
  const sectionY = heroY + heroH + 48;
  const bodyTop = sectionY + 58;
  const lineH = 44;
  const bodyH = bodyLines.reduce((sum, line) => sum + (line ? lineH : lineH * 0.55), 0);
  const footY = bodyTop + bodyH + 54;
  const H = footY + 190;

  const canvas = document.createElement('canvas');
  canvas.width = W * PX;
  canvas.height = H * PX;
  const ctx = canvas.getContext('2d');
  ctx.scale(PX, PX);
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';

  // الخلفية والإطار الذهبي
  ctx.fillStyle = cream;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.strokeStyle = 'rgba(197,155,99,.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(19, 19, W - 38, H - 38);

  // الشعارات
  if (logo) {
    const lh = 100;
    const lw = Math.min(320, lh * (logo.width / logo.height));
    ctx.drawImage(logo, W - pad - lw, 18, lw, lh);
  }
  // شعار أنماء الأصلي — ملف شفاف مطابق تمامًا للصورة المرفقة
  if (enmaaLogo) {
    const eh = 100;
    const ew = eh * (enmaaLogo.width / enmaaLogo.height);
    ctx.drawImage(enmaaLogo, pad, 18, ew, eh);
  }
  ctx.fillStyle = 'rgba(197,155,99,.7)';
  ctx.fillRect(pad, headerH - 8, W - pad * 2, 2);
  ctx.textAlign = 'center';
  ctx.fillStyle = gold;
  ctx.font = '800 22px "IBM Plex Sans Arabic", Tahoma, sans-serif';
  ctx.fillText('ملخص كتاب', W / 2, headerH + 2);

  // البطاقة الخضراء بإطارين
  ctx.fillStyle = green;
  canvasRoundRect(ctx, pad, heroY, W - pad * 2, heroH, 28);
  ctx.fill();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2;
  canvasRoundRect(ctx, pad + 4, heroY + 4, W - pad * 2 - 8, heroH - 8, 25);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(248,245,238,.55)';
  ctx.lineWidth = 1;
  canvasRoundRect(ctx, pad + 10, heroY + 10, W - pad * 2 - 20, heroH - 20, 20);
  ctx.stroke();

  // الغلاف على اليسار
  if (cover) {
    const cw = coverW;
    const ch = coverH;
    const cx = pad + 34;
    const cy = heroY + (heroH - ch) / 2;
    ctx.save();
    ctx.translate(cx + cw / 2, cy + ch / 2);
    const x = -cw / 2;
    const y = -ch / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.38)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetX = -6;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#fff';
    canvasRoundRect(ctx, x, y, cw, ch, 8);
    ctx.fill();
    ctx.restore();
    ctx.save();
    canvasRoundRect(ctx, x, y, cw, ch, 8);
    ctx.clip();
    const scale = Math.min(cw / cover.width, ch / cover.height);
    const dw = cover.width * scale;
    const dh = cover.height * scale;
    ctx.drawImage(cover, x + (cw - dw) / 2, y + (ch - dh) / 2, dw, dh);
    ctx.restore();
    const spine = ctx.createLinearGradient(x, 0, x + 18, 0);
    spine.addColorStop(0, 'rgba(0,0,0,.45)');
    spine.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spine;
    ctx.fillRect(x, y, 18, ch);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    canvasRoundRect(ctx, x, y, cw, ch, 8);
    ctx.stroke();
    ctx.restore();
  }

  // العنوان والمؤلف داخل البطاقة الخضراء
  const titleX = cover ? W - pad - 34 : W / 2;
  const titleY = cover ? heroY + 42 : heroY + Math.max(40, (heroH - titleLines.length * 70) / 2 - 20);
  ctx.textAlign = cover ? 'right' : 'center';
  ctx.fillStyle = '#F8F5EE';
  ctx.font = titleFont;
  titleLines.forEach((line, i) => ctx.fillText(line, titleX, titleY + i * 70));
  if (author) {
    const authorTop = cover ? heroY + 52 + titleLines.length * 70 : heroY + heroH - 128;
    const dividerRight = cover ? titleX : titleX + Math.min(150, ctx.measureText(author).width / 2 + 40);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(dividerRight - 110, authorTop);
    ctx.lineTo(dividerRight, authorTop);
    ctx.stroke();
    ctx.textAlign = cover ? 'right' : 'center';
    ctx.fillStyle = '#E3C393';
    ctx.font = '700 20px "IBM Plex Sans Arabic", Tahoma, sans-serif';
    ctx.fillText('تأليف', cover ? titleX : titleX, authorTop + 16);
    ctx.fillStyle = '#F8F5EE';
    ctx.font = '800 32px "IBM Plex Sans Arabic", Tahoma, sans-serif';
    ctx.fillText(author, titleX, authorTop + 50);
  }

  // عنوان القسم
  ctx.textAlign = 'right';
  ctx.fillStyle = green;
  ctx.font = headingFont;
  ctx.fillText('ملخص الكتاب', W - pad, sectionY);
  ctx.fillStyle = 'rgba(197,155,99,.8)';
  ctx.fillRect(pad, sectionY + 42, W - pad * 2, 2);

  // النص
  ctx.fillStyle = ink;
  ctx.font = bodyFont;
  let y = bodyTop;
  bodyLines.forEach((line) => {
    if (!line) { y += lineH * 0.55; return; }
    ctx.fillText(line, W - pad, y);
    y += lineH;
  });

  // التذييل
  ctx.fillStyle = 'rgba(197,155,99,.8)';
  ctx.fillRect(pad, footY - 14, W - pad * 2, 2);
  const qrSize = 140;
  const qrX = pad;
  const qrY = footY + 8;
  ctx.fillStyle = '#FFFDF8';
  canvasRoundRect(ctx, qrX, qrY, qrSize, qrSize, 12);
  ctx.fill();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2;
  canvasRoundRect(ctx, qrX, qrY, qrSize, qrSize, 12);
  ctx.stroke();
  if (qrImage) ctx.drawImage(qrImage, qrX + 10, qrY + 10, qrSize - 20, qrSize - 20);
  ctx.textAlign = 'right';
  ctx.fillStyle = green;
  ctx.font = '800 27px "IBM Plex Sans Arabic", Tahoma, sans-serif';
  ctx.fillText('امسح للدخول', W - pad - 170, qrY + 6);
  ctx.fillText('إلى الموقع', W - pad - 170, qrY + 42);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W - pad - 240, qrY + 82);
  ctx.lineTo(W - pad - 170, qrY + 82);
  ctx.stroke();
  ctx.fillStyle = gold;
  ctx.font = '800 22px Tahoma, sans-serif';
  ctx.fillText('jjalees.com', W - pad - 170, qrY + 94);

  return await new Promise((resolve) => {
    canvas.toBlob((blob) => {
      resolve(blob ? new File([blob], 'book-summary.png', { type: 'image/png' }) : null);
    }, 'image/png');
  });
}

async function buildSummaryShareFile(entry) {
  const W = 800;
  const pad = 48;
  const cream = '#F8F3E6';
  const green = '#173227';
  const gold = '#C59B63';
  const ink = '#1E3A2B';
  if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (e) {} }
  const [logo, cover, qrImage] = await Promise.all([
    loadShareImage('logo-dark.png'),
    loadShareImage(entry.image ? imageThumb(entry.image, 900) : ''),
    loadRemoteImage('https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=' + encodeURIComponent(location.href.split('?')[0] + '?sheet=summaries'))
  ]);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';

  const titleFont = '700 34px "IBM Plex Sans Arabic", Tahoma, sans-serif';
  const bodyFont = '400 22px "IBM Plex Sans Arabic", Tahoma, sans-serif';
  const smallFont = '700 18px "IBM Plex Sans Arabic", Tahoma, sans-serif';
  ctx.font = bodyFont;
  const bodyLines = wrapCanvasText(ctx, entry.summary || entry.bookAuthor || '', W - pad * 2);
  const titleLines = wrapCanvasText(ctx, entry.bookTitle || 'كتاب', W - pad * 2 - (cover ? 250 : 0));
  const lineH = 38;
  const heroH = Math.max(230, cover ? 360 : 0, 130 + titleLines.length * 46 + 60);
  const bodyH = bodyLines.length * lineH + 20;
  const H = Math.max(760, 150 + 42 + heroH + 60 + bodyH + 150);
  canvas.width = W;
  canvas.height = H;

  ctx.fillStyle = cream;
  ctx.fillRect(0, 0, W, H);

  // الهوية في الأعلى — شعارات أصلية
  if (logo) {
    const lh = 72;
    const lw = Math.min(260, lh * (logo.width / logo.height));
    ctx.drawImage(logo, W - pad - lw, 18, lw, lh);
  } else {
    ctx.textAlign = 'right';
    ctx.fillStyle = green;
    ctx.font = '800 28px "IBM Plex Sans Arabic", Tahoma, sans-serif';
    ctx.fillText('نادي جليس', W - pad, 26);
  }
  // شعار جمعية التنمية الاجتماعية الأهلية بالمريدسية (أنماء)
  const strokeColors = ['#7B5C8E', '#D8478A', '#9BCB3C', '#1AA39B', '#8A8A8A'];
  strokeColors.forEach((color, i) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pad + i * 14, 72);
    ctx.lineTo(pad + i * 14 + 24, 22);
    ctx.stroke();
  });
  ctx.textAlign = 'left';
  ctx.direction = 'rtl';
  const letters = [
    { t: 'ا', c: '#7B5C8E' }, { t: 'ن', c: '#D8478A' },
    { t: 'م', c: '#9BCB3C' }, { t: 'ا', c: '#1AA39B' }, { t: 'ء', c: '#8A8A8A' }
  ];
  ctx.font = '800 24px Tahoma, sans-serif';
  let lx = pad + 104;
  for (let i = letters.length - 1; i >= 0; i -= 1) {
    ctx.fillStyle = letters[i].c;
    ctx.fillText(letters[i].t, lx, 82);
    lx -= ctx.measureText(letters[i].t).width + 1;
  }
  ctx.direction = 'ltr';
  ctx.fillStyle = '#8A8A8A';
  ctx.font = '700 15px Tahoma, sans-serif';
  ctx.fillText('enmaa.C', pad + 6, 108);
  ctx.direction = 'rtl';
  ctx.font = '400 11px Tahoma, sans-serif';
  ctx.fillStyle = '#8A8A8A';
  ctx.fillText('لجنة التنمية الاجتماعية الأهلية', pad + 6, 128);
  ctx.fillText('بالمريدسية', pad + 6, 144);
  ctx.fillStyle = 'rgba(197,155,99,.6)';
  ctx.fillRect(pad, 158, W - pad * 2, 2);

  // عنوان القسم
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = gold;
  ctx.font = smallFont;
  ctx.fillText('ملخص كتاب', W / 2, 170);

  // البطاقة الخضراء
  const heroY = 190;
  ctx.fillStyle = green;
  canvasRoundRect(ctx, pad, heroY, W - pad * 2, heroH, 24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(197,155,99,.7)';
  ctx.lineWidth = 2;
  canvasRoundRect(ctx, pad + 6, heroY + 6, W - pad * 2 - 12, heroH - 12, 19);
  ctx.stroke();

  const coverW = 210;
  const titleAreaRight = cover ? W - pad - coverW - 28 : W - pad - 36;
  const titleCenter = W / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F8F5EE';
  ctx.font = titleFont;
  titleLines.forEach((line, i) => ctx.fillText(line, titleCenter, heroY + 34 + i * 46));
  const authorY = heroY + 40 + titleLines.length * 46;
  ctx.strokeStyle = gold;
  ctx.beginPath();
  ctx.moveTo(titleCenter - 70, authorY);
  ctx.lineTo(titleCenter + 70, authorY);
  ctx.stroke();
  ctx.fillStyle = '#E3C393';
  ctx.font = smallFont;
  ctx.fillText('تأليف', titleCenter, authorY + 14);
  ctx.fillStyle = '#F8F5EE';
  ctx.font = '700 24px "IBM Plex Sans Arabic", Tahoma, sans-serif';
  ctx.fillText(entry.bookAuthor || '', titleCenter, authorY + 44);

  if (cover) {
    const cw = coverW;
    const ch = Math.min(heroH - 44, 310);
    const cx = W - pad - cw;
    const cy = heroY + (heroH - ch) / 2;
    ctx.save();
    ctx.translate(cx + cw / 2, cy + ch / 2);
    ctx.rotate(-0.055);
    const x = -cw / 2;
    const y = -ch / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.35)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = -6;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#fff';
    canvasRoundRect(ctx, x, y, cw, ch, 8);
    ctx.fill();
    ctx.restore();
    ctx.save();
    canvasRoundRect(ctx, x, y, cw, ch, 8);
    ctx.clip();
    const scale = Math.max(cw / cover.width, ch / cover.height);
    const dw = cover.width * scale;
    const dh = cover.height * scale;
    ctx.drawImage(cover, x + (cw - dw) / 2, y + (ch - dh) / 2, dw, dh);
    ctx.restore();
    const spine = ctx.createLinearGradient(x, 0, x + 16, 0);
    spine.addColorStop(0, 'rgba(0,0,0,.42)');
    spine.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spine;
    ctx.fillRect(x, y, 16, ch);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    canvasRoundRect(ctx, x, y, cw, ch, 8);
    ctx.stroke();
    ctx.restore();
  }

  // عنوان الملخص
  const bodyTop = heroY + heroH + 46;
  ctx.textAlign = 'right';
  ctx.fillStyle = green;
  ctx.font = '800 26px "IBM Plex Sans Arabic", Tahoma, sans-serif';
  ctx.fillText('ملخص الكتاب', W - pad, bodyTop);
  ctx.fillStyle = 'rgba(197,155,99,.6)';
  ctx.fillRect(pad, bodyTop + 36, W - pad * 2, 2);

  // النص
  ctx.fillStyle = ink;
  ctx.font = bodyFont;
  bodyLines.forEach((line, i) => ctx.fillText(line, W - pad, bodyTop + 58 + i * lineH));

  // التذييل
  const footY = H - 108;
  ctx.fillStyle = 'rgba(197,155,99,.6)';
  ctx.fillRect(pad, footY - 18, W - pad * 2, 2);
  const qrX = pad;
  const qrY = footY;
  const qrSize = 78;
  ctx.fillStyle = '#fff';
  ctx.fillRect(qrX, qrY, qrSize, qrSize);
  if (qrImage) ctx.drawImage(qrImage, qrX, qrY, qrSize, qrSize);
  else {
    ctx.fillStyle = green;
    let seed = 7;
    for (let r = 0; r < 21; r += 1) {
      for (let c = 0; c < 21; c += 1) {
        seed = (seed * 31 + r * 17 + c * 13) % 101;
        const finder = (r < 7 && c < 7) || (r < 7 && c > 13) || (r > 13 && c < 7);
        if (finder || seed > 52) ctx.fillRect(qrX + 4 + c * 3.3, qrY + 4 + r * 3.3, 3.1, 3.1);
      }
    }
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = green;
  ctx.font = '800 22px "IBM Plex Sans Arabic", Tahoma, sans-serif';
  ctx.fillText('امسح للدخول إلى الموقع', W - pad - 100, footY + 4);
  ctx.fillStyle = gold;
  ctx.font = '800 18px Tahoma, sans-serif';
  ctx.fillText('jjalees.com', W - pad - 100, footY + 38);

  return await new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) { resolve(null); return; }
      resolve(new File([blob], 'book-summary.png', { type: 'image/png' }));
    }, 'image/png');
  });
}

    case 'share-book-summary': {
      const entry = bookSummariesCache.find((s) => String(s.id) === String(id)) || null;
      const card = actionEl.closest('.book-summary-row');
      const title = (entry && entry.bookTitle) || (card && card.querySelector('.ar-title') ? card.querySelector('.ar-title').textContent.trim() : 'ملخص كتاب');
      const author = (entry && entry.bookAuthor) || (card && card.querySelector('.book-summary-author') ? card.querySelector('.book-summary-author').textContent.trim() : '');
      const url = location.href.split('?')[0] + '?sheet=summaries';
      const text = `ملخص كتاب: ${title}${author ? ' — ' + author : ''}\n${url}`;
      const payload = { title: `ملخص: ${title}`, text, url };
      if (entry && navigator.share) {
        try {
          const file = await buildSummaryShareCard(entry);
          if (file && (!navigator.canShare || navigator.canShare({ files: [file] }))) payload.files = [file];
        } catch (e) { /* المشاركة بالنص تبقى متاحة */ }
      }
      try {
        if (navigator.share) await navigator.share(payload);
        else await copyText(text);
        toast('تمت مشاركة الملخص', 'share');
      } catch (e) {
        try { await copyText(text); toast('تم نسخ نص المشاركة', 'share'); }
        catch (e2) { toast('تعذرت المشاركة', 'info'); }
      }
      break;
    }
    case 'start-new-week': {
      if (!isSupervisor()) { toast('غير مصرح', 'info'); break; }
      openConfirm({
        title: 'بدء أسبوع جديد',
        text: 'هل أنت متأكد من بداية أسبوع جديد؟ ستُؤرشف قراءات الأسبوع الحالي مع الكتاب والمؤلف والفكرة والصورة، ثم يبدأ الأسبوع الجديد.',
        confirmLabel: 'نعم، ابدأ الأسبوع الجديد',
        danger: false,
        onConfirm: async () => {
          const validation = await cloudRequest('validateSession');
          if (!validation || validation.success !== true || !validation.member) {
            toast('انتهت الجلسة، سجّل الدخول من جديد ثم حاول', 'info');
            return;
          }
          const serverRole = String(validation.member.role || '').toLowerCase();
          if (serverRole !== 'supervisor' && serverRole !== 'admin') {
            toast('الجلسة الحالية ليست مشرفًا — سجّل الدخول بحساب المشرف', 'info');
            return;
          }
          const anchor = await weekAnchor();
          const result = await cloudRequest('startNewWeek', {
            weekNo: anchor.number || 205, by: (currentMember && currentMember.name) || 'مشرف'
          });
          if (!result || result.success !== true) {
            const code = result && result.code;
            const raw = String((result && result.error) || '');
            if (code === 'NOT_SUPERVISOR') toast('بدء الأسبوع الجديد متاح للمشرفين فقط', 'info');
            else if (code === 'NO_SESSION') toast('انتهت الجلسة، سجّل الدخول من جديد', 'info');
            else if (code === 'WEEK_STATE_MISSING') toast('لم أجد حالة الأسبوع الحالي في الخادم', 'info');
            else if (code === 'WEEK_STATE_CONFLICT' || code === 'WEEK_NUMBER_MISSING') toast(raw || 'رقم الأسبوع غير متطابق، أعد فتح الصفحة', 'info');
            else if (code === 'ARCHIVE_FAILED') toast('تعذر أرشفة بيانات المشاركين: ' + raw, 'info');
            else if (/timeout|abort|fetch|network/i.test(raw)) toast('تعذر الاتصال بالخادم، حاول مرة أخرى', 'info');
            else toast(raw || 'تعذر بدء الأسبوع الجديد', 'info');
            return;
          }
          const nextNumber = result.nextWeekNo || (anchor.number || 205) + 1;
          const nextDate = result.nextWeekStart || toISO(startOfWeek());
          clearWeekArchiveCache();
          try {
            localStorage.setItem(WEEK_ANCHOR_KEY, JSON.stringify({ date: nextDate, number: nextNumber }));
            localStorage.removeItem(ENTRIES_CACHE_KEY);
          } catch (e) {}
          toast(result.message || `تم أرشفة الأسبوع ${anchor.number} وبدء الأسبوع ${nextNumber}`, 'check');
          closeSheet();
          setTimeout(() => openWeekLeaderboardSheet(), 340);
        }
      });
      break;
    }
    case 'competitions-only':
      openCompetitionsSheet();
      break;
    case 'open-competition-detail':
      openCompetitionDetail(id);
      break;
    case 'open-competition-join':
      openCompetitionJoinSheet(id);
      break;
    case 'open-activity-program': {
      const idx = Number(actionEl.dataset.index) || 0;
      const active = document.querySelector('.sheet-head h2');
      const item = CLUB_ACTIVITY_GROUPS.reduce((all, g) => all.concat(g.items), []).find((e) => e.title === (active ? active.textContent.trim() : ''));
      const result = await cloudRequest('getActivities');
      const rows = (result && Array.isArray(result.activities)) ? result.activities : [];
      const row = rows.find((r) => item && r.id === item.id);
      let list = (row && Array.isArray(row.items)) ? row.items : (item ? item.items : []);
      if (item && item.id === 'offline-3') {
        list = list.filter((line) => normalizeName(parseActivityItem(line).title || '') === normalizeName('خلاصات الكتب'));
      }
      const program = parseActivityItem(list[idx]);
      const name = program.title || 'تفاصيل البرنامج';
      openSheet(`
        ${sheetHead(name, 'تفاصيل البرنامج', { back: true })}
        <div class="activity-detail">
          ${program.image ? `<img class="activity-program-image" src="${esc(imageThumb(program.image, 900))}" alt="${esc(name)}">` : ''}
          ${program.details && program.details !== program.title ? `<p class="activity-detail-text" style="white-space:pre-wrap">${esc(program.details)}</p>` : ''}
          ${item && item.id === 'offline-3' ? `<a class="activity-join-link" href="${esc(program.whatsapp || PROGRAM_WHATSAPP_URL)}" target="_blank" rel="noopener noreferrer" data-action="join-reading-program">انضم</a>` : ''}
        </div>`, null, { backTo: () => openActivityDetails(item || CLUB_ACTIVITY_GROUPS[0].items[0], row || null) });
      break;
    }
    case 'add-weekly-report':
      openWeeklyReportComposer();
      break;
    case 'weekly-archive':
      weeklyReportsMode = weeklyReportsMode === 'archive' ? 'recent' : 'archive';
      renderWeeklyReports();
      break;
    case 'open-weekly-report':
      openWeeklyReportViewer(id);
      break;
    case 'weekly-clear': {
      break;
    }
    case 'delete-weekly-report': {
      if (!isSupervisor()) { toast('غير مصرح', 'info'); break; }
      const report = weeklyReportsCache.find((item) => String(item.id) === String(id));
      openConfirm({
        title: 'حذف التقرير الأسبوعي',
        text: `سيُحذف ${report ? weeklyReportLabel(report) : 'هذا التقرير'} من القائمة.`,
        confirmLabel: 'حذف',
        onConfirm: async () => {
          const result = await cloudRequest('deleteWeeklyReport', { id, by: (currentMember && currentMember.name) || 'مشرف' });
          if (!result || result.success !== true) { toast('تعذر حذف التقرير', 'info'); return; }
          toast('تم حذف التقرير', 'trash');
          closeSheet();
          setTimeout(() => openWeeklyReportSheet(), 340);
        }
      });
      break;
    }
    case 'open-reading-window':
      openReadingWindowViewer(id);
      break;
    case 'open-selection-image': {
      openSelectionImageViewer(actionEl.dataset.src, actionEl.dataset.key || '');
      break;
    }
    case 'download-selection-images': {
      if (!isSupervisor()) { toast('غير مصرح', 'info'); break; }
      const dlKey = actionEl.dataset.key === 'windows' ? 'windows' : (actionEl.dataset.key === 'lists' ? 'lists' : 'quotes');
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.multiple = true;
      input.style.display = 'none';
      document.body.appendChild(input);
      input.addEventListener('change', async () => {
        const files = Array.from(input.files || []);
        input.remove();
        if (!files.length) return;
        toast('جاري رفع ' + toAr(files.length) + ' صورة…', 'check');
        let saved = 0;
        for (const file of files) {
          try {
            const imageData = await prepareUploadImage(file);
            if (dlKey === 'windows') {
              const result = await cloudRequest('saveSelectionWindow', {
                id: 'tip-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
                title: 'نافذة قرائية',
                body: '',
                image: imageData,
                createdAt: Date.now(),
                createdBy: (currentMember && currentMember.name) || 'مشرف'
              });
              if (result && result.success === true) saved++;
              else if (files.length === 1) toast((result && (result.message || result.error)) || 'تعذر رفع النافذة القرائية', 'info');
            } else if (dlKey === 'lists') {
              try {
                const r = await cloudRequest('uploadImagesToDrive', { key: 'lists', images: [imageData] });
                if (r && r.success === true) saved++;
              } catch (e) { /* تجاهل */ }
            } else {
              const result = await cloudRequest('saveSelectionQuote', {
                id: 'sel-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
                image: imageData,
                createdAt: Date.now(),
                by: (currentMember && currentMember.name) || 'مشرف'
              });
              if (result && result.success === true) saved++;
            }
          } catch (e) { /* تجاهل */ }
        }
        toast('تم رفع ' + toAr(saved) + ' من ' + toAr(files.length) + ' صورة', saved === files.length ? 'check' : 'info');
        const panel = document.querySelector('#selections-panel');
        if (panel) {
          if (dlKey === 'windows') renderSelectionsWindows(panel);
          else renderSelectionsQuotes(panel);
        }
      });
      input.click();
      break;
    }
    case 'delete-all-selections': {
      if (!isSupervisor()) { toast('غير مصرح', 'info'); break; }
      openConfirm({
        title: 'حذف كل مختارات النادي',
        text: 'سيتم حذف جميع الاقتباسات المختارة والنوافذ القرائية. لا يمكن التراجع.',
        confirmLabel: 'حذف الكل',
        danger: true,
        onConfirm: async () => {
          await cloudRequest('deleteAllSelectionQuotes', { by: (currentMember && currentMember.name) || 'مشرف' });
          await cloudRequest('deleteAllReadingTips', { by: (currentMember && currentMember.name) || 'مشرف' });
          selectionQuotesCache = [];
          readingTipsCache = [];
          toast('تم حذف جميع مختارات النادي', 'trash');
          const panel = document.querySelector('#selections-panel');
          const activeTab = document.querySelector('#selections-tabs .chip-filter.active')?.dataset.selectionTab || 'quotes';
          if (panel) {
            if (activeTab === 'windows') renderSelectionsWindows(panel);
            else renderSelectionsQuotes(panel);
          }
        }
      });
      break;
    }
    case 'delete-selected-items': {
      if (!isSupervisor()) { toast('غير مصرح', 'info'); break; }
      const selectedKey = actionEl.dataset.key === 'windows' ? 'windows' : (actionEl.dataset.key === 'lists' ? 'lists' : 'quotes');
      const ids = Array.from(document.querySelectorAll('#selections-panel input[data-selection-id]:checked')).map((input) => input.dataset.selectionId);
      if (!ids.length) { toast('حدد العناصر المراد حذفها أولًا', 'info'); break; }
      const action = selectedKey === 'windows' ? 'deleteReadingItems' : 'deleteSelectionItems';
      const result = await cloudRequest(action, { key: selectedKey, ids, by: (currentMember && currentMember.name) || 'مشرف' });
      if (!result || result.success !== true) { toast('تعذر حذف العناصر المحددة', 'info'); break; }
      toast('تم حذف ' + toAr(result.removed || ids.length) + ' عنصر', 'trash');
      const panel = document.querySelector('#selections-panel');
      if (panel) {
        if (selectedKey === 'windows') renderSelectionsWindows(panel);
        else if (selectedKey === 'lists') renderSelectionsLists(panel);
        else renderSelectionsQuotes(panel);
      }
      break;
    }
    case 'delete-selection-image': {
      if (!isSupervisor()) { toast('غير مصرح', 'info'); break; }
      const key = actionEl.dataset.key === 'windows' ? 'windows' : 'quotes';
      openConfirm({
        title: 'حذف الصورة',
        text: 'سيُزال هذا الملف من المجلد في Drive.',
        confirmLabel: 'حذف',
        onConfirm: async () => {
          const result = await cloudRequest('deleteSelectionImage', { id, key });
          if (!result || result.success !== true) { toast('تعذر الحذف', 'info'); return; }
          invalidateSelectionImages(key);
          toast('تم حذف الصورة', 'trash');
          const tabKey = key === 'windows' ? 'windows' : 'quotes';
          closeSheet();
          setTimeout(() => openClubSelectionsSheet(tabKey), 340);
        }
      });
      break;
    }
    case 'load-more-selection-images': {
      const key = actionEl.dataset.key === 'windows' ? 'windows' : 'quotes';
      const tabKey = key === 'windows' ? 'windows' : 'quotes';
      await ensureSelectionImages(key, { reset: false });
      closeSheet();
      setTimeout(() => openClubSelectionsSheet(tabKey), 340);
      break;
    }
    case 'member-stats':
      closeSheet();
      openMemberStatsSheet();
      break;
    case 'open-consultations':
      openConsultationsSheet();
      break;
    case 'view-members':
      openMembersSheet();
      break;
    case 'view-join-requests':
      openJoinRequestsSheet();
      break;
    case 'join-accept':
      setJoinRequestStatus(actionEl, 'accepted');
      break;
    case 'join-reject':
      setJoinRequestStatus(actionEl, 'rejected');
      break;
    case 'member-accept':
      setMemberAccountStatus(actionEl, 'active');
      break;
    case 'member-reject':
      setMemberAccountStatus(actionEl, 'rejected');
      break;
    case 'toggle-consultant': {
      if (!isSupervisor()) { toast('غير مصرح', 'info'); break; }
      const row = Number(actionEl.dataset.row);
      const currently = actionEl.dataset.consultant === 'true';
      const newStatus = !currently;
      openConfirm({
        title: 'هل أنت متأكد من هذا الإجراء؟',
        text: newStatus
          ? 'سيصبح العضو مستشارًا، ويستطيع المشاركة بالإجابة على استشارات الأعضاء.'
          : 'سيُلغى إشراف العضو، وسيعود عضوًا عاديًا.',
        confirmLabel: 'تأكيد',
        danger: false,
        onConfirm: () => {
          cloudRequest('setConsultantStatus', { row, isConsultant: newStatus, by: (currentMember && currentMember.name) || 'مشرف' })
            .then((result) => {
              if (result && result.success === true) {
                toast(newStatus ? 'تمت ترقية العضو إلى مستشار استشارات' : 'تم إلغاء ترقية المستشار', 'check');
                refreshJoinRequests();
                const membersList = document.querySelector('#members-list');
                if (membersList) loadApprovedMembers(document.querySelector('.sheet-root') || document);
              } else {
                toast(cleanServerError(result, 'تعذر تحديث الترقية'), 'info');
              }
            })
            .catch(() => toast('تعذر تحديث الترقية', 'info'));
        }
      });
      break;
    }
    case 'toggle-supervisor': {
      if (!isSupervisor()) { toast('غير مصرح', 'info'); break; }
      const row = Number(actionEl.dataset.row);
      const currently = actionEl.dataset.supervisor === 'true';
      openConfirm({
        title: 'هل أنت متأكد من هذا الإجراء؟',
        text: currently
          ? 'سيُلغى إشراف العضو، وستعود صلاحياته عضوًا عاديًا.'
          : 'سيصبح العضو مشرفًا للنادي، وله كامل صلاحيات الإدارة.',
        confirmLabel: 'تأكيد',
        danger: false,
        onConfirm: () => {
          cloudRequest('setSupervisorStatus', { row, isSupervisor: !currently, by: (currentMember && currentMember.name) || 'مشرف' })
            .then((result) => {
              if (result && result.success === true) {
                toast(result.message || (currently ? 'أُلغي إشراف العضو' : 'أصبح العضو مشرفًا للنادي'), 'check');
                const membersList = document.querySelector('#members-list');
                if (membersList) loadApprovedMembers(document.querySelector('.sheet-root') || document);
                refreshApprovedMembersCache();
              } else {
                toast(cleanServerError(result, 'تعذر تحديث الإشراف'), 'info');
              }
            })
            .catch(() => toast('تعذر تحديث الإشراف', 'info'));
        }
      });
      break;
    }
    case 'ban-member': {
      if (!isSupervisor()) { toast('الطرد للمشرفين فقط', 'info'); break; }
      const row = Number(actionEl.dataset.row);
      const memberName = actionEl.dataset.name || 'العضو';
      openConfirm({
        title: 'هل أنت متأكد من هذا الإجراء؟',
        text: `سيُمنع «${memberName}» من الدخول بنفس البريد أو رقم الجوال، ولن يستطيع التسجيل مرة أخرى.`,
        confirmLabel: 'تأكيد',
        danger: true,
        onConfirm: async () => {
          const result = await cloudRequest('banMember', { row, banned: true, by: (currentMember && currentMember.name) || 'مشرف' });
          if (!result || result.success !== true) {
            toast(cleanServerError(result, 'تعذر طرد العضو'), 'info');
            return;
          }
          toast(result.message || 'تم طرد العضو', 'trash');
          const membersList = document.querySelector('#members-list');
          if (membersList) loadApprovedMembers(document.querySelector('.sheet-root') || document);
          refreshApprovedMembersCache();
        }
      });
      break;
    }
    case 'go-home':
      go('home');
      break;
    case 'reader-home':
      closeSheet();
      setTimeout(() => go('home'), 180);
      break;
    case 'notifications':
      openNotificationsSheet();
      break;
    case 'open-profile':
      profileReturn = currentScreen;
      go('profile');
      break;
    case 'open-member-profile':
      openMemberProfileSheet(actionEl.dataset.name || '');
      break;
    case 'profile-back':
      go(profileReturn || 'home');
      break;
    case 'go-log':
      if (!canUseReadingLog()) { toast('سجل القراءة مخصص للأعضاء فقط', 'info'); break; }
      go('readings');
      showReadingsPane('log');
      setTimeout(() => {
        const form = $('#log-form');
        if (form) form.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 180);
      break;
    case 'go-add-book-report':
      state.libraryPane = 'club';
      go('library');
      setTimeout(openAddBook, 180);
      break;
    case 'go-board':
      go('readings');
      showReadingsPane('board');
      break;
    case 'go-quotes':
      go('quotes');
      break;
    case 'go-library':
      go('library');
      break;
    case 'go-articles':
      go('articles');
      break;
    case 'focus-search':
      go('library');
      showLibraryPane('club');
      setTimeout(() => { const input = $('#club-search'); if (input) input.focus(); }, 200);
      break;
    case 'open-quote':
      openQuoteComposer();
      break;
    case 'add-quote-from-book': {
      const book = getBook(id) || (state.clubBooks || []).find((b) => String(b.id) === String(id));
      closeSheet();
      openQuoteComposer(id, book ? book.title : '');
      break;
    }
    case 'open-article-compose':
      openArticleComposer();
      break;
    case 'articles-clear': {
      break;
    }
    case 'open-add-book':
      openAddBook();
      break;
    case 'manage-library-categories':
      openLibraryCategoryManager();
      break;
    case 'add-library-category':
      openLibraryCategoryEditor();
      break;
    case 'rename-library-category': {
      let categoryName = id || '';
      try { categoryName = decodeURIComponent(categoryName); } catch (error) {}
      openLibraryCategoryEditor(categoryName);
      break;
    }
    case 'delete-library-category': {
      let categoryName = id || '';
      try { categoryName = decodeURIComponent(categoryName); } catch (error) {}
      confirmDeleteLibraryCategory(categoryName);
      break;
    }
    case 'open-trash':
      openTrashSheet();
      break;
    case 'restore-deleted': {
      const card = actionEl.closest('[data-trash-key]');
      restoreDeletedItem(actionEl.dataset.type, id, false, card ? card.dataset.bookKey : '');
      break;
    }
    case 'bulk-restore': {
      if (!isSupervisor()) { toast('غير مصرح', 'info'); break; }
      const trashRoot = document.getElementById('sheet-root');
      const keys = trashRoot ? selectedTrashKeys(trashRoot) : [];
      if (!keys.length) { toast('حدّد عنصرًا واحدًا على الأقل', 'info'); break; }
      openConfirm({
        title: 'استعادة العناصر المحدّدة',
        text: `سيتم استعادة ${toAr(keys.length)} عنصر إلى أماكنها.`,
        confirmLabel: 'استعادة',
        danger: false,
        onConfirm: async () => {
          let done = 0;
          for (const key of keys) {
            const split = key.split(':');
            const type = split.shift();
            const itemId = split.join(':');
            const card = trashRoot ? trashRoot.querySelector(`[data-trash-key="${key}"]`) : null;
            const result = await restoreDeletedItem(type, itemId, true, card ? card.dataset.bookKey : '');
            if (result) done += 1;
          }
          toast(`تمت استعادة ${toAr(done)} عنصر`, 'check');
          const refreshButton = document.getElementById('refresh-trash');
          if (refreshButton) refreshButton.click();
        }
      });
      break;
    }
    case 'bulk-purge': {
      if (!isSupervisor()) { toast('غير مصرح', 'info'); break; }
      const trashRoot = document.getElementById('sheet-root');
      const keys = trashRoot ? selectedTrashKeys(trashRoot) : [];
      if (!keys.length) { toast('حدّد عنصرًا واحدًا على الأقل', 'info'); break; }
      openConfirm({
        title: 'حذف نهائي',
        text: `سيُحذف ${toAr(keys.length)} عنصر نهائيًا ولا يمكن استعادته.`,
        confirmLabel: 'حذف نهائي',
        danger: true,
        onConfirm: async () => {
          let done = 0;
          for (const key of keys) {
            const split = key.split(':');
            const type = split.shift();
            const itemId = split.join(':');
            const card = trashRoot ? trashRoot.querySelector(`[data-trash-key="${key}"]`) : null;
            const payload = { type, id: itemId, by: (currentMember && currentMember.name) || 'مشرف' };
            if (type === 'book' && card && card.dataset.bookKey) payload.key = card.dataset.bookKey;
            const result = await cloudRequest('purgeDeletedItem', payload);
            if (result && result.success === true) done += 1;
          }
          toast(`تم حذف ${toAr(done)} عنصر نهائيًا`, 'trash');
          const refreshButton = document.getElementById('refresh-trash');
          if (refreshButton) refreshButton.click();
        }
      });
      break;
    }
    case 'purge-deleted': {
      if (!isSupervisor()) { toast('غير مصرح', 'info'); break; }
      const type = actionEl.dataset.type;
      const purgeCard = actionEl.closest('[data-trash-key]');
      openConfirm({
        title: 'حذف نهائي',
        text: 'سيُحذف هذا العنصر نهائياً ولا يمكن استعادته. هل أنت متأكد؟',
        confirmLabel: 'حذف نهائي',
        danger: true,
        onConfirm: async () => {
          const payload = { type, id, by: (currentMember && currentMember.name) || 'مشرف' };
          if (type === 'book' && purgeCard && purgeCard.dataset.bookKey) payload.key = purgeCard.dataset.bookKey;
          const result = await cloudRequest('purgeDeletedItem', payload);
          if (!result || result.success === false) { toast('تعذر الحذف النهائي', 'info'); return; }
          toast('تم الحذف النهائي', 'trash');
          refreshJoinRequests();
          const trashRoot = document.getElementById('sheet-root');
          const refreshBtn = trashRoot ? trashRoot.querySelector('#refresh-trash') : null;
          if (refreshBtn) refreshBtn.click();
        }
      });
      break;
    }
    case 'open-add-my-book':
      openAddMyBook();
      break;
    case 'book-more':
      openBookSheet(id);
      break;
    case 'toggle-report': {
      const report = actionEl.previousElementSibling;
      if (report && report.classList.contains('lib-report')) {
        const expanded = report.dataset.expanded === '1';
        report.dataset.expanded = expanded ? '0' : '1';
        report.textContent = expanded ? report.dataset.short : report.dataset.full;
        actionEl.textContent = expanded ? 'قراءة المزيد' : 'أقل';
      }
      break;
    }
    case 'meeting':
      openMeetingSheet(id);
      break;
    case 'meeting-rsvp': {
      state.rsvp = !state.rsvp;
      saveState();
      renderMeetingCard();
      toast(state.rsvp ? 'تم تسجيل حضورك' : 'تم إلغاء الحضور', 'check');
      break;
    }
    case 'meeting-attendees': {
      openSheet(`
        ${sheetHead('المؤكدين حضورهم', 'لقاء جليس القادم', { back: true })}
        <div class="member-profile-stats">
          <div><strong>${toAr(state.rsvp ? 1 : 0)}</strong><span>مؤكد حضور</span></div>
        </div>
        ${state.rsvp ? `<p class="muted sm" style="margin-top:8px">${esc((currentMember && currentMember.name) || 'أنت')} — حضورك مسجّل.</p>` : `<p class="muted sm" style="margin-top:8px">لم يسجّل أحد حضوره بعد.</p>`}` , null, { backTo: () => {} });
      break;
    }
    case 'meeting-calendar': {
      const m = getCurrentMeeting();
      const date = String(m.date || '').replace(/-/g, '');
      const [hh, mm] = String(m.time || '20:00').split(':');
      const start = `${date}T${hh || '20'}${mm || '00'}00`;
      const endHour = String((Number(hh || 20) + 1) % 24).padStart(2, '0');
      const end = `${date}T${endHour}${mm || '00'}00`;
      const params = new URLSearchParams({
        action: 'TEMPLATE',
        text: m.title || 'لقاء جليس',
        dates: `${start}/${end}`,
        details: m.description || '',
        location: m.location || ''
      });
      window.open('https://calendar.google.com/calendar/render?' + params.toString(), '_blank', 'noopener');
      toast('تم فتح التقويم لإضافة الحدث', 'check');
      break;
    }
    case 'meeting-archive':
      openMeetingArchiveSheet();
      break;
    case 'add-meeting':
      openMeetingComposer();
      break;
    case 'add-recorded-meeting':
      openRecordedMeetingComposer();
      break;
    case 'delete-recorded-meeting':
      confirmDeleteRecordedMeeting(id);
      break;
    case 'logout':
      openConfirm({
        title: 'تسجيل الخروج',
        text: 'ستعود إلى بوابة الأعضاء. تقدمك محفوظ باسمك في هذا الجهاز.',
        confirmLabel: 'خروج',
        onConfirm: async () => {
          try { await cloudRequest('logoutMember', { memberId: currentMember ? currentMember.id : '' }); } catch (error) {}
          try { localStorage.removeItem(SESSION_KEY); } catch (error) { /* تجاهل */ }
          persistAccount(null);
          showGate('login');
        }
      });
      break;
    case 'reset-demo':
      openConfirm({
        title: 'إعادة تعيين تقدمي',
        text: 'سيتم حذف سجل قراءاتك ومكتبتك واقتباساتك ومقالاتك لهذا الاسم في هذا الجهاز.',
        confirmLabel: 'إعادة التعيين',
        onConfirm: () => {
          const id = currentMember && currentMember.id;
          try {
            if (id) localStorage.removeItem(stateKey(id));
            localStorage.removeItem(LEGACY_KEY);
          } catch (error) { /* تجاهل */ }
          location.reload();
        }
      });
      break;
    case 'expand-quote': {
      const body = document.querySelector(`[data-quote-body="${CSS.escape(String(id))}"]`);
      if (!body) break;
      const open = body.classList.toggle('is-open');
      const button = document.querySelector(`.quote-more[data-id="${CSS.escape(String(id))}"]`);
      if (button) button.textContent = open ? 'طيّ الاقتباس' : 'قراءة المزيد';
      break;
    }
    case 'add-selection-quote':
      openSelectionQuoteComposer();
      break;
    case 'delete-selection-quote': {
      if (!isSupervisor()) { toast('غير مصرح', 'info'); break; }
      openConfirm({
        title: 'حذف من مختارات النادي',
        text: 'سيُزال هذا الاقتباس من مختارات النادي.',
        confirmLabel: 'حذف',
        onConfirm: async () => {
          const result = await cloudRequest('deleteSelectionQuote', { id, by: (currentMember && currentMember.name) || 'مشرف' });
          if (!result || result.success !== true) { toast('تعذر الحذف', 'info'); return; }
          toast('أُزيل من مختارات النادي', 'trash');
          await refreshSelectionQuotes();
          closeSheet();
          setTimeout(() => openClubSelectionsSheet('quotes'), 340);
        }
      });
      break;
    }
    case 'like-quote': {
      toggleCloudLike('quote', id);
      break;
    }
    case 'like-article': {
      toggleCloudLike('article', id);
      break;
    }
    case 'open-article-comments': {
      openArticleSheet(id);
      setTimeout(() => {
        const box = document.querySelector('#article-comment-text');
        if (box) box.focus({ preventScroll: false });
      }, 360);
      break;
    }
    case 'save-quote': {
      const saved = state.savedQuotes.includes(id);
      if (saved) {
        state.savedQuotes = state.savedQuotes.filter((quoteId) => quoteId !== id);
        toast('أُزيل الاقتباس من المحفوظات', 'bookmark');
      } else {
        state.savedQuotes.push(id);
        toast('حُفظ الاقتباس لتعود إليه', 'bookmark');
      }
      saveState();
      renderQuotes();
      break;
    }
    case 'share-quote': {
      const quote = state.quotes.find((item) => item.id === id);
      if (!quote) break;
      shareQuote(quote);
      break;
    }
    case 'delete-quote': {
      const q = state.quotes.find((item) => item.id === id);
      if (!q) break;
      if (!isSupervisor() && !isMine(q)) { toast('غير مصرح', 'info'); break; }
      const isMemberDelete = !isSupervisor() && isMine(q);
      const runDeleteQuote = async () => {
        const result = await cloudRequest('deleteQuote', {
          id: q.id,
          text: q.text,
          book_title: q.book || '',
          page_number: q.page || '',
          author_name: q.authorName || state.profile.name,
          deletedBy: currentMember ? currentMember.name : 'مشرف'
        });
        if (!result || result.success === false) {
          toast(cleanServerError(result, 'تعذر حذف الاقتباس؛ لم نحذفه.'), 'info');
          return;
        }
        deletedQuoteIds.add(String(q.id));
        deletedQuoteTexts.add(normalizeName(q.text));
        state.quotes = state.quotes.filter((item) => item.id !== id);
        saveLocalSharedQuotes(state.quotes);
        saveState();
        renderQuotes();
        renderHome();
        updateNavBadges();
        toast(isMemberDelete ? 'حُذف الاقتباس نهائياً' : 'نُقل الاقتباس إلى سلة المحذوفات', 'trash');
      };
      openConfirm({
        title: 'حذف الاقتباس',
        text: isMemberDelete
          ? `سيُحذف الاقتباس «${q.text.slice(0, 60)}…» نهائياً (لا يمكن استعادته).`
          : `سينتقل الاقتباس «${q.text.slice(0, 60)}…» إلى سلة المحذوفات ويمكن استعادته لاحقًا.`,
        confirmLabel: isMemberDelete ? 'حذف نهائي' : 'نقل للسلة',
        onConfirm: async () => {
          if (isMemberDelete && q._deleting) return;
          if (isMemberDelete) q._deleting = true;
          try { await runDeleteQuote(); } finally { if (isMemberDelete) q._deleting = false; }
        }
      });
      break;
    }
    case 'del-entry': {
      const entry = state.entries.find((item) => item.id === id);
      if (!entry) break;
      const book = getBook(entry.bookId);
      openConfirm({
        title: 'حذف سجل القراءة',
        text: `سيُحذف سجل ${toAr(entry.pages)} صفحة${book ? ` من «${book.title}»` : ''} من هذا الأسبوع.`,
        confirmLabel: 'حذف',
        onConfirm: () => {
          state.entries = state.entries.filter((item) => item.id !== id);
          const mine = getMyBook(entry.bookId);
          if (mine && book && mine.status !== 'want') {
            mine.currentPage = clamp(Number(mine.currentPage) - Number(entry.pages || 0), 0, book.pages);
            if (mine.status === 'finished' && mine.currentPage < book.pages) mine.status = 'reading';
          }
          saveState();
          renderReadings();
          renderHome();
          renderLibrary();
          renderProfile();
          toast('حُذف السجل', 'trash');
        }
      });
      break;
    }
    case 'quick-add':
    case 'book':
      openBookSheet(id);
      break;
    case 'edit-club-book':
      openEditClubBook(id);
      break;
    case 'add-book':
      addMyBook(id, actionEl.dataset.status || 'reading');
      closeSheet();
      renderLibrary();
      renderHome();
      renderProfile();
      toast(actionEl.dataset.status === 'want' ? 'أُضيف إلى قائمة الأمنيات' : 'أُضيف إلى مكتبتك', 'book');
      break;
    case 'remove-book': {
      const book = getBook(id);
      const personal = (state.personalBooks || []).some((item) => String(item.id) === String(id));
      openConfirm({
        title: 'إزالة من مكتبتي فقط',
        text: personal
          ? `سيُزال «${book ? book.title : 'الكتاب'}» من مكتبتك فقط، ولن يعود على أجهزتك الأخرى.`
          : `سيُزال «${book ? book.title : 'الكتاب'}» من مكتبتك فقط، ويبقى متاحاً في مكتبة النادي كما هو.`,
        confirmLabel: 'إزالة من مكتبتي',
        onConfirm: () => {
          state.myBooks = state.myBooks.filter((item) => item.bookId !== id);
          /* كتابي الخاص: يُزال من مكتبتي في كل الأجهزة (لا يُحذف من مكتبة النادي) */
          if (personal) {
            state.personalBooks = state.personalBooks.filter((item) => String(item.id) !== String(id));
            deletePersonalBookFromCloud(id).catch(() => {});
            syncState.personalBooks.delete(String(id));
          }
          saveState();
          renderLibrary();
          renderHome();
          renderProfile();
          // Remove from cloud sheet so it does not reappear on another device
          if (currentMember && currentMember.id !== 'guest') {
            cloudRequest('deleteMyBook', { memberId: currentMember.id, bookId: id }).catch(() => {});
            // Also remove from sync cache so it is not re-uploaded
            syncState.myBooks.forEach((key) => { if (key.includes(String(id))) syncState.myBooks.delete(key); });
            persistSyncState(currentMember.id);
          }
          toast('أُزيل الكتاب من مكتبتك فقط', 'trash');
        }
      });
      break;
    }
    case 'go-my-library':
      closeSheet();
      state.libraryPane = 'mine';
      saveState();
      go('library');
      renderLibrary();
      break;
    case 'start-book':
      startBook(id);
      break;
    case 'save-page': {
      const book = getBook(id);
      const input = $(`#page-input-${id}`);
      if (!book || !input) break;
      const value = Number(input.value);
      if (!Number.isFinite(value) || value < 0 || value > book.pages) {
        toast(`اكتب رقماً بين ٠ و${toAr(book.pages)}`, 'info');
        input.focus();
        break;
      }
      commitProgress(id, value);
      const item = getMyBook(id);
      if (item && item.status !== 'finished') toast('حُدّثت آخر صفحة وصلت إليها', 'check');
      break;
    }
    case 'open-article':
      openArticleSheet(id);
      break;
    case 'save-article': {
      const wasSaved = state.savedArticles.includes(id);
      if (wasSaved) {
        state.savedArticles = state.savedArticles.filter((articleId) => articleId !== id);
      } else {
        state.savedArticles.push(id);
      }
      saveState();
      renderArticles();
      const button = $(`#sheet-root [data-action="save-article"][data-id="${id}"]`);
      if (button) {
        button.innerHTML = `<svg class="ic"><use href="#i-bookmark"/></svg> ${wasSaved ? 'حفظ المقال' : 'محفوظ'}`;
      }
      toast(wasSaved ? 'أُزيل المقال من المحفوظات' : 'حُفظ المقال لتعود إليه', 'bookmark');
      break;
    }
    case 'share-article': {
      const article = state.articles.find((item) => item.id === id);
      if (!article) break;
      shareArticle(article);
      break;
    }
    case 'delete-article': {
      const a = state.articles.find((item) => item.id === id);
      if (!a) break;
      if (!isSupervisor() && !isMine(a)) { toast('غير مصرح', 'info'); break; }
      if (!a) break;
      const isMemberDelete = !isSupervisor() && isMine(a);
      const runDeleteArticle = async () => {
        const result = await cloudRequest('deleteArticle', {
          id,
          title: a.title || '',
          category: a.category || '',
          body: a.body || '',
          excerpt: a.excerpt || '',
          read: a.read || 3,
          createdAt: a.createdAt || Date.now(),
          memberId: a.authorId || (currentMember ? currentMember.id : ''),
          memberName: a.authorName || (currentMember ? currentMember.name : ''),
          deletedBy: currentMember ? currentMember.name : 'مشرف'
        });
        if (!result || result.success === false) {
          toast(cleanServerError(result, 'تعذر حذف المقال؛ لم نحذفه.'), 'info');
          return;
        }
        deletedArticleIds.add(String(id));
        state.articles = state.articles.filter((item) => item.id !== id);
        if (currentMember && currentMember.id !== 'guest') {
          syncState.articles.add(id);
          persistSyncState(currentMember.id);
        }
        saveState();
        renderArticles();
        renderHome();
        updateNavBadges();
        toast(isMemberDelete ? 'حُذف المقال نهائياً' : 'نُقل المقال إلى سلة المحذوفات', 'trash');
      };
      openConfirm({
        title: 'حذف المقال',
        text: isMemberDelete
          ? `سيُحذف المقال «${a.title}» نهائياً (لا يمكن استعادته).`
          : `سيختفي المقال «${a.title}» من الموقع ويمكن استعادته لاحقًا.`,
        confirmLabel: isMemberDelete ? 'حذف نهائي' : 'نقل للسلة',
        onConfirm: async () => {
          if (isMemberDelete && a._deleting) return;
          if (isMemberDelete) a._deleting = true;
          try { await runDeleteArticle(); } finally { if (isMemberDelete) a._deleting = false; }
        }
      });
      break;
    }
    case 'delete-club-book': {
      if (!isSupervisor()) { toast('غير مصرح', 'info'); break; }
      const book = state.clubBooks.find((item) => item.id === id);
      if (!book) break;
      openConfirm({
        title: 'نقل الكتاب إلى سلة المحذوفات',
        text: `سيختفي «${book.title}» من مكتبة النادي ويمكن استعادته لاحقًا من سلة المحذوفات.`,
        confirmLabel: 'نقل للسلة',
        onConfirm: async () => {
          const result = await cloudRequest('deleteClubBook', { id, key: bookKey(book.title, book.author), deletedBy: currentMember.name });
          if (!result || result.success === false) {
            toast('تعذر نقل الكتاب إلى سلة المحذوفات؛ لم نحذفه من الموقع.', 'info');
            return;
          }
          deletedClubBookIds.add(String(id));
          state.clubBooks = state.clubBooks.filter((item) => item.id !== id);
          saveState();
          renderLibrary();
          renderHome();
          updateNavBadges();
          toast('نُقل الكتاب إلى سلة المحذوفات', 'trash');
        }
      });
      break;
    }
    case 'rate-book': {
      openRateBookSheet(id);
      break;
    }
    case 'view-ratings': {
      openViewRatingsSheet(id);
      break;
    }
    default:
      break;
  }
}

function handleLogSubmit(event) {
  event.preventDefault();
  const isGuest = !currentMember || currentMember.id === 'guest';
  if (isGuest) { showGate(); toast('سجّل دخولك بالبريد والرمز للتعديل والإضافة', 'user'); return; }
  const bookTitle = $('#log-book').value.trim();
  const pages = Number($('#log-pages').value);
  const note = $('#log-note').value.trim();

  if (!Number.isFinite(pages) || pages < 1) { toast('أدخل عدد صفحات صحيح', 'info'); $('#log-pages').focus(); return; }

  const norm = (value) => value.replace(/\s+/g, ' ').trim();
  const book = bookTitle
    ? (BOOKS.find((item) => norm(item.title) === norm(bookTitle))
      || BOOKS.find((item) => norm(bookTitle).includes(norm(item.title))))
    : null;

  const now = new Date();
  const before = weekStats().pages;
  state.entries.push({
    id: `e-${Date.now()}`,
    bookId: book ? book.id : null,
    bookTitle: book ? book.title : bookTitle,
    pages,
    date: toISO(now),
    note,
    ts: now.getTime()
  });

  if (book) {
    const mine = getMyBook(book.id);
    if (!mine) {
      state.myBooks.unshift({
        bookId: book.id,
        status: 'reading',
        currentPage: Math.min(pages, book.pages),
        addedAt: toISO(now)
      });
    } else if (mine.status !== 'want') {
      mine.currentPage = clamp(Number(mine.currentPage) + pages, 0, book.pages);
      if (mine.currentPage >= book.pages) mine.status = 'finished';
      else if (mine.status === 'finished') mine.status = 'reading';
    } else {
      mine.status = 'reading';
      mine.currentPage = Math.min(pages, book.pages);
    }
  }

  saveState();
  $('#log-pages').value = '';
  $('#log-note').value = '';
  renderReadings();
  renderHome();
  renderLibrary();
  renderProfile();

  const after = weekStats().pages;
  const goal = Number(state.profile.goal) || 200;
  if (before < goal && after >= goal) {
    toast(`أتممت هدفك الأسبوعي… ${toAr(after)} صفحة`, 'trophy');
    celebrate();
  } else {
    toast(`أُضيفت ${toAr(pages)} صفحة إلى سجل قراءتك`, 'check');
    celebrate();
  }
}

async function init() {
  /* Purge legacy provider keys that older builds may have stored in localStorage. */
  readSafeNotifySettingsLocal();
  bindPasswordToggles();

  /* عامل الخدمة: يتيح تثبيت الموقع على الجوال واستقبال التنبيهات */
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    try { navigator.serviceWorker.register('sw.js?v=r44').catch(() => {}); } catch (error) { /* تجاهل */ }
  }

  $('#login-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const identifier = $('#login-email').value.replace(/\s+/g, ' ').trim();
    const password = $('#login-password').value;
    const error = $('#login-error');
    const submitBtn = event.target.querySelector('button[type="submit"]');

    if (!identifier || !password) {
      error.textContent = 'أدخل اسمك الثلاثي أو بريدك الإلكتروني والرمز السري.';
      error.hidden = false;
      return;
    }
    if (identifier.includes('@')
      ? !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(identifier)
      : identifier.split(' ').filter(Boolean).length < 3) {
      error.textContent = 'أدخل اسمك الثلاثي أو بريدًا إلكترونيًا صحيحًا.';
      error.hidden = false;
      return;
    }

    error.hidden = true;
    setBtnBusy(submitBtn, true, 'جارٍ الدخول…');
    try {
      const result = await cloudRequest('loginMember', { identifier, password });
      if (!result || result.success !== true || !result.member || !result.member.authToken) {
        error.textContent = result && result.success === true && !result.member
          ? 'خدمة الدخول لم تُرجع جلسة موثوقة. يجب نشر إصدار Apps Script المحدّث.'
          : cleanServerError(result, 'تعذر الدخول، تحقق من الاسم أو البريد والرمز.');
        error.hidden = false;
        return;
      }
      if (String(result.member.status || '').toLowerCase() !== 'active') {
        if (result.member.status === 'pending') {
          error.hidden = true;
          showGateView('pending');
          return;
        }
        const statusMessage = result.member.status === 'rejected'
          ? 'تم رفض طلب حسابك، تواصل مع إدارة النادي'
          : 'تعذر التحقق من حالة الحساب. حدّث الصفحة وحاول مرة أخرى.';
        error.textContent = statusMessage;
        error.hidden = false;
        return;
      }
      await completeLogin(result.member);
    } finally {
      setBtnBusy(submitBtn, false);
    }
  });

  $('#register-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = $('#register-name').value.replace(/\s+/g, ' ').trim();
    const phone = $('#register-phone').value.trim()
      .replace(/[٠-٩]/g, (digit) => String(AR.indexOf(digit)))
      .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
      .replace(/[\s().-]/g, '');
    const email = $('#register-email').value.trim();
    const password = $('#register-password').value;
    const confirm = $('#register-confirm').value;
    const error = $('#register-error');
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const fail = (message) => { error.textContent = message; error.hidden = false; };

    if (name.split(' ').filter(Boolean).length < 3) return fail('اكتب الاسم الثلاثي كما في الهوية.');
    if (!/^\+?\d{8,15}$/.test(phone)) return fail('أدخل رقم جوال صحيحًا.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail('صيغة البريد الإلكتروني غير صحيحة.');
    if (password.length < 8) return fail('الرمز السري يجب أن يكون ٨ أحرف أو أكثر.');
    if (password !== confirm) return fail('الرمزان غير متطابقين.');

    error.hidden = true;
    setBtnBusy(submitBtn, true, 'جارٍ إرسال الرمز…');
    try {
      const result = await cloudRequest('requestRegistrationCode', { name, phone, email, password });
      if (!result || result.success !== true) {
        fail(cleanServerError(result, 'تعذر إرسال رمز التحقق، حاول مرة أخرى.'));
        return;
      }
      pendingRegister = { name, phone, email, password };
      $('#verify-code').value = '';
      $('#verify-email').textContent = email;
      showGateView('verify');
      toast('أرسلنا رمز التحقق إلى بريدك', 'send');
    } finally {
      setBtnBusy(submitBtn, false);
    }
  });

  $('#verify-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const code = $('#verify-code').value.trim();
    const error = $('#verify-error');
    const submitBtn = event.target.querySelector('button[type="submit"]');

    if (!pendingRegister) { showGateView('register'); return; }
    if (!/^\d{6}$/.test(code)) {
      error.textContent = 'رمز التحقق ستة أرقام.';
      error.hidden = false;
      return;
    }

    error.hidden = true;
    setBtnBusy(submitBtn, true, 'جارٍ التأكيد…');
    try {
      const result = await cloudRequest('verifyRegistrationCode', {
        email: pendingRegister.email,
        code
      });
      if (!result || result.success !== true || result.status !== 'pending') {
        error.textContent = cleanServerError(result, 'لم يتم تأكيد طلبك كحساب بانتظار الموافقة. حدّث الصفحة وحاول مرة أخرى.');
        error.hidden = false;
        return;
      }
      pendingRegister = null;
      showGateView('pending');
      toast('تم إنشاء طلب حسابك، سنتواصل معك عند قبولك', 'check');
    } finally {
      setBtnBusy(submitBtn, false);
    }
  });

  $('#forgot-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = $('#forgot-email').value.trim();
    const error = $('#forgot-error');
    const submitBtn = event.target.querySelector('button[type="submit"]');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      error.textContent = 'أدخل بريدًا إلكترونيًا صحيحًا.';
      error.hidden = false;
      return;
    }

    error.hidden = true;
    setBtnBusy(submitBtn, true, 'جارٍ الإرسال…');
    try {
      const result = await cloudRequest('requestPasswordReset', { email });
      if (!result || result.success !== true) {
        error.textContent = cleanServerError(result, 'تعذر إرسال رمز الاستعادة.');
        error.hidden = false;
        return;
      }
      pendingResetEmail = email;
      $('#reset-code').value = '';
      $('#reset-password').value = '';
      showGateView('reset');
      toast('إن كان البريد مسجلًا فسيصلك رمز الاستعادة', 'send');
    } finally {
      setBtnBusy(submitBtn, false);
    }
  });

  $('#reset-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const code = $('#reset-code').value.trim();
    const password = $('#reset-password').value;
    const error = $('#reset-error');
    const submitBtn = event.target.querySelector('button[type="submit"]');

    if (!pendingResetEmail) { showGateView('forgot'); return; }
    if (!/^\d{6}$/.test(code)) {
      error.textContent = 'رمز التحقق ستة أرقام.';
      error.hidden = false;
      return;
    }
    if (password.length < 8) {
      error.textContent = 'الرمز السري يجب أن يكون ٨ أحرف أو أكثر.';
      error.hidden = false;
      return;
    }

    error.hidden = true;
    setBtnBusy(submitBtn, true, 'جارٍ التعيين…');
    try {
      const result = await cloudRequest('resetPassword', {
        email: pendingResetEmail,
        code,
        password
      });
      if (!result || result.success !== true) {
        error.textContent = cleanServerError(result, 'تعذر تعيين الرمز، تحقق من رمز التحقق.');
        error.hidden = false;
        return;
      }
      const email = pendingResetEmail;
      pendingResetEmail = '';
      showGateView('login');
      $('#login-email').value = email;
      $('#login-password').value = '';
      toast('تم تعيين الرمز الجديد، ادخل بحسابك', 'check');
    } finally {
      setBtnBusy(submitBtn, false);
    }
  });

  const goRegister = document.getElementById('go-register');
  if (goRegister) goRegister.addEventListener('click', () => { $('#register-error').hidden = true; showGateView('register'); });
  const registerBack = document.getElementById('register-back');
  if (registerBack) registerBack.addEventListener('click', () => showGateView('login'));

  const gateHome = document.getElementById('gate-home');
  if (gateHome) gateHome.addEventListener('click', showPublicHome);
  const pendingHome = document.getElementById('pending-home');
  if (pendingHome) pendingHome.addEventListener('click', showPublicHome);

  const verifyBack = document.getElementById('verify-back');
  if (verifyBack) verifyBack.addEventListener('click', () => showGateView('register'));

  const verifyResend = document.getElementById('verify-resend');
  if (verifyResend) {
    verifyResend.addEventListener('click', async () => {
      const error = $('#verify-error');
      if (!pendingRegister) { showGateView('register'); return; }
      error.hidden = true;
      setBtnBusy(verifyResend, true, 'جارٍ الإرسال…');
      try {
        const result = await cloudRequest('requestRegistrationCode', {
          name: pendingRegister.name,
          phone: pendingRegister.phone,
          email: pendingRegister.email,
          password: pendingRegister.password
        });
        if (!result || result.success !== true) {
          error.textContent = cleanServerError(result, 'تعذر إعادة الإرسال، حاول بعد قليل.');
          error.hidden = false;
          return;
        }
        $('#verify-code').value = '';
        $('#verify-code').focus();
        toast(result.resent ? 'أعدنا إرسال الرمز نفسه إلى بريدك' : 'أرسلنا رمزًا جديدًا إلى بريدك', 'send');
      } finally {
        setBtnBusy(verifyResend, false);
      }
    });
  }
  const goForgot = document.getElementById('go-forgot');
  if (goForgot) goForgot.addEventListener('click', () => {
    const typed = $('#login-email').value.trim();
    $('#forgot-email').value = typed.includes('@') ? typed : '';
    showGateView('forgot');
  });
  const forgotBack = document.getElementById('forgot-back');
  if (forgotBack) forgotBack.addEventListener('click', () => showGateView('login'));
  const resetBack = document.getElementById('reset-back');
  if (resetBack) resetBack.addEventListener('click', () => showGateView('login'));

  const logForm = $('#log-form');
  if (logForm) logForm.addEventListener('submit', handleLogSubmit);

  $('#club-search').addEventListener('input', (event) => {
    state.libraryQuery = event.target.value;
    renderClubBooks();
  });

  $('#goal-range').addEventListener('input', (event) => {
    const value = Number(event.target.value);
    event.target.style.setProperty('--p', `${((value - 50) / 450) * 100}%`);
    $('#goal-output').textContent = toAr(value);
  });

  $('#goal-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const isGuest = !currentMember || currentMember.id === 'guest';
    if (isGuest) { showGate(); toast('سجّل دخولك بالبريد والرمز للتعديل', 'user'); return; }
    const goal = clamp(Number($('#goal-range').value) || 200, 50, 500);
    state.profile.goal = goal;
    saveState();
    renderHome();
    renderReadings();
    renderProfile();
    toast(`هدفك الأسبوعي الآن ${toAr(goal)} صفحة`, 'target');
  });

  $('#notif-toggle').addEventListener('change', (event) => {
    state.profile.notifications = event.target.checked;
    saveState();
    toast(event.target.checked ? 'تذكير الورد مفعّل' : 'تذكير الورد متوقف', 'bell');
  });

  const photoButton = document.getElementById('profile-photo-change');
  const photoInput = document.getElementById('profile-photo-input');
  if (photoButton && photoInput) {
    photoButton.addEventListener('click', () => {
      if (isGuest()) { showGate(); toast('سجّل دخولك لتغيير صورتك', 'user'); return; }
      photoInput.click();
    });
    photoInput.addEventListener('change', async () => {
      const file = photoInput.files && photoInput.files[0];
      if (!file) return;
      if (!file.type || !file.type.startsWith('image/')) {
        toast('اختر ملف صورة صالحًا', 'info');
        photoInput.value = '';
        return;
      }
      if (isGuest() || !currentMember) {
        showGate();
        photoInput.value = '';
        return;
      }
      setBtnBusy(photoButton, true, 'جارٍ الحفظ…');
      try {
        const photo = await compressMeetingImage(file);
        const result = await cloudRequest('setMemberPhoto', { memberId: currentMember.id, photo });
        if (!result || result.success !== true) {
          toast(cleanServerError(result, 'تعذر حفظ الصورة الشخصية'), 'info');
          return;
        }
        const storedPhoto = result.photo || photo;
        currentMember.photo = storedPhoto;
        state.profile.photo = storedPhoto;
        const cached = approvedMembersCache.find((m) => normalizeName(m.name) === normalizeName(currentMember.name));
        if (cached) cached.photo = storedPhoto;
        const account = readAccount();
        if (account && String(account.id) === String(currentMember.id)) {
          persistAccount({ ...account, photo: storedPhoto });
        }
        await saveState();
        renderProfile();
        updateHeaderAvatar();
        toast('تم تحديث صورتك الشخصية', 'check');
      } catch (error) {
        toast(error.message || 'تعذر قراءة الصورة المحددة', 'info');
      } finally {
        setBtnBusy(photoButton, false);
        photoInput.value = '';
      }
    });
  }

  $('#app-main').addEventListener('click', (event) => {
    const afilter = event.target.closest('[data-afilter]');
    if (afilter) {
      state.articleFilter = afilter.dataset.afilter;
      saveState();
      renderArticles();
      return;
    }
    const acat = event.target.closest('[data-acat]');
    if (acat) {
      state.articleCategory = acat.dataset.acat;
      saveState();
      renderArticles();
      return;
    }
  });

  $('#app-main').addEventListener('input', (event) => {
    const range = event.target.closest('[data-progress]');
    if (!range) return;
    const percent = clamp(Math.round((Number(range.value) / Number(range.max)) * 100), 0, 100);
    range.style.setProperty('--p', `${percent}%`);
    const head = range.closest('.my-progress').querySelector('.my-progress-head');
    head.querySelector('span').textContent = `${toAr(range.value)} من ${toAr(range.max)} صفحة`;
    head.querySelector('b').textContent = `٪${toAr(percent)}`;
  });

  $('#app-main').addEventListener('change', (event) => {
    const range = event.target.closest('[data-progress]');
    if (!range) return;
    commitProgress(range.dataset.progress, range.value);
  });

  $('#app-main').addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    const input = event.target.closest('[data-pageinput]');
    if (!input) return;
    event.preventDefault();
    const button = $(`[data-action="save-page"][data-id="${input.dataset.pageinput}"]`);
    if (button) button.click();
  });

  document.addEventListener('click', handleGlobalClick);

  /* تحديث اقتباسات الأعضاء مشتركاً بين التبويبات/الحسابات */
  window.addEventListener('storage', (event) => {
    if (!state) return;
    if (event.key === SHARED_QUOTES_KEY || event.key === null) {
      state.quotes = mergeQuoteLists(getLocalSharedQuotes(), state.quotes);
      renderQuotes();
      renderHome();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !$('#sheet-root').hidden) {
      closeSheet();
      return;
    }
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[role="button"]')) {
      event.preventDefault();
      event.target.click();
    }
  });

  const params = new URLSearchParams(location.search);
  let member = null;
  const account = readAccount();
  if (account && account.authToken) {
    const validation = await cloudRequest('validateSession');
    if (validation && validation.success === true && validation.member
      && String(validation.member.id) === String(account.id)) {
      member = accountToMember({ ...account, ...validation.member, authToken: account.authToken });
      persistAccount({ ...account, ...validation.member, authToken: account.authToken });
    } else {
      persistAccount(null);
      try { localStorage.removeItem(SESSION_KEY); } catch (error) {}
    }
  } else if (account) {
    /* إزالة جلسات الإصدارات السابقة غير الموثقة؛ تسجيل دخول واحد مطلوب للترقية. */
    persistAccount(null);
    try { localStorage.removeItem(SESSION_KEY); } catch (error) {}
  }

  renderLogStamp();
  setInterval(renderLogStamp, 30000);

  if (member) {
    await setSessionMember(member);
    await enterApp(false);
    const requested = params.get('screen');
    if (params.get('article')) await openSharedArticlePage(params.get('article'));
    else if (params.get('quote')) await openSharedQuotePage(params.get('quote'));
    else if (params.get('sheet')) openSharedSheet(params.get('sheet'));
    else if (requested) go(requested);
  } else {
    /* وضع زائر: تصفح عام بدون تسجيل */
    currentMember = { id: 'guest', name: 'زائر', role: 'زائر', lastWeek: 0, color: '#1E3A2B' };
    const base = createInitialState(null);
    state = {
      ...base,
      memberId: 'guest',
      profile: { ...base.profile, name: 'زائر', role: 'زائر' },
      quotes: getLocalSharedQuotes(),
      articles: [],
      seenQuotes: getLocalSharedQuotes().length,
      seenArticles: 0,
      seenClubBooks: 0
    };
    await enterApp(false);
    const requested = params.get('screen');
    if (params.get('article')) await openSharedArticlePage(params.get('article'));
    else if (params.get('quote')) await openSharedQuotePage(params.get('quote'));
    else if (params.get('sheet')) openSharedSheet(params.get('sheet'));
    else if (requested) go(requested);
  }
  setTimeout(hideSplash, 4000);
}

init();

/* @@ */

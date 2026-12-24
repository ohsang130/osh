/**
 * 부부 공동 가계부 Application Logic
 * Powered by Firebase Realtime Database for Zero-Config Instant Sync
 */

// Embedded Dedicated Firebase Cloud Config (User's Firebase DB)
const firebaseConfig = {
  databaseURL: "https://myhouse-ec415-default-rtdb.firebaseio.com"
};

// Initialize Firebase
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
const db = firebase.database();

const now = new Date();

// Global State
const DEFAULT_ROOM_CODE = 'myhouse-main-room';
const ROOM_CODE_STORAGE_KEY = 'couple_budget_room_code';
const AUTHOR_STORAGE_KEY = 'couple_budget_author';
const PAY_TARGETS_STORAGE_KEY = 'couple_budget_pay_targets';
const AUTHOR_OPTIONS = [
  { value: '상헌', label: '상헌', icon: '👨' },
  { value: '소영', label: '소영', icon: '👩' },
  { value: '공동', label: '공동', icon: '👫' }
];
// 기존 DB·localStorage에 남아 있는 카테고리 오타를 읽을 때 자동으로 바로잡는다.
const CATEGORY_TYPO_MAP = { '여행지금': '여행자금', '상연용돈': '상헌용돈' };

const state = {
  currentYear: now.getFullYear(),
  currentMonth: now.getMonth() + 1,
  type: 'expense',
  selectedPayMethod: '현대카드',
  selectedCategory: '식비',
  editingTxId: null,
  activePayFilter: 'ALL',
  activeCategoryFilter: 'ALL',
  activeTypeFilter: 'ALL',
  activeAuthorFilter: 'ALL',
  searchQuery: '',
  author: '공동',
  roomCode: DEFAULT_ROOM_CODE,

  incomeCategories: ['급여', '추가수입', '기타수입', '보너스', '금융수입', '이월'],

  payMethods: [
    '현대카드', '신한카드', '오동백', '동백', '국민카드',
    '네이버포인트', '신한포인트', '현금', '통장입금', '오국민(쿠팡)'
  ],
  categories: [
    '식비', '생활비', '관리비', '가스비', '유류비', '하이패스', '상헌교통비',
    '구독인터넷', '외식', '여행자금', '네일', '미용실',
    '교통비', '운동', '의', '주', '연금', '대출이자',
    '소영', '의료비', '예비자금', '소영용돈', '상헌용돈',
    '특수생활비', '보험', '통신비', '동생', '고정비',
    '주택청약', '청년', '투자', '학식', '적금'
  ],
  fixedExpenses: [
    { title: '삼성화재 보험료', amount: 27695, payMethod: '현대카드', category: '보험' },
    { title: '아파트 관리비', amount: 240000, payMethod: '통장입금', category: '관리비' },
    { title: '인터넷/통신비', amount: 45000, payMethod: '신한카드', category: '통신비' }
  ],
  // 경조사는 Firebase에 저장된 실제 기록만 불러온다. (하드코딩 초기 데이터 없음)
  familyEvents: [],

  budgets: {},
  budgetOrders: {},
  memos: {},
  payTargets: {},

  // 거래 내역도 Firebase(실시간 DB)에서만 불러온다. (하드코딩 샘플 데이터 없음)
  transactions: []
};

let categoryChartInstance = null;
let payMethodChartInstance = null;
let annualChartInstance = null;
let yearlyCategoryChartInstance = null;
let roomRef = null;

const DEFAULT_COMPARE_CATEGORIES = ['생활비', '유류비', '하이패스'];
let selectedCompareCategories = [...DEFAULT_COMPARE_CATEGORIES];
let yearlyCompareMode = 'yearly'; // 'yearly' | 'monthly'

// Format amount strings with thousands separators and parse safely across all amount inputs.
function formatAmountInputValue(val) {
  const digits = String(val ?? '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  const normalized = digits.replace(/^0+(?=\d)/, '');
  return normalized.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function parseFormattedAmount(val) {
  const digits = String(val ?? '').replace(/[^0-9]/g, '');
  return digits ? parseInt(digits, 10) : 0;
}

function sanitizeNumericField(input) {
  const raw = input.value;
  const cursorPos = typeof input.selectionStart === 'number' ? input.selectionStart : raw.length;
  const digitsBeforeCursor = raw.slice(0, cursorPos).replace(/[^0-9]/g, '').length;
  const formatted = formatAmountInputValue(raw);

  if (raw !== formatted) {
    input.value = formatted;
    if (document.activeElement === input && typeof input.setSelectionRange === 'function') {
      let newPos = 0;
      let seenDigits = 0;
      while (newPos < formatted.length && seenDigits < digitsBeforeCursor) {
        if (/[0-9]/.test(formatted[newPos])) {
          seenDigits++;
        }
        newPos++;
      }
      input.setSelectionRange(newPos, newPos);
    }
  }
}

function setupNumericInputSanitizer() {
  const handleNumericEvent = (e) => {
    const target = e.target;
    if (!target || !target.classList || !target.classList.contains('numeric-only-input')) return;
    if (e.type === 'input' && e.isComposing) return;
    sanitizeNumericField(target);
  };

  document.addEventListener('input', handleNumericEvent);
  document.addEventListener('compositionend', handleNumericEvent);
  document.addEventListener('focusout', handleNumericEvent);
}

document.addEventListener('DOMContentLoaded', () => {
  setupNumericInputSanitizer();
  loadStoredData();
  setupEventListeners();
  initFirebaseSync();
  renderApp();
  initCharts();
});

function escapeHtml(val) {
  return String(val ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function sanitizeRoomCode(raw) {
  return String(raw ?? '').trim().replace(/[.#$\[\]\/\s]+/g, '-').slice(0, 80);
}

function getRoomCodeFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    return sanitizeRoomCode(params.get('room') || '');
  } catch (err) {
    return '';
  }
}

// 공유방 코드 결정 순서: URL ?room=... → localStorage('couple_budget_room_code') → 'myhouse-main-room'
function resolveRoomCode() {
  const urlCode = getRoomCodeFromUrl();
  if (urlCode) {
    try { localStorage.setItem(ROOM_CODE_STORAGE_KEY, urlCode); } catch (err) {}
    return urlCode;
  }
  let saved = '';
  try { saved = sanitizeRoomCode(localStorage.getItem(ROOM_CODE_STORAGE_KEY) || ''); } catch (err) {}
  return saved || DEFAULT_ROOM_CODE;
}

function normalizeCategoryName(cat) {
  if (cat === undefined || cat === null) return cat;
  const name = String(cat);
  return CATEGORY_TYPO_MAP[name] || name;
}

// RTDB는 배열을 숫자 키 객체로 저장하므로 배열/객체 맵 어느 쪽으로 읽혀도 안전하게 목록으로 바꾼다.
function toList(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter(item => item !== null && item !== undefined);
  if (typeof raw === 'object') {
    return Object.keys(raw)
      .sort((a, b) => {
        const na = Number(a), nb = Number(b);
        if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
        return String(a).localeCompare(String(b));
      })
      .map(key => raw[key])
      .filter(item => item !== null && item !== undefined);
  }
  return [];
}

function normalizeStringList(list) {
  const result = [];
  const seen = new Set();
  toList(list).forEach(item => {
    if (item === undefined || item === null) return;
    const raw = typeof item === 'string' ? item : (item.name || item.label || '');
    const name = String(raw).trim();
    if (!name || seen.has(name)) return;
    seen.add(name);
    result.push(name);
  });
  return result;
}

function normalizeCategoryList(list) {
  const result = [];
  const seen = new Set();
  toList(list).forEach(item => {
    if (item === undefined || item === null) return;
    const raw = typeof item === 'string' ? item : (item.name || item.label || '');
    const name = normalizeCategoryName(String(raw).trim());
    if (!name || seen.has(name)) return;
    seen.add(name);
    result.push(name);
  });
  return result;
}

function rawEntries(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map((item, idx) => [String(idx), item]);
  if (typeof raw === 'object') return Object.keys(raw).map(key => [key, raw[key]]);
  return [];
}

function normalizeTransactionList(raw) {
  const list = [];
  const seen = new Set();
  rawEntries(raw).forEach(([key, item], idx) => {
    if (!item || typeof item !== 'object') return;
    let id = (item.id !== undefined && item.id !== null && String(item.id).trim() !== '')
      ? String(item.id)
      : (Array.isArray(raw) ? `tx-legacy-${idx}` : String(key));
    if (seen.has(id)) id = `${id}-${idx}`;
    seen.add(id);
    const tx = {
      ...item,
      id,
      type: item.type === 'income' ? 'income' : 'expense',
      date: item.date || '',
      amount: Number(item.amount) || 0,
      payMethod: item.payMethod || '',
      category: normalizeCategoryName(item.category || ''),
      memo: item.memo || ''
    };
    if (tx.author) tx.author = String(tx.author);
    list.push(tx);
  });
  return list;
}

function normalizeFamilyEventList(raw) {
  const list = [];
  const seen = new Set();
  rawEntries(raw).forEach(([key, item], idx) => {
    if (!item || typeof item !== 'object') return;
    let id = (item.id !== undefined && item.id !== null && String(item.id).trim() !== '')
      ? String(item.id)
      : (Array.isArray(raw) ? `ev-legacy-${idx}` : String(key));
    if (seen.has(id)) id = `${id}-${idx}`;
    seen.add(id);
    list.push({
      ...item,
      id,
      date: item.date || '',
      type: item.type || 'other',
      name: item.name || '',
      relation: item.relation || '',
      amount: Number(item.amount) || 0
    });
  });
  return list;
}

function normalizeBudgets(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const result = {};
  Object.keys(raw).forEach(monthKey => {
    const monthVal = raw[monthKey];
    if (!monthVal || typeof monthVal !== 'object') return;
    const monthObj = {};
    Object.keys(monthVal).forEach(cat => {
      const fixedCat = normalizeCategoryName(cat);
      const val = Number(monthVal[cat]) || 0;
      if (Object.prototype.hasOwnProperty.call(monthObj, fixedCat)) {
        monthObj[fixedCat] = Math.max(monthObj[fixedCat], val);
      } else {
        monthObj[fixedCat] = val;
      }
    });
    result[monthKey] = monthObj;
  });
  return result;
}

function normalizeBudgetOrders(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const result = {};
  Object.keys(raw).forEach(monthKey => {
    const fixed = [];
    const seen = new Set();
    toList(raw[monthKey]).forEach(cat => {
      const name = normalizeCategoryName(String(cat));
      if (!name || seen.has(name)) return;
      seen.add(name);
      fixed.push(name);
    });
    result[monthKey] = fixed;
  });
  return result;
}

function normalizePayTargets(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const result = {};
  Object.keys(raw).forEach(pm => {
    const amount = Number(raw[pm]) || 0;
    if (amount > 0) result[pm] = amount;
  });
  return result;
}

function loadStoredData() {
  const today = new Date();
  state.currentYear = today.getFullYear();
  state.currentMonth = today.getMonth() + 1;

  // 공유방 코드: ?room=... → localStorage → 기본 'myhouse-main-room'
  state.roomCode = resolveRoomCode();

  // 거래 내역·경조사는 Firebase에서 불러오기 전까지 비어 있다. (하드코딩 샘플 없음)
  state.transactions = [];
  state.familyEvents = [];

  const savedAuthor = localStorage.getItem(AUTHOR_STORAGE_KEY);
  state.author = AUTHOR_OPTIONS.some(o => o.value === savedAuthor) ? savedAuthor : '공동';

  const savedPay = localStorage.getItem('couple_budget_pay_methods');
  if (savedPay) { try { state.payMethods = normalizeStringList(JSON.parse(savedPay)); } catch (err) {} }

  const savedCat = localStorage.getItem('couple_budget_categories');
  if (savedCat) { try { state.categories = normalizeCategoryList(JSON.parse(savedCat)); } catch (err) {} }

  const savedIncomeCat = localStorage.getItem('couple_budget_income_categories');
  if (savedIncomeCat) { try { state.incomeCategories = normalizeCategoryList(JSON.parse(savedIncomeCat)); } catch (err) {} }

  const savedBudgets = localStorage.getItem('couple_budget_budgets');
  if (savedBudgets) { try { state.budgets = normalizeBudgets(JSON.parse(savedBudgets)); } catch (err) {} }

  const savedBudgetOrders = localStorage.getItem('couple_budget_budget_orders');
  if (savedBudgetOrders) { try { state.budgetOrders = normalizeBudgetOrders(JSON.parse(savedBudgetOrders)); } catch (err) {} }

  const savedPayTargets = localStorage.getItem(PAY_TARGETS_STORAGE_KEY);
  if (savedPayTargets) { try { state.payTargets = normalizePayTargets(JSON.parse(savedPayTargets)); } catch (err) {} }

  const currentTheme = localStorage.getItem('couple_budget_theme') || 'light';
  document.documentElement.setAttribute('data-theme', currentTheme);

  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  document.getElementById('txDate').value = `${yyyy}-${mm}-${dd}`;
}

// Instant Realtime Sync Setup with Firebase
function initFirebaseSync() {
  if (roomRef) {
    roomRef.off(); // Detach previous listener
  }

  roomRef = db.ref('rooms/' + state.roomCode);

  const statusEl = document.getElementById('firebaseStatusText');
  if (statusEl) statusEl.textContent = '연결 중...';

  // Listen to realtime updates on this couple room
  roomRef.on('value', (snapshot) => {
    const val = snapshot.val() || {};

    // 서버 데이터를 그대로 신뢰한다. (기본 샘플/초기 경조사를 강제로 다시 병합하지 않음 → 삭제한 내역 부활 버그 제거)
    state.transactions = normalizeTransactionList(val.transactions);
    state.familyEvents = normalizeFamilyEventList(val.familyEvents);

    if (val.budgets) state.budgets = normalizeBudgets(val.budgets);
    if (val.budgetOrders) state.budgetOrders = normalizeBudgetOrders(val.budgetOrders);
    if (val.payMethods) state.payMethods = normalizeStringList(val.payMethods);
    if (val.categories) state.categories = normalizeCategoryList(val.categories);
    if (val.incomeCategories) state.incomeCategories = normalizeCategoryList(val.incomeCategories);
    if (val.fixedExpenses) state.fixedExpenses = toList(val.fixedExpenses);
    if (val.memos) state.memos = val.memos;
    if (val.payTargets) {
      state.payTargets = normalizePayTargets(val.payTargets);
      try { localStorage.setItem(PAY_TARGETS_STORAGE_KEY, JSON.stringify(state.payTargets)); } catch (err) {}
    }

    if (statusEl) statusEl.textContent = '실시간 연결됨';

    renderApp();
  }, (error) => {
    console.error('Firebase sync error:', error);
    if (statusEl) statusEl.textContent = '연결 오류';
  });
}

// ==========================================
// Firebase 부분 저장 도우미 (동시 입력 덮어쓰기 방지)
//   - 전체 roomRef.set()을 쓰지 않고 변경된 경로만 update()/transaction()/set() 한다.
//   - transactions / familyEvents / fixedExpenses 는 기존 배열 구조를 유지하며 transaction()으로 서버 최신값에 안전 병합.
//   - budgets / budgetOrders / memos 는 월(monthKey) 단위로만 저장한다.
// ==========================================
function logFirebaseError(label) {
  return (error) => console.error(`[Firebase] ${label} 실패:`, error);
}

function fbUpdate(paths) {
  if (!roomRef) return Promise.resolve();
  const payload = Object.assign({}, paths, { lastUpdated: Date.now() });
  return roomRef.update(payload).catch(logFirebaseError('update'));
}

function fbUpsertTransaction(tx) {
  if (!roomRef || !tx) return Promise.resolve();
  return roomRef.child('transactions').transaction((current) => {
    const list = normalizeTransactionList(current);
    const idx = list.findIndex(t => String(t.id) === String(tx.id));
    if (idx >= 0) list[idx] = tx; else list.push(tx);
    return list;
  }).catch(logFirebaseError('transaction upsert'));
}

function fbDeleteTransaction(id) {
  if (!roomRef) return Promise.resolve();
  return roomRef.child('transactions').transaction((current) => {
    const list = normalizeTransactionList(current).filter(t => String(t.id) !== String(id));
    return list.length ? list : null;
  }).catch(logFirebaseError('transaction delete'));
}

function fbSaveBudgetMonth(monthKey, budgetObj, orderArr) {
  if (!roomRef) return Promise.resolve();
  const paths = {};
  paths[`budgets/${monthKey}`] = budgetObj && Object.keys(budgetObj).length ? budgetObj : null;
  if (orderArr) paths[`budgetOrders/${monthKey}`] = orderArr.length ? orderArr : null;
  return fbUpdate(paths);
}

function fbSaveMemoMonth(monthKey, memoObj) {
  if (!roomRef) return Promise.resolve();
  return roomRef.child('memos/' + monthKey).set(memoObj).catch(logFirebaseError('memo save'));
}

function fbSaveTagList(listName, list) {
  if (!roomRef) return Promise.resolve();
  return roomRef.child(listName).set(Array.isArray(list) ? list : []).catch(logFirebaseError('tag list save'));
}

function fbAddFixedExpense(item) {
  if (!roomRef || !item) return Promise.resolve();
  return roomRef.child('fixedExpenses').transaction((current) => {
    const list = toList(current).filter(v => v && typeof v === 'object').map(v => ({ ...v }));
    list.push(item);
    return list;
  }).catch(logFirebaseError('fixedExpense add'));
}

function fbDeleteFixedExpense(target) {
  if (!roomRef || !target) return Promise.resolve();
  const same = (a, b) => a && b
    && String(a.title || '') === String(b.title || '')
    && Number(a.amount) === Number(b.amount)
    && String(a.payMethod || '') === String(b.payMethod || '')
    && String(a.category || '') === String(b.category || '');
  return roomRef.child('fixedExpenses').transaction((current) => {
    const list = toList(current).filter(v => v && typeof v === 'object').map(v => ({ ...v }));
    const idx = list.findIndex(v => same(v, target));
    if (idx >= 0) list.splice(idx, 1);
    return list.length ? list : null;
  }).catch(logFirebaseError('fixedExpense delete'));
}

function fbUpsertFamilyEvent(ev) {
  if (!roomRef || !ev) return Promise.resolve();
  return roomRef.child('familyEvents').transaction((current) => {
    const list = normalizeFamilyEventList(current);
    const idx = list.findIndex(e => String(e.id) === String(ev.id));
    if (idx >= 0) list[idx] = ev; else list.push(ev);
    return list;
  }).catch(logFirebaseError('familyEvent upsert'));
}

function fbDeleteFamilyEvent(id) {
  if (!roomRef) return Promise.resolve();
  return roomRef.child('familyEvents').transaction((current) => {
    const list = normalizeFamilyEventList(current).filter(e => String(e.id) !== String(id));
    return list.length ? list : null;
  }).catch(logFirebaseError('familyEvent delete'));
}

function fbSavePayTargets() {
  const cleaned = normalizePayTargets(state.payTargets);
  state.payTargets = cleaned;
  try { localStorage.setItem(PAY_TARGETS_STORAGE_KEY, JSON.stringify(cleaned)); } catch (err) {}
  if (!roomRef) return Promise.resolve();
  return roomRef.child('payTargets').set(Object.keys(cleaned).length ? cleaned : null).catch(logFirebaseError('payTargets save'));
}

function fbApplyBackup(data) {
  if (!roomRef || !data) return Promise.resolve();
  const paths = {};
  if (data.transactions) {
    const list = normalizeTransactionList(data.transactions);
    paths.transactions = list.length ? list : null;
  }
  if (data.payMethods) paths.payMethods = normalizeStringList(data.payMethods);
  if (data.categories) paths.categories = normalizeCategoryList(data.categories);
  if (data.incomeCategories) paths.incomeCategories = normalizeCategoryList(data.incomeCategories);
  if (data.budgets) paths.budgets = normalizeBudgets(data.budgets);
  if (data.budgetOrders) paths.budgetOrders = normalizeBudgetOrders(data.budgetOrders);
  if (data.fixedExpenses) paths.fixedExpenses = toList(data.fixedExpenses);
  if (data.familyEvents) {
    const list = normalizeFamilyEventList(data.familyEvents);
    paths.familyEvents = list.length ? list : null;
  }
  if (data.memos) paths.memos = data.memos;
  if (data.payTargets) paths.payTargets = normalizePayTargets(data.payTargets);
  return fbUpdate(paths);
}

function setupEventListeners() {
  // Theme Toggle
  document.getElementById('themeToggleBtn').addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const newTheme = isDark ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('couple_budget_theme', newTheme);
  });

  // Month Navigation
  document.getElementById('prevMonthBtn').addEventListener('click', () => {
    state.currentMonth--;
    if (state.currentMonth < 1) {
      state.currentMonth = 12;
      state.currentYear--;
    }
    renderApp();
  });

  document.getElementById('nextMonthBtn').addEventListener('click', () => {
    state.currentMonth++;
    if (state.currentMonth > 12) {
      state.currentMonth = 1;
      state.currentYear++;
    }
    renderApp();
  });

  // Type Toggle (Expense / Income)
  document.getElementById('typeExpenseBtn').addEventListener('click', () => {
    state.type = 'expense';
    document.getElementById('typeExpenseBtn').classList.add('active');
    document.getElementById('typeIncomeBtn').classList.remove('active');
    state.selectedCategory = state.categories[0] || '식비';
    categoryFilterQuery = '';
    const catInput = document.getElementById('categoryFilterInput');
    const clearBtn = document.getElementById('clearCatFilterBtn');
    if (catInput) catInput.value = '';
    if (clearBtn) clearBtn.style.display = 'none';
    renderPayMethodChips();
    renderCategoryChips();
  });

  document.getElementById('typeIncomeBtn').addEventListener('click', () => {
    state.type = 'income';
    document.getElementById('typeIncomeBtn').classList.add('active');
    document.getElementById('typeExpenseBtn').classList.remove('active');
    state.selectedCategory = state.incomeCategories[0] || '급여';
    state.selectedPayMethod = state.payMethods.find(p => p.includes('통장') || p.includes('현금')) || state.payMethods[0] || '통장입금';
    categoryFilterQuery = '';
    const catInput = document.getElementById('categoryFilterInput');
    const clearBtn = document.getElementById('clearCatFilterBtn');
    if (catInput) catInput.value = '';
    if (clearBtn) clearBtn.style.display = 'none';
    renderPayMethodChips();
    renderCategoryChips();
  });

  // Quick Amount Buttons
  document.querySelectorAll('.quick-amt-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const addVal = parseInt(e.target.dataset.add, 10);
      const amountInput = document.getElementById('txAmount');
      const currentVal = parseFormattedAmount(amountInput.value);
      amountInput.value = formatAmountInputValue(currentVal + addVal);
    });
  });

  // Transaction Form Submission
  document.getElementById('transactionForm').addEventListener('submit', (e) => {
    e.preventDefault();
    handleAddOrUpdateTx();
  });

  // Search & Filters
  document.getElementById('searchInput').addEventListener('input', (e) => {
    state.searchQuery = e.target.value.trim().toLowerCase();
    renderTransactionList();
  });

  const typeFilterSelect = document.getElementById('filterType');
  if (typeFilterSelect) {
    typeFilterSelect.addEventListener('change', (e) => {
      state.activeTypeFilter = e.target.value;
      renderFilterOptions();
      renderTransactionList();
    });
  }

  document.getElementById('filterPayMethod').addEventListener('change', (e) => {
    state.activePayFilter = e.target.value;
    state.activeCategoryFilter = 'ALL';
    renderFilterOptions();
    renderTransactionList();
  });

  document.getElementById('filterCategory').addEventListener('change', (e) => {
    state.activeCategoryFilter = e.target.value;
    renderTransactionList();
  });

  const authorFilterSelect = document.getElementById('filterAuthor');
  if (authorFilterSelect) {
    authorFilterSelect.addEventListener('change', (e) => {
      state.activeAuthorFilter = e.target.value;
      renderTransactionList();
    });
  }

  document.getElementById('resetPayFilterBtn').addEventListener('click', () => {
    state.activePayFilter = 'ALL';
    state.activeCategoryFilter = 'ALL';
    state.activeTypeFilter = 'ALL';
    state.activeAuthorFilter = 'ALL';
    state.searchQuery = '';
    document.getElementById('searchInput').value = '';
    const typeSel = document.getElementById('filterType');
    if (typeSel) typeSel.value = 'ALL';
    const authorSel = document.getElementById('filterAuthor');
    if (authorSel) authorSel.value = 'ALL';
    renderFilterOptions();
    renderTransactionList();
  });

  // Category Quick Search Input
  const catFilterInput = document.getElementById('categoryFilterInput');
  const clearCatBtn = document.getElementById('clearCatFilterBtn');
  if (catFilterInput) {
    catFilterInput.addEventListener('input', (e) => {
      categoryFilterQuery = e.target.value;
      if (clearCatBtn) {
        clearCatBtn.style.display = categoryFilterQuery ? 'block' : 'none';
      }
      renderCategoryChips();
    });
  }
  if (clearCatBtn) {
    clearCatBtn.addEventListener('click', () => {
      categoryFilterQuery = '';
      if (catFilterInput) {
        catFilterInput.value = '';
        catFilterInput.focus();
      }
      clearCatBtn.style.display = 'none';
      renderCategoryChips();
    });
  }

  // Navigation Tabs
  document.querySelectorAll('.view-tab-btn').forEach(tabBtn => {
    tabBtn.addEventListener('click', (e) => {
      document.querySelectorAll('.view-tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      
      e.target.classList.add('active');
      const tabId = e.target.dataset.tab;
      document.getElementById(tabId).classList.add('active');

      if (tabId === 'calendarTab') renderCalendar();
      if (tabId === 'budgetTab') renderBudgets();
      if (tabId === 'chartTab') updateCharts();
      if (tabId === 'memoTab') renderMonthlyMemo();
      if (tabId === 'eventsTab') renderEventsTab();
    });
  });

  // Events Form & Search & Edit Listeners
  const eventForm = document.getElementById('eventRecordForm');
  if (eventForm) {
    eventForm.addEventListener('submit', handleAddEventRecord);
  }

  const eventSearch = document.getElementById('eventSearchInput');
  if (eventSearch) {
    eventSearch.addEventListener('input', renderEventsTab);
  }

  const eventFilterType = document.getElementById('eventFilterType');
  if (eventFilterType) {
    eventFilterType.addEventListener('change', renderEventsTab);
  }

  const closeEditEvBtn = document.getElementById('closeEditEventModalBtn');
  if (closeEditEvBtn) {
    closeEditEvBtn.addEventListener('click', () => {
      document.getElementById('editEventModal').classList.add('hidden');
    });
  }

  const editEvForm = document.getElementById('editEventForm');
  if (editEvForm) {
    editEvForm.addEventListener('submit', handleSaveEditEvent);
  }

  // Google Drive Cloud Backup Modal
  const closeGdriveBtn = document.getElementById('closeGdriveModalBtn');
  if (closeGdriveBtn) {
    closeGdriveBtn.addEventListener('click', () => {
      document.getElementById('gdriveBackupModal').classList.add('hidden');
    });
  }

  const dlGdriveBtn = document.getElementById('downloadGdriveFileBtn');
  if (dlGdriveBtn) {
    dlGdriveBtn.addEventListener('click', () => {
      exportBackupJSON();
      alert('☁️ 구글 드라이브 백업 파일이 생성되었습니다!\n내 컴퓨터 [다운로드] 폴더의 백업 파일을 부부 구글 드라이브 폴더에 보관하시면 100% 안전합니다.');
      document.getElementById('gdriveBackupModal').classList.add('hidden');
    });
  }

  // Fixed Expense Management Modal
  const fixedBtn = document.getElementById('fixedExpenseBtn');
  if (fixedBtn) {
    fixedBtn.addEventListener('click', openFixedExpenseModal);
  }

  const closeFixedBtn = document.getElementById('closeFixedModalBtn');
  if (closeFixedBtn) {
    closeFixedBtn.addEventListener('click', () => {
      document.getElementById('fixedExpenseModal').classList.add('hidden');
    });
  }

  const addFixedBtn = document.getElementById('addFixedItemBtn');
  if (addFixedBtn) {
    addFixedBtn.addEventListener('click', handleAddFixedItem);
  }

  const applyFixedBtn = document.getElementById('applyFixedToCurrentMonthBtn');
  if (applyFixedBtn) {
    applyFixedBtn.addEventListener('click', applyFixedExpensesToCurrentMonth);
  }

  // Payment Method Monthly Target (카드 실적 게이지) Modal
  const payTargetsBtn = document.getElementById('payTargetsBtn');
  if (payTargetsBtn) {
    payTargetsBtn.addEventListener('click', openPayTargetsModal);
  }
  const closePayTargetsBtn = document.getElementById('closePayTargetsModalBtn');
  if (closePayTargetsBtn) {
    closePayTargetsBtn.addEventListener('click', () => {
      document.getElementById('payTargetsModal').classList.add('hidden');
    });
  }
  const savePayTargetsBtn = document.getElementById('savePayTargetsBtn');
  if (savePayTargetsBtn) {
    savePayTargetsBtn.addEventListener('click', savePayTargetsFromModal);
  }
  const clearPayTargetsBtn = document.getElementById('clearPayTargetsBtn');
  if (clearPayTargetsBtn) {
    clearPayTargetsBtn.addEventListener('click', clearPayTargets);
  }

  // Backup & Restore & Excel Export
  document.getElementById('backupBtn').addEventListener('click', exportBackupJSON);
  document.getElementById('restoreBtn').addEventListener('click', () => document.getElementById('restoreFileInput').click());
  document.getElementById('restoreFileInput').addEventListener('change', importBackupJSON);
  document.getElementById('excelExportBtn').addEventListener('click', exportToCSV);

  // Couple Room Modal
  document.getElementById('coupleRoomBtn').addEventListener('click', openRoomModal);
  document.getElementById('closeRoomModalBtn').addEventListener('click', () => document.getElementById('coupleRoomModal').classList.add('hidden'));
  document.getElementById('saveRoomCodeBtn').addEventListener('click', saveRoomCode);
  document.getElementById('copyInviteLinkBtn').addEventListener('click', copyInviteLink);

  // Manage Payment Methods & Categories Modals
  document.getElementById('managePayMethodsBtn').addEventListener('click', () => openManageModal('payMethods'));
  document.getElementById('manageCategoriesBtn').addEventListener('click', () => openManageModal('categories'));
  document.getElementById('closeTagModalBtn').addEventListener('click', () => document.getElementById('manageTagsModal').classList.add('hidden'));

  const expCatBtn = document.getElementById('manageExpenseCatBtn');
  const incCatBtn = document.getElementById('manageIncomeCatBtn');
  if (expCatBtn) {
    expCatBtn.addEventListener('click', () => {
      currentManageType = 'categories';
      updateCategoryManageToggleUI();
      renderManageTagList();
    });
  }
  if (incCatBtn) {
    incCatBtn.addEventListener('click', () => {
      currentManageType = 'incomeCategories';
      updateCategoryManageToggleUI();
      renderManageTagList();
    });
  }

  // Save Budgets & Monthly Memo & Budget Add/Copy
  document.getElementById('saveBudgetsBtn').addEventListener('click', saveBudgets);
  document.getElementById('saveMonthlyMemoBtn').addEventListener('click', saveMonthlyMemo);

  const addBudgetBtn = document.getElementById('addBudgetCatBtn');
  if (addBudgetBtn) {
    addBudgetBtn.addEventListener('click', handleAddBudgetCategory);
  }

  const copyBudgetBtn = document.getElementById('copyPrevBudgetBtn');
  if (copyBudgetBtn) {
    copyBudgetBtn.addEventListener('click', copyPrevMonthBudget);
  }

  // Yearly Category Comparison Controls
  const compareYearlyBtn = document.getElementById('compareModeYearlyBtn');
  const compareMonthlyBtn = document.getElementById('compareModeMonthlyBtn');
  const resetCompareBtn = document.getElementById('resetCompareCatsBtn');
  const clearCompareBtn = document.getElementById('clearCompareCatsBtn');

  if (compareYearlyBtn) {
    compareYearlyBtn.addEventListener('click', () => {
      yearlyCompareMode = 'yearly';
      compareYearlyBtn.classList.add('active');
      if (compareMonthlyBtn) compareMonthlyBtn.classList.remove('active');
      updateYearlyCategoryComparison();
    });
  }
  if (compareMonthlyBtn) {
    compareMonthlyBtn.addEventListener('click', () => {
      yearlyCompareMode = 'monthly';
      compareMonthlyBtn.classList.add('active');
      if (compareYearlyBtn) compareYearlyBtn.classList.remove('active');
      updateYearlyCategoryComparison();
    });
  }
  if (resetCompareBtn) {
    resetCompareBtn.addEventListener('click', () => {
      selectedCompareCategories = [...DEFAULT_COMPARE_CATEGORIES];
      renderCompareCategoryChips();
      updateYearlyCategoryComparison();
    });
  }
  if (clearCompareBtn) {
    clearCompareBtn.addEventListener('click', () => {
      selectedCompareCategories = [];
      renderCompareCategoryChips();
      updateYearlyCategoryComparison();
    });
  }
}

// Master Render Function
window.renderApp = function renderApp() {
  document.getElementById('displayYear').textContent = `${state.currentYear}년`;
  document.getElementById('displayMonth').textContent = `${state.currentMonth}월`;

  renderAuthorChips();
  renderPayMethodChips();
  renderCategoryChips();
  renderFilterOptions();
  renderSummaryCards();
  renderTransactionList();
  renderBudgets();
  renderMonthlyMemo();
  renderEventsTab();
  if (categoryChartInstance && payMethodChartInstance && annualChartInstance && yearlyCategoryChartInstance) {
    updateCharts();
  }
};

function renderMonthlyMemo() {
  const monthKey = `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}`;
  const titleElem = document.getElementById('memoTabMonthTitle');
  if (titleElem) titleElem.textContent = `${state.currentMonth}월`;

  const memoTextarea = document.getElementById('monthlyMemoTextarea');
  const memoTextarea2 = document.getElementById('monthlyMemoTextarea2');

  if (state.memos && state.memos[monthKey]) {
    const memoData = state.memos[monthKey];
    if (typeof memoData === 'object') {
      if (memoTextarea) memoTextarea.value = memoData.m1 || '';
      if (memoTextarea2) memoTextarea2.value = memoData.m2 || '';
    } else {
      // Backward compatibility if single string memo existed
      if (memoTextarea) memoTextarea.value = memoData || '';
      if (memoTextarea2) memoTextarea2.value = '';
    }
  } else {
    if (memoTextarea) memoTextarea.value = '';
    if (memoTextarea2) memoTextarea2.value = '';
  }
}

function saveMonthlyMemo() {
  const monthKey = `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}`;
  const memoTextarea = document.getElementById('monthlyMemoTextarea');
  const memoTextarea2 = document.getElementById('monthlyMemoTextarea2');
  
  if (!state.memos) state.memos = {};
  
  state.memos[monthKey] = {
    m1: memoTextarea ? memoTextarea.value : '',
    m2: memoTextarea2 ? memoTextarea2.value : ''
  };

  fbSaveMemoMonth(monthKey, state.memos[monthKey]);
  alert(`${state.currentYear}년 ${state.currentMonth}월 메모가 양쪽 2칸 모두 안전하게 저장되었습니다!`);
}

function getPayMethodIcon(pm) {
  if (!pm) return '💳';
  if (pm.includes('동백')) return '🌺';
  if (pm.includes('네이버')) return '🟢';
  if (pm.includes('포인트')) return '🅿️';
  if (pm.includes('현금')) return '💵';
  if (pm.includes('통장') || pm.includes('계좌') || pm.includes('입금') || pm.includes('이체')) return '🏦';
  if (pm.includes('쿠팡')) return '📦';
  if (pm.includes('카카오')) return '🟡';
  if (pm.includes('토스')) return '🔵';
  if (pm.includes('페이')) return '📱';
  if (pm.includes('카드')) return '💳';
  return '💳';
}

let categoryFilterQuery = '';

function renderPayMethodChips() {
  const container = document.getElementById('payMethodChips');
  if (!container) return;
  container.innerHTML = '';

  const payLabel = document.getElementById('payMethodLabel');
  if (payLabel) {
    payLabel.textContent = state.type === 'income' ? '입금 / 수령 수단' : '결제 수단';
  }

  // Ensure a valid payment method is selected
  if (!state.selectedPayMethod || !state.payMethods.includes(state.selectedPayMethod)) {
    if (state.type === 'income') {
      state.selectedPayMethod = state.payMethods.find(p => p.includes('통장') || p.includes('현금')) || state.payMethods[0] || '통장입금';
    } else {
      state.selectedPayMethod = state.payMethods[0] || '현대카드';
    }
  }

  state.payMethods.forEach(pm => {
    const isSelected = state.selectedPayMethod === pm;
    const chip = document.createElement('div');
    chip.className = `chip-tag ${isSelected ? 'selected' : ''}`;
    const icon = getPayMethodIcon(pm);
    chip.innerHTML = `
      <span class="chip-icon">${icon}</span>
      <span class="chip-label">${pm}</span>
      ${isSelected ? '<span class="chip-check">✓</span>' : ''}
    `;
    chip.addEventListener('click', () => {
      state.selectedPayMethod = pm;
      renderPayMethodChips();
    });
    container.appendChild(chip);
  });
}

function renderAuthorChips() {
  const container = document.getElementById('authorChips');
  if (!container) return;
  container.innerHTML = '';
  const current = AUTHOR_OPTIONS.some(o => o.value === state.author) ? state.author : '공동';
  AUTHOR_OPTIONS.forEach(opt => {
    const isSelected = current === opt.value;
    const chip = document.createElement('div');
    chip.className = `chip-tag author-chip ${isSelected ? 'selected' : ''}`;
    chip.innerHTML = `
      <span class="chip-icon">${opt.icon}</span>
      <span class="chip-label">${opt.label}</span>
      ${isSelected ? '<span class="chip-check">✓</span>' : ''}
    `;
    chip.addEventListener('click', () => {
      state.author = opt.value;
      try { localStorage.setItem(AUTHOR_STORAGE_KEY, state.author); } catch (err) {}
      renderAuthorChips();
    });
    container.appendChild(chip);
  });
}

function getAuthorOption(author) {
  return AUTHOR_OPTIONS.find(o => o.value === author) || null;
}

function getAuthorIcon(author) {
  const opt = getAuthorOption(author);
  return opt ? opt.icon : '✍️';
}

function getAuthorClass(author) {
  if (author === '상헌') return 'sangheon';
  if (author === '소영') return 'soyoung';
  return 'joint';
}

// ==========================================
// 💳 결제수단별 월 목표 금액 (카드 실적 게이지)
// ==========================================
function renderPayTargetsModalList() {
  const container = document.getElementById('payTargetsList');
  if (!container) return;
  container.innerHTML = '';
  if (!state.payMethods || state.payMethods.length === 0) {
    container.innerHTML = '<div class="chip-empty-msg">등록된 결제수단이 없습니다.</div>';
    return;
  }
  const payTargets = state.payTargets || {};
  state.payMethods.forEach(pm => {
    const target = Number(payTargets[pm]) || 0;
    const row = document.createElement('div');
    row.className = 'pay-target-row';
    row.innerHTML = `
      <span class="pay-target-name">${getPayMethodIcon(pm)} ${escapeHtml(pm)}</span>
      <span class="pay-target-input-wrap">
        <input type="text" class="numeric-only-input pay-target-input" data-pm="${escapeHtml(pm)}" placeholder="목표 없음" value="${target > 0 ? formatAmountInputValue(target) : ''}" autocomplete="off" inputmode="numeric">
        <span class="pay-target-unit">원</span>
      </span>
    `;
    container.appendChild(row);
  });
}

function openPayTargetsModal() {
  renderPayTargetsModalList();
  const modal = document.getElementById('payTargetsModal');
  if (modal) modal.classList.remove('hidden');
}

function savePayTargetsFromModal() {
  const next = {};
  document.querySelectorAll('.pay-target-input').forEach(inp => {
    const pm = inp.dataset.pm;
    const amount = parseFormattedAmount(inp.value);
    if (amount > 0) next[pm] = amount;
  });
  state.payTargets = next;
  fbSavePayTargets();
  const modal = document.getElementById('payTargetsModal');
  if (modal) modal.classList.add('hidden');
  renderTransactionList();
  alert('💳 결제수단별 월 목표 금액이 저장되었습니다!');
}

function clearPayTargets() {
  if (!confirm('모든 결제수단의 월 목표 금액을 초기화하시겠습니까?')) return;
  state.payTargets = {};
  fbSavePayTargets();
  renderPayTargetsModalList();
  renderTransactionList();
}

function renderCategoryChips() {
  const container = document.getElementById('categoryChips');
  if (!container) return;
  container.innerHTML = '';
  
  const currentCategoryList = state.type === 'income' ? state.incomeCategories : state.categories;
  const filteredList = categoryFilterQuery.trim()
    ? currentCategoryList.filter(cat => cat.toLowerCase().includes(categoryFilterQuery.trim().toLowerCase()))
    : currentCategoryList;

  if (filteredList.length === 0) {
    const emptyDiv = document.createElement('div');
    emptyDiv.className = 'chip-empty-msg';
    emptyDiv.textContent = `"${categoryFilterQuery}" 관련 카테고리가 없습니다`;
    container.appendChild(emptyDiv);
    return;
  }

  filteredList.forEach(cat => {
    const isSelected = state.selectedCategory === cat;
    const chip = document.createElement('div');
    chip.className = `chip-tag ${isSelected ? 'selected' : ''}`;
    const emoji = getCategoryEmoji(cat);
    chip.innerHTML = `
      <span class="chip-icon">${emoji}</span>
      <span class="chip-label">${cat}</span>
      ${isSelected ? '<span class="chip-check">✓</span>' : ''}
    `;
    chip.addEventListener('click', () => {
      state.selectedCategory = cat;
      renderCategoryChips();
    });
    container.appendChild(chip);
  });
}

function renderFilterOptions() {
  const paySelect = document.getElementById('filterPayMethod');
  paySelect.innerHTML = '<option value="ALL">전체 결제수단</option>';
  state.payMethods.forEach(pm => {
    const opt = document.createElement('option');
    opt.value = pm;
    opt.textContent = pm;
    if (state.activePayFilter === pm) opt.selected = true;
    paySelect.appendChild(opt);
  });
  paySelect.value = state.activePayFilter;

  const catSelect = document.getElementById('filterCategory');
  catSelect.innerHTML = '<option value="ALL">전체 카테고리</option>';
  
  const monthTxs = getCurrentMonthTransactions();
  let targetCats = [];

  if (state.activePayFilter !== 'ALL') {
    // 특정 결제수단이 선택된 경우: 이번 달 해당 결제수단으로 결제된 내역에 존재하는 카테고리만 추출!
    const usedCatsInPay = new Set();
    monthTxs.forEach(tx => {
      const matchType = (state.activeTypeFilter === 'ALL' || tx.type === state.activeTypeFilter);
      if (matchType && tx.payMethod === state.activePayFilter && tx.category) {
        usedCatsInPay.add(tx.category);
      }
    });

    const masterOrder = [...state.categories, ...state.incomeCategories];
    targetCats = masterOrder.filter(c => usedCatsInPay.has(c));
    usedCatsInPay.forEach(c => {
      if (!targetCats.includes(c)) targetCats.push(c);
    });
  } else {
    // 전체 결제수단일 때
    if (state.activeTypeFilter === 'income') {
      targetCats = state.incomeCategories;
    } else if (state.activeTypeFilter === 'expense') {
      targetCats = state.categories;
    } else {
      // Unique list of both income and expense categories
      targetCats = Array.from(new Set([...state.categories, ...state.incomeCategories]));
    }
  }

  // 현재 선택된 카테고리 필터가 목록에 없다면 'ALL'로 안전하게 초기화
  if (state.activeCategoryFilter !== 'ALL' && !targetCats.includes(state.activeCategoryFilter)) {
    state.activeCategoryFilter = 'ALL';
  }

  targetCats.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    if (state.activeCategoryFilter === cat) opt.selected = true;
    catSelect.appendChild(opt);
  });
  catSelect.value = state.activeCategoryFilter;

  const authorSelect = document.getElementById('filterAuthor');
  if (authorSelect) authorSelect.value = state.activeAuthorFilter;
}

function getCurrentMonthTransactions() {
  return state.transactions.filter(tx => {
    if (!tx.date) return false;
    const [y, m] = tx.date.split('-').map(Number);
    return y === state.currentYear && m === state.currentMonth;
  });
}

function getMonthBudgets(year, month) {
  const monthKey = `${year}-${String(month).padStart(2, '0')}`;
  if (!state.budgets) state.budgets = {};
  
  // If state.budgets has this month key
  if (state.budgets[monthKey]) {
    return state.budgets[monthKey];
  }

  // Backward compatibility: If state.budgets was flat object { '식비': 300000 }, fallback
  const isFlat = Object.keys(state.budgets).some(k => !k.includes('-'));
  if (isFlat) {
    return state.budgets;
  }

  // 새로 시작하는 월이거나 아직 생성되지 않은 월인 경우:
  // 기본 핵심 예산 항목(7개)으로 초기화하여 불필요한 30여 개 항목이 뜨지 않도록 함
  const defaultBudgetCats = ['식비', '생활비', '관리비', '가스비', '유류비', '하이패스', '학식'];
  const initialBudgetObj = {};
  defaultBudgetCats.forEach(cat => {
    initialBudgetObj[cat] = (state.budgets['2026-08'] && state.budgets['2026-08'][cat]) || 0;
  });

  state.budgets[monthKey] = initialBudgetObj;
  if (!state.budgetOrders) state.budgetOrders = {};
  if (!state.budgetOrders[monthKey]) {
    state.budgetOrders[monthKey] = [...defaultBudgetCats];
  }
  return state.budgets[monthKey];
}

function getActiveBudgetCategories(monthKey) {
  const currentMonthBudget = getMonthBudgets(state.currentYear, state.currentMonth);
  const budgetKeys = Object.keys(currentMonthBudget);

  if (state.budgetOrders && state.budgetOrders[monthKey] && Array.isArray(state.budgetOrders[monthKey])) {
    const savedOrder = state.budgetOrders[monthKey].filter(k => budgetKeys.includes(k));
    const missingKeys = budgetKeys.filter(k => !savedOrder.includes(k));
    return [...savedOrder, ...missingKeys];
  }

  return budgetKeys;
}

function renderSummaryCards() {
  const monthTxs = getCurrentMonthTransactions();
  
  let totalIncome = 0;
  let totalExpense = 0;

  monthTxs.forEach(tx => {
    const amt = Number(tx.amount) || 0;
    if (tx.type === 'income') totalIncome += amt;
    else totalExpense += amt;
  });

  const currentMonthBudget = getMonthBudgets(state.currentYear, state.currentMonth);
  let totalBudget = 0;
  Object.values(currentMonthBudget).forEach(b => totalBudget += Number(b) || 0);

  const balance = totalIncome - totalExpense;
  const progressPct = totalBudget > 0 ? Math.round((totalExpense / totalBudget) * 100) : 0;

  document.getElementById('summaryTotalIncome').textContent = `${totalIncome.toLocaleString()} 원`;
  document.getElementById('summaryTotalExpense').textContent = `${totalExpense.toLocaleString()} 원`;
  document.getElementById('summaryTargetBudget').textContent = `${totalBudget.toLocaleString()} 원`;
  document.getElementById('summaryBudgetProgress').textContent = `지출 소진율 ${progressPct}%`;
  document.getElementById('summaryBalance').textContent = `${balance.toLocaleString()} 원`;
}

function renderBudgets() {
  const container = document.getElementById('budgetList');
  if (!container) return;
  container.innerHTML = '';

  const monthTxs = getCurrentMonthTransactions().filter(t => t.type === 'expense');
  const monthKey = `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}`;
  const currentMonthBudget = getMonthBudgets(state.currentYear, state.currentMonth);
  const activeBudgetCats = getActiveBudgetCategories(monthKey);

  // 상단 "+ 예산 항목 추가" 드롭다운 옵션 갱신
  populateAddBudgetCatDropdown(activeBudgetCats);

  if (activeBudgetCats.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding:40px; color:var(--text-muted); background:var(--bg-card-subtle); border-radius:var(--radius-md); border:1px dashed var(--border-color); margin-top:10px;">
        설정된 예산 항목이 없습니다.<br>위의 <b>[+ 예산 항목 추가]</b>에서 원하는 항목을 골라 예산에 넣어보세요!
      </div>
    `;
    return;
  }

  activeBudgetCats.forEach((cat, idx) => {
    const targetBudget = Number(currentMonthBudget[cat]) || 0;
    const actualExpense = monthTxs.filter(t => t.category === cat).reduce((sum, t) => sum + Number(t.amount), 0);
    const remaining = targetBudget - actualExpense;
    const pct = targetBudget > 0 ? Math.min(Math.round((actualExpense / targetBudget) * 100), 100) : 0;
    const isOver = actualExpense > targetBudget && targetBudget > 0;

    const item = document.createElement('div');
    item.className = 'budget-item';
    item.innerHTML = `
      <div class="budget-item-top">
        <div class="budget-cat-title" style="display:flex; align-items:center; gap:8px;">
          <div class="reorder-btns">
            <button type="button" class="action-icon-btn" onclick="moveBudgetCategory(${idx}, -1)" ${idx === 0 ? 'disabled' : ''} title="위로 이동">▲</button>
            <button type="button" class="action-icon-btn" onclick="moveBudgetCategory(${idx}, 1)" ${idx === activeBudgetCats.length - 1 ? 'disabled' : ''} title="아래로 이동">▼</button>
          </div>
          <span>${getCategoryEmoji(cat)} ${cat}</span>
          ${targetBudget > 0 ? (
            isOver 
              ? `<span class="badge" style="background:#fef2f2; color:#ef4444; margin-left:4px; font-weight:700;">⚠️ ${Math.abs(remaining).toLocaleString()}원 초과</span>`
              : `<span class="badge" style="background:#ecfdf5; color:#10b981; margin-left:4px; font-weight:700;">💵 남은 예산: ${remaining.toLocaleString()}원</span>`
          ) : ''}
        </div>
        <div class="budget-inputs" style="display:flex; align-items:center; gap:6px;">
          <span style="font-size:12px; color:var(--text-secondary);">지출: <b>${actualExpense.toLocaleString()} 원</b> /</span>
          <label style="font-size:12px;">목표 예산:</label>
          <input type="text" class="budget-input-field numeric-only-input" data-cat="${cat}" value="${formatAmountInputValue(targetBudget)}" placeholder="0" autocomplete="off" style="width:100px;"> 원
          <button type="button" class="action-icon-btn" onclick="removeBudgetCategory('${cat}')" title="이 달의 예산에서 제외/삭제" style="margin-left:6px; color:#ef4444;">🗑️</button>
        </div>
      </div>
      <div class="progress-bar-bg">
        <div class="progress-bar-fill ${isOver ? 'over' : ''}" style="width: ${pct}%;"></div>
      </div>
    `;
    container.appendChild(item);
  });
}

function populateAddBudgetCatDropdown(activeBudgetCats) {
  const select = document.getElementById('addBudgetCatSelect');
  const addBtn = document.getElementById('addBudgetCatBtn');
  if (!select) return;
  select.innerHTML = '';

  const activeSet = new Set(activeBudgetCats);
  const availableCats = state.categories.filter(c => !activeSet.has(c));

  if (availableCats.length === 0) {
    select.innerHTML = '<option value="">모든 항목이 추가되어 있습니다</option>';
    select.disabled = true;
    if (addBtn) addBtn.disabled = true;
    return;
  }

  select.disabled = false;
  if (addBtn) addBtn.disabled = false;

  availableCats.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = `${getCategoryEmoji(cat)} ${cat}`;
    select.appendChild(opt);
  });
}

function handleAddBudgetCategory() {
  const select = document.getElementById('addBudgetCatSelect');
  if (!select || !select.value) return;

  const newCat = select.value;
  const monthKey = `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}`;
  getMonthBudgets(state.currentYear, state.currentMonth);

  // 현재 입력창에 수정 중인 금액들 먼저 state에 반영
  document.querySelectorAll('.budget-input-field').forEach(inp => {
    const cat = inp.dataset.cat;
    state.budgets[monthKey][cat] = parseFormattedAmount(inp.value);
  });

  // 새 항목 추가 (기본 0원)
  state.budgets[monthKey][newCat] = 0;

  const activeBudgetCats = [...getActiveBudgetCategories(monthKey)];
  if (!activeBudgetCats.includes(newCat)) {
    activeBudgetCats.push(newCat);
  }
  if (!state.budgetOrders) state.budgetOrders = {};
  state.budgetOrders[monthKey] = activeBudgetCats;

  localStorage.setItem('couple_budget_budget_orders', JSON.stringify(state.budgetOrders));
  localStorage.setItem('couple_budget_budgets', JSON.stringify(state.budgets));

  fbSaveBudgetMonth(monthKey, state.budgets[monthKey], state.budgetOrders[monthKey]);
  renderBudgets();
  renderSummaryCards();
}

window.removeBudgetCategory = function(cat) {
  const monthKey = `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}`;
  if (!state.budgets[monthKey]) return;

  // 현재 입력창에 수정 중인 금액들 먼저 state에 반영
  document.querySelectorAll('.budget-input-field').forEach(inp => {
    const c = inp.dataset.cat;
    if (c !== cat) {
      state.budgets[monthKey][c] = parseFormattedAmount(inp.value);
    }
  });

  delete state.budgets[monthKey][cat];

  if (state.budgetOrders && state.budgetOrders[monthKey]) {
    state.budgetOrders[monthKey] = state.budgetOrders[monthKey].filter(c => c !== cat);
    localStorage.setItem('couple_budget_budget_orders', JSON.stringify(state.budgetOrders));
  }
  localStorage.setItem('couple_budget_budgets', JSON.stringify(state.budgets));

  fbSaveBudgetMonth(monthKey, state.budgets[monthKey], state.budgetOrders ? state.budgetOrders[monthKey] : null);
  renderBudgets();
  renderSummaryCards();
};

window.moveBudgetCategory = function(idx, direction) {
  const monthKey = `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}`;
  getMonthBudgets(state.currentYear, state.currentMonth);

  // 현재 입력창에 수정 중인 금액들 먼저 state에 반영
  document.querySelectorAll('.budget-input-field').forEach(inp => {
    const c = inp.dataset.cat;
    state.budgets[monthKey][c] = parseFormattedAmount(inp.value);
  });

  const activeBudgetCats = [...getActiveBudgetCategories(monthKey)];
  const targetIdx = idx + direction;
  if (targetIdx < 0 || targetIdx >= activeBudgetCats.length) return;

  // Swap position in array
  const temp = activeBudgetCats[idx];
  activeBudgetCats[idx] = activeBudgetCats[targetIdx];
  activeBudgetCats[targetIdx] = temp;

  if (!state.budgetOrders) state.budgetOrders = {};
  state.budgetOrders[monthKey] = activeBudgetCats;

  // Also re-order the keys in state.budgets[monthKey] for consistency
  const newBudgetObj = {};
  activeBudgetCats.forEach(k => {
    newBudgetObj[k] = state.budgets[monthKey][k] !== undefined ? state.budgets[monthKey][k] : 0;
  });
  state.budgets[monthKey] = newBudgetObj;

  localStorage.setItem('couple_budget_budget_orders', JSON.stringify(state.budgetOrders));
  localStorage.setItem('couple_budget_budgets', JSON.stringify(state.budgets));

  fbSaveBudgetMonth(monthKey, state.budgets[monthKey], state.budgetOrders[monthKey]);
  renderBudgets();
};

// 하위 호환성 유지
window.moveCategoryBudget = window.moveBudgetCategory;

function copyPrevMonthBudget() {
  let prevYear = state.currentYear;
  let prevMonth = state.currentMonth - 1;
  if (prevMonth < 1) {
    prevMonth = 12;
    prevYear--;
  }

  const prevMonthKey = `${prevYear}-${String(prevMonth).padStart(2, '0')}`;
  const prevBudgets = state.budgets && state.budgets[prevMonthKey];

  if (!prevBudgets || Object.keys(prevBudgets).length === 0) {
    alert(`이전 달(${prevYear}년 ${prevMonth}월)에 저장된 예산 데이터가 없습니다.`);
    return;
  }

  if (!confirm(`이전 달(${prevYear}년 ${prevMonth}월)의 예산 항목과 목표 금액을 이번 달(${state.currentMonth}월)로 그대로 복사하시겠습니까?`)) {
    return;
  }

  const curMonthKey = `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}`;
  state.budgets[curMonthKey] = { ...prevBudgets };
  if (state.budgetOrders && state.budgetOrders[prevMonthKey]) {
    if (!state.budgetOrders) state.budgetOrders = {};
    state.budgetOrders[curMonthKey] = [...state.budgetOrders[prevMonthKey]];
    localStorage.setItem('couple_budget_budget_orders', JSON.stringify(state.budgetOrders));
  }
  localStorage.setItem('couple_budget_budgets', JSON.stringify(state.budgets));

  fbSaveBudgetMonth(curMonthKey, state.budgets[curMonthKey], state.budgetOrders ? state.budgetOrders[curMonthKey] : null);
  renderBudgets();
  renderSummaryCards();
  alert(`📋 ${prevMonth}월의 예산 설정이 이번 달로 성공적으로 복사되었습니다!`);
}

function saveBudgets() {
  const monthKey = `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}`;
  
  // If state.budgets was flat format, initialize nested structure
  const isFlat = Object.keys(state.budgets || {}).some(k => !k.includes('-'));
  if (isFlat || typeof state.budgets !== 'object') {
    state.budgets = {};
  }

  if (!state.budgets[monthKey]) {
    state.budgets[monthKey] = {};
  }

  const currentObj = {};
  const currentOrder = [];
  document.querySelectorAll('.budget-input-field').forEach(inp => {
    const cat = inp.dataset.cat;
    const val = parseFormattedAmount(inp.value);
    currentObj[cat] = val;
    currentOrder.push(cat);
  });
  state.budgets[monthKey] = currentObj;
  if (!state.budgetOrders) state.budgetOrders = {};
  state.budgetOrders[monthKey] = currentOrder;

  localStorage.setItem('couple_budget_budgets', JSON.stringify(state.budgets));
  localStorage.setItem('couple_budget_budget_orders', JSON.stringify(state.budgetOrders));

  fbSaveBudgetMonth(monthKey, state.budgets[monthKey], state.budgetOrders[monthKey]);
  alert(`${state.currentYear}년 ${state.currentMonth}월 카테고리별 목표 예산이 저장되었습니다!`);
  renderSummaryCards();
}

function renderTransactionList() {
  const monthTxs = getCurrentMonthTransactions();
  
  const paySummaryChipsContainer = document.getElementById('paySummaryChips');
  paySummaryChipsContainer.innerHTML = '';
  
  const payTotals = {};
  monthTxs.filter(tx => tx.type === 'expense').forEach(tx => {
    const pm = tx.payMethod || '기타';
    payTotals[pm] = (payTotals[pm] || 0) + (Number(tx.amount) || 0);
  });

  // 목표가 설정된 결제수단은 이번 달 지출이 없어도 진행 바와 함께 표시한다.
  const payTargets = state.payTargets || {};
  const payMethodOrder = [];
  Object.keys(payTotals).forEach(pm => payMethodOrder.push(pm));
  Object.keys(payTargets).forEach(pm => {
    if (!payMethodOrder.includes(pm) && (state.payMethods || []).includes(pm)) payMethodOrder.push(pm);
  });

  payMethodOrder.forEach(pm => {
    const total = payTotals[pm] || 0;
    const target = Number(payTargets[pm]) || 0;
    const achieved = target > 0 && total >= target;
    const chip = document.createElement('div');
    chip.className = `pay-summary-chip${state.activePayFilter === pm ? ' active-filter' : ''}${achieved ? ' achieved' : ''}`;

    let targetHtml = '';
    if (target > 0) {
      const pct = Math.round((total / target) * 100);
      const cappedPct = Math.max(0, Math.min(pct, 100));
      const remain = target - total;
      targetHtml = `
        <div class="pay-target-wrap">
          <div class="pay-target-track">
            <div class="pay-target-fill${achieved ? ' achieved' : ''}" style="width: ${cappedPct}%;"></div>
          </div>
          <div class="pay-target-meta">
            <span class="pay-target-goal">목표 ${target.toLocaleString()}원</span>
            <span class="pay-target-pct">${achieved ? `🎉 ${pct}% 달성` : `${pct}%`}</span>
            <span class="pay-target-remain">${achieved ? `${Math.abs(remain).toLocaleString()}원 초과` : `남은 ${Math.max(remain, 0).toLocaleString()}원`}</span>
          </div>
        </div>
      `;
    }

    chip.innerHTML = `
      <div class="pay-chip-main">💳 ${escapeHtml(pm)} <span class="pay-chip-amount">${total.toLocaleString()} 원</span></div>
      ${targetHtml}
    `;
    chip.addEventListener('click', () => {
      state.activePayFilter = state.activePayFilter === pm ? 'ALL' : pm;
      state.activeCategoryFilter = 'ALL';
      renderFilterOptions();
      renderTransactionList();
    });
    paySummaryChipsContainer.appendChild(chip);
  });

  let filtered = monthTxs.filter(tx => {
    if (state.activeTypeFilter !== 'ALL' && tx.type !== state.activeTypeFilter) return false;
    if (state.activePayFilter !== 'ALL' && tx.payMethod !== state.activePayFilter) return false;
    if (state.activeCategoryFilter !== 'ALL' && tx.category !== state.activeCategoryFilter) return false;
    if (state.activeAuthorFilter !== 'ALL' && (tx.author || '') !== state.activeAuthorFilter) return false;
    if (state.searchQuery) {
      const q = state.searchQuery;
      const matchMemo = tx.memo && tx.memo.toLowerCase().includes(q);
      const matchCat = tx.category && tx.category.toLowerCase().includes(q);
      const matchPay = tx.payMethod && tx.payMethod.toLowerCase().includes(q);
      const matchAmt = tx.amount.toString().includes(q);
      const matchAuthor = tx.author && tx.author.toLowerCase().includes(q);
      if (!matchMemo && !matchCat && !matchPay && !matchAmt && !matchAuthor) return false;
    }
    return true;
  });

  // Calculate & Display Filtered Subtotal Sum Banner
  const banner = document.getElementById('activeFilterTotalBanner');
  const labelElem = document.getElementById('filterTotalLabel');
  const amountElem = document.getElementById('filterTotalAmount');

  const isFilteringActive = state.activePayFilter !== 'ALL' || state.activeCategoryFilter !== 'ALL' || state.activeTypeFilter !== 'ALL' || state.activeAuthorFilter !== 'ALL' || Boolean(state.searchQuery);

  if (banner && isFilteringActive) {
    banner.classList.remove('hidden');
    banner.style.display = 'flex';

    let totalSum = 0;
    let incomeSum = 0;
    let expenseSum = 0;

    filtered.forEach(t => {
      const amt = Number(t.amount) || 0;
      if (t.type === 'income') incomeSum += amt;
      else expenseSum += amt;
    });

    const filterDescriptions = [];
    if (state.activePayFilter !== 'ALL') filterDescriptions.push(`💳 ${state.activePayFilter}`);
    if (state.activeCategoryFilter !== 'ALL') filterDescriptions.push(`🏷️ ${state.activeCategoryFilter}`);
    if (state.activeTypeFilter === 'income') filterDescriptions.push(`💰 수입만`);
    if (state.activeTypeFilter === 'expense') filterDescriptions.push(`💸 지출만`);
    if (state.activeAuthorFilter !== 'ALL') filterDescriptions.push(`✍️ 작성자 ${state.activeAuthorFilter}`);
    if (state.searchQuery) filterDescriptions.push(`🔍 "${state.searchQuery}"`);

    const filterTitle = filterDescriptions.join(' + ');

    if (state.activeTypeFilter === 'income') {
      labelElem.innerHTML = `💡 <b>[${filterTitle}]</b> 총 수입 합계 (${filtered.length}건)`;
      amountElem.textContent = `+${incomeSum.toLocaleString()} 원`;
      amountElem.style.color = '#10b981';
      banner.style.background = '#ecfdf5';
      banner.style.borderColor = '#a7f3d0';
    } else if (state.activeTypeFilter === 'expense' || (expenseSum > 0 && incomeSum === 0)) {
      labelElem.innerHTML = `💡 <b>[${filterTitle}]</b> 총 지출 합계 (${filtered.length}건)`;
      amountElem.textContent = `-${expenseSum.toLocaleString()} 원`;
      amountElem.style.color = '#ef4444';
      banner.style.background = '#fef2f2';
      banner.style.borderColor = '#fecaca';
    } else {
      const netSum = incomeSum - expenseSum;
      labelElem.innerHTML = `💡 <b>[${filterTitle}]</b> 검색/필터 합계 (수입 ${incomeSum.toLocaleString()}원 / 지출 ${expenseSum.toLocaleString()}원)`;
      amountElem.textContent = `${netSum >= 0 ? '+' : ''}${netSum.toLocaleString()} 원`;
      amountElem.style.color = '#4338ca';
      banner.style.background = '#eef2ff';
      banner.style.borderColor = '#c7d2fe';
    }
  } else if (banner) {
    banner.classList.add('hidden');
    banner.style.display = 'none';
  }

  filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

  const container = document.getElementById('txListContainer');
  container.innerHTML = '';

  if (filtered.length === 0) {
    container.innerHTML = '<div style="text-align:center; padding:40px; color:var(--text-muted);">기록된 거래 내역이 없습니다.</div>';
    return;
  }

  const grouped = {};
  filtered.forEach(tx => {
    if (!grouped[tx.date]) grouped[tx.date] = [];
    grouped[tx.date].push(tx);
  });

  const weekNames = ['일', '월', '화', '수', '목', '금', '토'];

  Object.keys(grouped).forEach(dateStr => {
    const dateObj = new Date(dateStr);
    const dayOfWeek = weekNames[dateObj.getDay()];
    const [, m, d] = dateStr.split('-');

    const groupDiv = document.createElement('div');
    groupDiv.className = 'tx-date-group';

    const header = document.createElement('div');
    header.className = 'tx-date-header';
    header.textContent = `${Number(m)}월 ${Number(d)}일 (${dayOfWeek})`;
    groupDiv.appendChild(header);

    grouped[dateStr].forEach(tx => {
      const isExpense = tx.type === 'expense';
      const item = document.createElement('div');
      item.className = 'tx-item';
      item.innerHTML = `
        <div class="tx-left">
          <div class="tx-icon">${getCategoryEmoji(tx.category)}</div>
          <div class="tx-details">
            <div class="tx-title">${tx.memo || tx.category}</div>
            <div class="tx-badges">
              <span class="badge">${tx.category}</span>
              ${tx.payMethod ? `<span class="badge warning">💳 ${tx.payMethod}</span>` : ''}
              ${tx.author ? `<span class="badge author-badge author-${getAuthorClass(tx.author)}">${getAuthorIcon(tx.author)} ${escapeHtml(tx.author)}</span>` : ''}
            </div>
          </div>
        </div>
        <div class="tx-right">
          <div class="tx-amount ${isExpense ? 'expense-text' : 'income-text'}">
            ${isExpense ? '-' : '+'}${Number(tx.amount).toLocaleString()} 원
          </div>
          <div class="tx-actions">
            <button class="action-icon-btn" onclick="editTx('${tx.id}')">✏️</button>
            <button class="action-icon-btn" onclick="deleteTx('${tx.id}')">🗑️</button>
          </div>
        </div>
      `;
      groupDiv.appendChild(item);
    });

    container.appendChild(groupDiv);
  });
}

function handleAddOrUpdateTx() {
  const date = document.getElementById('txDate').value;
  const amount = parseFormattedAmount(document.getElementById('txAmount').value);
  const memo = document.getElementById('txMemo').value.trim();
  const author = state.author || '공동';

  if (!date || !amount || amount <= 0) {
    alert('날짜와 올바른 금액을 입력해주세요.');
    return;
  }

  if (state.editingTxId) {
    const idx = state.transactions.findIndex(t => String(t.id) === String(state.editingTxId));
    if (idx !== -1) {
      const updatedTx = {
        ...state.transactions[idx],
        type: state.type,
        date,
        amount,
        payMethod: state.selectedPayMethod,
        category: state.selectedCategory,
        memo,
        author
      };
      state.transactions[idx] = updatedTx;
      fbUpsertTransaction(updatedTx);
    }
    state.editingTxId = null;
  } else {
    const newTx = {
      id: 'tx-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      type: state.type,
      date,
      amount,
      payMethod: state.selectedPayMethod,
      category: state.selectedCategory,
      memo,
      author
    };
    state.transactions.push(newTx);
    fbUpsertTransaction(newTx);
  }

  const submitBtn = document.getElementById('addTxSubmitBtn');
  submitBtn.textContent = '+ 내역 추가하기';
  submitBtn.style.backgroundColor = '';

  document.getElementById('txAmount').value = '';
  document.getElementById('txMemo').value = '';

  renderApp();
}

window.editTx = function(id) {
  const tx = state.transactions.find(t => String(t.id) === String(id));
  if (!tx) {
    alert('해당 내역을 찾을 수 없습니다.');
    return;
  }

  state.editingTxId = tx.id;
  state.type = tx.type;

  // Toggle type button state visually
  if (tx.type === 'expense') {
    document.getElementById('typeExpenseBtn').classList.add('active');
    document.getElementById('typeIncomeBtn').classList.remove('active');
  } else {
    document.getElementById('typeIncomeBtn').classList.add('active');
    document.getElementById('typeExpenseBtn').classList.remove('active');
  }

  document.getElementById('txDate').value = tx.date;
  document.getElementById('txAmount').value = formatAmountInputValue(tx.amount);
  document.getElementById('txMemo').value = tx.memo || '';
  
  state.selectedPayMethod = tx.payMethod || (state.type === 'income' ? '현금' : state.payMethods[0]);
  state.selectedCategory = tx.category || (state.type === 'income' ? state.incomeCategories[0] : state.categories[0]);

  if (tx.author && AUTHOR_OPTIONS.some(o => o.value === tx.author)) {
    state.author = tx.author;
    try { localStorage.setItem(AUTHOR_STORAGE_KEY, state.author); } catch (err) {}
  }

  renderAuthorChips();
  renderPayMethodChips();
  renderCategoryChips();

  const submitBtn = document.getElementById('addTxSubmitBtn');
  submitBtn.textContent = '✏️ 선택한 내역 수정 완료';
  submitBtn.style.backgroundColor = '#f59e0b'; // Highlight button in orange during edit

  // Scroll smoothly to input panel
  document.querySelector('.left-panel').scrollIntoView({ behavior: 'smooth' });
};

window.deleteTx = function(id) {
  if (confirm('이 내역을 삭제하시겠습니까?')) {
    state.transactions = state.transactions.filter(t => String(t.id) !== String(id));
    fbDeleteTransaction(id);
    renderApp();
  }
};

function renderCalendar() {
  const grid = document.getElementById('calendarGrid');
  grid.innerHTML = '';

  const dayHeaders = ['일', '월', '화', '수', '목', '금', '토'];
  dayHeaders.forEach(d => {
    const h = document.createElement('div');
    h.className = 'cal-day-header';
    h.textContent = d;
    grid.appendChild(h);
  });

  const firstDay = new Date(state.currentYear, state.currentMonth - 1, 1);
  const lastDay = new Date(state.currentYear, state.currentMonth, 0);
  const startDayOfWeek = firstDay.getDay();
  const totalDays = lastDay.getDate();

  const monthTxs = getCurrentMonthTransactions();

  for (let i = 0; i < startDayOfWeek; i++) {
    const emptyCell = document.createElement('div');
    emptyCell.className = 'cal-day-cell empty';
    grid.appendChild(emptyCell);
  }

  const todayStr = new Date().toISOString().split('T')[0];

  for (let d = 1; d <= totalDays; d++) {
    const dateStr = `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dayTxs = monthTxs.filter(t => t.date === dateStr);

    let dayIncome = 0;
    let dayExpense = 0;
    dayTxs.forEach(t => {
      if (t.type === 'income') dayIncome += Number(t.amount);
      else dayExpense += Number(t.amount);
    });

    const cell = document.createElement('div');
    cell.className = `cal-day-cell ${dateStr === todayStr ? 'today' : ''}`;
    cell.innerHTML = `
      <div class="cal-day-num">${d}</div>
      ${dayIncome > 0 ? `<div class="cal-income">+${(dayIncome/10000).toFixed(1)}만</div>` : ''}
      ${dayExpense > 0 ? `<div class="cal-expense">-${(dayExpense/10000).toFixed(1)}만</div>` : ''}
    `;
    grid.appendChild(cell);
  }
}



function createCurrencyChartOptions() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.dataset.label}: ${Number(ctx.raw || 0).toLocaleString('ko-KR')}원`
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: (value) => {
            const num = Number(value) || 0;
            if (num >= 10000) {
              return `${(num / 10000).toLocaleString('ko-KR')}만`;
            }
            return `${num.toLocaleString('ko-KR')}원`;
          }
        }
      }
    }
  };
}

function renderYearlyCategoryChart(chartType, labels, datasets) {
  const canvas = document.getElementById('yearlyCategoryChart');
  if (!canvas) return;

  if (yearlyCategoryChartInstance && yearlyCategoryChartInstance.config.type !== chartType) {
    yearlyCategoryChartInstance.destroy();
    yearlyCategoryChartInstance = null;
  }

  if (!yearlyCategoryChartInstance) {
    yearlyCategoryChartInstance = new Chart(canvas.getContext('2d'), {
      type: chartType,
      data: { labels, datasets },
      options: createCurrencyChartOptions()
    });
    return;
  }

  yearlyCategoryChartInstance.data.labels = labels;
  yearlyCategoryChartInstance.data.datasets = datasets;
  yearlyCategoryChartInstance.update();
}

function initCharts() {
  const catCtx = document.getElementById('categoryChart').getContext('2d');
  categoryChartInstance = new Chart(catCtx, {
    type: 'doughnut',
    data: { labels: [], datasets: [{ data: [], backgroundColor: [] }] },
    options: { responsive: true, maintainAspectRatio: false }
  });

  const payCtx = document.getElementById('payMethodChart').getContext('2d');
  payMethodChartInstance = new Chart(payCtx, {
    type: 'bar',
    data: { labels: [], datasets: [{ label: '지출 금액 (원)', data: [], backgroundColor: '#5850ec' }] },
    options: { responsive: true, maintainAspectRatio: false }
  });

  const annualCanvas = document.getElementById('annualComparisonChart');
  if (annualCanvas) {
    const annualCtx = annualCanvas.getContext('2d');
    annualChartInstance = new Chart(annualCtx, {
      type: 'bar',
      data: {
        labels: Array.from({ length: 12 }, (_, idx) => `${idx + 1}월`),
        datasets: [
          {
            label: '수입',
            data: Array(12).fill(0),
            backgroundColor: 'rgba(16, 185, 129, 0.8)',
            borderColor: '#10b981',
            borderWidth: 1,
            borderRadius: 4
          },
          {
            label: '지출',
            data: Array(12).fill(0),
            backgroundColor: 'rgba(239, 68, 68, 0.8)',
            borderColor: '#ef4444',
            borderWidth: 1,
            borderRadius: 4
          }
        ]
      },
      options: createCurrencyChartOptions()
    });
  }

  renderYearlyCategoryChart('bar', [], []);
  updateCharts();
}

function updateCharts() {
  const monthTxs = getCurrentMonthTransactions().filter(t => t.type === 'expense');

  const catTotals = {};
  monthTxs.forEach(t => catTotals[t.category] = (catTotals[t.category] || 0) + Number(t.amount));

  const catLabels = Object.keys(catTotals);
  const catData = Object.values(catTotals);
  const catColors = ['#5850ec', '#10b981', '#ef4444', '#f59e0b', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6'];

  categoryChartInstance.data.labels = catLabels;
  categoryChartInstance.data.datasets[0].data = catData;
  categoryChartInstance.data.datasets[0].backgroundColor = catColors;
  categoryChartInstance.update();

  const payTotals = {};
  monthTxs.forEach(t => payTotals[t.payMethod] = (payTotals[t.payMethod] || 0) + Number(t.amount));

  payMethodChartInstance.data.labels = Object.keys(payTotals);
  payMethodChartInstance.data.datasets[0].data = Object.values(payTotals);
  payMethodChartInstance.update();

  updateAnnualComparisonChart();
  renderCompareCategoryChips();
  updateYearlyCategoryComparison();
}

function getAllExpenseYears() {
  const yearSet = new Set();
  state.transactions.forEach(tx => {
    if (!tx.date) return;
    const year = Number(tx.date.split('-')[0]);
    if (year >= 2000 && year <= 2100) {
      yearSet.add(year);
    }
  });
  if (yearSet.size === 0) yearSet.add(state.currentYear);
  return Array.from(yearSet).sort((a, b) => a - b);
}

function getAllComparableCategories() {
  const seen = new Set();
  const list = [];
  const addCat = (cat) => {
    if (cat && !seen.has(cat)) {
      seen.add(cat);
      list.push(cat);
    }
  };

  DEFAULT_COMPARE_CATEGORIES.forEach(addCat);
  (state.categories || []).forEach(addCat);
  state.transactions.forEach(tx => {
    if (tx.type !== 'income') addCat(tx.category);
  });
  return list;
}

function renderCompareCategoryChips() {
  const container = document.getElementById('compareCategoryChips');
  if (!container) return;

  const allCats = getAllComparableCategories();
  const selectedSet = new Set(selectedCompareCategories);
  container.innerHTML = '';

  allCats.forEach(cat => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'compare-cat-chip' + (selectedSet.has(cat) ? ' active' : '');
    btn.textContent = `${getCategoryEmoji(cat)} ${cat}`;
    btn.addEventListener('click', () => {
      if (selectedSet.has(cat)) {
        selectedCompareCategories = selectedCompareCategories.filter(c => c !== cat);
      } else {
        selectedCompareCategories = [...selectedCompareCategories, cat];
      }
      renderCompareCategoryChips();
      updateYearlyCategoryComparison();
    });
    container.appendChild(btn);
  });
}

function updateYearlyCategoryComparison() {
  const years = getAllExpenseYears();
  const cats = selectedCompareCategories;
  const palette = ['#5850ec', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#06b6d4'];

  // Aggregate [year][category], [year][monthIdx], and [year][category][monthIdx]
  const yearlyTotalsByCat = {};
  const monthlyTotalsByYear = {};
  const monthlyByYearCat = {};
  years.forEach(y => {
    yearlyTotalsByCat[y] = {};
    monthlyTotalsByYear[y] = Array(12).fill(0);
    monthlyByYearCat[y] = {};
  });

  const selectedSet = new Set(cats);
  state.transactions.forEach(tx => {
    if (!tx.date || tx.type === 'income') return;
    if (!selectedSet.has(tx.category)) return;
    const [y, m] = tx.date.split('-').map(Number);
    if (!yearlyTotalsByCat[y] || m < 1 || m > 12) return;
    const amt = Number(tx.amount) || 0;
    yearlyTotalsByCat[y][tx.category] = (yearlyTotalsByCat[y][tx.category] || 0) + amt;
    monthlyTotalsByYear[y][m - 1] += amt;
    if (!monthlyByYearCat[y][tx.category]) {
      monthlyByYearCat[y][tx.category] = Array(12).fill(0);
    }
    monthlyByYearCat[y][tx.category][m - 1] += amt;
  });

  let chartType = 'bar';
  let labels = years.map(y => `${y}년`);
  let datasets = [];

  if (cats.length > 0 && yearlyCompareMode === 'monthly') {
    chartType = 'line';
    labels = Array.from({ length: 12 }, (_, idx) => `${idx + 1}월`);
    datasets = years.map((y, idx) => {
      const color = palette[idx % palette.length];
      return {
        label: `${y}년 선택 합계`,
        data: monthlyTotalsByYear[y],
        borderColor: color,
        backgroundColor: color + '22',
        borderWidth: 2.5,
        tension: 0.25,
        fill: false,
        pointRadius: 4
      };
    });
  } else if (cats.length > 0) {
    datasets = cats.map((cat, idx) => {
      const color = palette[idx % palette.length];
      return {
        label: `${getCategoryEmoji(cat)} ${cat}`,
        data: years.map(y => yearlyTotalsByCat[y][cat] || 0),
        backgroundColor: color + 'cc',
        borderColor: color,
        borderWidth: 1,
        borderRadius: 4
      };
    });
  }

  renderYearlyCategoryChart(chartType, labels, datasets);
  renderYearlyCategoryTable(years, cats, yearlyTotalsByCat, monthlyTotalsByYear, monthlyByYearCat);
}

function formatYoYDiffCell(prevVal, lastVal) {
  const diff = lastVal - prevVal;
  if (diff === 0) {
    return '<span class="yearly-diff-flat">0 원 (변동없음)</span>';
  }
  const sign = diff > 0 ? '+' : '';
  const cls = diff > 0 ? 'yearly-diff-up' : 'yearly-diff-down';
  let pctStr = '';
  if (prevVal > 0) {
    pctStr = ` (${sign}${((diff / prevVal) * 100).toFixed(1)}%)`;
  } else if (lastVal > 0) {
    pctStr = ' (신규)';
  }
  return `<span class="${cls}">${sign}${diff.toLocaleString('ko-KR')} 원${pctStr}</span>`;
}

function formatAmountCell(val) {
  const cls = val === 0 ? ' class="zero-amount"' : '';
  return `<td${cls}>${val.toLocaleString('ko-KR')} 원</td>`;
}

function calcActiveMonthAvg(values) {
  const active = values.filter(v => v > 0);
  if (active.length === 0) return 0;
  const total = active.reduce((sum, v) => sum + v, 0);
  return Math.round(total / active.length);
}

function buildMonthlyBreakdownHtml(years, cats, monthlyTotalsByYear, monthlyByYearCat) {
  if (years.length === 1) {
    const year = years[0];
    const showTotalCol = cats.length >= 2;
    const catHeaders = cats.map(cat => `<th>${getCategoryEmoji(cat)} ${cat}</th>`).join('');
    const totalHeader = showTotalCol ? '<th>월 합계</th>' : '';

    const rows = Array.from({ length: 12 }, (_, mIdx) => {
      let monthSum = 0;
      const catCells = cats.map(cat => {
        const val = (monthlyByYearCat[year][cat] && monthlyByYearCat[year][cat][mIdx]) || 0;
        monthSum += val;
        return formatAmountCell(val);
      }).join('');
      const totalCell = showTotalCol ? `<td><b>${monthSum.toLocaleString('ko-KR')} 원</b></td>` : '';
      return `<tr><td>${mIdx + 1}월</td>${catCells}${totalCell}</tr>`;
    }).join('');

    const sumCells = cats.map(cat => {
      const arr = monthlyByYearCat[year][cat] || Array(12).fill(0);
      const total = arr.reduce((s, v) => s + v, 0);
      return `<td>${total.toLocaleString('ko-KR')} 원</td>`;
    }).join('');
    const grandTotal = monthlyTotalsByYear[year].reduce((s, v) => s + v, 0);
    const totalSumCell = showTotalCol ? `<td>${grandTotal.toLocaleString('ko-KR')} 원</td>` : '';

    const avgCells = cats.map(cat => {
      const arr = monthlyByYearCat[year][cat] || Array(12).fill(0);
      return `<td>${calcActiveMonthAvg(arr).toLocaleString('ko-KR')} 원</td>`;
    }).join('');
    const totalAvgCell = showTotalCol
      ? `<td>${calcActiveMonthAvg(monthlyTotalsByYear[year]).toLocaleString('ko-KR')} 원</td>`
      : '';

    return `
      <div class="monthly-detail-section">
        <div class="monthly-detail-title">📅 ${year}년 월별 상세 금액 (1월 ~ 12월)</div>
        <div class="yearly-compare-table-wrap" style="margin-top: 0;">
          <table class="yearly-compare-table">
            <thead>
              <tr>
                <th>월</th>
                ${catHeaders}
                ${totalHeader}
              </tr>
            </thead>
            <tbody>${rows}</tbody>
            <tfoot>
              <tr>
                <td>연간 합계</td>
                ${sumCells}
                ${totalSumCell}
              </tr>
              <tr>
                <td>지출월 평균</td>
                ${avgCells}
                ${totalAvgCell}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    `;
  }

  const hasYoY = years.length >= 2;
  const prevYear = hasYoY ? years[years.length - 2] : null;
  const lastYear = hasYoY ? years[years.length - 1] : null;

  const yearHeaders = years.map(y => `<th>${y}년 합계</th>`).join('');
  const yoyHeader = hasYoY ? `<th>전년 대비 (${prevYear}→${lastYear})</th>` : '';

  const rows = Array.from({ length: 12 }, (_, mIdx) => {
    const yearCells = years.map(y => formatAmountCell(monthlyTotalsByYear[y][mIdx] || 0)).join('');
    const yoyCell = hasYoY
      ? `<td>${formatYoYDiffCell(monthlyTotalsByYear[prevYear][mIdx] || 0, monthlyTotalsByYear[lastYear][mIdx] || 0)}</td>`
      : '';
    return `<tr><td>${mIdx + 1}월</td>${yearCells}${yoyCell}</tr>`;
  }).join('');

  const sumCells = years.map(y => {
    const total = monthlyTotalsByYear[y].reduce((s, v) => s + v, 0);
    return `<td>${total.toLocaleString('ko-KR')} 원</td>`;
  }).join('');
  const sumPrev = hasYoY ? monthlyTotalsByYear[prevYear].reduce((s, v) => s + v, 0) : 0;
  const sumLast = hasYoY ? monthlyTotalsByYear[lastYear].reduce((s, v) => s + v, 0) : 0;
  const sumYoYCell = hasYoY ? `<td>${formatYoYDiffCell(sumPrev, sumLast)}</td>` : '';

  const avgCells = years.map(y => `<td>${calcActiveMonthAvg(monthlyTotalsByYear[y]).toLocaleString('ko-KR')} 원</td>`).join('');
  const avgYoYCell = hasYoY ? '<td>-</td>' : '';

  return `
    <div class="monthly-detail-section">
      <div class="monthly-detail-title">📅 연도별 월별 상세 금액 비교 (1월 ~ 12월)</div>
      <div class="yearly-compare-table-wrap" style="margin-top: 0;">
        <table class="yearly-compare-table">
          <thead>
            <tr>
              <th>월</th>
              ${yearHeaders}
              ${yoyHeader}
            </tr>
          </thead>
          <tbody>${rows}</tbody>
          <tfoot>
            <tr>
              <td>연간 합계</td>
              ${sumCells}
              ${sumYoYCell}
            </tr>
            <tr>
              <td>지출월 평균</td>
              ${avgCells}
              ${avgYoYCell}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  `;
}

function renderYearlyCategoryTable(years, cats, yearlyTotalsByCat, monthlyTotalsByYear, monthlyByYearCat) {
  const wrap = document.getElementById('yearlyCategoryTableWrap');
  if (!wrap) return;

  if (cats.length === 0) {
    wrap.innerHTML = '<div class="yearly-compare-table-wrap"><div class="yearly-empty-msg">위에서 비교할 카테고리를 1개 이상 선택해 주세요.</div></div>';
    return;
  }

  const hasYoY = years.length >= 2;
  const prevYear = hasYoY ? years[years.length - 2] : null;
  const lastYear = hasYoY ? years[years.length - 1] : null;

  const yearHeaders = years.map(y => `<th>${y}년</th>`).join('');
  const yoyHeader = hasYoY ? `<th>전년 대비 (${prevYear}→${lastYear})</th>` : '';

  const yearSums = {};
  years.forEach(y => { yearSums[y] = 0; });
  let grandTotal = 0;

  const bodyRows = cats.map(cat => {
    let rowSum = 0;
    const yearCells = years.map(y => {
      const val = yearlyTotalsByCat[y][cat] || 0;
      yearSums[y] += val;
      rowSum += val;
      return `<td>${val.toLocaleString('ko-KR')} 원</td>`;
    }).join('');
    grandTotal += rowSum;

    const yoyCell = hasYoY
      ? `<td>${formatYoYDiffCell(yearlyTotalsByCat[prevYear][cat] || 0, yearlyTotalsByCat[lastYear][cat] || 0)}</td>`
      : '';

    return `
      <tr>
        <td>${getCategoryEmoji(cat)} ${cat}</td>
        ${yearCells}
        ${yoyCell}
        <td><b>${rowSum.toLocaleString('ko-KR')} 원</b></td>
      </tr>
    `;
  }).join('');

  const footerYearCells = years.map(y => `<td>${yearSums[y].toLocaleString('ko-KR')} 원</td>`).join('');
  const footerYoYCell = hasYoY
    ? `<td>${formatYoYDiffCell(yearSums[prevYear], yearSums[lastYear])}</td>`
    : '';

  const monthlyHtml = buildMonthlyBreakdownHtml(years, cats, monthlyTotalsByYear, monthlyByYearCat);

  wrap.innerHTML = `
    <div class="yearly-compare-table-wrap">
      <table class="yearly-compare-table">
        <thead>
          <tr>
            <th>카테고리</th>
            ${yearHeaders}
            ${yoyHeader}
            <th>누적 합계</th>
          </tr>
        </thead>
        <tbody>
          ${bodyRows}
        </tbody>
        <tfoot>
          <tr>
            <td>선택 항목 합계</td>
            ${footerYearCells}
            ${footerYoYCell}
            <td>${grandTotal.toLocaleString('ko-KR')} 원</td>
          </tr>
        </tfoot>
      </table>
    </div>
    ${monthlyHtml}
  `;
}

function updateAnnualComparisonChart() {
  if (!annualChartInstance) return;

  const year = state.currentYear;
  const monthlyIncome = Array(12).fill(0);
  const monthlyExpense = Array(12).fill(0);

  state.transactions.forEach(tx => {
    if (!tx.date) return;
    const [y, m] = tx.date.split('-').map(Number);
    if (y !== year || m < 1 || m > 12) return;
    const amt = Number(tx.amount) || 0;
    if (tx.type === 'income') {
      monthlyIncome[m - 1] += amt;
    } else {
      monthlyExpense[m - 1] += amt;
    }
  });

  const yearLabel = document.getElementById('annualChartYearLabel');
  if (yearLabel) yearLabel.textContent = String(year);

  const totalIncome = monthlyIncome.reduce((sum, v) => sum + v, 0);
  const totalExpense = monthlyExpense.reduce((sum, v) => sum + v, 0);
  const netBalance = totalIncome - totalExpense;

  const incomeEl = document.getElementById('annualTotalIncome');
  const expenseEl = document.getElementById('annualTotalExpense');
  const balanceEl = document.getElementById('annualNetBalance');
  if (incomeEl) incomeEl.textContent = `${totalIncome.toLocaleString('ko-KR')} 원`;
  if (expenseEl) expenseEl.textContent = `${totalExpense.toLocaleString('ko-KR')} 원`;
  if (balanceEl) balanceEl.textContent = `${netBalance.toLocaleString('ko-KR')} 원`;

  annualChartInstance.data.datasets[0].data = monthlyIncome;
  annualChartInstance.data.datasets[1].data = monthlyExpense;
  annualChartInstance.update();
}

function getCategoryEmoji(cat) {
  if (!cat) return '🏷️';
  const map = {
    '식비': '🛒', '생활비': '🏠', '관리비': '🏢', '가스비': '🔥', '유류비': '⛽', '하이패스': '🛣️',
    '상헌교통비': '🚌', '구독인터넷': '📡', '외식': '🍔', '여행자금': '✈️', '네일': '💅', '미용실': '💈',
    '교통비': '🚌', '운동': '🏋️', '의': '👗', '주': '🏠', '연금': '💵', '대출이자': '🏦',
    '소영': '👩', '상헌': '👨', '의료비': '💊', '예비자금': '💰', '소영용돈': '👛', '상헌용돈': '👛',
    '특수생활비': '🎁', '보험': '🛡️', '통신비': '📱', '동생': '👧', '고정비': '📌',
    '주택청약': '🏡', '청년': '🌱', '투자': '📈', '학식': '🍱', '적금': '🏦',
    '급여': '💵', '추가수입': '💵', '기타수입': '💰', '보너스': '🎉', '금융수입': '📈', '이월': '🔄',
    '선물': '🎁', '취미': '🎨', '문화': '🎬', '카페': '☕', '배달': '🛵', '쇼핑': '🛍️', '반려동물': '🐾'
  };
  if (map[cat]) return map[cat];

  // Dynamic keyword fallback
  if (cat.includes('교통') || cat.includes('버스') || cat.includes('지하철')) return '🚌';
  if (cat.includes('용돈')) return '👛';
  if (cat.includes('식') || cat.includes('밥') || cat.includes('외식') || cat.includes('푸드')) return '🍽️';
  if (cat.includes('카페') || cat.includes('커피')) return '☕';
  if (cat.includes('쇼핑') || cat.includes('의류') || cat.includes('옷')) return '🛍️';
  if (cat.includes('병원') || cat.includes('약') || cat.includes('의료')) return '💊';
  if (cat.includes('주거') || cat.includes('월세') || cat.includes('전세') || cat.includes('아파트')) return '🏠';
  if (cat.includes('차') || cat.includes('주유') || cat.includes('기름')) return '⛽';
  if (cat.includes('수입') || cat.includes('월급') || cat.includes('상여') || cat.includes('보너스')) return '💵';
  if (cat.includes('투자') || cat.includes('주식') || cat.includes('펀드') || cat.includes('코인')) return '📈';
  if (cat.includes('선물')) return '🎁';
  if (cat.includes('축의') || cat.includes('부의') || cat.includes('경조사')) return '💌';
  return '🏷️';
}

function exportBackupJSON() {
  const backupData = {
    transactions: state.transactions,
    payMethods: state.payMethods,
    categories: state.categories,
    incomeCategories: state.incomeCategories,
    budgets: state.budgets,
    budgetOrders: state.budgetOrders,
    fixedExpenses: state.fixedExpenses,
    familyEvents: state.familyEvents,
    memos: state.memos,
    payTargets: state.payTargets
  };
  const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `부부가계부_백업_${new Date().toISOString().split('T')[0]}.json`;
  a.click();
}

function importBackupJSON(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const data = JSON.parse(event.target.result);
      if (data.transactions) state.transactions = normalizeTransactionList(data.transactions);
      if (data.payMethods) state.payMethods = normalizeStringList(data.payMethods);
      if (data.categories) state.categories = normalizeCategoryList(data.categories);
      if (data.incomeCategories) state.incomeCategories = normalizeCategoryList(data.incomeCategories);
      if (data.budgets) state.budgets = normalizeBudgets(data.budgets);
      if (data.budgetOrders) state.budgetOrders = normalizeBudgetOrders(data.budgetOrders);
      if (data.fixedExpenses) state.fixedExpenses = toList(data.fixedExpenses);
      if (data.familyEvents) state.familyEvents = normalizeFamilyEventList(data.familyEvents);
      if (data.memos) state.memos = data.memos;
      if (data.payTargets) state.payTargets = normalizePayTargets(data.payTargets);

      fbApplyBackup(data);
      alert('데이터 복원이 완료되었습니다! (Firebase 공유방에도 반영됩니다)');
      renderApp();
    } catch (err) {
      alert('유효하지 않은 백업 파일입니다.');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
}

function exportToCSV() {
  const monthTxs = getCurrentMonthTransactions();

  if (monthTxs.length === 0) {
    alert(`${state.currentYear}년 ${state.currentMonth}월 내역이 없습니다.`);
    return;
  }

  // Sort by date ascending
  monthTxs.sort((a, b) => new Date(a.date) - new Date(b.date));

  let totalIncome = 0;
  let totalExpense = 0;
  monthTxs.forEach(t => {
    const amt = Number(t.amount) || 0;
    if (t.type === 'income') totalIncome += amt;
    else totalExpense += amt;
  });

  const balance = totalIncome - totalExpense;

  let csvContent = "\uFEFF"; // UTF-8 BOM for Excel Korean support

  // Title & Monthly Summary Header Block
  csvContent += `==============================================\n`;
  csvContent += `💰 부부 공동가계부 - ${state.currentYear}년 ${state.currentMonth}월 월간 리포트\n`;
  csvContent += `==============================================\n`;
  csvContent += `총 수입,"${totalIncome.toLocaleString()} 원"\n`;
  csvContent += `총 지출,"${totalExpense.toLocaleString()} 원"\n`;
  csvContent += `이번 달 잔액,"${balance.toLocaleString()} 원"\n`;
  csvContent += `==============================================\n\n`;

  // Main Data Table Header
  csvContent += "날짜,구분,카테고리,사용내역/메모,금액(원),결제수단\n";

  // Rows
  monthTxs.forEach(t => {
    const dateFormatted = t.date;
    const typeLabel = t.type === 'income' ? '수입' : '지출';
    const numAmt = Number(t.amount) || 0;
    const amountVal = t.type === 'income' ? numAmt : -numAmt;
    const amountStr = `"${amountVal.toLocaleString()}"`; // Quote to keep comma inside single cell
    const memoStr = `"${(t.memo || t.category).replace(/"/g, '""')}"`;
    const payStr = `"${(t.payMethod || '').replace(/"/g, '""')}"`;
    const catStr = `"${t.category}"`;

    csvContent += `${dateFormatted},${typeLabel},${catStr},${memoStr},${amountStr},${payStr}\n`;
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `부부가계부_${state.currentYear}년_${state.currentMonth}월_내역.csv`;
  a.click();
}

// Couple Room Controls
function openRoomModal() {
  document.getElementById('coupleRoomModal').classList.remove('hidden');
  document.getElementById('roomCodeInput').value = state.roomCode;
  const codeEl = document.getElementById('currentRoomCodeText');
  if (codeEl) codeEl.textContent = state.roomCode;
}

function saveRoomCode() {
  const newCode = sanitizeRoomCode(document.getElementById('roomCodeInput').value);
  if (!newCode) {
    alert('공유 코드를 영문/숫자로 입력해 주세요. (예: ourhouse2026)');
    return;
  }
  state.roomCode = newCode;
  try { localStorage.setItem(ROOM_CODE_STORAGE_KEY, newCode); } catch (err) {}

  // 주소의 ?room= 값도 함께 바꿔 새로고침·북마크에서도 같은 방으로 연결되게 한다.
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('room', newCode);
    window.history.replaceState(null, '', url.toString());
  } catch (err) {}

  document.getElementById('coupleRoomModal').classList.add('hidden');
  initFirebaseSync();
  alert(`부부 공유 코드가 "${newCode}"(으)로 변경 및 저장되었습니다!\n배우자에게는 [초대 링크 보내기]로 주소를 전달하세요.`);
}

function copyInviteLink() {
  const baseUrl = window.location.origin + window.location.pathname;
  const inviteUrl = `${baseUrl}?room=${encodeURIComponent(state.roomCode)}`;
  const showUrl = () => alert('카톡 초대 링크가 복사되었습니다! 상대방에게 전달하시면 같은 공유방으로 바로 연결됩니다:\n' + inviteUrl);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(inviteUrl).then(showUrl).catch(() => {
      window.prompt('아래 링크를 복사해서 전달해 주세요:', inviteUrl);
    });
  } else {
    window.prompt('아래 링크를 복사해서 전달해 주세요:', inviteUrl);
  }
}

// Modal Tag Management
let currentManageType = 'payMethods';

function openManageModal(type) {
  const modal = document.getElementById('manageTagsModal');
  const title = document.getElementById('manageModalTitle');
  const toggleContainer = document.getElementById('categoryManageTypeToggle');

  if (type === 'payMethods') {
    currentManageType = 'payMethods';
    title.textContent = '💳 결제수단 관리';
    if (toggleContainer) toggleContainer.classList.add('hidden');
  } else {
    // If managing categories, check current state type (expense or income)
    currentManageType = state.type === 'income' ? 'incomeCategories' : 'categories';
    title.textContent = '🏷️ 카테고리 관리';
    if (toggleContainer) toggleContainer.classList.remove('hidden');
    updateCategoryManageToggleUI();
  }

  modal.classList.remove('hidden');
  renderManageTagList();
}

function updateCategoryManageToggleUI() {
  const expBtn = document.getElementById('manageExpenseCatBtn');
  const incBtn = document.getElementById('manageIncomeCatBtn');
  if (expBtn && incBtn) {
    if (currentManageType === 'incomeCategories') {
      incBtn.classList.add('active');
      expBtn.classList.remove('active');
    } else {
      expBtn.classList.add('active');
      incBtn.classList.remove('active');
    }
  }
}

function renderManageTagList() {
  const list = document.getElementById('tagListItems');
  list.innerHTML = '';
  const items = state[currentManageType];

  if (!items) return;

  items.forEach((item, idx) => {
    const li = document.createElement('li');
    li.className = 'tag-manage-item';
    const icon = currentManageType === 'payMethods' ? getPayMethodIcon(item) : getCategoryEmoji(item);
    li.innerHTML = `
      <span style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:15px;">${icon}</span>
        <span style="font-weight:600;">${item}</span>
      </span>
      <div class="tag-actions" style="display:flex; gap:4px; align-items:center;">
        <button class="action-icon-btn" onclick="moveTagItem(${idx}, -1)" ${idx === 0 ? 'disabled style="opacity:0.3;"' : ''} title="위로 이동">▲</button>
        <button class="action-icon-btn" onclick="moveTagItem(${idx}, 1)" ${idx === items.length - 1 ? 'disabled style="opacity:0.3;"' : ''} title="아래로 이동">▼</button>
        <button class="action-icon-btn" onclick="removeTagItem(${idx})" title="삭제">🗑️</button>
      </div>
    `;
    list.appendChild(li);
  });
}

window.moveTagItem = function(idx, direction) {
  const items = state[currentManageType];
  const targetIdx = idx + direction;

  if (targetIdx < 0 || targetIdx >= items.length) return;

  // Swap position
  const temp = items[idx];
  items[idx] = items[targetIdx];
  items[targetIdx] = temp;

  fbSaveTagList(currentManageType, items);
  renderManageTagList();
  renderApp();
};

document.getElementById('addNewTagBtn').addEventListener('click', () => {
  const input = document.getElementById('newTagNameInput');
  const name = input.value.trim();
  if (name && !state[currentManageType].includes(name)) {
    state[currentManageType].push(name);
    fbSaveTagList(currentManageType, state[currentManageType]);
    input.value = '';
    renderManageTagList();
    renderApp();
  }
});

window.removeTagItem = function(idx) {
  state[currentManageType].splice(idx, 1);
  fbSaveTagList(currentManageType, state[currentManageType]);
  renderManageTagList();
  renderApp();
};

// ==========================================
// ⚡ Fixed Expense Management & 1-Click Auto Registration
// ==========================================
function openFixedExpenseModal() {
  const modal = document.getElementById('fixedExpenseModal');
  const monthLabel = document.getElementById('fixedModalMonthLabel');
  if (monthLabel) monthLabel.textContent = `${state.currentMonth}월`;

  populateFixedExpenseDropdowns();
  renderFixedItemsList();
  if (modal) modal.classList.remove('hidden');
}

function populateFixedExpenseDropdowns() {
  const paySel = document.getElementById('fixedPayMethodSelect');
  const catSel = document.getElementById('fixedCategorySelect');

  if (paySel) {
    paySel.innerHTML = '';
    state.payMethods.forEach(pm => {
      const opt = document.createElement('option');
      opt.value = pm;
      opt.textContent = pm;
      paySel.appendChild(opt);
    });
  }

  if (catSel) {
    catSel.innerHTML = '';
    state.categories.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = c;
      catSel.appendChild(opt);
    });
  }
}

function renderFixedItemsList() {
  const list = document.getElementById('fixedItemsList');
  const totalSumElem = document.getElementById('fixedTotalSumText');
  if (!list) return;

  list.innerHTML = '';
  if (!state.fixedExpenses) state.fixedExpenses = [];

  let totalSum = 0;

  if (state.fixedExpenses.length === 0) {
    list.innerHTML = '<li style="padding:14px; text-align:center; color:var(--text-muted); font-size:13px;">등록된 고정지출 항목이 없습니다. 위에 추가해보세요!</li>';
  } else {
    state.fixedExpenses.forEach((item, idx) => {
      totalSum += Number(item.amount) || 0;
      const li = document.createElement('li');
      li.className = 'tag-manage-item';
      li.style.cssText = 'display:flex; justify-content:space-between; align-items:center; padding:8px 12px; font-size:13px; border-bottom:1px solid var(--border-color);';
      li.innerHTML = `
        <div>
          <b>${item.title}</b>
          <span style="font-size:11px; color:var(--text-muted); margin-left:6px;">(${item.payMethod} / ${item.category})</span>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          <span style="font-weight:800; color:#ef4444;">-${Number(item.amount).toLocaleString()}원</span>
          <button class="action-icon-btn" onclick="removeFixedItem(${idx})" title="삭제">🗑️</button>
        </div>
      `;
      list.appendChild(li);
    });
  }

  if (totalSumElem) {
    totalSumElem.textContent = `총 고정지출: ${totalSum.toLocaleString()}원`;
  }
}

function handleAddFixedItem() {
  const title = document.getElementById('fixedTitleInput').value.trim();
  const amount = parseFormattedAmount(document.getElementById('fixedAmountInput').value);
  const payMethod = document.getElementById('fixedPayMethodSelect').value;
  const category = document.getElementById('fixedCategorySelect').value;

  if (!title || !amount || amount <= 0) {
    alert('항목명과 올바른 금액을 입력해 주세요.');
    return;
  }

  if (!state.fixedExpenses) state.fixedExpenses = [];
  const newFixedItem = { title, amount, payMethod, category: normalizeCategoryName(category) };
  state.fixedExpenses.push(newFixedItem);

  fbAddFixedExpense(newFixedItem);
  document.getElementById('fixedTitleInput').value = '';
  document.getElementById('fixedAmountInput').value = '';
  renderFixedItemsList();
}

window.removeFixedItem = function(idx) {
  if (state.fixedExpenses && state.fixedExpenses[idx]) {
    const removedItem = state.fixedExpenses[idx];
    state.fixedExpenses.splice(idx, 1);
    fbDeleteFixedExpense(removedItem);
    renderFixedItemsList();
  }
};

function applyFixedExpensesToCurrentMonth() {
  if (!state.fixedExpenses || state.fixedExpenses.length === 0) {
    alert('등록된 고정지출 항목이 없습니다. 먼저 항목을 추가해 주세요.');
    return;
  }

  const monthPrefix = `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}`;
  const firstDayStr = `${monthPrefix}-01`;

  // 현재 연·월에 이미 같은 (항목명/메모 + 금액) 지출이 있으면 중복으로 보고 건너뛴다.
  const monthExpenses = state.transactions.filter(t => t.type === 'expense' && typeof t.date === 'string' && t.date.slice(0, 7) === monthPrefix);
  const seenKeys = new Set(monthExpenses.map(t => `${String(t.memo || '').trim()}__${Number(t.amount) || 0}`));

  let addedCount = 0;
  let skippedCount = 0;

  state.fixedExpenses.forEach((item, i) => {
    const title = String(item.title || '').trim();
    const amount = Number(item.amount) || 0;
    const dupKey = `${title}__${amount}`;
    if (seenKeys.has(dupKey)) {
      skippedCount++;
      return;
    }
    seenKeys.add(dupKey);

    const newTx = {
      id: `tx-fixed-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
      type: 'expense',
      date: firstDayStr,
      amount,
      payMethod: item.payMethod,
      category: normalizeCategoryName(item.category),
      memo: title,
      author: '공동'
    };
    state.transactions.push(newTx);
    fbUpsertTransaction(newTx);
    addedCount++;
  });

  renderApp();

  document.getElementById('fixedExpenseModal').classList.add('hidden');
  alert(`⚡ ${state.currentYear}년 ${state.currentMonth}월 고정지출 처리 완료!\n추가 ${addedCount}건 / 중복 건너뜀 ${skippedCount}건`);
}

// ==========================================
// 💌 Family Events Ledger (축의금 / 부의금 누적 관리 장부)
// ==========================================
function renderEventsTab() {
  const tbody = document.getElementById('eventRecordsTbody');
  if (!tbody) return;

  if (!state.familyEvents) state.familyEvents = [];

  const filterType = document.getElementById('eventFilterType') ? document.getElementById('eventFilterType').value : 'ALL';
  const searchQuery = document.getElementById('eventSearchInput') ? document.getElementById('eventSearchInput').value.trim().toLowerCase() : '';

  // 1. Calculate Summary Totals
  let totalRecWed = 0;
  let totalSentWed = 0;
  let totalSentCon = 0;
  let totalRecCon = 0;

  state.familyEvents.forEach(ev => {
    const amt = Number(ev.amount) || 0;
    if (ev.type === 'received_wedding') totalRecWed += amt;
    if (ev.type === 'sent_wedding') totalSentWed += amt;
    if (ev.type === 'sent_condolence') totalSentCon += amt;
    if (ev.type === 'received_condolence') totalRecCon += amt;
  });

  const netBalance = (totalRecWed + totalRecCon) - (totalSentWed + totalSentCon);

  const recWedElem = document.getElementById('eventTotalReceivedWedding');
  const sentWedElem = document.getElementById('eventTotalSentWedding');
  const sentConElem = document.getElementById('eventTotalSentCondolence');
  const netBalElem = document.getElementById('eventNetBalance');

  if (recWedElem) recWedElem.textContent = `+${totalRecWed.toLocaleString()} 원`;
  if (sentWedElem) sentWedElem.textContent = `-${totalSentWed.toLocaleString()} 원`;
  if (sentConElem) sentConElem.textContent = `-${totalSentCon.toLocaleString()} 원`;
  if (netBalElem) {
    netBalElem.textContent = `${netBalance >= 0 ? '+' : ''}${netBalance.toLocaleString()} 원`;
    netBalElem.style.color = netBalance >= 0 ? '#d97706' : '#ef4444';
  }

  // 2. Filter records
  let filtered = state.familyEvents.filter(ev => {
    if (filterType !== 'ALL' && ev.type !== filterType) return false;
    if (searchQuery) {
      const matchName = ev.name && ev.name.toLowerCase().includes(searchQuery);
      const matchRel = ev.relation && ev.relation.toLowerCase().includes(searchQuery);
      const matchAmt = ev.amount.toString().includes(searchQuery);
      if (!matchName && !matchRel && !matchAmt) return false;
    }
    return true;
  });

  // Sort date descending
  filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

  // 3. Render Table Rows
  tbody.innerHTML = '';

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="padding: 30px; text-align: center; color: var(--text-muted);">기록된 경조사 내역이 없습니다. 위에 입력해 보세요!</td></tr>`;
    return;
  }

  const typeBadges = {
    'sent_wedding': '<span class="badge" style="background:#eff6ff; color:#2563eb; font-weight:700;">💌 보낸 축의금</span>',
    'received_wedding': '<span class="badge" style="background:#ecfdf5; color:#059669; font-weight:700;">🎁 받은 축의금</span>',
    'sent_condolence': '<span class="badge" style="background:#fef2f2; color:#dc2626; font-weight:700;">🙏 보낸 부의금</span>',
    'received_condolence': '<span class="badge" style="background:#f3f4f6; color:#4b5563; font-weight:700;">🤍 받은 부의금</span>',
    'other': '<span class="badge" style="background:#fffbeb; color:#d97706; font-weight:700;">🎉 기타 경조사</span>'
  };

  filtered.forEach(ev => {
    const isOut = ev.type === 'sent_wedding' || ev.type === 'sent_condolence';
    const tr = document.createElement('tr');
    tr.style.cssText = 'border-bottom: 1px solid var(--border-color);';
    tr.innerHTML = `
      <td style="padding: 10px 12px; color: var(--text-secondary);">${ev.date}</td>
      <td style="padding: 10px 12px;">${typeBadges[ev.type] || ev.type}</td>
      <td style="padding: 10px 12px; font-weight: 700;">${ev.name}</td>
      <td style="padding: 10px 12px; color: var(--text-secondary);">${ev.relation || '-'}</td>
      <td style="padding: 10px 12px; text-align: right; font-weight: 800; color: ${isOut ? '#ef4444' : '#10b981'};">
        ${isOut ? '-' : '+'}${Number(ev.amount).toLocaleString()} 원
      </td>
      <td style="padding: 10px 12px; text-align: center;">
        <button class="action-icon-btn" onclick="editEventRecord('${ev.id}')" title="수정" style="margin-right: 4px;">✏️</button>
        <button class="action-icon-btn" onclick="deleteEventRecord('${ev.id}')" title="삭제">🗑️</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function handleAddEventRecord() {
  const date = document.getElementById('eventDate').value;
  const type = document.getElementById('eventType').value;
  const name = document.getElementById('eventName').value.trim();
  const relation = document.getElementById('eventRelation').value.trim();
  const amount = parseFormattedAmount(document.getElementById('eventAmount').value);

  if (!date || !name || !amount || amount <= 0) {
    alert('날짜, 이름, 올바른 금액을 입력해 주세요.');
    return;
  }

  if (!state.familyEvents) state.familyEvents = [];

  const newEvent = {
    id: 'ev-' + Date.now(),
    date,
    type,
    name,
    relation,
    amount
  };

  state.familyEvents.push(newEvent);
  fbUpsertFamilyEvent(newEvent);

  document.getElementById('eventName').value = '';
  document.getElementById('eventRelation').value = '';
  document.getElementById('eventAmount').value = '';

  renderEventsTab();
  alert(`💌 '${name}' 님 경조사 내역이 장부에 성공적으로 등록되었습니다!`);
}

window.editEventRecord = function(id) {
  const ev = (state.familyEvents || []).find(e => String(e.id) === String(id));
  if (!ev) return;

  document.getElementById('editEventId').value = ev.id;
  document.getElementById('editEventDate').value = ev.date;
  document.getElementById('editEventType').value = ev.type;
  document.getElementById('editEventName').value = ev.name;
  document.getElementById('editEventRelation').value = ev.relation || '';
  document.getElementById('editEventAmount').value = formatAmountInputValue(ev.amount);

  document.getElementById('editEventModal').classList.remove('hidden');
};

function handleSaveEditEvent() {
  const id = document.getElementById('editEventId').value;
  const date = document.getElementById('editEventDate').value;
  const type = document.getElementById('editEventType').value;
  const name = document.getElementById('editEventName').value.trim();
  const relation = document.getElementById('editEventRelation').value.trim();
  const amount = parseFormattedAmount(document.getElementById('editEventAmount').value);

  if (!id || !date || !name || !amount || amount <= 0) {
    alert('올바른 수정 항목을 입력해 주세요.');
    return;
  }

  const idx = (state.familyEvents || []).findIndex(e => String(e.id) === String(id));
  if (idx !== -1) {
    const updatedEvent = {
      ...state.familyEvents[idx],
      date,
      type,
      name,
      relation,
      amount
    };
    state.familyEvents[idx] = updatedEvent;

    fbUpsertFamilyEvent(updatedEvent);
    renderEventsTab();
    document.getElementById('editEventModal').classList.add('hidden');
    alert(`✏️ '${name}' 님의 경조사 내역이 수정되었습니다.`);
  }
}

window.deleteEventRecord = function(id) {
  if (confirm('이 경조사 기록을 정말 삭제하시겠습니까?')) {
    state.familyEvents = state.familyEvents.filter(ev => String(ev.id) !== String(id));
    fbDeleteFamilyEvent(id);
    renderEventsTab();
  }
};

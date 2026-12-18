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
  searchQuery: '',
  roomCode: 'myhouse-main-room', // Fixed shared room code so PC and mobile auto-connect!

  incomeCategories: ['급여', '추가수입', '기타수입', '보너스', '금융수입', '이월'],

  payMethods: [
    '현대카드', '신한카드', '오동백', '동백', '국민카드',
    '네이버포인트', '신한포인트', '현금', '통장입금', '오국민(쿠팡)'
  ],
  categories: [
    '식비', '생활비', '관리비', '가스비', '유류비', '하이패스', '상헌교통비',
    '구독인터넷', '외식', '여행지금', '네일', '미용실',
    '교통비', '운동', '의', '주', '연금', '대출이자',
    '소영', '의료비', '예비자금', '상연용돈', '소영용돈', '상헌용돈',
    '특수생활비', '보험', '통신비', '동생', '고정비',
    '주택청약', '청년', '투자', '학식', '적금'
  ],
  fixedExpenses: [
    { title: '삼성화재 보험료', amount: 27695, payMethod: '현대카드', category: '보험' },
    { title: '아파트 관리비', amount: 240000, payMethod: '통장입금', category: '관리비' },
    { title: '인터넷/통신비', amount: 45000, payMethod: '신한카드', category: '통신비' }
  ],
  familyEvents: [
    { id: 'ev-w01', date: '2025-11-30', type: 'received_wedding', name: '최성완', relation: '상헌친구', amount: 200000 },
    { id: 'ev-w02', date: '2025-11-30', type: 'received_wedding', name: '임성환', relation: '상헌친구', amount: 200000 },
    { id: 'ev-w03', date: '2025-11-30', type: 'received_wedding', name: '표창우', relation: '상헌친구', amount: 300000 },
    { id: 'ev-w04', date: '2025-11-30', type: 'received_wedding', name: '박대호', relation: '나행병원', amount: 100000 },
    { id: 'ev-w05', date: '2025-11-30', type: 'received_wedding', name: '류미경', relation: '나행병원', amount: 50000 },
    { id: 'ev-w06', date: '2025-11-30', type: 'received_wedding', name: '정정현', relation: '상헌친구', amount: 150000 },
    { id: 'ev-w07', date: '2025-11-30', type: 'received_wedding', name: '김진아', relation: '상헌친구', amount: 150000 },
    { id: 'ev-w08', date: '2025-11-30', type: 'received_wedding', name: '김동하', relation: '나행병원', amount: 50000 },
    { id: 'ev-w09', date: '2025-11-30', type: 'received_wedding', name: '김대용', relation: '나행병원', amount: 100000 },
    { id: 'ev-w10', date: '2025-11-30', type: 'received_wedding', name: '박혜진', relation: '나행병원', amount: 100000 },
    { id: 'ev-w11', date: '2025-11-30', type: 'received_wedding', name: '최진아', relation: '상헌친구', amount: 200000 },
    { id: 'ev-w12', date: '2025-11-30', type: 'received_wedding', name: '이수현', relation: '나행병원', amount: 150000 },
    { id: 'ev-w13', date: '2025-11-30', type: 'received_wedding', name: '박효선', relation: '나행병원', amount: 100000 },
    { id: 'ev-w14', date: '2025-11-30', type: 'received_wedding', name: '김완호', relation: '나행병원', amount: 50000 },
    { id: 'ev-w15', date: '2025-11-30', type: 'received_wedding', name: '정미화', relation: '나행병원', amount: 50000 },
    { id: 'ev-w16', date: '2025-11-30', type: 'received_wedding', name: '이연향', relation: '나행병원', amount: 50000 },
    { id: 'ev-w17', date: '2025-11-30', type: 'received_wedding', name: '이유정', relation: '나행병원', amount: 50000 },
    { id: 'ev-w18', date: '2025-11-30', type: 'received_wedding', name: '정경란', relation: '나행병원', amount: 100000 },
    { id: 'ev-w19', date: '2025-11-30', type: 'received_wedding', name: '백명길', relation: '나행병원', amount: 100000 },
    { id: 'ev-w20', date: '2025-11-30', type: 'received_wedding', name: '김영웅', relation: '상헌친구', amount: 100000 },
    { id: 'ev-w21', date: '2025-11-30', type: 'received_wedding', name: '염철용', relation: '상헌친구', amount: 100000 },
    { id: 'ev-w22', date: '2025-11-30', type: 'received_wedding', name: '김보민', relation: '상헌친구', amount: 200000 },
    { id: 'ev-w23', date: '2025-11-30', type: 'received_wedding', name: '김수호', relation: '상헌친구', amount: 200000 },
    { id: 'ev-w24', date: '2025-11-30', type: 'received_wedding', name: '심준영부부', relation: '상헌친구', amount: 250000 },
    { id: 'ev-w25', date: '2025-11-30', type: 'received_wedding', name: '박구봉', relation: '나행병원', amount: 50000 },
    { id: 'ev-w26', date: '2025-11-30', type: 'received_wedding', name: '이하늘', relation: '나행병원', amount: 150000 },
    { id: 'ev-w27', date: '2025-11-30', type: 'received_wedding', name: '하정헌', relation: '나행병원', amount: 150000 },
    { id: 'ev-w28', date: '2025-11-30', type: 'received_wedding', name: '김린아', relation: '상헌친구', amount: 200000 },
    { id: 'ev-w29', date: '2025-11-30', type: 'received_wedding', name: '김대욱', relation: '나행병원', amount: 50000 },
    { id: 'ev-w30', date: '2025-11-30', type: 'received_wedding', name: '승덕영', relation: '나행병원', amount: 50000 },
    { id: 'ev-w31', date: '2025-11-30', type: 'received_wedding', name: '김현태', relation: '나행병원', amount: 50000 },
    { id: 'ev-w32', date: '2025-11-30', type: 'received_wedding', name: '김성민', relation: '나행병원', amount: 50000 },
    { id: 'ev-w33', date: '2025-11-30', type: 'received_wedding', name: '김태연', relation: '나행병원', amount: 50000 },
    { id: 'ev-w34', date: '2025-11-30', type: 'received_wedding', name: '권정은', relation: '나행병원', amount: 50000 },
    { id: 'ev-w35', date: '2025-11-30', type: 'received_wedding', name: '최지윤', relation: '나행병원', amount: 50000 },
    { id: 'ev-w36', date: '2025-11-30', type: 'received_wedding', name: '전수은', relation: '나행병원', amount: 50000 },
    { id: 'ev-w37', date: '2025-11-30', type: 'received_wedding', name: '이순남', relation: '나행병원', amount: 50000 },
    { id: 'ev-w38', date: '2025-11-30', type: 'received_wedding', name: '고영훈', relation: '상헌친구', amount: 200000 },
    { id: 'ev-w39', date: '2025-11-30', type: 'received_wedding', name: '오희진', relation: '나행병원', amount: 100000 },
    { id: 'ev-w40', date: '2025-11-30', type: 'received_wedding', name: '김태완', relation: '나행병원', amount: 100000 },
    { id: 'ev-w41', date: '2025-11-30', type: 'received_wedding', name: '온준혁', relation: '상헌친구', amount: 200000 },
    { id: 'ev-w42', date: '2025-11-30', type: 'received_wedding', name: '변여은', relation: '나행병원', amount: 100000 },
    { id: 'ev-w43', date: '2025-11-30', type: 'received_wedding', name: '정지영', relation: '나행병원', amount: 100000 },
    { id: 'ev-w44', date: '2025-11-30', type: 'received_wedding', name: '구하랑', relation: '상헌친구', amount: 100000 },
    { id: 'ev-w45', date: '2025-11-30', type: 'received_wedding', name: '김다연', relation: '상헌친구', amount: 100000 },
    { id: 'ev-w46', date: '2025-11-30', type: 'received_wedding', name: '이태한', relation: '나행병원', amount: 100000 },
    { id: 'ev-w47', date: '2025-11-30', type: 'received_wedding', name: '백선미', relation: '나행병원', amount: 300000 },
    { id: 'ev-w48', date: '2025-11-30', type: 'received_wedding', name: '김희곤', relation: '상헌친구', amount: 100000 },
    { id: 'ev-w49', date: '2025-11-30', type: 'received_wedding', name: '성일상', relation: '나행병원', amount: 100000 },
    { id: 'ev-w50', date: '2025-11-30', type: 'received_wedding', name: '김태일', relation: '나행병원', amount: 100000 },
    { id: 'ev-w51', date: '2025-11-30', type: 'received_wedding', name: '이현지', relation: '나행병원', amount: 100000 }
  ],
  
  budgets: {
    '2026-08': {
      '식비': 300000,
      '생활비': 200000,
      '관리비': 240000,
      '가스비': 10000,
      '유류비': 70000,
      '하이패스': 47400,
      '상헌교통비': 20000
    }
  },
  budgetOrders: {
    '2026-08': ['식비', '생활비', '관리비', '가스비', '유류비', '하이패스', '상헌교통비']
  },
  memos: {},

  transactions: []
};

// Initial Master Data (4월, 5월, 6월, 7월 전체 내역 완벽 구비)
const INITIAL_SAMPLE_DATA = [
  // ================= 4월 데이터 =================
  { id: 'm4-1', type: 'income', date: '2026-04-05', amount: 2470000, payMethod: '현금', category: '급여', memo: '4월 급여' },
  { id: 'm4-2', type: 'income', date: '2026-04-05', amount: 1500000, payMethod: '현금', category: '추가수입', memo: '연차비' },
  { id: 'm4-3', type: 'income', date: '2026-04-17', amount: 2295190, payMethod: '현금', category: '급여', memo: '4월 급여' },
  { id: 'm4-4', type: 'income', date: '2026-04-17', amount: 160000, payMethod: '현금', category: '급여', memo: '4월 급여' },

  { id: 'm4-5', type: 'expense', date: '2026-04-01', amount: 8900, payMethod: '동백', category: '학식', memo: '옹헤야' },
  { id: 'm4-6', type: 'expense', date: '2026-04-02', amount: 6600, payMethod: '동백', category: '학식', memo: '엘브리또' },
  { id: 'm4-7', type: 'expense', date: '2026-04-06', amount: 16500, payMethod: '동백', category: '학식', memo: '학식' },
  { id: 'm4-8', type: 'expense', date: '2026-04-10', amount: 400000, payMethod: '동백', category: '미용실', memo: '미용실' },
  { id: 'm4-9', type: 'expense', date: '2026-04-17', amount: 2300, payMethod: '동백', category: '학식', memo: 'gs' },
  { id: 'm4-10', type: 'expense', date: '2026-04-21', amount: 12000, payMethod: '동백', category: '네일', memo: '네일' },
  { id: 'm4-11', type: 'expense', date: '2026-04-24', amount: 15000, payMethod: '동백', category: '네일', memo: '네일' },
  { id: 'm4-12', type: 'expense', date: '2026-04-27', amount: 16500, payMethod: '동백', category: '학식', memo: '학식' },
  { id: 'm4-13', type: 'expense', date: '2026-04-29', amount: 3900, payMethod: '동백', category: '학식', memo: '김밥' },
  { id: 'm4-14', type: 'expense', date: '2026-04-29', amount: 1700, payMethod: '동백', category: '학식', memo: 'gs' },
  { id: 'm4-15', type: 'expense', date: '2026-04-18', amount: 30000, payMethod: '현금', category: '예비자금', memo: '미역' },
  { id: 'm4-16', type: 'expense', date: '2026-04-24', amount: 4000, payMethod: '현금', category: '상헌용돈', memo: '텐퍼' },
  { id: 'm4-17', type: 'expense', date: '2026-04-25', amount: 11200, payMethod: '현금', category: '생활비', memo: '신원약국' },

  { id: 'm4-18', type: 'expense', date: '2026-04-01', amount: 19000, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'm4-19', type: 'expense', date: '2026-04-02', amount: 23560, payMethod: '신한카드', category: '예비자금', memo: '쿠팡샴푸' },
  { id: 'm4-20', type: 'expense', date: '2026-04-03', amount: 109540, payMethod: '신한카드', category: '식비', memo: '이마트' },
  { id: 'm4-21', type: 'expense', date: '2026-04-03', amount: 1000, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'm4-22', type: 'expense', date: '2026-04-05', amount: 84000, payMethod: '신한카드', category: '여행자금', memo: '유진횟집(남해)' },
  { id: 'm4-23', type: 'expense', date: '2026-04-05', amount: 1000, payMethod: '신한카드', category: '소영용돈', memo: '엽서' },
  { id: 'm4-24', type: 'expense', date: '2026-04-05', amount: 1000, payMethod: '신한카드', category: '여행자금', memo: '아이스크림' },
  { id: 'm4-25', type: 'expense', date: '2026-04-05', amount: 13000, payMethod: '신한카드', category: '여행자금', memo: '카페노량' },
  { id: 'm4-26', type: 'expense', date: '2026-04-05', amount: 14820, payMethod: '신한카드', category: '식비', memo: '이마트' },
  { id: 'm4-27', type: 'expense', date: '2026-04-07', amount: 3280, payMethod: '신한카드', category: '식비', memo: '홈플러스' },
  { id: 'm4-28', type: 'expense', date: '2026-04-09', amount: 5000, payMethod: '신한카드', category: '학식', memo: '지지고' },
  { id: 'm4-29', type: 'expense', date: '2026-04-11', amount: 5000, payMethod: '신한카드', category: '식비', memo: '닭꼬치' },
  { id: 'm4-30', type: 'expense', date: '2026-04-12', amount: 19900, payMethod: '신한카드', category: '여행자금', memo: '쿠팡경주월드' },
  { id: 'm4-31', type: 'expense', date: '2026-04-13', amount: 2000, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'm4-32', type: 'expense', date: '2026-04-15', amount: 50000, payMethod: '신한카드', category: '운동', memo: '운동' },
  { id: 'm4-33', type: 'expense', date: '2026-04-18', amount: 76083, payMethod: '신한카드', category: '유류비', memo: '유류비' },
  { id: 'm4-34', type: 'expense', date: '2026-04-19', amount: 30000, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'm4-35', type: 'expense', date: '2026-04-19', amount: 4900, payMethod: '신한카드', category: '식비', memo: '베스킨' },
  { id: 'm4-36', type: 'expense', date: '2026-04-24', amount: 5000, payMethod: '신한카드', category: '학식', memo: '지지고' },
  { id: 'm4-37', type: 'expense', date: '2026-04-24', amount: 200540, payMethod: '신한카드', category: '관리비', memo: '관리비' },
  { id: 'm4-38', type: 'expense', date: '2026-04-25', amount: 9000, payMethod: '신한카드', category: '여행자금', memo: '경주월드' },
  { id: 'm4-39', type: 'expense', date: '2026-04-25', amount: 5000, payMethod: '신한카드', category: '여행자금', memo: '경주월드' },
  { id: 'm4-40', type: 'expense', date: '2026-04-25', amount: 4490, payMethod: '신한카드', category: '식비', memo: '홈플러스' },
  { id: 'm4-41', type: 'expense', date: '2026-04-30', amount: 21000, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'm4-42', type: 'expense', date: '2026-04-30', amount: 9800, payMethod: '신한카드', category: '식비', memo: '베스킨' },

  { id: 'm4-43', type: 'expense', date: '2026-04-01', amount: 4700, payMethod: '오국민(쿠팡)', category: '생활비', memo: '오랄비 왁스 치실' },
  { id: 'm4-44', type: 'expense', date: '2026-04-01', amount: 6010, payMethod: '오국민(쿠팡)', category: '식비', memo: '치킨스톡' },
  { id: 'm4-45', type: 'expense', date: '2026-04-01', amount: 4990, payMethod: '오국민(쿠팡)', category: '식비', memo: '츄러스' },
  { id: 'm4-46', type: 'expense', date: '2026-04-01', amount: 9060, payMethod: '오국민(쿠팡)', category: '생활비', memo: '치약' },
  { id: 'm4-47', type: 'expense', date: '2026-04-02', amount: 51100, payMethod: '오국민(쿠팡)', category: '예비자금', memo: '케라스타즈헤어팩' },
  { id: 'm4-48', type: 'expense', date: '2026-04-03', amount: 15800, payMethod: '오국민(쿠팡)', category: '생활비', memo: 'usb' },
  { id: 'm4-49', type: 'expense', date: '2026-04-04', amount: 6840, payMethod: '오국민(쿠팡)', category: '식비', memo: '토마 치즈' },
  { id: 'm4-50', type: 'expense', date: '2026-04-04', amount: 2520, payMethod: '오국민(쿠팡)', category: '식비', memo: '갈색설탕' },
  { id: 'm4-51', type: 'expense', date: '2026-04-04', amount: 5980, payMethod: '오국민(쿠팡)', category: '식비', memo: '감자' },
  { id: 'm4-52', type: 'expense', date: '2026-04-08', amount: 20350, payMethod: '오국민(쿠팡)', category: '식비', memo: '제주용암수' },
  { id: 'm4-53', type: 'expense', date: '2026-04-10', amount: 28800, payMethod: '오국민(쿠팡)', category: '예비자금', memo: '마와 36f' },
  { id: 'm4-54', type: 'expense', date: '2026-04-10', amount: 28000, payMethod: '오국민(쿠팡)', category: '예비자금', memo: '마와 36p' },
  { id: 'm4-55', type: 'expense', date: '2026-04-10', amount: 32080, payMethod: '오국민(쿠팡)', category: '예비자금', memo: '닥터워터 샤워기' },
  { id: 'm4-56', type: 'expense', date: '2026-04-12', amount: 19900, payMethod: '오국민(쿠팡)', category: '여행자금', memo: '쿠팡경주월드' },
  { id: 'm4-57', type: 'expense', date: '2026-04-13', amount: 8900, payMethod: '오국민(쿠팡)', category: '생활비', memo: '화장실매트' },
  { id: 'm4-58', type: 'expense', date: '2026-04-13', amount: 49750, payMethod: '오국민(쿠팡)', category: '예비자금', memo: '마카리조 허니 새럼' },
  { id: 'm4-59', type: 'expense', date: '2026-04-18', amount: 20350, payMethod: '오국민(쿠팡)', category: '식비', memo: '제주용암수' },
  { id: 'm4-60', type: 'expense', date: '2026-04-21', amount: 12320, payMethod: '오국민(쿠팡)', category: '식비', memo: '제주용암수' },
  { id: 'm4-61', type: 'expense', date: '2026-04-22', amount: 16730, payMethod: '오국민(쿠팡)', category: '식비', memo: '진료토닉' },
  { id: 'm4-62', type: 'expense', date: '2026-04-24', amount: 6910, payMethod: '오국민(쿠팡)', category: '식비', memo: '메이플시럽' },
  { id: 'm4-63', type: 'expense', date: '2026-04-24', amount: 1850, payMethod: '오국민(쿠팡)', category: '식비', memo: '라면사리' },
  { id: 'm4-64', type: 'expense', date: '2026-04-24', amount: 2070, payMethod: '오국민(쿠팡)', category: '식비', memo: '튀김가루' },
  { id: 'm4-65', type: 'expense', date: '2026-04-24', amount: 3790, payMethod: '오국민(쿠팡)', category: '식비', memo: '빠삐코' },
  { id: 'm4-66', type: 'expense', date: '2026-04-24', amount: 990, payMethod: '오국민(쿠팡)', category: '식비', memo: '팽이버섯' },
  { id: 'm4-67', type: 'expense', date: '2026-04-24', amount: 13530, payMethod: '오국민(쿠팡)', category: '식비', memo: '제로사이다' },

  { id: 'm4-68', type: 'expense', date: '2026-04-27', amount: 1290, payMethod: '현대카드', category: '식비', memo: 'gs (삼성)' },
  { id: 'm4-69', type: 'expense', date: '2026-04-22', amount: 3000, payMethod: '현대카드', category: '생활비', memo: '다이소' },
  { id: 'm4-70', type: 'expense', date: '2026-04-30', amount: 35100, payMethod: '현대카드', category: '하이패스', memo: '하이패스' },
  { id: 'm4-71', type: 'expense', date: '2026-04-12', amount: 29700, payMethod: '현대카드', category: '구독인터넷', memo: '구독인터넷' },

  // ================= 5월 데이터 =================
  { id: 'm5-1', type: 'income', date: '2026-05-04', amount: 2749300, payMethod: '현금', category: '급여', memo: '5월 급여' },
  { id: 'm5-2', type: 'income', date: '2026-05-04', amount: 300000, payMethod: '현금', category: '추가수입', memo: '상여금' },
  { id: 'm5-3', type: 'income', date: '2026-05-08', amount: 890000, payMethod: '현금', category: '추가수입', memo: '학생지도비' },
  { id: 'm5-4', type: 'income', date: '2026-05-15', amount: 2352790, payMethod: '현금', category: '급여', memo: '5월 급여' },
  { id: 'm5-5', type: 'income', date: '2026-05-15', amount: 160000, payMethod: '현금', category: '급여', memo: '5월 급여' },
  { id: 'm5-6', type: 'income', date: '2026-05-22', amount: 103770, payMethod: '현금', category: '추가수입', memo: '맞춤형복지비' },

  { id: 'm5-7', type: 'expense', date: '2026-05-04', amount: 7700, payMethod: '동백', category: '학식', memo: '맘스터치' },
  { id: 'm5-8', type: 'expense', date: '2026-05-06', amount: 3900, payMethod: '동백', category: '학식', memo: '김밥' },
  { id: 'm5-9', type: 'expense', date: '2026-05-09', amount: 12500, payMethod: '동백', category: '식비', memo: '빨간떡볶이' },
  { id: 'm5-10', type: 'expense', date: '2026-05-09', amount: 1400, payMethod: '동백', category: '식비', memo: '짱떡볶기' },
  { id: 'm5-11', type: 'expense', date: '2026-05-10', amount: 26900, payMethod: '동백', category: '식비', memo: '땡겨요치킨' },
  { id: 'm5-12', type: 'expense', date: '2026-05-11', amount: 8900, payMethod: '동백', category: '학식', memo: '옹헤야' },
  { id: 'm5-13', type: 'expense', date: '2026-05-18', amount: 12000, payMethod: '동백', category: '네일', memo: '네일' },
  { id: 'm5-14', type: 'expense', date: '2026-05-26', amount: 5500, payMethod: '동백', category: '학식', memo: '학식' },
  { id: 'm5-15', type: 'expense', date: '2026-05-26', amount: 15000, payMethod: '동백', category: '네일', memo: '네일' },
  { id: 'm5-16', type: 'expense', date: '2026-05-28', amount: 6500, payMethod: '동백', category: '학식', memo: '한솥' },

  { id: 'm5-17', type: 'expense', date: '2026-05-10', amount: 7600, payMethod: '오동백', category: '식비', memo: '김밥' },
  { id: 'm5-18', type: 'expense', date: '2026-05-10', amount: 3050, payMethod: '오동백', category: '식비', memo: '컵라면' },
  { id: 'm5-19', type: 'expense', date: '2026-05-10', amount: 4200, payMethod: '오동백', category: '식비', memo: '와플' },
  { id: 'm5-20', type: 'expense', date: '2026-05-17', amount: 18500, payMethod: '오동백', category: '식비', memo: '올드머그' },
  { id: 'm5-21', type: 'expense', date: '2026-05-18', amount: 6300, payMethod: '오동백', category: '상헌용돈', memo: '텐퍼' },
  { id: 'm5-22', type: 'expense', date: '2026-05-26', amount: 5500, payMethod: '오동백', category: '학식', memo: '학식' },
  { id: 'm5-23', type: 'expense', date: '2026-05-26', amount: 65500, payMethod: '오동백', category: '운동', memo: '운동' },
  { id: 'm5-24', type: 'expense', date: '2026-05-28', amount: 46500, payMethod: '오동백', category: '상헌용돈', memo: '모임' },

  { id: 'm5-25', type: 'expense', date: '2026-04-30', amount: 220100, payMethod: '오국민(쿠팡)', category: '생활비', memo: '에어팟' },
  { id: 'm5-26', type: 'expense', date: '2026-05-02', amount: 7930, payMethod: '오국민(쿠팡)', category: '생활비', memo: '에어팟케이스' },
  { id: 'm5-27', type: 'expense', date: '2026-05-10', amount: 14520, payMethod: '오국민(쿠팡)', category: '생활비', memo: '배게커버' },
  { id: 'm5-28', type: 'expense', date: '2026-05-10', amount: 3500, payMethod: '오국민(쿠팡)', category: '생활비', memo: '쌀씻기스틱' },
  { id: 'm5-29', type: 'expense', date: '2026-05-10', amount: 11590, payMethod: '오국민(쿠팡)', category: '생활비', memo: '먼지털이' },
  { id: 'm5-30', type: 'expense', date: '2026-05-16', amount: 9990, payMethod: '오국민(쿠팡)', category: '식비', memo: '계란' },
  { id: 'm5-31', type: 'expense', date: '2026-05-16', amount: 9660, payMethod: '오국민(쿠팡)', category: '식비', memo: '피자' },
  { id: 'm5-32', type: 'expense', date: '2026-05-18', amount: 5880, payMethod: '오국민(쿠팡)', category: '생활비', memo: '네일탑코트' },
  { id: 'm5-33', type: 'expense', date: '2026-05-23', amount: 7960, payMethod: '오국민(쿠팡)', category: '생활비', memo: '위스키밀봉' },
  { id: 'm5-34', type: 'expense', date: '2026-05-26', amount: 17500, payMethod: '오국민(쿠팡)', category: '생활비', memo: '파스타냄비' },
  { id: 'm5-35', type: 'expense', date: '2026-05-28', amount: 5970, payMethod: '오국민(쿠팡)', category: '생활비', memo: '밥주걱' },
  { id: 'm5-36', type: 'expense', date: '2026-05-31', amount: 16210, payMethod: '오국민(쿠팡)', category: '생활비', memo: '코세척' },

  { id: 'm5-37', type: 'expense', date: '2026-05-12', amount: 29700, payMethod: '현대카드', category: '구독인터넷', memo: '구독인터넷' },
  { id: 'm5-38', type: 'expense', date: '2026-05-12', amount: 25740, payMethod: '현대카드', category: '통신비', memo: '핸드폰' },
  { id: 'm5-39', type: 'expense', date: '2026-05-12', amount: 1900, payMethod: '현대카드', category: '구독인터넷', memo: '카카오(용량)' },
  { id: 'm5-40', type: 'expense', date: '2026-05-31', amount: 40000, payMethod: '현대카드', category: '하이패스', memo: '하이패스' },

  { id: 'm5-41', type: 'expense', date: '2026-05-22', amount: 46500, payMethod: '현금', category: '식비', memo: '그린피그 (고유가)' },
  { id: 'm5-42', type: 'expense', date: '2026-05-23', amount: 15000, payMethod: '현금', category: '식비', memo: '족발 (고유가)' },
  { id: 'm5-43', type: 'expense', date: '2026-05-23', amount: 19000, payMethod: '현금', category: '식비', memo: '수박 (고유가)' },

  { id: 'm5-44', type: 'expense', date: '2026-05-02', amount: 4700, payMethod: '신한카드', category: '식비', memo: '아이스크림' },
  { id: 'm5-45', type: 'expense', date: '2026-05-11', amount: 34890, payMethod: '신한카드', category: '통신비', memo: '통신비' },
  { id: 'm5-46', type: 'expense', date: '2026-05-12', amount: 10000, payMethod: '신한카드', category: '식비', memo: '닭강정' },
  { id: 'm5-47', type: 'expense', date: '2026-05-14', amount: 2000, payMethod: '신한카드', category: '생활비', memo: '주차' },
  { id: 'm5-48', type: 'expense', date: '2026-05-15', amount: 27695, payMethod: '신한카드', category: '보험', memo: '삼성' },
  { id: 'm5-49', type: 'expense', date: '2026-05-15', amount: 68000, payMethod: '신한카드', category: '유류비', memo: '유류비' },
  { id: 'm5-50', type: 'expense', date: '2026-05-15', amount: 81700, payMethod: '신한카드', category: '예비자금', memo: '이케아' },
  { id: 'm5-51', type: 'expense', date: '2026-05-15', amount: 4690, payMethod: '신한카드', category: '식비', memo: '이케아빵' },
  { id: 'm5-52', type: 'expense', date: '2026-05-16', amount: 3000, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'm5-53', type: 'expense', date: '2026-05-16', amount: 67820, payMethod: '신한카드', category: '식비', memo: '이마트' },
  { id: 'm5-54', type: 'expense', date: '2026-05-24', amount: 24000, payMethod: '신한카드', category: '여행자금', memo: '순정식당' },
  { id: 'm5-55', type: 'expense', date: '2026-05-24', amount: 19600, payMethod: '신한카드', category: '여행자금', memo: '아래홀딩스(카페)' },
  { id: 'm5-56', type: 'expense', date: '2026-05-26', amount: 50000, payMethod: '신한카드', category: '운동', memo: '운동' },
  { id: 'm5-57', type: 'expense', date: '2026-05-26', amount: 186560, payMethod: '신한카드', category: '관리비', memo: '관리비' },
  { id: 'm5-58', type: 'expense', date: '2026-05-30', amount: 174000, payMethod: '신한카드', category: '예비자금', memo: '반스' },

  { id: 'm5-59', type: 'expense', date: '2026-05-22', amount: 2700, payMethod: '현금', category: '학식', memo: '던킨 (고유가)' },
  { id: 'm5-60', type: 'expense', date: '2026-05-29', amount: 5000, payMethod: '현금', category: '학식', memo: '지지고 (고유가)' },
  { id: 'm5-61', type: 'expense', date: '2026-05-31', amount: 26000, payMethod: '현금', category: '식비', memo: '베라 (상품권)' },

  // ================= 6월 데이터 =================
  { id: 'm6-1', type: 'income', date: '2026-06-05', amount: 2484720, payMethod: '현금', category: '급여', memo: '5월 급여' },
  { id: 'm6-2', type: 'income', date: '2026-06-17', amount: 2512790, payMethod: '현금', category: '급여', memo: '6월 급여' },

  { id: 'm6-3', type: 'expense', date: '2026-06-05', amount: 700000, payMethod: '통장입금', category: '적금', memo: '청년 6월' },
  { id: 'm6-4', type: 'expense', date: '2026-06-29', amount: 100000, payMethod: '통장입금', category: '적금', memo: '투자 6월' },

  { id: 'm6-5', type: 'expense', date: '2026-06-14', amount: 50000, payMethod: '현금', category: '예비자금', memo: '메이축의금' },
  { id: 'm6-6', type: 'expense', date: '2026-06-18', amount: 69300, payMethod: '현금', category: '여행자금', memo: '워터파크카카오페이' },
  { id: 'm6-7', type: 'expense', date: '2026-06-18', amount: 40000, payMethod: '현금', category: '소영용돈', memo: '맥날모임' },
  { id: 'm6-8', type: 'expense', date: '2026-06-19', amount: 19900, payMethod: '네이버포인트', category: '소영용돈', memo: '드래곤이너백 (소영네이버)' },
  { id: 'm6-9', type: 'expense', date: '2026-06-20', amount: 25000, payMethod: '현금', category: '소영용돈', memo: '성민생일' },
  { id: 'm6-10', type: 'expense', date: '2026-06-25', amount: 42800, payMethod: '네이버포인트', category: '생활비', memo: '피노 쓰레기통 (소영네이버)' },
  { id: 'm6-11', type: 'expense', date: '2026-06-30', amount: 8000, payMethod: '현금', category: '교통비', memo: '교통비' },

  { id: 'm6-12', type: 'expense', date: '2026-06-07', amount: 3000, payMethod: '현대카드', category: '식비', memo: '바나나' },
  { id: 'm6-13', type: 'expense', date: '2026-06-07', amount: 3790, payMethod: '현대카드', category: '식비', memo: '게토레이' },
  { id: 'm6-14', type: 'expense', date: '2026-06-09', amount: 29700, payMethod: '현대카드', category: '구독인터넷', memo: '구독인터넷' },
  { id: 'm6-15', type: 'expense', date: '2026-06-09', amount: 1900, payMethod: '현대카드', category: '구독인터넷', memo: '카카오' },
  { id: 'm6-16', type: 'expense', date: '2026-06-15', amount: 69500, payMethod: '현대카드', category: '유류비', memo: '유류비 (고유가)' },
  { id: 'm6-17', type: 'expense', date: '2026-06-15', amount: 500, payMethod: '현대카드', category: '유류비', memo: '유류비' },
  { id: 'm6-18', type: 'expense', date: '2026-06-29', amount: 11500, payMethod: '현대카드', category: '하이패스', memo: '하이패스' },

  { id: 'm6-19', type: 'expense', date: '2026-06-04', amount: 22000, payMethod: '동백', category: '학식', memo: '학식' },
  { id: 'm6-20', type: 'expense', date: '2026-06-08', amount: 41600, payMethod: '동백', category: '의료비', memo: '진내과' },
  { id: 'm6-21', type: 'expense', date: '2026-06-08', amount: 4900, payMethod: '동백', category: '의료비', memo: '약국' },
  { id: 'm6-22', type: 'expense', date: '2026-06-08', amount: 14000, payMethod: '동백', category: '학식', memo: '본죽' },
  { id: 'm6-23', type: 'expense', date: '2026-06-08', amount: 12000, payMethod: '동백', category: '네일', memo: '네일' },
  { id: 'm6-24', type: 'expense', date: '2026-06-15', amount: 8500, payMethod: '동백', category: '학식', memo: '곁집' },
  { id: 'm6-25', type: 'expense', date: '2026-06-16', amount: 4000, payMethod: '동백', category: '의료비', memo: '진내과' },
  { id: 'm6-26', type: 'expense', date: '2026-06-16', amount: 5450, payMethod: '동백', category: '의료비', memo: '약국' },
  { id: 'm6-27', type: 'expense', date: '2026-06-17', amount: 6600, payMethod: '동백', category: '학식', memo: '엘부리또' },
  { id: 'm6-28', type: 'expense', date: '2026-06-20', amount: 15000, payMethod: '동백', category: '소영용돈', memo: '컵오브조이(채영)' },
  { id: 'm6-29', type: 'expense', date: '2026-06-25', amount: 15000, payMethod: '동백', category: '네일', memo: '네일' },
  { id: 'm6-30', type: 'expense', date: '2026-06-26', amount: 30000, payMethod: '동백', category: '예비자금', memo: '정음사-제본' },
  { id: 'm6-31', type: 'expense', date: '2026-06-26', amount: 6300, payMethod: '동백', category: '의료비', memo: '이비인후과' },
  { id: 'm6-32', type: 'expense', date: '2026-06-26', amount: 4900, payMethod: '동백', category: '의료비', memo: '약국' },
  { id: 'm6-33', type: 'expense', date: '2026-06-26', amount: 8500, payMethod: '동백', category: '학식', memo: '곁집' },
  { id: 'm6-34', type: 'expense', date: '2026-06-27', amount: 12200, payMethod: '동백', category: '예비자금', memo: '설빙' },
  { id: 'm6-35', type: 'expense', date: '2026-06-30', amount: 4700, payMethod: '동백', category: '의료비', memo: '이비인후과' },
  { id: 'm6-36', type: 'expense', date: '2026-06-30', amount: 7200, payMethod: '동백', category: '의료비', memo: '약국' },

  { id: 'm6-37', type: 'expense', date: '2026-06-01', amount: 7300, payMethod: '신한카드', category: '학식', memo: '맥도날드' },
  { id: 'm6-38', type: 'expense', date: '2026-06-06', amount: 59000, payMethod: '신한카드', category: '의', memo: 'LYNN' },
  { id: 'm6-39', type: 'expense', date: '2026-06-06', amount: 38800, payMethod: '신한카드', category: '의', memo: '지오다노(오' },
  { id: 'm6-40', type: 'expense', date: '2026-06-06', amount: 44500, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'm6-41', type: 'expense', date: '2026-06-06', amount: 96270, payMethod: '신한카드', category: '식비', memo: '이마트' },
  { id: 'm6-42', type: 'expense', date: '2026-06-07', amount: 48140, payMethod: '신한카드', category: '의', memo: '29CM신발' },
  { id: 'm6-43', type: 'expense', date: '2026-06-07', amount: 42110, payMethod: '신한카드', category: '의', memo: '29CM신발' },
  { id: 'm6-44', type: 'expense', date: '2026-06-09', amount: 34890, payMethod: '신한카드', category: '통신비', memo: '통신비' },
  { id: 'm6-45', type: 'expense', date: '2026-06-09', amount: 44550, payMethod: '신한카드', category: '의', memo: '지그재그상의' },
  { id: 'm6-46', type: 'expense', date: '2026-06-09', amount: 33330, payMethod: '신한카드', category: '의', memo: '29CM상의(오' },
  { id: 'm6-47', type: 'expense', date: '2026-06-12', amount: 334000, payMethod: '신한카드', category: '주', memo: '사전점검' },
  { id: 'm6-48', type: 'expense', date: '2026-06-13', amount: 21000, payMethod: '신한카드', category: '식비', memo: '배민 BHC' },
  { id: 'm6-49', type: 'expense', date: '2026-06-14', amount: 138570, payMethod: '신한카드', category: '식비', memo: '트레이더스' },
  { id: 'm6-50', type: 'expense', date: '2026-06-15', amount: 27695, payMethod: '신한카드', category: '보험', memo: '삼성화재' },
  { id: 'm6-51', type: 'expense', date: '2026-06-16', amount: 50000, payMethod: '신한카드', category: '운동', memo: '운동' },
  { id: 'm6-52', type: 'expense', date: '2026-06-18', amount: 433080, payMethod: '신한카드', category: '의', memo: '드래곤가방' },
  { id: 'm6-53', type: 'expense', date: '2026-06-20', amount: 3000, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'm6-54', type: 'expense', date: '2026-06-20', amount: 19800, payMethod: '신한카드', category: '주', memo: '이케아' },
  { id: 'm6-55', type: 'expense', date: '2026-06-20', amount: 98800, payMethod: '신한카드', category: '주', memo: '이케아' },
  { id: 'm6-56', type: 'expense', date: '2026-06-21', amount: 7000, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'm6-57', type: 'expense', date: '2026-06-24', amount: 306603, payMethod: '신한카드', category: '소영', memo: 'ADYEN/숙소' },
  { id: 'm6-58', type: 'expense', date: '2026-06-25', amount: 195020, payMethod: '신한카드', category: '관리비', memo: '관리비' },
  { id: 'm6-59', type: 'expense', date: '2026-06-26', amount: 4040, payMethod: '신한카드', category: '가스비', memo: '가스비' },
  { id: 'm6-60', type: 'expense', date: '2026-06-27', amount: 7670, payMethod: '신한카드', category: '식비', memo: '이마트' },
  { id: 'm6-61', type: 'expense', date: '2026-06-27', amount: 5000, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'm6-62', type: 'expense', date: '2026-06-29', amount: 37000, payMethod: '신한카드', category: '의', memo: '와이셔츠' },

  { id: 'm6-63', type: 'expense', date: '2026-06-04', amount: 15000, payMethod: '신한포인트', category: '식비', memo: '클룹두유' },
  { id: 'm6-64', type: 'expense', date: '2026-06-10', amount: 5000, payMethod: '현금', category: '학식', memo: '지지고 (고유가)' },
  { id: 'm6-65', type: 'expense', date: '2026-06-21', amount: 5000, payMethod: '현금', category: '생활비', memo: '다이소 (쿠폰)' },
  { id: 'm6-66', type: 'expense', date: '2026-06-03', amount: 1220000, payMethod: '현금', category: '소영', memo: '제주현무암' },
  { id: 'm6-67', type: 'expense', date: '2026-06-04', amount: 60600, payMethod: '네이버포인트', category: '식비', memo: '클룹' },

  { id: 'm6-68', type: 'expense', date: '2026-06-07', amount: 35000, payMethod: '오동백', category: '미용실', memo: '미용실' },
  { id: 'm6-69', type: 'expense', date: '2026-06-07', amount: 4200, payMethod: '오동백', category: '의료비', memo: '타이레놀' },
  { id: 'm6-70', type: 'expense', date: '2026-06-18', amount: 4400, payMethod: '오동백', category: '의료비', memo: '약국' },
  { id: 'm6-71', type: 'expense', date: '2026-06-20', amount: 2000, payMethod: '오동백', category: '상헌용돈', memo: '텐퍼센트' },
  { id: 'm6-72', type: 'expense', date: '2026-06-22', amount: 6800, payMethod: '오동백', category: '상헌용돈', memo: '텐퍼센트' },
  { id: 'm6-73', type: 'expense', date: '2026-06-23', amount: 65500, payMethod: '오동백', category: '운동', memo: '운동' },
  { id: 'm6-74', type: 'expense', date: '2026-06-27', amount: 188000, payMethod: '오동백', category: '예비자금', memo: '육선당(갈비)' },

  { id: 'm6-75', type: 'expense', date: '2026-06-01', amount: 2990, payMethod: '오국민(쿠팡)', category: '생활비', memo: '스퀴지' },
  { id: 'm6-76', type: 'expense', date: '2026-06-01', amount: 7800, payMethod: '오국민(쿠팡)', category: '생활비', memo: '고무장갑' },
  { id: 'm6-77', type: 'expense', date: '2026-06-01', amount: 15420, payMethod: '오국민(쿠팡)', category: '식비', memo: '코카콜라제로' },
  { id: 'm6-78', type: 'expense', date: '2026-06-06', amount: 7890, payMethod: '오국민(쿠팡)', category: '구독인터넷', memo: '쿠팡멤버쉽' },
  { id: 'm6-79', type: 'expense', date: '2026-06-10', amount: 7380, payMethod: '오국민(쿠팡)', category: '예비자금', memo: '엄마폰케이스' },
  { id: 'm6-80', type: 'expense', date: '2026-06-10', amount: 18720, payMethod: '오국민(쿠팡)', category: '생활비', memo: '아쿠아세럼' },
  { id: 'm6-81', type: 'expense', date: '2026-06-16', amount: 5900, payMethod: '오국민(쿠팡)', category: '생활비', memo: '만보기' },
  { id: 'm6-82', type: 'expense', date: '2026-06-17', amount: 12700, payMethod: '오국민(쿠팡)', category: '식비', memo: '소고기다시다' },
  { id: 'm6-83', type: 'expense', date: '2026-06-24', amount: 3000, payMethod: '오국민(쿠팡)', category: '생활비', memo: '압축진동' },
  { id: 'm6-84', type: 'expense', date: '2026-06-24', amount: 78430, payMethod: '오국민(쿠팡)', category: '생활비', memo: '오쿠선풍기' },
  { id: 'm6-85', type: 'expense', date: '2026-06-25', amount: 9900, payMethod: '오국민(쿠팡)', category: '생활비', memo: '자외선 마스크' },
  { id: 'm6-86', type: 'expense', date: '2026-06-25', amount: 20650, payMethod: '오국민(쿠팡)', category: '생활비', memo: '가리개' },
  { id: 'm6-87', type: 'expense', date: '2026-06-25', amount: 44750, payMethod: '오국민(쿠팡)', category: '의', memo: '속옷 3개' },

  { id: 'm6-88', type: 'expense', date: '2026-06-02', amount: 31698, payMethod: '국민카드', category: '생활비', memo: '올리브영' },
  { id: 'm6-89', type: 'expense', date: '2026-06-04', amount: 31356, payMethod: '국민카드', category: '생활비', memo: '올리브영' },
  { id: 'm6-90', type: 'expense', date: '2026-06-05', amount: 31041, payMethod: '국민카드', category: '생활비', memo: '올리브영' },

  { id: 'm6-91', type: 'expense', date: '2026-06-01', amount: 67560, payMethod: '오국민(쿠팡)', category: '동생', memo: '동생' },
  { id: 'm6-92', type: 'expense', date: '2026-06-03', amount: 16070, payMethod: '오국민(쿠팡)', category: '동생', memo: '동생' },
  { id: 'm6-93', type: 'expense', date: '2026-06-07', amount: 6990, payMethod: '오국민(쿠팡)', category: '동생', memo: '동생' },
  { id: 'm6-94', type: 'expense', date: '2026-06-07', amount: 39350, payMethod: '오국민(쿠팡)', category: '동생', memo: '동생' },
  { id: 'm6-95', type: 'expense', date: '2026-06-09', amount: 1900, payMethod: '오국민(쿠팡)', category: '동생', memo: '동생' },
  { id: 'm6-96', type: 'expense', date: '2026-06-10', amount: 31100, payMethod: '오국민(쿠팡)', category: '동생', memo: '동생' },
  { id: 'm6-97', type: 'expense', date: '2026-06-13', amount: 31900, payMethod: '오국민(쿠팡)', category: '동생', memo: '동생' },
  { id: 'm6-98', type: 'expense', date: '2026-06-15', amount: 10370, payMethod: '오국민(쿠팡)', category: '동생', memo: '동생' },
  { id: 'm6-99', type: 'expense', date: '2026-06-16', amount: 11430, payMethod: '오국민(쿠팡)', category: '동생', memo: '동생' },
  { id: 'm6-100', type: 'expense', date: '2026-06-16', amount: 14980, payMethod: '오국민(쿠팡)', category: '동생', memo: '동생' },
  { id: 'm6-101', type: 'expense', date: '2026-06-18', amount: 6500, payMethod: '오국민(쿠팡)', category: '동생', memo: '동생' },
  { id: 'm6-102', type: 'expense', date: '2026-06-20', amount: 20960, payMethod: '오국민(쿠팡)', category: '동생', memo: '동생' },
  { id: 'm6-103', type: 'expense', date: '2026-06-20', amount: 24000, payMethod: '오국민(쿠팡)', category: '동생', memo: '동생' },
  { id: 'm6-104', type: 'expense', date: '2026-06-20', amount: 20600, payMethod: '오국민(쿠팡)', category: '동생', memo: '동생' },
  { id: 'm6-105', type: 'expense', date: '2026-06-22', amount: 32850, payMethod: '오국민(쿠팡)', category: '동생', memo: '동생' },
  { id: 'm6-106', type: 'expense', date: '2026-06-24', amount: 24000, payMethod: '오국민(쿠팡)', category: '동생', memo: '동생' },
  { id: 'm6-107', type: 'expense', date: '2026-06-25', amount: 19060, payMethod: '오국민(쿠팡)', category: '동생', memo: '동생' },
  { id: 'm6-108', type: 'expense', date: '2026-06-27', amount: 19500, payMethod: '오국민(쿠팡)', category: '동생', memo: '동생' },
  { id: 'm6-109', type: 'expense', date: '2026-06-27', amount: 18370, payMethod: '오국민(쿠팡)', category: '동생', memo: '동생' },

  { id: 'm6-110', type: 'expense', date: '2026-06-30', amount: 246300, payMethod: '통장입금', category: '대출이자', memo: '대출이자' },

  // ================= 7월 데이터 (최신 수정본 2차) =================
  // 수입
  { id: 'j-1', type: 'income', date: '2026-07-03', amount: 2484720, payMethod: '현금', category: '급여', memo: '6월' },
  { id: 'j-1b', type: 'income', date: '2026-07-17', amount: 3078770, payMethod: '현금', category: '급여', memo: '7월' },
  { id: 'j-1c', type: 'income', date: '2026-07-17', amount: 160000, payMethod: '현금', category: '급여', memo: '7월' },
  { id: 'j-2', type: 'income', date: '2026-07-15', amount: 100000, payMethod: '현금', category: '추가수입', memo: '휴가비' },
  { id: 'j-3', type: 'income', date: '2026-07-22', amount: 75000, payMethod: '현금', category: '추가수입', memo: '소영생일' },
  { id: 'j-4', type: 'income', date: '2026-07-22', amount: 100000, payMethod: '현금', category: '추가수입', memo: '소영생일' },
  { id: 'j-5', type: 'income', date: '2026-07-22', amount: 300000, payMethod: '현금', category: '추가수입', memo: '소영생일' },

  // 현금 / 네이버포인트 지출
  { id: 'j-8', type: 'expense', date: '2026-07-01', amount: 85000, payMethod: '현금', category: '소영용돈', memo: '제주' },
  { id: 'j-9', type: 'expense', date: '2026-07-09', amount: 20900, payMethod: '네이버포인트', category: '식비', memo: '연세두유 (소영네이버)' },
  { id: 'j-10', type: 'expense', date: '2026-07-16', amount: 67600, payMethod: '현금', category: '소영용돈', memo: '제주' },
  { id: 'j-11', type: 'expense', date: '2026-07-23', amount: 10000, payMethod: '현금', category: '학식', memo: '겐로쿠우동' },
  { id: 'j-12', type: 'expense', date: '2026-07-31', amount: 10000, payMethod: '현금', category: '학식', memo: '동동국밥' },

  // 신한카드 및 고유가 지출
  { id: 'j-13', type: 'expense', date: '2026-07-02', amount: 4000, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'j-14', type: 'expense', date: '2026-07-02', amount: 4000, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'j-15', type: 'expense', date: '2026-07-03', amount: 10000, payMethod: '신한카드', category: '학식', memo: '노브랜드 (고유가)' },
  { id: 'j-16', type: 'expense', date: '2026-07-04', amount: 6500, payMethod: '신한카드', category: '소영용돈', memo: '공차' },
  { id: 'j-17', type: 'expense', date: '2026-07-05', amount: 13250, payMethod: '신한카드', category: '소영용돈', memo: '파리바게뜨제주' },
  { id: 'j-18', type: 'expense', date: '2026-07-10', amount: 1000, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'j-19', type: 'expense', date: '2026-07-10', amount: 5000, payMethod: '신한카드', category: '소영', memo: '락휴(양지) (고유가)' },
  { id: 'j-20', type: 'expense', date: '2026-07-11', amount: 40600, payMethod: '신한카드', category: '의료비', memo: '마리아의원' },
  { id: 'j-21', type: 'expense', date: '2026-07-11', amount: 132300, payMethod: '신한카드', category: '의료비', memo: '마리아의원' },
  { id: 'j-22', type: 'expense', date: '2026-07-11', amount: 0, payMethod: '신한카드', category: '특수생활비', memo: '에어컨' },
  { id: 'j-23', type: 'expense', date: '2026-07-12', amount: 9720, payMethod: '신한카드', category: '식비', memo: '이마트' },
  { id: 'j-24', type: 'expense', date: '2026-07-13', amount: 5000, payMethod: '신한카드', category: '학식', memo: '지지고 (고유가)' },
  { id: 'j-25', type: 'expense', date: '2026-07-13', amount: 30000, payMethod: '신한카드', category: '유류비', memo: '유류비 (고유가)' },
  { id: 'j-26', type: 'expense', date: '2026-07-15', amount: 27695, payMethod: '신한카드', category: '보험', memo: '삼성화재' },
  { id: 'j-27', type: 'expense', date: '2026-07-15', amount: 1000, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'j-28', type: 'expense', date: '2026-07-15', amount: 9000, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'j-29', type: 'expense', date: '2026-07-15', amount: 50000, payMethod: '신한카드', category: '운동', memo: '운동' },
  { id: 'j-30', type: 'expense', date: '2026-07-17', amount: 7000, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'j-31', type: 'expense', date: '2026-07-17', amount: 1000, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'j-32', type: 'expense', date: '2026-07-17', amount: 30200, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'j-33', type: 'expense', date: '2026-07-19', amount: 17000, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'j-34', type: 'expense', date: '2026-07-19', amount: 7000, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'j-35', type: 'expense', date: '2026-07-19', amount: 990, payMethod: '신한카드', category: '생활비', memo: '이마트' },
  { id: 'j-36a', type: 'expense', date: '2026-07-22', amount: 48700, payMethod: '신한카드', category: '유류비', memo: '주유' },
  { id: 'j-36b', type: 'expense', date: '2026-07-22', amount: 17300, payMethod: '신한카드', category: '유류비', memo: '주유 (고유가)' },
  { id: 'j-37', type: 'expense', date: '2026-07-22', amount: 40000, payMethod: '신한카드', category: '생활비', memo: '속옷' },
  { id: 'j-38', type: 'expense', date: '2026-07-22', amount: 4200, payMethod: '신한카드', category: '생활비', memo: '주차' },
  { id: 'j-39', type: 'expense', date: '2026-07-22', amount: 2000, payMethod: '신한카드', category: '생활비', memo: '박물관주차' },
  { id: 'j-40', type: 'expense', date: '2026-07-22', amount: 1000, payMethod: '신한카드', category: '생활비', memo: '빙수주차 (고유가)' },
  { id: 'j-41', type: 'expense', date: '2026-07-22', amount: 6000, payMethod: '신한카드', category: '생활비', memo: '다이소' },
  { id: 'j-42', type: 'expense', date: '2026-07-22', amount: 1500, payMethod: '신한카드', category: '생활비', memo: '이케아' },
  { id: 'j-43', type: 'expense', date: '2026-07-22', amount: 4000, payMethod: '신한카드', category: '생활비', memo: '사진' },
  { id: 'j-44', type: 'expense', date: '2026-07-23', amount: 4600, payMethod: '신한카드', category: '소영', memo: '기차' },
  { id: 'j-45', type: 'expense', date: '2026-07-23', amount: 14800, payMethod: '신한카드', category: '소영', memo: '기차' },
  { id: 'j-46', type: 'expense', date: '2026-07-24', amount: 5000, payMethod: '신한카드', category: '학식', memo: '지지고 (고유가)' },
  { id: 'j-47', type: 'expense', date: '2026-07-25', amount: 5900, payMethod: '신한카드', category: '소영', memo: '카페이얼즈' },
  { id: 'j-48', type: 'expense', date: '2026-07-27', amount: 180110, payMethod: '신한카드', category: '관리비', memo: '관리비' },

  // 동백 카드 내역
  { id: 'j-49', type: 'expense', date: '2026-07-01', amount: 5500, payMethod: '동백', category: '학식', memo: '학식' },
  { id: 'j-50', type: 'expense', date: '2026-07-03', amount: 12000, payMethod: '동백', category: '네일', memo: '네일' },
  { id: 'j-51', type: 'expense', date: '2026-07-07', amount: 4000, payMethod: '동백', category: '의료비', memo: '진내과' },
  { id: 'j-52', type: 'expense', date: '2026-07-07', amount: 7950, payMethod: '동백', category: '의료비', memo: '약국' },
  { id: 'j-53', type: 'expense', date: '2026-07-07', amount: 9000, payMethod: '동백', category: '학식', memo: '곁집' },
  { id: 'j-54', type: 'expense', date: '2026-07-08', amount: 10000, payMethod: '동백', category: '학식', memo: '역전우동' },
  { id: 'j-55', type: 'expense', date: '2026-07-09', amount: 11000, payMethod: '동백', category: '학식', memo: '학식' },
  { id: 'j-56', type: 'expense', date: '2026-07-10', amount: 56000, payMethod: '동백', category: '소영', memo: '연막창(양지)' },
  { id: 'j-57', type: 'expense', date: '2026-07-11', amount: 21900, payMethod: '동백', category: '식비', memo: '식비' },
  { id: 'j-58', type: 'expense', date: '2026-07-14', amount: 9000, payMethod: '동백', category: '학식', memo: '곁집' },
  { id: 'j-59', type: 'expense', date: '2026-07-15', amount: 5000, payMethod: '동백', category: '학식', memo: '신전' },
  { id: 'j-60', type: 'expense', date: '2026-07-27', amount: 9000, payMethod: '동백', category: '학식', memo: '곁집' },
  { id: 'j-61', type: 'expense', date: '2026-07-28', amount: 15000, payMethod: '동백', category: '네일', memo: '네일' },
  { id: 'j-62', type: 'expense', date: '2026-07-29', amount: 12000, payMethod: '동백', category: '네일', memo: '네일' },

  // 오동백 카드 내역
  { id: 'j-63', type: 'expense', date: '2026-07-01', amount: 2000, payMethod: '오동백', category: '상헌용돈', memo: '텐퍼' },
  { id: 'j-64', type: 'expense', date: '2026-07-02', amount: 20000, payMethod: '오동백', category: '식비', memo: '아몬드치킨' },
  { id: 'j-65', type: 'expense', date: '2026-07-04', amount: 41000, payMethod: '오동백', category: '상헌용돈', memo: '계이팅(비버)' },
  { id: 'j-66', type: 'expense', date: '2026-07-06', amount: 28000, payMethod: '오동백', category: '식비', memo: '가야밀면' },
  { id: 'j-67', type: 'expense', date: '2026-07-06', amount: 5000, payMethod: '오동백', category: '의료비', memo: '약국' },
  { id: 'j-68', type: 'expense', date: '2026-07-08', amount: 5400, payMethod: '오동백', category: '상헌용돈', memo: '텐퍼센트' },
  { id: 'j-69', type: 'expense', date: '2026-07-11', amount: 5400, payMethod: '오동백', category: '식비', memo: '아이스크림' },
  { id: 'j-70', type: 'expense', date: '2026-07-13', amount: 4000, payMethod: '오동백', category: '상헌용돈', memo: '텐퍼센트' },
  { id: 'j-71', type: 'expense', date: '2026-07-22', amount: 52000, payMethod: '오동백', category: '식비', memo: '그라치에' },
  { id: 'j-72', type: 'expense', date: '2026-07-23', amount: 65500, payMethod: '오동백', category: '운동', memo: '수영' },
  { id: 'j-73', type: 'expense', date: '2026-07-24', amount: 5400, payMethod: '오동백', category: '상헌용돈', memo: '텐퍼센트' },

  // 오국민(쿠팡) 내역
  { id: 'j-75', type: 'expense', date: '2026-07-03', amount: 5900, payMethod: '오국민(쿠팡)', category: '생활비', memo: '실내슬리퍼' },
  { id: 'j-76', type: 'expense', date: '2026-07-10', amount: 14170, payMethod: '오국민(쿠팡)', category: '생활비', memo: '생수' },
  { id: 'j-77', type: 'expense', date: '2026-07-10', amount: 15790, payMethod: '오국민(쿠팡)', category: '생활비', memo: '어묵/호박/참치마요' },
  { id: 'j-78', type: 'expense', date: '2026-07-12', amount: 5730, payMethod: '오국민(쿠팡)', category: '생활비', memo: '강아지브러쉬' },
  { id: 'j-79', type: 'expense', date: '2026-07-14', amount: 14450, payMethod: '오국민(쿠팡)', category: '생활비', memo: '어그정리' },
  { id: 'j-80', type: 'expense', date: '2026-07-15', amount: 9300, payMethod: '오국민(쿠팡)', category: '생활비', memo: '껌' },
  { id: 'j-81', type: 'expense', date: '2026-07-21', amount: 69000, payMethod: '오국민(쿠팡)', category: '생활비', memo: '선풍기' },
  { id: 'j-82', type: 'expense', date: '2026-07-23', amount: 12840, payMethod: '오국민(쿠팡)', category: '생활비', memo: '사이다' },
  { id: 'j-83', type: 'expense', date: '2026-07-25', amount: 30420, payMethod: '오국민(쿠팡)', category: '생활비', memo: '바지걸이' },
  { id: 'j-84', type: 'expense', date: '2026-07-27', amount: 66730, payMethod: '오국민(쿠팡)', category: '예비자금', memo: '아기비대' },
  { id: 'j-85', type: 'expense', date: '2026-07-27', amount: 15950, payMethod: '오국민(쿠팡)', category: '식비', memo: '당면' },
  { id: 'j-86', type: 'expense', date: '2026-07-06', amount: 7890, payMethod: '오국민(쿠팡)', category: '구독인터넷', memo: '쿠팡멤버쉽' },
  { id: 'j-87', type: 'expense', date: '2026-07-29', amount: 35250, payMethod: '오국민(쿠팡)', category: '생활비', memo: '브라' },
  { id: 'j-88', type: 'expense', date: '2026-07-29', amount: 7200, payMethod: '오국민(쿠팡)', category: '생활비', memo: '3구멀티탭' },
  { id: 'j-89', type: 'expense', date: '2026-07-30', amount: 15420, payMethod: '오국민(쿠팡)', category: '생활비', memo: '락앤락 도자기' },
  { id: 'j-90', type: 'expense', date: '2026-07-30', amount: 5900, payMethod: '오국민(쿠팡)', category: '생활비', memo: '내성발톱방지' },
  { id: 'j-91', type: 'expense', date: '2026-07-30', amount: 7260, payMethod: '오국민(쿠팡)', category: '생활비', memo: '내성발톱방지' },

  // 현대카드 내역
  { id: 'j-92', type: 'expense', date: '2026-07-09', amount: 29700, payMethod: '현대카드', category: '구독인터넷', memo: '구독인터넷' },
  { id: 'j-93', type: 'expense', date: '2026-07-09', amount: 1900, payMethod: '현대카드', category: '구독인터넷', memo: '카카오' },
  { id: 'j-94', type: 'expense', date: '2026-07-09', amount: 48740, payMethod: '현대카드', category: '통신비', memo: '통신비' },
  { id: 'j-95', type: 'expense', date: '2026-07-09', amount: 790, payMethod: '현대카드', category: '생활비', memo: '무' },
  { id: 'j-96', type: 'expense', date: '2026-07-30', amount: 23200, payMethod: '현대카드', category: '하이패스', memo: '하이패스' }
];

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

function loadStoredData() {
  const today = new Date();
  state.currentYear = today.getFullYear();
  state.currentMonth = today.getMonth() + 1;

  // Always enforce the shared room code 'myhouse-main-room'
  state.roomCode = 'myhouse-main-room';
  
  // Guarantee master transactions are immediately populated
  state.transactions = INITIAL_SAMPLE_DATA;
  
  const savedPay = localStorage.getItem('couple_budget_pay_methods');
  if (savedPay) state.payMethods = JSON.parse(savedPay);

  const savedCat = localStorage.getItem('couple_budget_categories');
  if (savedCat) state.categories = JSON.parse(savedCat);

  const savedIncomeCat = localStorage.getItem('couple_budget_income_categories');
  if (savedIncomeCat) state.incomeCategories = JSON.parse(savedIncomeCat);

  const savedBudgets = localStorage.getItem('couple_budget_budgets');
  if (savedBudgets) state.budgets = JSON.parse(savedBudgets);

  const savedBudgetOrders = localStorage.getItem('couple_budget_budget_orders');
  if (savedBudgetOrders) state.budgetOrders = JSON.parse(savedBudgetOrders);
  else if (!state.budgetOrders) state.budgetOrders = {};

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

  // Listen to realtime updates on this couple room
  roomRef.on('value', (snapshot) => {
    const val = snapshot.val();
    if (val && val.transactions && Array.isArray(val.transactions) && val.transactions.length > 0) {
      const serverIds = new Set(val.transactions.map(t => t.id));
      const missingMaster = INITIAL_SAMPLE_DATA.filter(m => !serverIds.has(m.id));
      state.transactions = [...val.transactions, ...missingMaster];
    } else {
      state.transactions = INITIAL_SAMPLE_DATA;
    }
    
    if (val && val.budgets) state.budgets = val.budgets;
    if (val && val.budgetOrders) state.budgetOrders = val.budgetOrders;
    if (val && val.payMethods) state.payMethods = val.payMethods;
    if (val && val.categories) state.categories = val.categories;
    if (val && val.incomeCategories) state.incomeCategories = val.incomeCategories;
    if (val && val.fixedExpenses) state.fixedExpenses = val.fixedExpenses;
    if (val && val.familyEvents && Array.isArray(val.familyEvents) && val.familyEvents.length > 0) {
      const serverEvIds = new Set(val.familyEvents.map(e => e.id));
      const defaultEvList = state.familyEvents || [];
      const missingMasterEv = defaultEvList.filter(m => !serverEvIds.has(m.id));
      state.familyEvents = [...val.familyEvents, ...missingMasterEv];
    }
    if (val && val.memos) state.memos = val.memos;

    renderApp();
  });
}

function pushDataToFirebase() {
  if (roomRef) {
    roomRef.set({
      transactions: state.transactions,
      budgets: state.budgets,
      budgetOrders: state.budgetOrders || {},
      payMethods: state.payMethods,
      categories: state.categories,
      incomeCategories: state.incomeCategories,
      fixedExpenses: state.fixedExpenses,
      familyEvents: state.familyEvents,
      memos: state.memos,
      lastUpdated: Date.now()
    });
  }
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

  document.getElementById('resetPayFilterBtn').addEventListener('click', () => {
    state.activePayFilter = 'ALL';
    state.activeCategoryFilter = 'ALL';
    state.searchQuery = '';
    document.getElementById('searchInput').value = '';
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
  const gdriveBtn = document.getElementById('gdriveBackupBtn');
  if (gdriveBtn) {
    gdriveBtn.addEventListener('click', () => {
      document.getElementById('gdriveBackupModal').classList.remove('hidden');
    });
  }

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

  pushDataToFirebase();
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

  pushDataToFirebase();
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

  pushDataToFirebase();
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

  pushDataToFirebase();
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

  pushDataToFirebase();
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

  pushDataToFirebase();
  alert(`${state.currentYear}년 ${state.currentMonth}월 카테고리별 목표 예산이 저장되었습니다!`);
  renderSummaryCards();
}

function renderTransactionList() {
  const monthTxs = getCurrentMonthTransactions();
  
  const paySummaryChipsContainer = document.getElementById('paySummaryChips');
  paySummaryChipsContainer.innerHTML = '';
  
  const payTotals = {};
  monthTxs.filter(tx => tx.type === 'expense').forEach(tx => {
    payTotals[tx.payMethod] = (payTotals[tx.payMethod] || 0) + Number(tx.amount);
  });

  Object.entries(payTotals).forEach(([pm, total]) => {
    const chip = document.createElement('div');
    chip.className = `pay-summary-chip ${state.activePayFilter === pm ? 'active-filter' : ''}`;
    chip.innerHTML = `💳 ${pm} <span style="font-weight:800;">${total.toLocaleString()} 원</span>`;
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
    if (state.searchQuery) {
      const q = state.searchQuery;
      const matchMemo = tx.memo && tx.memo.toLowerCase().includes(q);
      const matchCat = tx.category && tx.category.toLowerCase().includes(q);
      const matchPay = tx.payMethod && tx.payMethod.toLowerCase().includes(q);
      const matchAmt = tx.amount.toString().includes(q);
      if (!matchMemo && !matchCat && !matchPay && !matchAmt) return false;
    }
    return true;
  });

  // Calculate & Display Filtered Subtotal Sum Banner
  const banner = document.getElementById('activeFilterTotalBanner');
  const labelElem = document.getElementById('filterTotalLabel');
  const amountElem = document.getElementById('filterTotalAmount');

  const isFilteringActive = state.activePayFilter !== 'ALL' || state.activeCategoryFilter !== 'ALL' || state.activeTypeFilter !== 'ALL' || Boolean(state.searchQuery);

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

  if (!date || !amount || amount <= 0) {
    alert('날짜와 올바른 금액을 입력해주세요.');
    return;
  }

  if (state.editingTxId) {
    const idx = state.transactions.findIndex(t => String(t.id) === String(state.editingTxId));
    if (idx !== -1) {
      state.transactions[idx] = {
        ...state.transactions[idx],
        type: state.type,
        date,
        amount,
        payMethod: state.selectedPayMethod,
        category: state.selectedCategory,
        memo
      };
    }
    state.editingTxId = null;
  } else {
    const newTx = {
      id: 'tx-' + Date.now(),
      type: state.type,
      date,
      amount,
      payMethod: state.selectedPayMethod,
      category: state.selectedCategory,
      memo
    };
    state.transactions.push(newTx);
  }

  const submitBtn = document.getElementById('addTxSubmitBtn');
  submitBtn.textContent = '+ 내역 추가하기';
  submitBtn.style.backgroundColor = '';

  pushDataToFirebase();

  document.getElementById('txAmount').value = '';
  document.getElementById('txMemo').value = '';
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
    state.transactions = state.transactions.filter(t => t.id !== id);
    pushDataToFirebase();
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
    '상헌교통비': '🚌', '구독인터넷': '📡', '외식': '🍔', '여행지금': '✈️', '네일': '💅', '미용실': '💈',
    '교통비': '🚌', '운동': '🏋️', '의': '👗', '주': '🏠', '연금': '💵', '대출이자': '🏦',
    '소영': '👩', '상헌': '👨', '의료비': '💊', '예비자금': '💰', '상연용돈': '👛', '소영용돈': '👛', '상헌용돈': '👛',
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
    memos: state.memos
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
      if (data.transactions) state.transactions = data.transactions;
      if (data.payMethods) state.payMethods = data.payMethods;
      if (data.categories) state.categories = data.categories;
      if (data.incomeCategories) state.incomeCategories = data.incomeCategories;
      if (data.budgets) state.budgets = data.budgets;
      if (data.budgetOrders) state.budgetOrders = data.budgetOrders;
      if (data.fixedExpenses) state.fixedExpenses = data.fixedExpenses;
      if (data.familyEvents) state.familyEvents = data.familyEvents;
      if (data.memos) state.memos = data.memos;

      pushDataToFirebase();
      alert('데이터 복원이 완료되었습니다!');
      renderApp();
    } catch (err) {
      alert('유효하지 않은 백업 파일입니다.');
    }
  };
  reader.readAsText(file);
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
}

function saveRoomCode() {
  const newCode = document.getElementById('roomCodeInput').value.trim();
  if (newCode) {
    state.roomCode = newCode;
    localStorage.setItem('couple_room_code', newCode);
    initFirebaseSync();
    document.getElementById('coupleRoomModal').classList.add('hidden');
    alert('부부 공유 코드가 변경 및 저장되었습니다!');
  }
}

function copyInviteLink() {
  const baseUrl = window.location.origin + window.location.pathname;
  const inviteUrl = `${baseUrl}?room=${encodeURIComponent(state.roomCode)}`;
  navigator.clipboard.writeText(inviteUrl);
  alert('카톡 초댓링크가 복사되었습니다! 상대방에게 전달하시면 클릭 한 번으로 자동 동기화됩니다:\n' + inviteUrl);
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

  pushDataToFirebase();
  renderManageTagList();
  renderApp();
};

document.getElementById('addNewTagBtn').addEventListener('click', () => {
  const input = document.getElementById('newTagNameInput');
  const name = input.value.trim();
  if (name && !state[currentManageType].includes(name)) {
    state[currentManageType].push(name);
    pushDataToFirebase();
    input.value = '';
    renderManageTagList();
    renderApp();
  }
});

window.removeTagItem = function(idx) {
  state[currentManageType].splice(idx, 1);
  pushDataToFirebase();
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
  state.fixedExpenses.push({ title, amount, payMethod, category });

  pushDataToFirebase();
  document.getElementById('fixedTitleInput').value = '';
  document.getElementById('fixedAmountInput').value = '';
  renderFixedItemsList();
}

window.removeFixedItem = function(idx) {
  if (state.fixedExpenses && state.fixedExpenses[idx]) {
    state.fixedExpenses.splice(idx, 1);
    pushDataToFirebase();
    renderFixedItemsList();
  }
};

function applyFixedExpensesToCurrentMonth() {
  if (!state.fixedExpenses || state.fixedExpenses.length === 0) {
    alert('등록된 고정지출 항목이 없습니다. 먼저 항목을 추가해 주세요.');
    return;
  }

  // Generate 1st day of current selected year/month
  const firstDayStr = `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}-01`;

  let addedCount = 0;
  state.fixedExpenses.forEach((item, i) => {
    const newTx = {
      id: `tx-fixed-${Date.now()}-${i}`,
      type: 'expense',
      date: firstDayStr,
      amount: item.amount,
      payMethod: item.payMethod,
      category: item.category,
      memo: item.title
    };
    state.transactions.push(newTx);
    addedCount++;
  });

  pushDataToFirebase();
  renderApp();

  document.getElementById('fixedExpenseModal').classList.add('hidden');
  alert(`⚡ ${state.currentYear}년 ${state.currentMonth}월 지출 내역으로 고정지출 ${addedCount}건이 1초 만에 자동 등록되었습니다!`);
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
  pushDataToFirebase();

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
    state.familyEvents[idx] = {
      ...state.familyEvents[idx],
      date,
      type,
      name,
      relation,
      amount
    };

    pushDataToFirebase();
    renderEventsTab();
    document.getElementById('editEventModal').classList.add('hidden');
    alert(`✏️ '${name}' 님의 경조사 내역이 수정되었습니다.`);
  }
}

window.deleteEventRecord = function(id) {
  if (confirm('이 경조사 기록을 정말 삭제하시겠습니까?')) {
    state.familyEvents = state.familyEvents.filter(ev => String(ev.id) !== String(id));
    pushDataToFirebase();
    renderEventsTab();
  }
};

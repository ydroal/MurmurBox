// Diary のカレンダー用の日付計算。日付はすべて UTC(DiaryView の日付表示 formatDateUtc と同じ日になる)。
// 月は { year, month }(month は 0〜11)で表す。

const pad = n => String(n).padStart(2, '0');

// 日付の印(YYYY-MM-DD)。日記の createdAt(ISO 文字列)から作る
export const dayKey = isoString => new Date(isoString).toISOString().slice(0, 10);

const keyOf = (year, month, day) => `${year}-${pad(month + 1)}-${pad(day)}`;

export const addMonths = ({ year, month }, n) => {
  const total = year * 12 + month + n;
  return { year: Math.floor(total / 12), month: ((total % 12) + 12) % 12 };
};

// 月曜始まりの週ごとの配列(7 日 × 必要な週数)。前後の月の日は inMonth: false
export const monthGrid = (year, month) => {
  const first = new Date(Date.UTC(year, month, 1));
  const offset = (first.getUTCDay() + 6) % 7; // 月曜 = 0
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const weeks = Math.ceil((offset + daysInMonth) / 7);
  const rows = [];
  for (let w = 0; w < weeks; w++) {
    const row = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(Date.UTC(year, month, 1 - offset + w * 7 + d));
      row.push({
        key: keyOf(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
        day: date.getUTCDate(),
        inMonth: date.getUTCMonth() === month
      });
    }
    rows.push(row);
  }
  return rows;
};

// 日付の印 → その日のいちばん新しい日記
export const diaryDayMap = diaries => {
  const map = {};
  for (const diary of diaries) {
    const key = dayKey(diary.createdAt);
    if (!map[key] || new Date(diary.createdAt) > new Date(map[key].createdAt)) map[key] = diary;
  }
  return map;
};

// いちばん新しい日記の月。日記が無いときは now の月
export const latestMonth = (diaries, now = new Date()) => {
  let latest = null;
  for (const diary of diaries) {
    const date = new Date(diary.createdAt);
    if (!latest || date > latest) latest = date;
  }
  const base = latest || now;
  return { year: base.getUTCFullYear(), month: base.getUTCMonth() };
};

// anchor(右端の月)から count か月分(anchor を含む、古い月から順)
export const monthsFrom = (anchor, count) =>
  Array.from({ length: count }, (_, i) => addMonths(anchor, i - (count - 1)));

// 表示中の月に属する日記だけ(元の並びのまま)
export const diariesInMonths = (diaries, anchor, count) => {
  const keys = new Set(monthsFrom(anchor, count).map(m => `${m.year}-${pad(m.month + 1)}`));
  return diaries.filter(diary => keys.has(dayKey(diary.createdAt).slice(0, 7)));
};

export const monthLabel = ({ year, month }) => `${year}年${month + 1}月`;

// 一覧の見出し用(1 か月: 「12月」、2 か月: 「11〜12月」)
export const rangeLabel = (anchor, count) => {
  const months = monthsFrom(anchor, count);
  if (count === 1) return `${months[0].month + 1}月`;
  return `${months[0].month + 1}〜${months[months.length - 1].month + 1}月`;
};

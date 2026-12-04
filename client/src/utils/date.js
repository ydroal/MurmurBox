const pad = n => String(n).padStart(2, '0');

// YYYY/MM/DD HH:mm(ローカル時間)
export const formatDate = dateStr => {
  const date = new Date(dateStr);
  return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

// YYYY/MM/DD HH:mm(UTC)。DiaryView の表示とカレンダーの日付をそろえるために使う
export const formatDateUtc = dateStr => {
  const date = new Date(dateStr);
  return `${date.getUTCFullYear()}/${pad(date.getUTCMonth() + 1)}/${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
};

// 「3h」「2d」のような経過時間。1 年を超えたら日付を返す
export const timeSince = date => {
  const seconds = Math.floor((new Date() - date) / 1000);
  let interval = seconds / 31536000;

  if (interval > 1) {
    return date.toLocaleDateString();
  }
  interval = seconds / 2592000;
  if (interval > 1) {
    return Math.floor(interval) + ' months ago';
  }
  interval = seconds / 86400;
  if (interval > 1) {
    return Math.floor(interval) + 'd';
  }
  interval = seconds / 3600;
  if (interval > 1) {
    return Math.floor(interval) + 'h';
  }
  interval = seconds / 60;
  if (interval > 1) {
    return Math.floor(interval) + 'm';
  }
  return Math.floor(seconds) + ' seconds ago';
};

<script setup>
import { ref, onMounted } from 'vue';

const formattedDate = ref('');
const formattedWeekday = ref('');

onMounted(() => {
  const today = new Date();
  const dateOptions = { day: 'numeric', month: 'numeric' };
  const weekdayOptions = { weekday: 'short' };

  // 日付をフランスのフォーマットで取得
  const dateFR = new Intl.DateTimeFormat('fr-FR', dateOptions).format(today).split('/');
  // 日付の配列を逆にして、整数に変換してから結合する
  formattedDate.value = `${parseInt(dateFR[1], 10)}.${parseInt(dateFR[0], 10)}`;

  // 曜日を取得して不要なピリオドを除去する
  const weekdayFR = new Intl.DateTimeFormat('fr-FR', weekdayOptions).format(today);
  formattedWeekday.value = '/ ' + weekdayFR.slice(0, -1);
});
</script>

<template>
  <div class="date-box">
    <div class="date-box-top">
      <p>Date</p>
    </div>
    <div class="date-box-bottom">
      <strong>{{ formattedDate }}</strong>
      <span>{{ formattedWeekday }}</span>
    </div>
  </div>
</template>

<style scoped>
/* スマホ: 1 行のピル(例: 11.13 / ven)。タブレット以上(768px〜): 従来の四角い DateBox */
.date-box {
  position: relative;
  display: flex;
  align-items: center;
  height: 36px;
  padding: 0 10px;
  border: 1px solid var(--custom-dark);
  border-radius: 10px;
  font-family: Arial, sans-serif;
  color: var(--custom-dark);
}
.date-box-top {
  display: none;
}

.date-box-bottom {
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.date-box-bottom strong {
  font-size: 15px;
  font-weight: bold;
}

.date-box-bottom span {
  font-size: 14px;
}

@media (min-width: 768px) {
  .date-box {
    width: 66px;
    height: 86px;
    border-radius: 14px;
    flex-direction: column;
    justify-content: center;
    text-align: center;
    padding: 0;
    padding-top: 0.375rem;
  }
  .date-box-top {
    display: block;
    position: relative;
    width: 100%;
    font-size: 15px;
    border-bottom: 1px solid var(--custom-dark);
    height: 30%;
  }

  .date-box-bottom {
    flex: 1;
    flex-direction: column;
    align-items: stretch;
    justify-content: space-between;
    gap: 0;
  }

  .date-box-bottom strong {
    flex: 0 1 auto;
    font-size: 21px;
  }

  .date-box-bottom span {
    margin-top: -12px;
    flex: 0 1 auto;
    font-size: 18px;
  }
}
</style>

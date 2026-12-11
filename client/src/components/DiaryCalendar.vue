<script setup>
import { computed } from 'vue';
import { monthGrid, monthsFrom, monthLabel } from '@/utils/calendar';

// 日記のカレンダー(表示のみ)。月の切り替えと日の選択を担当し、データは親から受け取る。
// anchor: 右端の月 { year, month }。count: 並べる月の数(スマホ 1、md 以上 2)。
// diaryDays: 日付の印(YYYY-MM-DD)→ その日の日記。selectedKey: 選択中の日の印。
const props = defineProps({
  anchor: { type: Object, required: true },
  count: { type: Number, default: 1 },
  diaryDays: { type: Object, default: () => ({}) },
  selectedKey: { type: String, default: null }
});
const emit = defineEmits(['prev', 'next', 'select']);

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

const months = computed(() =>
  monthsFrom(props.anchor, props.count).map(m => ({
    ...m,
    label: monthLabel(m),
    weeks: monthGrid(m.year, m.month)
  }))
);

const diaryOf = cell => (cell.inMonth ? props.diaryDays[cell.key] : undefined);

const cellLabel = (month, cell) => `${month.month + 1}月${cell.day}日、日記あり`;
</script>

<template>
  <div class="flex justify-center gap-x-6 lg:gap-x-12" data-testid="diary-calendar">
    <div v-for="(m, i) in months" :key="`${m.year}-${m.month}`" class="w-[308px] md:w-[280px]">
      <!-- 月名と前後の月へのボタン -->
      <div class="flex items-center justify-between h-11 mb-5">
        <button
          v-if="i === 0"
          type="button"
          class="w-11 h-11 flex items-center justify-center text-dark"
          aria-label="前の月"
          data-testid="calendar-prev"
          @click="emit('prev')"
        >
          <span aria-hidden="true">‹</span>
        </button>
        <span v-else class="w-11" aria-hidden="true"></span>
        <h3 class="font-en text-sm font-bold text-dark" data-testid="calendar-month">{{ m.label }}</h3>
        <button
          v-if="i === months.length - 1"
          type="button"
          class="w-11 h-11 flex items-center justify-center text-dark"
          aria-label="次の月"
          data-testid="calendar-next"
          @click="emit('next')"
        >
          <span aria-hidden="true">›</span>
        </button>
        <span v-else class="w-11" aria-hidden="true"></span>
      </div>

      <!-- 曜日(月曜始まり) -->
      <div class="grid grid-cols-7 mt-2 mb-4 text-center text-xs text-dark" aria-hidden="true">
        <span v-for="(w, wi) in WEEKDAYS" :key="wi" class="font-semibold">{{ w }}</span>
      </div>

      <!-- 日付 -->
      <div v-for="(week, wi) in m.weeks" :key="wi" class="grid grid-cols-7">
        <template v-for="cell in week" :key="cell.key">
          <button
            v-if="diaryOf(cell)"
            type="button"
            class="h-11 md:h-10 flex items-center justify-center"
            :aria-label="cellLabel(m, cell)"
            :aria-pressed="cell.key === selectedKey"
            :data-testid="`day-${cell.key}`"
            @click="emit('select', diaryOf(cell))"
          >
            <span
              class="w-9 h-9 md:w-8 md:h-8 rounded-full flex items-center justify-center text-sm font-en"
              :class="cell.key === selectedKey ? 'bg-dark text-ivory' : 'bg-orange text-dark'"
            >
              {{ cell.day }}
            </span>
          </button>
          <div v-else class="h-11 md:h-10 flex items-center justify-center" :data-testid="`day-${cell.key}`">
            <span class="text-sm font-en" :class="cell.inMonth ? 'text-dark' : 'text-dark50'">{{ cell.day }}</span>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

import { mount } from '@vue/test-utils';
import { describe, it, expect } from 'vitest';
import DiaryCalendar from '@/components/DiaryCalendar.vue';

const diaryA = { postId: 'a', createdAt: '2026-12-02T10:00:00Z' };
const diaryB = { postId: 'b', createdAt: '2026-11-28T10:00:00Z' };

const mountCalendar = (props = {}) =>
  mount(DiaryCalendar, {
    props: {
      anchor: { year: 2026, month: 11 },
      count: 1,
      diaryDays: { '2026-12-02': diaryA },
      selectedKey: null,
      ...props
    }
  });

describe('DiaryCalendar.vue', () => {
  it('shows one month with a Monday-first weekday row', () => {
    const wrapper = mountCalendar();
    expect(wrapper.findAll('[data-testid="calendar-month"]').map(m => m.text())).toEqual(['2026年12月']);
    expect(wrapper.find('.grid-cols-7').text().replace(/\s/g, '')).toBe('LMMJVSD');
    // 2026-12-01 は火曜。先頭の週の月曜は前月 30 日
    expect(wrapper.find('[data-testid="day-2026-11-30"]').exists()).toBe(true);
  });

  it('shows two months, oldest first, with prev only on the first and next only on the last', () => {
    const wrapper = mountCalendar({ count: 2 });
    expect(wrapper.findAll('[data-testid="calendar-month"]').map(m => m.text())).toEqual(['2026年11月', '2026年12月']);
    expect(wrapper.findAll('[data-testid="calendar-prev"]').length).toBe(1);
    expect(wrapper.findAll('[data-testid="calendar-next"]').length).toBe(1);
  });

  it('makes only days with a diary clickable, and emits the diary', async () => {
    const wrapper = mountCalendar();
    const withDiary = wrapper.find('[data-testid="day-2026-12-02"]');
    expect(withDiary.element.tagName).toBe('BUTTON');
    expect(withDiary.attributes('aria-label')).toContain('12月2日');
    expect(wrapper.find('[data-testid="day-2026-12-03"]').element.tagName).toBe('DIV');
    await withDiary.trigger('click');
    expect(wrapper.emitted('select')[0][0]).toEqual(diaryA);
  });

  it('does not make days of the neighbouring months clickable', () => {
    // 11/30 に日記があっても、12 月のグリッドの先頭に出る 11/30 は押せない(11 月側のグリッドで扱う)
    const wrapper = mountCalendar({ diaryDays: { '2026-11-30': { postId: 'x', createdAt: '2026-11-30T10:00:00Z' } } });
    expect(wrapper.find('[data-testid="day-2026-11-30"]').element.tagName).toBe('DIV');
  });

  it('marks the selected day', () => {
    const wrapper = mountCalendar({ selectedKey: '2026-12-02' });
    const button = wrapper.find('[data-testid="day-2026-12-02"]');
    expect(button.attributes('aria-pressed')).toBe('true');
    expect(button.find('span').classes()).toContain('bg-dark');
  });

  it('highlights a day with a diary in orange when it is not selected', () => {
    const wrapper = mountCalendar();
    expect(wrapper.find('[data-testid="day-2026-12-02"] span').classes()).toContain('bg-orange');
  });

  it('emits prev and next', async () => {
    const wrapper = mountCalendar();
    await wrapper.find('[data-testid="calendar-prev"]').trigger('click');
    await wrapper.find('[data-testid="calendar-next"]').trigger('click');
    expect(wrapper.emitted('prev').length).toBe(1);
    expect(wrapper.emitted('next').length).toBe(1);
  });

  it('shows a diary of the other month in the two-month view', async () => {
    const wrapper = mountCalendar({
      count: 2,
      diaryDays: { '2026-12-02': diaryA, '2026-11-28': diaryB }
    });
    await wrapper.find('[data-testid="day-2026-11-28"]').trigger('click');
    expect(wrapper.emitted('select')[0][0]).toEqual(diaryB);
  });
});

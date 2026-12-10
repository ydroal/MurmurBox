import { mount } from '@vue/test-utils';
import { describe, it, expect } from 'vitest';
import BilingualCard from '@/components/BilingualCard.vue';

const mountCard = (props = {}, slots = {}) =>
  mount(BilingualCard, { props: { leftLabel: 'JP', rightLabel: 'FR', ...props }, slots });

describe('BilingualCard', () => {
  it('shows both labels', () => {
    const wrapper = mountCard();
    const labels = wrapper.findAll('span.font-fr').map(el => el.text());
    expect(labels).toEqual(['JP', 'FR']);
  });

  it('renders read-only text with test ids when no slots are given', () => {
    const wrapper = mountCard({
      leftText: 'こんにちは',
      rightText: 'Bonjour',
      leftTestId: 'jp_post',
      rightTestId: 'fr_post'
    });
    expect(wrapper.find('[data-testid="jp_post"]').text()).toBe('こんにちは');
    expect(wrapper.find('[data-testid="fr_post"]').text()).toBe('Bonjour');
  });

  it('adds read-more to the left side only when scrollable', () => {
    const plain = mountCard({ leftTestId: 'l', rightTestId: 'r' });
    expect(plain.find('[data-testid="l"]').classes()).not.toContain('read-more');

    const scrollable = mountCard({ leftTestId: 'l', rightTestId: 'r', scrollable: true });
    expect(scrollable.find('[data-testid="l"]').classes()).toContain('read-more');
    expect(scrollable.find('[data-testid="r"]').classes()).not.toContain('read-more');
  });

  it('wraps text in #scrollbar only when inner is set', () => {
    expect(mountCard({ leftText: 'a' }).find('#scrollbar').exists()).toBe(false);
    expect(mountCard({ leftText: 'a', inner: true }).find('#scrollbar').exists()).toBe(true);
  });

  it('lets slots replace the bodies', () => {
    const wrapper = mountCard(
      { leftText: 'ignored' },
      { left: '<textarea data-testid="input-left"></textarea>', right: '<textarea data-testid="input-right"></textarea>' }
    );
    expect(wrapper.find('[data-testid="input-left"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="input-right"]').exists()).toBe(true);
    expect(wrapper.text()).not.toContain('ignored');
  });

  it('stacks the two sides on small screens and puts them side by side from md', () => {
    const wrapper = mountCard();
    const row = wrapper.find('.flex');
    expect(row.classes()).toContain('flex-col');
    expect(row.classes()).toContain('md:flex-row');
  });

  it('keeps the card rounded as one piece: top side rounds the top, bottom side the bottom', () => {
    const wrapper = mountCard({ leftTestId: 'l', rightTestId: 'r' });
    expect(wrapper.find('[data-testid="l"]').classes()).toContain('rounded-t-3xl');
    expect(wrapper.find('[data-testid="r"]').classes()).toContain('rounded-b-3xl');
  });
});

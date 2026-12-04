import { mount } from '@vue/test-utils';
import { describe, it, expect, vi } from 'vitest';
import PrimaryButton from '@/components/PrimaryButton.vue';

describe('PrimaryButton', () => {
  it('renders its slot and passes attributes and listeners to the button', async () => {
    const onClick = vi.fn();
    const wrapper = mount(PrimaryButton, {
      attrs: { 'data-testid': 'save', class: 'ml-auto', onClick },
      slots: { default: 'Save' }
    });
    const button = wrapper.find('button');
    expect(button.text()).toBe('Save');
    expect(button.attributes('data-testid')).toBe('save');
    expect(button.classes()).toContain('ml-auto');
    await button.trigger('click');
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('is an outlined button with no orange fill', () => {
    const classes = mount(PrimaryButton).find('button').classes();
    expect(classes).toContain('border');
    expect(classes).toContain('bg-transparent');
    expect(classes.some(c => c.includes('bg-orange'))).toBe(false);
  });

  it('uses dark borders on paper and ivory borders on a dark surface', () => {
    const paper = mount(PrimaryButton, { props: { surface: 'paper' } }).find('button');
    expect(paper.classes()).toContain('border-dark');
    expect(paper.attributes('data-surface')).toBe('paper');
    const dark = mount(PrimaryButton, { props: { surface: 'dark' } }).find('button');
    expect(dark.classes()).toContain('border-ivory');
    expect(dark.attributes('data-surface')).toBe('dark');
  });

  it('is shorter for size sm', () => {
    const md = mount(PrimaryButton).find('button').classes();
    const sm = mount(PrimaryButton, { props: { size: 'sm' } })
      .find('button')
      .classes();
    expect(md).toContain('lg:h-10');
    expect(sm).toContain('lg:h-[30px]');
  });

  it('does not call the click handler when disabled', async () => {
    const onClick = vi.fn();
    const wrapper = mount(PrimaryButton, { attrs: { disabled: true, onClick } });
    expect(wrapper.find('button').attributes('disabled')).toBeDefined();
    await wrapper.find('button').trigger('click');
    expect(onClick).not.toHaveBeenCalled();
  });

  it('is 4rem wide by default and full width on small screens with block', () => {
    expect(mount(PrimaryButton).find('button').classes()).toContain('w-16');
    const block = mount(PrimaryButton, { props: { block: true } })
      .find('button')
      .classes();
    expect(block).toContain('w-full');
    expect(block).toContain('md:w-16');
    expect(block).not.toContain('w-16');
  });
});

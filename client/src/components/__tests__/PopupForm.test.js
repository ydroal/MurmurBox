import { mount } from '@vue/test-utils';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import PopupForm from '@/components/PopupForm.vue';

describe('PopupForm.vue Tests', () => {
  let wrapper;

  beforeEach(() => {
    wrapper = mount(PopupForm, {
      props: {
        isVisible: true,
        title: 'Add Comment',
        placeholder: 'コメントを入力してください',
        inputText: 'Test text'
      }
    });
  });

  it('should render when isVisible is true', () => {
    expect(wrapper.isVisible()).toBe(true);
  });

  it('should not render when isVisible is false', async () => {
    await wrapper.setProps({ isVisible: false });
    expect(wrapper.isVisible()).toBe(false);
  });

  it('should display the correct title', () => {
    const title = wrapper.find('h3');
    expect(title.text()).toBe('Add Comment');
  });

  it('should set the correct placeholder', () => {
    const textarea = wrapper.find('textarea');
    expect(textarea.attributes('placeholder')).toBe('コメントを入力してください');
  });

  it('should emit submit event with correct input when Post button is clicked', async () => {
    const textarea = wrapper.find('textarea');
    await textarea.setValue('New input');
    await wrapper.vm.$nextTick();

    const postButton = wrapper.find('button[data-surface]');
    await postButton.trigger('click');
    await wrapper.vm.$nextTick();

    // コンポーネントから発火されたすべてのイベントを取得
    const emitted = wrapper.emitted();

    expect(emitted).toHaveProperty('submit');
    // submitイベントの引数が期待通りか確認
    expect(wrapper.emitted('submit')[0]).toEqual(['New input']);
    expect(wrapper.vm.localInputText).toBe('');
  });

  it('should not emit submit event if input is empty', async () => {
    const textarea = wrapper.find('textarea');
    await textarea.setValue('');
    await wrapper.vm.$nextTick();

    const postButton = wrapper.find('button[data-surface]');
    await postButton.trigger('click');
    await wrapper.vm.$nextTick();

    const emitted = wrapper.emitted();
    // submitイベントが発火されていないことを確認
    expect(emitted).not.toHaveProperty('submit');
  });

  it('should emit close event when close button is clicked', async () => {
    const closeButton = wrapper.find('button');
    await closeButton.trigger('click');
    const emitted = wrapper.emitted();
    expect(emitted).toHaveProperty('close');
    expect(emitted.close[0]).toEqual([]);
  });
});

describe('PopupForm.vue as a bottom sheet on small screens', () => {
  const mountSheet = async (props = {}) => {
    window.matchMedia = vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    }));
    const wrapper = mount(PopupForm, {
      attachTo: document.body,
      props: {
        isVisible: true,
        title: 'Add Correction',
        placeholder: '添削を入力してください',
        inputText: '',
        subtitle: 'Alice さんの日記への添削',
        ...props
      }
    });
    await wrapper.vm.$nextTick(); // マウント後にメディアクエリを読んで、シートの表示に切り替わる
    return wrapper;
  };

  afterEach(() => {
    delete window.matchMedia;
    delete window.visualViewport;
    document.body.innerHTML = '';
  });

  it('renders a dialog sheet with the title, subtitle and a 16px+ textarea', async () => {
    const wrapper = await mountSheet();
    expect(wrapper.find('[data-testid="popup-sheet"]').exists()).toBe(true);
    expect(wrapper.find('[role="dialog"]').attributes('aria-modal')).toBe('true');
    expect(wrapper.find('h3').text()).toBe('Add Correction');
    expect(wrapper.text()).toContain('Alice さんの日記への添削');
    expect(wrapper.find('textarea').classes()).toContain('text-base');
    wrapper.unmount();
  });

  it('closes from the close button, the backdrop and the Escape key', async () => {
    const wrapper = await mountSheet();
    await wrapper.find('button[aria-label="閉じる"]').trigger('click');
    await wrapper.find('[data-testid="popup-backdrop"]').trigger('click');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(wrapper.emitted('close').length).toBe(3);
    wrapper.unmount();
  });

  it('ignores other keys', async () => {
    const wrapper = await mountSheet();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(wrapper.emitted('close')).toBeUndefined();
    wrapper.unmount();
  });

  it('submits the text from the Post button and ignores empty text', async () => {
    const wrapper = await mountSheet();
    const post = wrapper.findAll('button').find(b => b.text() === 'Post');
    await post.trigger('click');
    expect(wrapper.emitted('submit')).toBeUndefined();

    await wrapper.find('textarea').setValue('Better');
    await post.trigger('click');
    expect(wrapper.emitted('submit')[0]).toEqual(['Better']);
    wrapper.unmount();
  });

  it('lifts the sheet above the keyboard using the visual viewport', async () => {
    const listeners = {};
    window.visualViewport = {
      height: 400,
      offsetTop: 0,
      addEventListener: (name, fn) => (listeners[name] = fn),
      removeEventListener: vi.fn()
    };
    Object.defineProperty(window, 'innerHeight', { value: 700, configurable: true });
    const wrapper = await mountSheet();
    listeners.resize();
    await wrapper.vm.$nextTick();
    expect(wrapper.find('[data-testid="popup-sheet"]').attributes('style')).toContain('bottom: 300px');
    wrapper.unmount();
  });

  it('stops listening for Escape after unmount', async () => {
    const wrapper = await mountSheet();
    wrapper.unmount();
    expect(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))).not.toThrow();
  });

  it('keeps the original popup on tablet and desktop', () => {
    window.matchMedia = vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const wrapper = mount(PopupForm, {
      props: { isVisible: true, title: 'Add Comment', placeholder: '', inputText: '' }
    });
    expect(wrapper.find('[data-testid="popup-sheet"]').exists()).toBe(false);
    expect(wrapper.find('.max-w-lg').exists()).toBe(true);
  });
});

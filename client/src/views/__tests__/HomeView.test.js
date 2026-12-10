import { mount } from '@vue/test-utils';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Home from '@/views/HomeView.vue';
import axiosInstance from '@/axios.js';

vi.mock('@/stores/user', () => ({
  useUserStore: vi.fn(() => ({
    isLoggedIn: false // 初期値はfalse
  }))
}));

vi.mock('@/stores/loginModal', () => ({
  useLoginModalStore: vi.fn(() => ({
    isOpen: false
  }))
}));

vi.mock('@/axios.js', () => ({
  default: {
    post: vi.fn(() =>
      Promise.resolve({
        data: {
          frText: 'Bonjour!',
          aiText: 'AI created text'
        }
      })
    )
  }
}));

describe('Home.vue Tests', () => {
  let wrapper;

  beforeEach(() => {
    wrapper = mount(Home);
  });

  it('should display the correct title before and after posting', async () => {
    const title = wrapper.find('h2');
    expect(title.text()).toBe('日記を書く。');

    // 日記投稿後のタイトルを確認
    wrapper.vm.isPosted = true;
    await wrapper.vm.$nextTick();
    expect(title.text()).toBe('AIの作成した日記と比べてみよう');
  });

  it('should display a tooltip when hovering over the correction checkbox if the user is not logged in', async () => {
    const checkboxLabel = wrapper.find('label[for="user-correction-checkbox"]');
    await checkboxLabel.trigger('mouseover');

    // ツールチップの表示を確認
    const tooltip = wrapper.find('.tooltip');
    expect(tooltip.exists()).toBe(true);
    expect(tooltip.text()).toContain('ユーザー添削にはログインが必要です。');
  });

  it('keeps the tooltip open after hover then click, and closes it on an outside click', async () => {
    const label = wrapper.find('label[for="user-correction-checkbox"]');
    const tooltip = () => wrapper.find('.tooltip').element.parentElement;
    await label.trigger('mouseover');
    await label.trigger('click'); // タップ(mouseover → click)で消えない
    await label.trigger('mouseleave');
    expect(tooltip().style.display).not.toBe('none');

    document.body.click(); // 外側をクリックすると閉じる
    await wrapper.vm.$nextTick();
    expect(tooltip().style.display).toBe('none');
  });

  it('closes a pinned tooltip when the label is clicked again', async () => {
    const label = wrapper.find('label[for="user-correction-checkbox"]');
    const tooltip = () => wrapper.find('.tooltip').element.parentElement;
    await label.trigger('click');
    expect(tooltip().style.display).not.toBe('none');
    await label.trigger('click');
    expect(tooltip().style.display).toBe('none');
  });

  it('should post a diary when the post button is clicked', async () => {
    wrapper.vm.jpText = 'こんにちは';
    wrapper.vm.frText = 'Bonjour';
    wrapper.vm.privacyLevel = false;
    wrapper.vm.revisionRequested = false;

    await wrapper.vm.$nextTick();

    const postButton = wrapper.find('button');
    await postButton.trigger('click');

    expect(axiosInstance.post).toHaveBeenCalledWith('/post', {
      jpText: 'こんにちは',
      frText: 'Bonjour',
      privacyLevel: false,
      revisionRequested: false
    });

    expect(wrapper.vm.frText).toBe('Bonjour!');
    expect(wrapper.vm.aiText).toBe('AI created text');
    expect(wrapper.vm.isPosted).toBe(true);
  });

  it('should show both results in scrollable panes after posting', async () => {
    wrapper.vm.frText = 'Bonjour '.repeat(300);
    wrapper.vm.aiText = 'Salut '.repeat(300);
    wrapper.vm.isPosted = true;
    await wrapper.vm.$nextTick();

    expect(wrapper.findAll('textarea').length).toBe(0);
    const panes = wrapper.findAll('.container');
    expect(panes.length).toBe(2);
    // どちらの面も本文を #scrollbar で包み、全文が DOM にある(はみ出した分はスクロールして読める)
    expect(panes[0].find('#scrollbar').text()).toContain('Bonjour');
    expect(panes[1].find('#scrollbar').text()).toContain('Salut');
    expect(panes[0].text().length).toBeGreaterThan(2000);
  });

  it('should disable the post button and show Posting… while the request is pending', async () => {
    let finish;
    axiosInstance.post.mockImplementationOnce(
      () =>
        new Promise(resolve => {
          finish = () => resolve({ data: { frText: 'Bonjour!', aiText: 'AI' } });
        })
    );
    axiosInstance.post.mockClear();
    const button = wrapper.find('button');
    expect(button.text()).toBe('Post');

    await button.trigger('click');
    expect(wrapper.find('button').text()).toBe('Posting…');
    expect(wrapper.find('button').attributes('disabled')).toBeDefined();

    // 送信中にもう一度押しても、二重には送られない
    await wrapper.find('button').trigger('click');
    expect(axiosInstance.post).toHaveBeenCalledTimes(1);

    finish();
    await new Promise(resolve => setTimeout(resolve));
    await wrapper.vm.$nextTick();
    expect(wrapper.vm.isPosted).toBe(true);
  });

  it('should re-enable the post button when posting fails', async () => {
    axiosInstance.post.mockRejectedValueOnce(new Error('network'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const button = wrapper.find('button');
    await button.trigger('click');
    await new Promise(resolve => setTimeout(resolve));
    await wrapper.vm.$nextTick();
    expect(wrapper.find('button').text()).toBe('Post');
    expect(wrapper.find('button').attributes('disabled')).toBeUndefined();
    expect(wrapper.vm.isPosted).toBe(false);
  });
});

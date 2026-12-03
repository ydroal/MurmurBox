import { mount } from '@vue/test-utils';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createRouter, createWebHistory } from 'vue-router';
import { createPinia, setActivePinia } from 'pinia';
import { usePostsStore } from '@/stores/posts';
import FooterTab from '@/components/FooterTab.vue';

// モック用ルート設定
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: { template: '<div>Home</div>' } },
    { path: '/account', component: { template: '<div>Account</div>' } },
    { path: '/dico', component: { template: '<div>Dico</div>' } }
  ]
});

describe('FooterTab.vue Tests', () => {
  let wrapper;
  let postsStore;

  beforeEach(async () => {
    setActivePinia(createPinia());
    postsStore = usePostsStore();
    postsStore.newRevisionCount = 5; // モックデータ設定
    wrapper = mount(FooterTab, {
      global: {
        plugins: [router]
      }
    });
  });

  it('should render the correct number of tabs', () => {
    const tabs = wrapper.findAll('.tab');
    expect(tabs.length).toBe(6);
  });

  it('should render the notification badge when new revisions are present', () => {
    const badge = wrapper.find('.bg-orange');
    expect(badge.exists()).toBe(true);
    expect(badge.text()).toBe('5');
  });

  it('should navigate to the correct routes', async () => {
    const accountLink = wrapper.find('a[href="/account"]');
    expect(accountLink.exists()).toBe(true);
  });

  it('should add the active class when the current route is the active route', async () => {
    await router.push('/dico');
    await router.isReady();
    const dicoLink = wrapper.find('a[href="/dico"]');
    expect(dicoLink.classes()).toContain('active');
  });

  it('should hide the nav on small screens while a text field has focus', async () => {
    const footer = wrapper.find('footer');
    const textarea = document.createElement('textarea');
    document.body.appendChild(textarea);

    textarea.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await wrapper.vm.$nextTick();
    expect(footer.classes()).toContain('max-md:hidden');

    textarea.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await wrapper.vm.$nextTick();
    expect(footer.classes()).not.toContain('max-md:hidden');

    textarea.remove();
  });

  it('should not hide the nav when a non-text element has focus', async () => {
    const button = document.createElement('button');
    document.body.appendChild(button);
    button.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await wrapper.vm.$nextTick();
    expect(wrapper.find('footer').classes()).not.toContain('max-md:hidden');
    button.remove();
  });

  it('should also hide the nav for an input element', async () => {
    const input = document.createElement('input');
    document.body.appendChild(input);
    input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await wrapper.vm.$nextTick();
    expect(wrapper.find('footer').classes()).toContain('max-md:hidden');
    input.remove();
  });

  it('should stop listening for focus events after unmount', () => {
    const remove = vi.spyOn(document, 'removeEventListener');
    wrapper.unmount();
    const events = remove.mock.calls.map(call => call[0]);
    expect(events).toContain('focusin');
    expect(events).toContain('focusout');
    remove.mockRestore();
  });
});

import { mount } from '@vue/test-utils';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRouter, createWebHistory } from 'vue-router';
import DicoView from '@/views/DicoView.vue';
import axiosInstance from '@/axios.js';

vi.mock('@/axios.js', () => ({
  default: { post: vi.fn(() => Promise.resolve({ data: {} })) }
}));

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: { template: '<div />' } },
    { path: '/my-dico', component: { template: '<div />' } }
  ]
});

describe('DicoView', () => {
  let wrapper;

  beforeEach(() => {
    axiosInstance.post.mockClear();
    wrapper = mount(DicoView, { global: { plugins: [router] } });
  });

  it('shows the FR input first and the JP memo second', () => {
    const labels = wrapper.findAll('span.font-fr').map(el => el.text());
    expect(labels).toEqual(['FR', 'JP']);
    expect(wrapper.findAll('textarea').length).toBe(2);
  });

  it('adds a word with the Add button', async () => {
    const [fr, jp] = wrapper.findAll('textarea');
    await fr.setValue('amour');
    await jp.setValue('愛');
    const add = wrapper.find('button');
    expect(add.text()).toBe('Add');
    await add.trigger('click');
    expect(axiosInstance.post).toHaveBeenCalledWith('/dico', { term: 'amour', definition: '愛' });
  });

  it('links to My Dico both as a text link (mobile) and a tile (tablet and up)', () => {
    const links = wrapper.findAll('a[href="/my-dico"]');
    expect(links.length).toBe(2);
    expect(links[0].classes()).toContain('md:hidden');
    expect(links[0].text()).toContain('My Dico を見る');
    expect(links[1].classes()).toContain('hidden');
  });
});

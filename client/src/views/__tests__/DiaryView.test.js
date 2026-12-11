import { mount, flushPromises } from '@vue/test-utils';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRouter, createWebHistory } from 'vue-router';
import DiaryView from '@/views/DiaryView.vue';

const mockFetchMyPosts = vi.fn(() => Promise.resolve());
const mockPostsStore = {
  myPosts: [
    {
      postId: 1,
      username: 'Test User',
      profileImageUrl: null,
      createdAt: '2023-01-01T00:00:00Z',
      jpText: 'こんにちは',
      frText: 'Bonjour',
      commentCount: 2,
      correctionCount: 1,
      revisionRequested: true,
      privacyLevel: false
    }
  ],
  fetchMyPosts: mockFetchMyPosts,
  get revisionRequestedPosts() {
    return this.posts.filter(post => post.revisionRequested === true);
  },
  get userPosts() {
    return this.myPosts;
  }
};

vi.mock('@/stores/posts', () => ({
  usePostsStore: vi.fn(() => mockPostsStore)
}));

const mockUserStore = {
  user: {
    username: 'Test User',
    uid: '123'
  }
};

vi.mock('@/stores/user', () => ({
  useUserStore: vi.fn(() => mockUserStore)
}));

const mockLoginModalStore = {
  openModal: vi.fn()
};

vi.mock('@/stores/loginModal', () => ({
  useLoginModalStore: vi.fn(() => mockLoginModalStore)
}));

vi.mock('@/axios.js', () => ({
  default: {
    get: vi.fn(url => {
      if (url.includes('/comments/')) {
        return Promise.resolve({
          data: {
            comments: [
              {
                commentId: 1,
                username: 'commentuser',
                content: 'Great diary!',
                profileImageUrl: null,
                createdAt: '2023-01-01T01:00:00Z'
              }
            ]
          }
        });
      } else if (url.includes('/corrections/')) {
        return Promise.resolve({
          data: {
            corrections: [
              {
                correctionId: 1,
                username: 'correctuser',
                content: 'Correction!',
                profileImageUrl: null,
                createdAt: '2023-01-01T02:00:00Z'
              }
            ]
          }
        });
      }
      return Promise.reject(new Error('Not Found'));
    }),
    delete: vi.fn(() => Promise.resolve())
  }
}));

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: { template: '<div>Home</div>' } },
    { path: '/diary', component: { template: '<div>Diary</div>' } }
  ]
});

window.alert = vi.fn();

const mountComponent = () => {
  return mount(DiaryView, {
    global: {
      plugins: [router],
      mocks: {
        usePostsStore: () => mockPostsStore,
        useUserStore: () => mockUserStore,
        useLoginModalStore: () => mockLoginModalStore
      }
    }
  });
};

describe('DiaryView.vue Tests', () => {
  let wrapper;

  beforeEach(async () => {
    vi.clearAllMocks();

    wrapper = mountComponent();
    wrapper.vm.selectedDiary = mockPostsStore.myPosts[0];

    await flushPromises();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should open login modal if user is not logged in', async () => {
    mockUserStore.user = null;

    wrapper.unmount();
    wrapper = mountComponent();

    await flushPromises();

    expect(mockLoginModalStore.openModal).toHaveBeenCalled();
  });

  it('should display all diaries', async () => {
    await flushPromises();
    const diaries = wrapper.findAll('[data-testid="diaries"]');
    console.log(diaries);
    expect(diaries.length).toBe(1);
    expect(diaries[0].find('[data-testid="diary-date"]').text()).toContain('2023/01/01 00:00');
  });

  it('renders every diary with its postId as the list key', async () => {
    const original = mockPostsStore.myPosts;
    mockPostsStore.myPosts = [
      { ...original[0], postId: 'a', createdAt: '2023-01-02T00:00:00Z' },
      { ...original[0], postId: 'b', createdAt: '2023-01-01T00:00:00Z' }
    ];
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    wrapper.unmount();
    wrapper = mountComponent();
    await flushPromises();
    expect(wrapper.findAll('[data-testid="diaries"]').length).toBe(2);
    expect(warn.mock.calls.flat().join(' ')).not.toContain('key');
    mockPostsStore.myPosts = original;
  });

  it('highlights the selected row and labels the delete button', async () => {
    await flushPromises();
    const row = wrapper.find('[data-testid="diaries"]');
    expect(row.classes()).toContain('bg-dark/[0.07]');
    expect(row.find('[data-testid="delete-button"]').attributes('aria-label')).toBe('削除');
  });

  it('puts the language toggle above the card and switches JP/AI text', async () => {
    const html = wrapper.html();
    expect(html.indexOf('JP / FR')).toBeLessThan(html.indexOf('こんにちは'));
    await wrapper.find('input[value="ai"]').setValue(true);
    expect(wrapper.text()).toContain('AI');
  });

  it('shows only the navigation button that has a target', async () => {
    const original = mockPostsStore.myPosts;
    mockPostsStore.myPosts = [
      { ...original[0], postId: 'a', createdAt: '2023-01-02T00:00:00Z' },
      { ...original[0], postId: 'b', createdAt: '2023-01-01T00:00:00Z' }
    ];
    wrapper.unmount();
    wrapper = mountComponent();
    await flushPromises();
    wrapper.vm.selectedDiary = mockPostsStore.myPosts[0]; // 最新
    await flushPromises();
    expect(wrapper.text()).toContain('次の日記');
    expect(wrapper.text()).not.toContain('前の日記');
    mockPostsStore.myPosts = original;
  });

  describe('calendar', () => {
    const setPosts = posts => {
      mockPostsStore.myPosts = posts;
    };
    const remount = async () => {
      wrapper.unmount();
      wrapper = mountComponent();
      await flushPromises();
    };
    let original;
    beforeEach(() => {
      original = mockPostsStore.myPosts;
    });
    afterEach(() => {
      mockPostsStore.myPosts = original;
    });

    it('starts at the month of the newest diary and lists only that month', async () => {
      setPosts([
        { ...original[0], postId: 'a', createdAt: '2026-12-02T10:00:00Z' },
        { ...original[0], postId: 'b', createdAt: '2026-11-28T10:00:00Z' }
      ]);
      await remount();
      expect(wrapper.find('[data-testid="calendar-month"]').text()).toBe('2026年12月');
      expect(wrapper.findAll('[data-testid="diaries"]').length).toBe(1);
      expect(wrapper.find('[data-testid="month-summary"]').text()).toContain('12月の日記 1件');
    });

    it('switches the list when the month changes', async () => {
      setPosts([
        { ...original[0], postId: 'a', createdAt: '2026-12-02T10:00:00Z' },
        { ...original[0], postId: 'b', createdAt: '2026-11-28T10:00:00Z' }
      ]);
      await remount();
      await wrapper.find('[data-testid="calendar-prev"]').trigger('click');
      expect(wrapper.find('[data-testid="calendar-month"]').text()).toBe('2026年11月');
      expect(wrapper.findAll('[data-testid="diaries"]').length).toBe(1);
      expect(wrapper.find('[data-testid="month-summary"]').text()).toContain('11月の日記 1件');
    });

    it('selects the diary when a day is tapped', async () => {
      setPosts([
        { ...original[0], postId: 'a', jpText: '十二月', createdAt: '2026-12-02T10:00:00Z' },
        { ...original[0], postId: 'b', jpText: '十一月', createdAt: '2026-11-28T10:00:00Z' }
      ]);
      await remount();
      await wrapper.find('[data-testid="day-2026-12-02"]').trigger('click');
      expect(wrapper.vm.selectedDiary.postId).toBe('a');
      expect(wrapper.text()).toContain('十二月');
      expect(wrapper.find('[data-testid="day-2026-12-02"]').attributes('aria-pressed')).toBe('true');
    });

    it('follows the month when previous/next diary moves to another month', async () => {
      setPosts([
        { ...original[0], postId: 'a', createdAt: '2026-12-02T10:00:00Z' },
        { ...original[0], postId: 'b', createdAt: '2026-11-28T10:00:00Z' }
      ]);
      await remount();
      wrapper.vm.selectedDiary = mockPostsStore.myPosts[0];
      await flushPromises();
      wrapper.vm.showPreviousDiary();
      await flushPromises();
      expect(wrapper.find('[data-testid="calendar-month"]').text()).toBe('2026年11月');
    });

    it('does not break with no diaries', async () => {
      setPosts([]);
      await remount();
      expect(wrapper.findAll('[data-testid="diaries"]').length).toBe(0);
      expect(wrapper.find('[data-testid="month-summary"]').text()).toContain('0件');
    });

    it('shows two months and lists both when the screen is wide', async () => {
      const originalMatchMedia = window.matchMedia;
      window.matchMedia = vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
      try {
        setPosts([
          { ...original[0], postId: 'a', createdAt: '2026-12-02T10:00:00Z' },
          { ...original[0], postId: 'b', createdAt: '2026-11-28T10:00:00Z' },
          { ...original[0], postId: 'c', createdAt: '2026-10-05T10:00:00Z' }
        ]);
        await remount();
        expect(wrapper.findAll('[data-testid="calendar-month"]').map(m => m.text())).toEqual([
          '2026年11月',
          '2026年12月'
        ]);
        expect(wrapper.findAll('[data-testid="diaries"]').length).toBe(2);
        expect(wrapper.find('[data-testid="month-summary"]').text()).toContain('11〜12月の日記 2件');
      } finally {
        window.matchMedia = originalMatchMedia;
      }
    });

    it('follows media query changes and removes the listener on unmount', async () => {
      const originalMatchMedia = window.matchMedia;
      let listener;
      const removeEventListener = vi.fn();
      const mql = {
        matches: false,
        addEventListener: vi.fn((_, fn) => (listener = fn)),
        removeEventListener
      };
      window.matchMedia = vi.fn(() => mql);
      try {
        setPosts([
          { ...original[0], postId: 'a', createdAt: '2026-12-02T10:00:00Z' },
          { ...original[0], postId: 'b', createdAt: '2026-11-28T10:00:00Z' }
        ]);
        await remount();
        expect(wrapper.findAll('[data-testid="calendar-month"]').length).toBe(1);
        mql.matches = true;
        listener();
        await flushPromises();
        expect(wrapper.findAll('[data-testid="calendar-month"]').length).toBe(2);
        wrapper.unmount();
        expect(removeEventListener).toHaveBeenCalled();
      } finally {
        window.matchMedia = originalMatchMedia;
      }
    });

    it('moves to the next month with the next button', async () => {
      setPosts([
        { ...original[0], postId: 'a', createdAt: '2026-12-02T10:00:00Z' },
        { ...original[0], postId: 'b', createdAt: '2026-11-28T10:00:00Z' }
      ]);
      await remount();
      await wrapper.find('[data-testid="calendar-prev"]').trigger('click');
      await wrapper.find('[data-testid="calendar-next"]').trigger('click');
      expect(wrapper.find('[data-testid="calendar-month"]').text()).toBe('2026年12月');
    });

    it('lists every diary of a day but selects the newest one from the calendar', async () => {
      setPosts([
        { ...original[0], postId: 'late', jpText: '夜', createdAt: '2026-12-02T20:00:00Z' },
        { ...original[0], postId: 'early', jpText: '朝', createdAt: '2026-12-02T08:00:00Z' }
      ]);
      await remount();
      expect(wrapper.findAll('[data-testid="diaries"]').length).toBe(2);
      await wrapper.find('[data-testid="day-2026-12-02"]').trigger('click');
      expect(wrapper.vm.selectedDiary.postId).toBe('late');
    });
  });

  it('closes the detail pane when the selected diary is deleted', async () => {
    expect(wrapper.vm.selectedDiary).not.toBeNull();
    await wrapper.find('[data-testid="delete-button"]').trigger('click');
    await flushPromises();
    expect(wrapper.vm.selectedDiary).toBeNull();
  });

  it('should fetch and display comments when the comments link is clicked', async () => {
    const commentsLink = wrapper.find('[data-testid="comments-link"]');
    expect(commentsLink.exists()).toBe(true);
    await commentsLink.trigger('click');

    await flushPromises();

    const comments = wrapper.findAll('[data-testid="comment-item"]');
    expect(comments.length).toBe(1);
    expect(comments[0].find('[data-testid="commenter"]').text()).toBe('commentuser');
    expect(comments[0].find('.text-sm.text-dark').text()).toBe('Great diary!');
  });

  it('should fetch and display corrections when the corrections link is clicked', async () => {
    const correctionsLink = wrapper.find('[data-testid="corrections-link"]');
    expect(correctionsLink.exists()).toBe(true);
    await correctionsLink.trigger('click');

    await flushPromises();

    const corrections = wrapper.findAll('[data-testid="correction-item"]');
    expect(corrections.length).toBe(1);
    expect(corrections[0].find('[data-testid="corrector"]').text()).toBe('correctuser');
    expect(corrections[0].find('.text-sm.text-dark').text()).toBe('Correction!');
  });

  it('should delete diary when delete button is clicked', async () => {
    const deleteButton = wrapper.find('[data-testid="delete-button"]');
    expect(deleteButton.exists()).toBe(true);
    await deleteButton.trigger('click');

    await flushPromises();

    expect(mockFetchMyPosts).toHaveBeenCalled();
  });
});

import { mount } from '@vue/test-utils';
import { describe, it, expect, vi } from 'vitest';
import PostCard from '@/components/PostCard.vue';

vi.mock('@/axios.js', () => ({ default: { get: vi.fn(), post: vi.fn() } }));

const basePost = {
  postId: 'p1',
  username: 'Alice',
  profileImageUrl: null,
  createdAt: '2023-01-01T00:00:00Z',
  jpText: 'こんにちは',
  frText: 'Bonjour',
  commentCount: 0,
  correctionCount: 3,
  revisionRequested: true
};

const makePanel = (overrides = {}) => ({
  displayComments: false,
  displayCorrections: false,
  comments: [],
  corrections: [],
  isPopupVisible: false,
  currentMode: null,
  currentInputText: '',
  selectedPostId: null,
  togglePopup: vi.fn(),
  handleSubmit: vi.fn(),
  closePopup: vi.fn(),
  ...overrides
});

const mountCard = (post = {}, panel = makePanel()) =>
  mount(PostCard, { props: { post: { ...basePost, ...post }, panel } });

describe('PostCard', () => {
  it('shows the author, the texts and the correction count', () => {
    const wrapper = mountCard();
    expect(wrapper.find('.font-bold').text()).toBe('Alice');
    expect(wrapper.find('[data-testid="jp_post"]').text()).toBe('こんにちは');
    expect(wrapper.find('[data-testid="fr_post"]').text()).toBe('Bonjour');
    expect(wrapper.find('[data-testid="correction-button"]').text()).toBe('3');
  });

  it('uses the default avatar (a resolved asset, not an alias string) when there is no profile image', () => {
    const src = mountCard().find('img[alt="User Icon"]').attributes('src');
    expect(src).toBeTruthy();
    expect(src.startsWith('@/')).toBe(false);
  });

  it('uses the profile image when present', () => {
    const wrapper = mountCard({ profileImageUrl: 'https://example.com/a.png' });
    expect(wrapper.find('img[alt="User Icon"]').attributes('src')).toBe('https://example.com/a.png');
  });

  it('asks the panel to toggle comments and corrections', async () => {
    const panel = makePanel();
    const wrapper = mountCard({ commentCount: 2 }, panel);
    await wrapper.find('[data-testid="comment-button"]').trigger('click');
    expect(panel.togglePopup).toHaveBeenCalledWith('p1', 'comment', 2);
    await wrapper.find('[data-testid="correction-button"]').trigger('click');
    expect(panel.togglePopup).toHaveBeenCalledWith('p1', 'correction', 3);
  });

  it('shows comments only for the selected post', () => {
    const comments = [{ commentId: 'c1', username: 'Bob', content: 'Nice', createdAt: '2023-01-01T01:00:00Z' }];
    const other = mountCard({}, makePanel({ displayComments: true, selectedPostId: 'other', comments }));
    expect(other.findAll('[data-testid="comment-item"]').length).toBe(0);
    const selected = mountCard({}, makePanel({ displayComments: true, selectedPostId: 'p1', comments }));
    expect(selected.findAll('[data-testid="comment-item"]').length).toBe(1);
  });
});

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

  it('marks whether a correction was requested', () => {
    expect(mountCard({ revisionRequested: true }).find('.revision-request-true').exists()).toBe(true);
    const off = mountCard({ revisionRequested: false });
    expect(off.find('.revision-request-false').exists()).toBe(true);
    expect(off.find('.revision-request-true').exists()).toBe(false);
  });

  it('hides the count badges when the counts are 0 or missing', () => {
    const wrapper = mountCard({ commentCount: 0, correctionCount: undefined });
    expect(wrapper.find('[data-testid="comment-button"]').text()).toBe('');
    expect(wrapper.find('[data-testid="correction-button"]').text()).toBe('');
  });

  it('shows corrections only for the selected post, and an empty list shows no items', () => {
    const corrections = [{ correctionId: 'k1', username: 'Eve', content: 'Fix', createdAt: '2023-01-01T01:00:00Z' }];
    const other = mountCard({}, makePanel({ displayCorrections: true, selectedPostId: 'other', corrections }));
    expect(other.findAll('[data-testid="correction-item"]').length).toBe(0);
    const selected = mountCard({}, makePanel({ displayCorrections: true, selectedPostId: 'p1', corrections }));
    expect(selected.findAll('[data-testid="correction-item"]').length).toBe(1);
    const empty = mountCard({}, makePanel({ displayCorrections: true, selectedPostId: 'p1', corrections: [] }));
    expect(empty.findAll('[data-testid="correction-item"]').length).toBe(0);
    expect(empty.text()).toContain('添削');
  });

  it('shows the popup for the selected post and wires its events to the panel', async () => {
    const panel = makePanel({ isPopupVisible: true, selectedPostId: 'p1', currentMode: 'correction' });
    const wrapper = mountCard({}, panel);
    const popup = wrapper.findComponent({ name: 'PopupForm' });
    expect(popup.exists()).toBe(true);
    expect(popup.props('title')).toBe('Add Correction');
    popup.vm.$emit('submit', 'text');
    expect(panel.handleSubmit).toHaveBeenCalledWith('text');
    popup.vm.$emit('close');
    expect(panel.closePopup).toHaveBeenCalled();

    const notSelected = mountCard({}, makePanel({ isPopupVisible: true, selectedPostId: 'other' }));
    expect(notSelected.findComponent({ name: 'PopupForm' }).exists()).toBe(false);
  });

  it('shows a read-only "correction requested" note on mobile only when a correction was requested', () => {
    const on = mountCard({ revisionRequested: true });
    const note = on.find('span.md\\:hidden');
    expect(note.exists()).toBe(true);
    expect(note.text()).toContain('添削リクエストあり');
    expect(note.find('input').exists()).toBe(false);

    const off = mountCard({ revisionRequested: false });
    expect(off.text()).not.toContain('添削リクエストあり');
  });

  it('marks the open button with aria-pressed', () => {
    const closed = mountCard();
    expect(closed.find('[data-testid="comment-button"]').attributes('aria-pressed')).toBe('false');
    expect(closed.find('[data-testid="correction-button"]').attributes('aria-pressed')).toBe('false');

    const comments = mountCard({}, makePanel({ displayComments: true, selectedPostId: 'p1' }));
    expect(comments.find('[data-testid="comment-button"]').attributes('aria-pressed')).toBe('true');
    expect(comments.find('[data-testid="correction-button"]').attributes('aria-pressed')).toBe('false');

    const corrections = mountCard({}, makePanel({ displayCorrections: true, selectedPostId: 'p1' }));
    expect(corrections.find('[data-testid="correction-button"]').attributes('aria-pressed')).toBe('true');
  });

  it('does not mark the buttons of a post that is not selected', () => {
    const wrapper = mountCard({}, makePanel({ displayComments: true, selectedPostId: 'other' }));
    expect(wrapper.find('[data-testid="comment-button"]').attributes('aria-pressed')).toBe('false');
  });

  it('keeps exactly one post wrapper and gives icon buttons accessible names', () => {
    const wrapper = mountCard();
    expect(wrapper.findAll('.w-full.mb-4').length).toBe(1);
    expect(wrapper.find('[data-testid="comment-button"]').attributes('aria-label')).toBe('コメント');
    expect(wrapper.find('[data-testid="correction-button"]').attributes('aria-label')).toBe('添削');
  });
});

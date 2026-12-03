import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { flushPromises } from '@vue/test-utils';

const { mockGet, mockPost, mockStore } = vi.hoisted(() => ({
  mockGet: vi.fn(),
  mockPost: vi.fn(),
  mockStore: { allPosts: [] }
}));

vi.mock('@/axios', () => ({ default: { get: mockGet, post: mockPost } }));
vi.mock('@/stores/posts', () => ({ usePostsStore: () => mockStore }));

import { useCommentCorrectionPanel } from '@/composables/useCommentCorrectionPanel';

const comment = { commentId: 'c1', username: 'Bob', content: 'Nice' };
const correction = { correctionId: 'k1', username: 'Eve', content: 'Fix' };

beforeEach(() => {
  mockGet.mockReset();
  mockPost.mockReset();
  mockStore.allPosts = [
    { postId: 'p1', jpText: 'old1' },
    { postId: 'p2', jpText: 'old2' }
  ];
  mockGet.mockImplementation(url => {
    if (url.startsWith('/comments/')) return Promise.resolve({ data: { comments: [comment] } });
    if (url.startsWith('/corrections/')) return Promise.resolve({ data: { corrections: [correction] } });
    if (url.startsWith('/post-details/'))
      return Promise.resolve({ data: { postId: url.split('/')[2], jpText: 'new' } });
    return Promise.reject(new Error('unexpected ' + url));
  });
  mockPost.mockResolvedValue({});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useCommentCorrectionPanel: togglePopup', () => {
  it('opens the comments of a post and fetches them when the count is above 0', async () => {
    const panel = useCommentCorrectionPanel();
    await panel.togglePopup('p1', 'comment', 2);
    expect(panel.selectedPostId).toBe('p1');
    expect(panel.currentMode).toBe('comment');
    expect(panel.displayComments).toBe(true);
    expect(panel.displayCorrections).toBe(false);
    expect(panel.isPopupVisible).toBe(true);
    expect(mockGet).toHaveBeenCalledWith('/comments/p1');
    expect(panel.comments).toEqual([comment]);
  });

  it('opens corrections the same way', async () => {
    const panel = useCommentCorrectionPanel();
    await panel.togglePopup('p1', 'correction', 1);
    expect(panel.displayCorrections).toBe(true);
    expect(panel.displayComments).toBe(false);
    expect(mockGet).toHaveBeenCalledWith('/corrections/p1');
    expect(panel.corrections).toEqual([correction]);
  });

  it.each([0, undefined, null])('does not fetch when the count is %s', async count => {
    const panel = useCommentCorrectionPanel();
    await panel.togglePopup('p1', 'comment', count);
    expect(mockGet).not.toHaveBeenCalled();
    expect(panel.displayComments).toBe(true);
    expect(panel.isPopupVisible).toBe(true);
  });

  it('closes on the second click of the same post and mode, and reopens on the third', async () => {
    const panel = useCommentCorrectionPanel();
    await panel.togglePopup('p1', 'comment', 1);
    await panel.togglePopup('p1', 'comment', 1);
    expect(panel.displayComments).toBe(false);
    expect(panel.isPopupVisible).toBe(false);
    await panel.togglePopup('p1', 'comment', 1);
    expect(panel.displayComments).toBe(true);
    expect(panel.isPopupVisible).toBe(true);
  });

  it('switches from comments to corrections on the same post', async () => {
    const panel = useCommentCorrectionPanel();
    await panel.togglePopup('p1', 'comment', 1);
    await panel.togglePopup('p1', 'correction', 1);
    expect(panel.currentMode).toBe('correction');
    expect(panel.displayComments).toBe(false);
    expect(panel.displayCorrections).toBe(true);
  });

  it('switches to another post with the same mode', async () => {
    const panel = useCommentCorrectionPanel();
    await panel.togglePopup('p1', 'comment', 1);
    await panel.togglePopup('p2', 'comment', 1);
    expect(panel.selectedPostId).toBe('p2');
    expect(mockGet).toHaveBeenLastCalledWith('/comments/p2');
    expect(panel.displayComments).toBe(true);
  });

  it('falls back to an empty list when fetching fails', async () => {
    mockGet.mockRejectedValue(new Error('network'));
    const panel = useCommentCorrectionPanel();
    await panel.togglePopup('p1', 'comment', 1);
    expect(panel.comments).toEqual([]);
    await panel.togglePopup('p2', 'correction', 1);
    expect(panel.corrections).toEqual([]);
    expect(console.error).toHaveBeenCalled();
  });
});

describe('useCommentCorrectionPanel: handleSubmit', () => {
  it('posts a comment, refreshes the post and the list, and closes the popup', async () => {
    const panel = useCommentCorrectionPanel();
    await panel.togglePopup('p1', 'comment', 0);
    await panel.handleSubmit('Hello');
    await flushPromises();
    expect(mockPost).toHaveBeenCalledWith('/comments', { postId: 'p1', content: 'Hello' });
    expect(mockGet).toHaveBeenCalledWith('/post-details/p1');
    expect(mockGet).toHaveBeenCalledWith('/comments/p1');
    expect(mockStore.allPosts[0]).toEqual({ postId: 'p1', jpText: 'new' });
    expect(mockStore.allPosts[1].jpText).toBe('old2');
    expect(panel.isPopupVisible).toBe(false);
    expect(panel.displayComments).toBe(true);
  });

  it('posts a correction in correction mode', async () => {
    const panel = useCommentCorrectionPanel();
    await panel.togglePopup('p2', 'correction', 0);
    await panel.handleSubmit('Better');
    await flushPromises();
    expect(mockPost).toHaveBeenCalledWith('/corrections', { postId: 'p2', content: 'Better' });
    expect(mockGet).toHaveBeenCalledWith('/corrections/p2');
    expect(panel.displayCorrections).toBe(true);
    expect(panel.isPopupVisible).toBe(false);
  });

  it('still closes the popup and leaves the store alone when the POST fails', async () => {
    mockPost.mockRejectedValue(new Error('boom'));
    const panel = useCommentCorrectionPanel();
    await panel.togglePopup('p1', 'comment', 0);
    await panel.handleSubmit('Hello');
    await flushPromises();
    expect(mockGet).not.toHaveBeenCalledWith('/post-details/p1');
    expect(mockStore.allPosts[0].jpText).toBe('old1');
    expect(panel.isPopupVisible).toBe(false);
  });

  it('leaves the store alone when the post is not in it', async () => {
    mockStore.allPosts = [{ postId: 'other', jpText: 'keep' }];
    const panel = useCommentCorrectionPanel();
    await panel.togglePopup('p1', 'comment', 0);
    await panel.handleSubmit('Hello');
    await flushPromises();
    expect(mockStore.allPosts).toEqual([{ postId: 'other', jpText: 'keep' }]);
  });

  it('leaves the store alone when loading the post details fails', async () => {
    mockGet.mockImplementation(url =>
      url.startsWith('/post-details/') ? Promise.reject(new Error('x')) : Promise.resolve({ data: { comments: [] } })
    );
    const panel = useCommentCorrectionPanel();
    await panel.togglePopup('p1', 'comment', 0);
    await panel.handleSubmit('Hello');
    await flushPromises();
    expect(mockStore.allPosts[0].jpText).toBe('old1');
  });
});

describe('useCommentCorrectionPanel: closePopup', () => {
  it('hides the popup', async () => {
    const panel = useCommentCorrectionPanel();
    await panel.togglePopup('p1', 'comment', 0);
    panel.closePopup();
    expect(panel.isPopupVisible).toBe(false);
  });
});

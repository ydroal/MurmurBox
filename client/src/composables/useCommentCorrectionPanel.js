import { ref, reactive } from 'vue';
import { usePostsStore } from '@/stores/posts';
import axiosInstance from '@/axios';

// Feed と Edit me で共通の、コメント/添削パネルとポップアップの状態と操作。
// 投稿ごとの表示は PostCard が受け取る(reactive なので、テンプレートでは panel.xxx で ref が展開される)。
export function useCommentCorrectionPanel() {
  const postsStore = usePostsStore();
  const displayComments = ref(false);
  const displayCorrections = ref(false);
  const comments = ref([]);
  const corrections = ref([]);
  const isPopupVisible = ref(false);
  const currentMode = ref(null); // 'comment' または 'correction'
  const currentInputText = ref('');
  const selectedPostId = ref(null);

  const fetchCommentsForPost = async postId => {
    try {
      const res = await axiosInstance.get(`/comments/${postId}`);
      comments.value = res.data.comments;
    } catch (error) {
      console.error(`Failed to fetch comments ${postId}:`, error);
      comments.value = [];
    }
  };

  const fetchCorrectionsForPost = async postId => {
    try {
      const res = await axiosInstance.get(`/corrections/${postId}`);
      corrections.value = res.data.corrections;
    } catch (error) {
      console.error(`Failed to fetch corrections ${postId}:`, error);
      corrections.value = [];
    }
  };

  // Updateしたポストだけを取得
  const updateSpecificPostDetails = async postId => {
    try {
      const res = await axiosInstance.get(`/post-details/${postId}`);
      const updatedPostDetails = res.data;

      const index = postsStore.allPosts.findIndex(post => post.postId === postId);
      if (index !== -1) {
        postsStore.allPosts[index] = updatedPostDetails;
      }
    } catch (error) {
      console.error(`Failed to update post details for ${postId}:`, error);
    }
  };

  const togglePopup = async (postId, mode, count) => {
    if (selectedPostId.value === postId && currentMode.value === mode) {
      if (mode === 'comment') {
        isPopupVisible.value = !displayComments.value;
        displayComments.value = !displayComments.value;
      } else {
        isPopupVisible.value = !displayCorrections.value;
        displayCorrections.value = !displayCorrections.value;
      }
    } else {
      currentMode.value = mode;
      selectedPostId.value = postId;
      isPopupVisible.value = true;
      if (mode === 'comment') {
        displayComments.value = true;
        displayCorrections.value = false;
        if (count > 0) {
          await fetchCommentsForPost(postId);
        }
      } else {
        displayCorrections.value = true;
        displayComments.value = false;
        if (count > 0) {
          await fetchCorrectionsForPost(postId);
        }
      }
    }
  };

  const sendComment = async (postId, content) => {
    try {
      await axiosInstance.post('/comments', { postId, content });
      await updateSpecificPostDetails(postId);
    } catch (error) {
      console.error('Error sending comment:', error);
    }
  };

  const sendCorrection = async (postId, content) => {
    try {
      await axiosInstance.post('/corrections', { postId, content });
      await updateSpecificPostDetails(postId);
    } catch (error) {
      console.error('Error sending correction:', error);
    }
  };

  const handleSubmit = async text => {
    if (currentMode.value === 'comment') {
      await sendComment(selectedPostId.value, text);
      // コメントリストを更新
      fetchCommentsForPost(selectedPostId.value);
      displayComments.value = true; // コメント表示を維持
    } else {
      await sendCorrection(selectedPostId.value, text);
      // 添削リストを更新
      fetchCorrectionsForPost(selectedPostId.value);
      displayCorrections.value = true; // 添削表示を維持
    }
    isPopupVisible.value = false; // ポップアップを閉じる
  };

  const closePopup = () => {
    isPopupVisible.value = false;
  };

  return reactive({
    displayComments,
    displayCorrections,
    comments,
    corrections,
    isPopupVisible,
    currentMode,
    currentInputText,
    selectedPostId,
    togglePopup,
    handleSubmit,
    closePopup
  });
}

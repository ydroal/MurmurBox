<script setup>
import PopupForm from '@/components/PopupForm.vue';
import BilingualCard from '@/components/BilingualCard.vue';
import UserIcon from '@/assets/icons/icon_user.png';
import { formatDate, timeSince } from '@/utils/date';

// Feed と Edit me の投稿 1 件分。コメント/添削パネルの状態は、親が useCommentCorrectionPanel() で作って渡す。
defineProps({
  post: { type: Object, required: true },
  panel: { type: Object, required: true }
});
</script>

<template>
  <div class="w-full mb-4">
    <div class="flex items-center">
      <div class="flex justify-start items-center space-x-1.5 mb-2 pl-1">
        <img :src="post.profileImageUrl || UserIcon" alt="User Icon" class="w-11 h-11 rounded-full object-cover" />
        <span class="text-dark font-bold">{{ post.username }}</span>
      </div>
      <span class="text-dark text-sm font-en ml-auto pr-2">{{ formatDate(post.createdAt) }}</span>
    </div>

    <BilingualCard
      left-label="JP"
      right-label="FR"
      :left-text="post.jpText"
      :right-text="post.frText"
      left-test-id="jp_post"
      right-test-id="fr_post"
      inner
      scrollable
    />
    <!-- 添削リクエスト -->
    <div class="flex justify-end items-center mt-3 mr-0.5">
      <div
        :class="{
          'revision-request-true': post.revisionRequested,
          'revision-request-false': !post.revisionRequested
        }"
      ></div>
      <!-- <div class="revision-request-true"></div> -->
      <span class="ml-[0.5em] text-sm font-jp text-dark">添削リクエスト</span>
    </div>

    <!-- 通知バッジ群 -->
    <div class="flex justify-end mt-1 mr-4 mb-2">
      <button
        type="button"
        class="relative inline-flex items-center p-3"
        @click="panel.togglePopup(post.postId, 'comment', post.commentCount)"
        data-testid="comment-button"
      >
        <img src="@/assets/icons/icon_comment.svg" alt="My dico" class="w-5 h-5" aria-hidden="true" />
        <div
          v-if="post.commentCount > 0"
          class="absolute inline-flex items-center justify-center w-5 h-5 text-[0.6rem] text-dark bg-orange rounded-full top-0 -end-[0.6rem]"
        >
          {{ post.commentCount }}
        </div>
      </button>
      <button
        type="button"
        class="relative inline-flex items-center p-3"
        @click="panel.togglePopup(post.postId, 'correction', post.correctionCount)"
        data-testid="correction-button"
      >
        <img src="@/assets/icons/icon_edited.svg" alt="My dico" class="w-5 h-5" aria-hidden="true" />
        <div
          v-if="post.correctionCount > 0"
          class="absolute inline-flex items-center justify-center w-5 h-5 text-[0.6rem] text-dark bg-orange rounded-full top-0 -end-[0.6rem]"
        >
          {{ post.correctionCount }}
        </div>
      </button>
    </div>

    <!-- コメントセクション -->
    <div v-if="panel.displayComments && panel.selectedPostId === post.postId" class="flex flex-col items-center">
      <p class="font-jp text-dark text-sm font-semibold text-center mb-4">コメント</p>
      <!-- コメントリスト表示 -->
      <div
        v-for="comment in panel.comments"
        :key="comment.commentId"
        class="flex justify-between w-1/2 py-6 px-4 mb-8 bg-white/50 rounded-3xl"
        data-testid="comment-item"
      >
        <div class="flex items-center space-x-4">
          <!-- ユーザーアイコン -->
          <img
            :src="comment.profileImageUrl || UserIcon"
            class="w-11 h-11 rounded-full object-cover"
            :alt="comment.username"
          />
          <!-- コメント内容 -->
          <div class="flex flex-col space-y-1">
            <span class="font-bold text-dark">{{ comment.username }}</span>
            <span class="text-sm text-dark">{{ comment.content }}</span>
          </div>
        </div>
        <div class="flex-none px-4 py-2 text-stone-600 text-xs md:text-sm">
          {{ timeSince(new Date(comment.createdAt)) }}
        </div>
      </div>
    </div>

    <!-- 添削セクション -->
    <div v-if="panel.displayCorrections && panel.selectedPostId === post.postId" class="flex flex-col items-center">
      <p class="font-jp text-dark text-sm font-semibold text-center mb-4">添削</p>
      <!-- 添削リスト表示 -->
      <div
        v-for="correction in panel.corrections"
        :key="correction.correctionId"
        class="flex justify-between w-1/2 py-6 px-4 mb-8 bg-white/50 rounded-3xl"
        data-testid="correction-item"
      >
        <div class="flex items-center space-x-4">
          <!-- ユーザーアイコン -->
          <img
            :src="correction.profileImageUrl || UserIcon"
            class="w-11 h-11 rounded-full object-cover"
            :alt="correction.username"
          />
          <!-- 添削内容 -->
          <div class="flex flex-col space-y-1">
            <span class="font-bold text-dark">{{ correction.username }}</span>
            <span class="text-sm text-dark">{{ correction.content }}</span>
          </div>
        </div>
        <div class="flex-none px-4 py-2 text-stone-600 text-xs md:text-sm">
          {{ timeSince(new Date(correction.createdAt)) }}
        </div>
      </div>
    </div>

    <!-- ポップアップ -->
    <div v-if="panel.isPopupVisible && panel.selectedPostId === post.postId">
      <PopupForm
        :isVisible="panel.isPopupVisible"
        :title="panel.currentMode === 'comment' ? 'Add Comment' : 'Add Correction'"
        :placeholder="panel.currentMode === 'comment' ? 'コメントを入力してください' : '添削を入力してください'"
        :inputText="panel.currentInputText"
        @close="panel.closePopup"
        @submit="panel.handleSubmit"
      />
    </div>
  </div>
</template>

<style scoped>
.revision-request-true {
  width: 17px;
  height: 17px;
  background-color: var(--custom-orange);
  border: none;
  border-radius: 3px;
  position: relative; /* ポジショニングの基点となる */
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px; /* チェックマークのサイズを調整 */
}

.revision-request-true::after {
  content: '✓'; /* チェックマーク */
  color: white; /* チェックマークの色 */
  font-weight: bold;
}

.revision-request-false {
  width: 17px;
  height: 17px;
  background-color: transparent;
  border: solid var(--custom-dark);
  border-radius: 3px;
}
</style>

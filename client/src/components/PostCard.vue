<script setup>
import PopupForm from '@/components/PopupForm.vue';
import BilingualCard from '@/components/BilingualCard.vue';
import { formatDate, timeSince } from '@/utils/date';
import UserAvatar from '@/components/UserAvatar.vue';

// Feed と Edit me の投稿 1 件分。コメント/添削パネルの状態は、親が useCommentCorrectionPanel() で作って渡す。
const props = defineProps({
  post: { type: Object, required: true },
  panel: { type: Object, required: true }
});

// この投稿のコメント(または添削)が開いているか
const isOpen = mode => {
  const { panel, post } = props;
  const shown = mode === 'comment' ? panel.displayComments : panel.displayCorrections;
  return Boolean(shown) && panel.selectedPostId === post.postId;
};
</script>

<template>
  <div class="w-full mb-4">
    <div class="flex items-center">
      <div class="flex justify-start items-center space-x-1.5 mb-2 pl-1">
        <UserAvatar
          :src="post.profileImageUrl"
          alt="User Icon"
          class="w-10 h-10 md:w-11 md:h-11 rounded-full object-cover"
        />
        <span class="text-dark font-bold text-[15px] md:text-base">{{ post.username }}</span>
      </div>
      <span class="text-dark text-xs md:text-sm font-en ml-auto pr-2">{{ formatDate(post.createdAt) }}</span>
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
    <!-- スマホは 1 行(左: 添削リクエストあり、右: アイコンボタン)。md 以上は従来の 2 段 -->
    <div class="flex items-center md:block mt-2 md:mt-0">
      <!-- 添削リクエスト(スマホ。読むだけの表示なのでチェックボックスにしない) -->
      <span v-if="post.revisionRequested" class="md:hidden text-xs font-jp text-dark">✓ 添削リクエストあり</span>
      <!-- 添削リクエスト(md 以上) -->
      <div class="hidden md:flex justify-end items-center mt-3 mr-0.5">
        <div
          :class="{
            'revision-request-true': post.revisionRequested,
            'revision-request-false': !post.revisionRequested
          }"
        ></div>
        <span class="ml-[0.5em] text-sm font-jp text-dark">添削リクエスト</span>
      </div>

      <!-- 通知バッジ群 -->
      <div class="flex justify-end ml-auto md:ml-0 md:mt-1 md:mr-4 md:mb-2">
        <button
          type="button"
          class="relative inline-flex items-center justify-center w-11 h-11 md:w-auto md:h-auto md:p-3"
          :class="{ 'bg-dark/10 rounded-xl lg:bg-transparent': isOpen('comment') }"
          :aria-pressed="isOpen('comment')"
          :aria-label="'コメント'"
          @click="panel.togglePopup(post.postId, 'comment', post.commentCount)"
          data-testid="comment-button"
        >
          <img src="@/assets/icons/icon_comment.svg" alt="" class="w-5 h-5" aria-hidden="true" />
          <div
            v-if="post.commentCount > 0"
            class="absolute inline-flex items-center justify-center w-5 h-5 text-[0.6rem] text-dark bg-orange rounded-full top-0 -end-[0.6rem] md:-end-[0.6rem] end-0"
          >
            {{ post.commentCount }}
          </div>
        </button>
        <button
          type="button"
          class="relative inline-flex items-center justify-center w-11 h-11 md:w-auto md:h-auto md:p-3"
          :class="{ 'bg-dark/10 rounded-xl lg:bg-transparent': isOpen('correction') }"
          :aria-pressed="isOpen('correction')"
          :aria-label="'添削'"
          @click="panel.togglePopup(post.postId, 'correction', post.correctionCount)"
          data-testid="correction-button"
        >
          <img src="@/assets/icons/icon_edited.svg" alt="" class="w-5 h-5" aria-hidden="true" />
          <div
            v-if="post.correctionCount > 0"
            class="absolute inline-flex items-center justify-center w-5 h-5 text-[0.6rem] text-dark bg-orange rounded-full top-0 -end-[0.6rem] md:-end-[0.6rem] end-0"
          >
            {{ post.correctionCount }}
          </div>
        </button>
      </div>
    </div>

    <!-- コメントセクション -->
    <div v-if="panel.displayComments && panel.selectedPostId === post.postId" class="flex flex-col items-center">
      <p class="font-jp text-dark text-sm font-semibold text-center mb-4">コメント</p>
      <!-- コメントリスト表示 -->
      <div
        v-for="comment in panel.comments"
        :key="comment.commentId"
        class="flex justify-between w-full md:w-1/2 py-6 px-4 mb-4 md:mb-8 bg-white/50 rounded-3xl"
        data-testid="comment-item"
      >
        <div class="flex items-start md:items-center space-x-4">
          <!-- ユーザーアイコン -->
          <UserAvatar
            :src="comment.profileImageUrl"
            class="w-8 h-8 md:w-11 md:h-11 rounded-full object-cover"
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
        class="flex justify-between w-full md:w-1/2 py-6 px-4 mb-4 md:mb-8 bg-white/50 rounded-3xl"
        data-testid="correction-item"
      >
        <div class="flex items-start md:items-center space-x-4">
          <!-- ユーザーアイコン -->
          <UserAvatar
            :src="correction.profileImageUrl"
            class="w-8 h-8 md:w-11 md:h-11 rounded-full object-cover"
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
        :subtitle="`${post.username} さんの日記への${panel.currentMode === 'comment' ? 'コメント' : '添削'}`"
        :inputText="panel.currentInputText"
        @close="panel.closePopup"
        @submit="panel.handleSubmit"
      />
    </div>
    <!-- 投稿と投稿の間(スマホは 44px) -->
    <div class="h-7 md:hidden"></div>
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

<script setup>
import { onMounted, computed } from 'vue';
import { usePostsStore } from '@/stores/posts';
import { useUserStore } from '@/stores/user';
import PostCard from '@/components/PostCard.vue';
import { useCommentCorrectionPanel } from '@/composables/useCommentCorrectionPanel';

const userStore = useUserStore();
const postsStore = usePostsStore();
const posts = computed(() => postsStore.revisionRequestedPosts);
const panel = useCommentCorrectionPanel();

onMounted(async () => {
  // postsStore にポストデータが存在しない場合のみフェッチ
  if (!postsStore.posts.length) {
    await postsStore.fetchPostsWithDetail();
  }
  await userStore.updateLastVisitedEditMe(); // 最終訪問日を更新
});
</script>

<template>
  <div class="pt-14 md:pt-[104px] lg:pt-24 px-0 md:px-4 lg:px-5">
    <h2 class="font-jp text-dark text-base font-light text-center mb-1">添削リクエスト一覧</h2>
    <p class="font-jp text-dark text-xs text-center mb-6 md:mb-12">添削してあげることで勉強になるよ</p>

    <!-- 日記の表示 -->
    <PostCard v-for="post in posts" :key="post.postId" :post="post" :panel="panel" />
  </div>
</template>

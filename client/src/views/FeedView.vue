<script setup>
import { onMounted, computed } from 'vue';
import { usePostsStore } from '@/stores/posts';
import { useUserStore } from '@/stores/user';
import { useLoginModalStore } from '@/stores/loginModal';
import PostCard from '@/components/PostCard.vue';
import { useCommentCorrectionPanel } from '@/composables/useCommentCorrectionPanel';

const userStore = useUserStore();
const postsStore = usePostsStore();
const loginModalStore = useLoginModalStore();
const posts = computed(() => postsStore.allPosts);
const panel = useCommentCorrectionPanel();

onMounted(async () => {
  if (userStore.isLoggedIn) {
    await postsStore.fetchPostsWithDetail();
  } else {
    loginModalStore.openModal();
  }
});
</script>

<template>
  <div class="pt-14 md:pt-[104px] lg:pt-24 px-0 md:px-4 lg:px-5">
    <h2 class="font-jp text-dark text-base font-light text-center mb-1">みんなの日記</h2>
    <p class="font-jp text-dark text-xs text-center mb-6 md:mb-12">コメントや日記の添削をしよう。</p>

    <!-- 日記の表示 -->
    <PostCard v-for="post in posts" :key="post.postId" :post="post" :panel="panel" />
  </div>
</template>

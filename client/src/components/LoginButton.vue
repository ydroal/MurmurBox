<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useLoginModalStore } from '@/stores/loginModal';
import { useUserStore } from '@/stores/user';

const loginModalStore = useLoginModalStore();
const userStore = useUserStore();

const isUserLoggedIn = computed(() => userStore.isLoggedIn);
const router = useRouter();

const login = () => {
  loginModalStore.openModal(); // openModalアクションを呼び出してログインモーダルを表示
};

const logout = () => {
  userStore.logout();
  router.push('/');
};
</script>

<template>
  <div>
    <!-- スマホ・タブレットはアイコンボタン(44px)、PC(lg)は従来の二重線のピル。
         PC の二重線は outline ではなく疑似要素で描く(フォーカス用の outline の指定と干渉しないため) -->
    <button
      type="button"
      :aria-label="isUserLoggedIn ? 'ログアウト' : 'ログイン'"
      class="relative flex items-center justify-center w-11 h-11 text-dark lg:mr-5 lg:mt-0.5 lg:w-[3.8rem] lg:h-[1.4rem] lg:bg-dark lg:font-en lg:text-sm lg:leading-5 lg:rounded-xl lg:text-ivory lg:hover:bg-dark50 lg:after:content-[''] lg:after:absolute lg:after:-inset-1 lg:after:rounded-2xl lg:after:border lg:after:border-dark lg:after:pointer-events-none"
      @click="isUserLoggedIn ? logout() : login()"
    >
      <svg
        class="lg:hidden"
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <template v-if="isUserLoggedIn">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="M16 17l5-5-5-5M21 12H9" />
        </template>
        <template v-else>
          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
          <path d="M10 17l5-5-5-5M15 12H3" />
        </template>
      </svg>
      <span class="hidden lg:inline">{{ isUserLoggedIn ? 'Log out' : 'Log in' }}</span>
    </button>
  </div>
</template>

<script setup>
import DateBox from './DateBox.vue';
import LoginButton from './LoginButton.vue';
</script>

<template>
  <header
    class="h-14 md:h-[104px] lg:h-32 flex justify-between items-center md:items-start px-3 md:px-8 lg:px-16 py-0 md:py-2 lg:py-5 fixed top-0 left-0 right-0 z-30"
  >
    <router-link to="/">
      <img src="@/assets/logo.svg" alt="MurmurBox Logo" class="logo" />
    </router-link>
    <!-- ログインボタンとカレンダーを囲むコンテナ -->
    <div class="flex items-center md:items-start gap-1 md:gap-4 lg:gap-0">
      <LoginButton />
      <DateBox />
    </div>
  </header>
</template>

<style scoped>
header {
  background-image: url('@/assets/images/background.png');
  background-repeat: repeat;
  background-attachment: fixed;
}
.logo {
  width: 93%;
}
</style>

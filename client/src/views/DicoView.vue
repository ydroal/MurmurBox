<script setup>
import { ref } from 'vue';
import axiosInstance from '@/axios';
import Snackbar from '@/components/Snackbar.vue';
import BilingualCard from '@/components/BilingualCard.vue';
import PrimaryButton from '@/components/PrimaryButton.vue';

const jpWord = ref('');
const frWord = ref('');
const snackbarVisible = ref(false);
const snackbarMessage = ref('');

const addDico = async () => {
  try {
    await axiosInstance.post('/dico', {
      term: frWord.value,
      definition: jpWord.value
    });
    frWord.value = '';
    jpWord.value = '';
    snackbarMessage.value = '辞書が登録されました';
    snackbarVisible.value = true;
    setTimeout(() => (snackbarVisible.value = false), 3000); // 3秒後にスナックバーを非表示にする
  } catch (error) {
    console.error('Error adding Dico data:', error);
    snackbarMessage.value = '辞書の登録に失敗しました';
    snackbarVisible.value = true;
    setTimeout(() => (snackbarVisible.value = false), 3000); // 3秒後にスナックバーを非表示にする
  }
};
</script>

<template>
  <div class="pt-14 md:pt-[104px] lg:pt-24 px-0 md:px-4 lg:px-5">
    <h2 class="font-jp text-dark text-base font-light text-center mb-1">辞書登録</h2>
    <p class="font-jp text-dark text-xs text-center mb-6 md:mb-10">覚えておきたい単語やフレーズを辞書に追加しよう。</p>
    <div class="w-full">
      <BilingualCard left-label="FR" right-label="JP">
        <!-- フランス単語入力部分 -->
        <template #left>
          <textarea
            v-model="frWord"
            maxlength="500"
            class="block lg:border-r border-ivory50 flex-1 container mx-auto p-3 pt-14 rounded-t-3xl md:rounded-tr-none md:rounded-l-3xl h-[84px] md:h-44 leading-6 font-fr bg-dark text-ivory text-base md:text-sm placeholder-ivory placeholder:text-sm resize-none"
            placeholder="ex）amour"
          ></textarea>
        </template>
        <!-- 日本語メモ入力部分 -->
        <template #right>
          <textarea
            v-model="jpWord"
            maxlength="300"
            type="text"
            pattern="^[a-zA-Z0-9]+$"
            class="block flex-1 container mx-auto p-3 pt-14 rounded-b-3xl md:rounded-bl-none md:rounded-r-3xl h-[84px] md:h-44 font-jp font-light leading-6 bg-dark text-ivory text-base md:text-sm placeholder-ivory placeholder:text-sm resize-none"
            placeholder="愛、恋愛、好み、愛着"
          ></textarea>
        </template>
      </BilingualCard>

      <div class="w-full relative">
        <PrimaryButton
          block
          @click="addDico"
          class="mt-4 md:mt-0 md:absolute md:left-1/2 md:top-0 md:-translate-x-1/2 md:transform"
        >
          Add
        </PrimaryButton>
        <Snackbar :isVisible="snackbarVisible" :message="snackbarMessage" />
        <div class="flex justify-end mt-3">
          <!-- スマホ: 文字リンク。タブレット以上: 従来の四角いボタン -->
          <router-link to="/my-dico" class="md:hidden flex items-center min-h-[44px] text-sm font-jp text-dark">
            <img src="@/assets/icons/icon_dico.svg" alt="" class="w-5 h-5 mr-1.5 brightness-0" aria-hidden="true" />
            My Dico を見る ›
          </router-link>
          <router-link to="/my-dico" class="hidden md:block">
            <div class="flex flex-col justify-center items-center w-[60px] h-[60px] bg-dark rounded-[15px]">
              <img src="@/assets/icons/icon_dico.svg" alt="My dico" class="icon-container" />
              <span class="text-xs text-ivory mt-1">My Dico</span>
            </div>
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.icon-container:hover {
  transform: scale(1.05);
}
</style>

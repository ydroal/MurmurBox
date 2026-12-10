<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import PrimaryButton from '@/components/PrimaryButton.vue';

const emit = defineEmits(['submit', 'close']);
const props = defineProps({
  isVisible: Boolean,
  title: String,
  placeholder: String,
  inputText: String,
  subtitle: String // スマホのシートで、タイトルの下に出す説明(例: 「〇〇 さんの日記への添削」)
});

// ローカルステートとしてinputTextをコピー
const localInputText = ref(props.inputText);

const submit = () => {
  if (localInputText.value.trim() !== '') {
    emit('submit', localInputText.value); // 送信イベントを親に通知
    localInputText.value = '';
  }
};

const closePopup = () => {
  emit('close'); // 親コンポーネントに閉じる通知を送る
};

// 768px 以上(md〜)は従来のポップアップ、未満は下から出るシートにする
const isDesktop = ref(true);
let query = null;
const syncDesktop = () => {
  isDesktop.value = query.matches;
};

// スマホでキーボードが出ても、シートがキーボードの下に隠れないようにする(表示できる領域の下端に合わせる)
const sheetBottom = ref(0);
const syncSheetBottom = () => {
  const viewport = window.visualViewport;
  if (!viewport) return;
  sheetBottom.value = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
};

const onKeydown = event => {
  if (event.key === 'Escape' && props.isVisible) closePopup();
};

onMounted(() => {
  if (window.matchMedia) {
    query = window.matchMedia('(min-width: 768px)');
    syncDesktop();
    query.addEventListener('change', syncDesktop);
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncSheetBottom);
    window.visualViewport.addEventListener('scroll', syncSheetBottom);
  }
  document.addEventListener('keydown', onKeydown);
});

onUnmounted(() => {
  if (query) query.removeEventListener('change', syncDesktop);
  if (window.visualViewport) {
    window.visualViewport.removeEventListener('resize', syncSheetBottom);
    window.visualViewport.removeEventListener('scroll', syncSheetBottom);
  }
  document.removeEventListener('keydown', onKeydown);
});
</script>

<template>
  <div v-if="isVisible">
    <!-- スマホ: 下から出るシート -->
    <div v-if="!isDesktop" class="fixed inset-0 z-50" role="dialog" aria-modal="true" :aria-label="title">
      <div class="absolute inset-0 bg-dark/40" data-testid="popup-backdrop" @click="closePopup"></div>
      <div
        class="paper absolute inset-x-0 rounded-t-3xl px-4 pt-2"
        :style="{ bottom: sheetBottom + 'px', paddingBottom: 'calc(28px + env(safe-area-inset-bottom))' }"
        data-testid="popup-sheet"
      >
        <div class="mx-auto mb-2 w-10 h-1 rounded-full bg-dark/30" aria-hidden="true"></div>
        <div class="flex items-center justify-between">
          <h3 class="font-title text-lg font-bold text-dark">{{ title }}</h3>
          <button
            type="button"
            class="w-11 h-11 -mr-2 text-lg font-thin text-dark text-center border-none cursor-pointer"
            aria-label="閉じる"
            @click="closePopup"
          >
            &#10005;
          </button>
        </div>
        <p v-if="subtitle" class="mb-3 text-xs font-jp text-dark">{{ subtitle }}</p>
        <textarea
          v-model="localInputText"
          :placeholder="placeholder"
          maxlength="800"
          class="w-full h-[140px] p-4 text-base text-dark bg-white/50 rounded-2xl border-0 resize-none"
        ></textarea>
        <PrimaryButton block class="mt-4" @click="submit">Post</PrimaryButton>
      </div>
    </div>

    <!-- タブレット以上: 従来のポップアップ -->
    <div
      v-else
      tabindex="-1"
      :class="{ hidden: !isVisible }"
      class="overflow-y-auto overflow-x-hidden fixed top-0 right-0 left-0 z-50 w-1/3 md:inset-0 h-modal md:h-full"
    >
      <div class="p-4 w-full max-w-lg h-full md:h-auto">
        <div class="relative p-4 bg-white rounded-lg shadow dark:bg-gray-800 md:p-8">
          <button
            class="absolute -top-[0.6rem] -right-[0.8rem] w-7 h-7 rounded-full bg-[#313539] text-[#f4f2f0] text-lg font-thin leading-7 text-center border-none cursor-pointer"
            @click="closePopup"
          >
            &#10005;
          </button>
          <div class="mb-4 text-sm font-light text-gray-500 dark:text-gray-400">
            <h3 class="mb-3 text-2xl text-center font-bold text-gray-900 dark:text-white">{{ title }}</h3>
            <textarea
              v-model="localInputText"
              :placeholder="placeholder"
              maxlength="800"
              class="flex justify-between w-full h-28 py-5 px-4 mb-8 text-sm text-dark border border-dark bg-white/35 rounded-3xl"
            ></textarea>
          </div>
          <div class="flex self-end">
            <PrimaryButton @click="submit" class="ml-auto">Post</PrimaryButton>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* シートの背景は白ではなく、ページと同じ紙の質感にする */
.paper {
  background-image: url('@/assets/images/background.png');
  background-repeat: repeat;
}
</style>

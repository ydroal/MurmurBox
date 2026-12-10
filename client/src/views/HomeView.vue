<script setup>
// import { auth } from '@/firebase';
// import { onAuthStateChanged } from 'firebase/auth';
import { ref, computed, onMounted, onUnmounted } from 'vue';
import axiosInstance from '@/axios';
import { useLoginModalStore } from '@/stores/loginModal';
import LoginModal from '@/components/LoginModal.vue';
import { useUserStore } from '@/stores/user';
import PrimaryButton from '@/components/PrimaryButton.vue';
import BilingualCard from '@/components/BilingualCard.vue';

const userStore = useUserStore();
const isUserLoggedIn = computed(() => userStore.isLoggedIn);

// onAuthStateChanged(auth, async user => {
//   console.log('onAuthStateChanged triggered');
// });

const loginModalStore = useLoginModalStore();

const jpText = ref('');
const frText = ref('');
const aiText = ref('');
const isPosted = ref(false); // Post前後でUI切り替え
const privacyLevel = ref(false); // 公開範囲の初期値はpublic
const revisionRequested = ref(false); // 添削リクエストの初期値
const isPosting = ref(false); // 送信中(二重送信を防ぐ)
const showTooltip = ref(false);

const validateJpInput = () => {
  // 日本語の文字範囲を含む正規表現
  const jpPattern = /[\u3000-\u303F\u3040-\u309F\u30A0-\u30FF\uFF00-\uFFEF\u4E00-\u9FAF\u3400-\u4DBF]/;

  if (!jpPattern.test(jpText.value)) {
    alert('日本語で書いてね。');
  }
};

// Postボタンのクリックアクション
const postDiary = async () => {
  if (isPosting.value) return;
  isPosting.value = true;
  try {
    const res = await axiosInstance.post('/post', {
      jpText: jpText.value,
      frText: frText.value,
      privacyLevel: privacyLevel.value,
      revisionRequested: revisionRequested.value
    });
    frText.value = res.data.frText;
    aiText.value = res.data.aiText;
    isPosted.value = true;
  } catch (error) {
    console.error('Error posting diary data:', error);
  } finally {
    isPosting.value = false;
  }
};

// ツールチップ: マウスオーバーで出し、外すと消す。クリック(タップ)すると固定し、もう一度クリックするか、外側をクリックすると閉じる
const tooltipPinned = ref(false);
const tooltipAreaRef = ref(null);

const handleMouseOver = () => {
  if (!isUserLoggedIn.value) {
    showTooltip.value = true;
  }
};

const handleMouseLeave = () => {
  if (!tooltipPinned.value) showTooltip.value = false;
};

const handleClick = () => {
  if (isUserLoggedIn.value) return;
  tooltipPinned.value = !tooltipPinned.value;
  showTooltip.value = tooltipPinned.value;
};

const handleDocumentClick = event => {
  if (showTooltip.value && tooltipAreaRef.value && !tooltipAreaRef.value.contains(event.target)) {
    tooltipPinned.value = false;
    showTooltip.value = false;
  }
};

onMounted(() => document.addEventListener('click', handleDocumentClick));
onUnmounted(() => document.removeEventListener('click', handleDocumentClick));
</script>

<template>
  <div class="pt-14 md:pt-[104px] lg:pt-24 px-0 md:px-4 lg:px-5">
    <h2
      class="font-jp text-dark text-base font-light text-center"
      :class="{ 'mb-6 md:mb-16': !isPosted, 'mb-1': isPosted }"
    >
      {{ isPosted ? 'AIの作成した日記と比べてみよう' : '日記を書く。' }}
    </h2>
    <p class="font-jp text-dark text-xs text-center mb-6 md:mb-12" v-if="isPosted">
      気になるフレーズや単語は辞書登録できるよ。
    </p>
    <BilingualCard
      :left-label="isPosted ? 'You' : 'JP'"
      :right-label="isPosted ? 'Ai' : 'FR'"
      :left-text="frText"
      :right-text="aiText"
      inner
    >
      <!-- post 前は入力欄、post 後は左右とも読み取り専用の本文(長文はスクロールして読める) -->
      <template v-if="!isPosted" #left>
        <textarea
          v-model="jpText"
          maxlength="500"
          class="block lg:border-r border-ivory50 flex-1 container mx-auto p-3 pt-14 rounded-t-3xl md:rounded-tr-none md:rounded-l-3xl h-[150px] md:h-72 leading-6 font-jp bg-dark text-ivory text-base md:text-sm placeholder-ivory placeholder:text-sm resize-none"
          placeholder="日本語で日記を書いてみよう。"
          @blur="validateJpInput"
        ></textarea>
      </template>
      <template v-if="!isPosted" #right>
        <textarea
          v-model="frText"
          maxlength="1500"
          type="text"
          pattern="^[a-zA-Z0-9]+$"
          class="block flex-1 container mx-auto p-3 pt-14 rounded-b-3xl md:rounded-bl-none md:rounded-r-3xl h-[150px] md:h-72 font-fr font-light bg-dark text-ivory placeholder-ivory placeholder:text-sm resize-none"
          placeholder="Essayez d'écrire un journal en français."
        ></textarea>
      </template>
    </BilingualCard>
    <!-- 日記入力欄下のチェックボタン -->
    <!-- スマホは設定の枠 → Post の順に縦に並べる(flex-col-reverse)。md 以上は従来の配置 -->
    <div class="w-full relative flex flex-col-reverse md:block" v-if="!isPosted">
      <PrimaryButton
        block
        :disabled="isPosting"
        @click="postDiary"
        class="mt-4 md:mt-0 md:absolute md:left-1/2 md:top-0 md:-translate-x-1/2 md:transform"
      >
        {{ isPosting ? 'Posting…' : 'Post' }}
      </PrimaryButton>
      <div
        class="flex flex-col md:flex-row md:justify-end md:space-x-6 mt-4 md:mt-3 md:mr-0.5 p-4 md:p-0 bg-white/50 md:bg-transparent rounded-3xl md:rounded-none"
      >
        <div class="flex justify-between items-start md:flex-col md:justify-start md:-mt-[0.2rem]">
          <p class="font-jp text-dark text-sm font-semibold mb-0.5 pt-3 md:pt-0">公開範囲</p>
          <fieldset class="checkbox flex flex-col items-start w-[152px] md:w-auto">
            <label for="privacy-checkbox" class="ml-0 min-h-[44px] md:min-h-0 text-sm font-jp text-dark">
              <input id="privacy-checkbox" type="checkbox" value="" v-model="privacyLevel" />
              Private
            </label>
          </fieldset>
        </div>
        <div
          class="flex justify-between items-start mt-2 pt-2 border-t border-dark/20 md:flex-col md:justify-start md:mt-0 md:pt-0 md:border-t-0 md:-mt-[0.2rem]"
        >
          <p class="font-jp text-dark text-sm font-semibold mb-0.5 pt-3 md:pt-0">添削リクエスト</p>
          <fieldset class="checkbox flex flex-col items-start w-[152px] md:w-auto">
            <label
              for="auto-correction-checkbox"
              class="ml-0 md:mb-0.5 min-h-[44px] md:min-h-0 text-sm font-jp text-dark"
            >
              <input id="auto-correction-checkbox" type="checkbox" value="" checked disabled />
              AI添削
            </label>
            <div ref="tooltipAreaRef" class="relative md:static">
              <label
                for="user-correction-checkbox"
                class="ml-0 min-h-[44px] md:min-h-0 text-sm font-jp text-dark"
                @mouseover="handleMouseOver"
                @mouseleave="handleMouseLeave"
                @click="handleClick"
              >
                <input
                  id="user-correction-checkbox"
                  type="checkbox"
                  value=""
                  v-model="revisionRequested"
                  :disabled="!isUserLoggedIn"
                />
                ユーザー添削
              </label>
              <!-- ツールチップ -->
              <!-- スマホはチェックボックスの真上に出し、右端を設定の枠(日記の入力欄)の右端に揃える(枠の p-4 の分だけ右へ)。md 以上は従来の位置 -->
              <div
                v-show="showTooltip"
                class="absolute bottom-full mb-3 right-[-16px] w-max md:w-auto md:bottom-8 md:mb-0 md:right-1 text-left"
              >
                <span class="tooltip text-white text-xs font-semibold text-left">
                  ユーザー添削にはログインが必要です。
                  <br />
                  ログインして他ユーザーのフィードバックをもらいましょう！
                </span>
              </div>
            </div>
          </fieldset>
        </div>
      </div>
    </div>
  </div>
  <LoginModal v-if="loginModalStore.isOpen" />
</template>

<style scoped>
.checkbox {
  border: none;
}

.checkbox label {
  display: flex;
  align-items: center;
  gap: 0 0.5em;
  position: relative;
  /* margin-bottom: 0.5em; */
  cursor: pointer;
}

.checkbox label::before,
.checkbox label:has(:checked)::after {
  content: '';
}

.checkbox label::before {
  width: 17px;
  height: 17px;
  border-radius: 3px;
  border-width: 1.5px !important;
  background-color: transparent;
  border: solid var(--custom-dark);
}

.checkbox label:has(:checked)::before {
  background-color: #deaa5a;
  border: none;
}

.checkbox label:has(:checked)::after {
  position: absolute;
  top: 50%;
  left: 8px;
  transform: translate(-50%, -50%) rotate(45deg);
  width: 4px;
  height: 8px;
  border: solid #fff;
  border-width: 0 2px 2px 0;
}

.checkbox input {
  display: none;
}

.tooltip {
  color: var(--custom-dark) !important;
  text-align: left !important;
  border-radius: 6px;
  text-align: center;
  background: #fff;
  border: 1px solid var(--custom-dark);
  padding: 8px 6px;
  display: inline-block;
  position: relative; /* 基準値とする */
  white-space: nowrap;
}

.tooltip::after {
  content: ''; /* 疑似要素に必須 */
  position: absolute; /* 相対位置に指定 */
  bottom: 0; /* 下から0pxの位置に指定。 */
  left: 63.5%; /* 左から50%の位置に指定 */
  width: 10px; /* 四角形の横幅を指定 */
  height: 10px; /* 四角形の高さを指定 */
  background: #fff; /* 背景色を指定 */
  border-right: 1px solid var(--custom-dark); /* 右側にborder */
  border-bottom: 1px solid var(--custom-dark); /* 下側にborder */
  transform: translate(-50%, 55%) rotate(45deg); /* 表示位置を左方向に半分戻し、下方向に移動。かつ45度時計回りに回転 */
  transform-origin: center center; /* 回転の基準位置を中心に指定 */
}
</style>

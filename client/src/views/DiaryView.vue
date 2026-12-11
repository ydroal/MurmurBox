<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue';
import { useUserStore } from '@/stores/user';
import { usePostsStore } from '@/stores/posts';
import { useRouter } from 'vue-router';
import { useLoginModalStore } from '@/stores/loginModal';
import axiosInstance from '@/axios';
import { formatDateUtc as formatDate, timeSince } from '@/utils/date';
import BilingualCard from '@/components/BilingualCard.vue';
import PrimaryButton from '@/components/PrimaryButton.vue';
import UserAvatar from '@/components/UserAvatar.vue';
import DiaryCalendar from '@/components/DiaryCalendar.vue';
import { addMonths, dayKey, diariesInMonths, diaryDayMap, latestMonth, rangeLabel } from '@/utils/calendar';

const userStore = useUserStore();
const postsStore = usePostsStore();
const loginModalStore = useLoginModalStore();
const router = useRouter();
const diaries = computed(() => postsStore.userPosts);
const selectedDiary = ref(null);
const displayCorrections = ref(false);
const displayComments = ref(false);
const comments = ref([]);
const corrections = ref([]);
const selectedLanguage = ref('jp');
const privacyLevel = ref(null);
const correctionRequest = ref(false);
const currentIndex = computed(() => diaries.value.findIndex(diary => diary.postId === selectedDiary.value.postId));

// カレンダー: スマホは 1 か月、md 以上は 2 か月(右端が anchor)。一覧は表示中の月の日記だけを出す
const monthsCount = ref(1);
const anchorOverride = ref(null); // 月を切り替えたときだけ入る。それまでは最新の日記の月
const anchor = computed(() => anchorOverride.value || latestMonth(diaries.value));
const monthDiaries = computed(() => diariesInMonths(diaries.value, anchor.value, monthsCount.value));
const diaryDays = computed(() => diaryDayMap(diaries.value));
const selectedKey = computed(() => (selectedDiary.value ? dayKey(selectedDiary.value.createdAt) : null));
const showPrevMonth = () => {
  anchorOverride.value = addMonths(anchor.value, -1);
};
const showNextMonth = () => {
  anchorOverride.value = addMonths(anchor.value, 1);
};

let mediaQuery = null;
const syncMonthsCount = () => {
  monthsCount.value = mediaQuery && mediaQuery.matches ? 2 : 1;
};

onMounted(async () => {
  if (typeof window.matchMedia === 'function') {
    mediaQuery = window.matchMedia('(min-width: 768px)');
    syncMonthsCount();
    mediaQuery.addEventListener('change', syncMonthsCount);
  }
  if (userStore.user) {
    await postsStore.fetchMyPosts();
  } else {
    // router.push('/home');
    loginModalStore.openModal();
  }
});

onUnmounted(() => {
  if (mediaQuery) mediaQuery.removeEventListener('change', syncMonthsCount);
});

// 前後の日記で別の月に移ったときは、カレンダーと一覧もその月に合わせる
watch(selectedDiary, newDiary => {
  if (newDiary && !diariesInMonths([newDiary], anchor.value, monthsCount.value).length) {
    const d = new Date(newDiary.createdAt);
    anchorOverride.value = { year: d.getUTCFullYear(), month: d.getUTCMonth() };
  }
});

watch(
  selectedDiary,
  newDiary => {
    if (newDiary) {
      privacyLevel.value = newDiary.privacyLevel;
    } else {
      privacyLevel.value = null; // selectedDiary が null の場合は privacyLevel も null に設定
    }
  },
  { immediate: true }
); // コンポーネントがマウントされた時にも実行されるように immediate を true に設定

watch(
  selectedDiary,
  newDiary => {
    if (newDiary) {
      correctionRequest.value = newDiary.revisionRequested;
    } else {
      correctionRequest.value = false;
    }
  },
  { immediate: true }
);

const deleteDiary = async postId => {
  try {
    await axiosInstance.delete(`/delete-post/${postId}`);
    alert('日記は削除されました');
    // 削除した日記を表示中なら、本文の表示を閉じる(カレンダーに日記のない日が選択中のまま残らないように)
    if (selectedDiary.value && selectedDiary.value.postId === postId) {
      selectedDiary.value = null;
      displayComments.value = false;
      displayCorrections.value = false;
    }
    await postsStore.fetchMyPosts(); // 再フェッチ
  } catch (error) {
    console.error(`Failed to delete post ${postId}:`, error);
  }
};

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

const showDiaryContent = diary => {
  selectedDiary.value = diary; // 選択された日記をrefにストア
};

const showCorrections = async (postId, count) => {
  displayComments.value = false;
  displayCorrections.value = !displayCorrections.value;
  if (count > 0) {
    await fetchCorrectionsForPost(postId);
  }
};

const showComments = async (postId, count) => {
  displayCorrections.value = false;
  displayComments.value = !displayComments.value;
  if (count > 0) {
    await fetchCommentsForPost(postId);
  }
};

const updatePrivacyLevel = async () => {
  try {
    const updates = { privacyLevel: privacyLevel.value };
    const res = await axiosInstance.put('/update-post-details', {
      postId: selectedDiary.value.postId,
      updates: updates
    });

    const updatedPrivacyLevel = res.data.privacyLevel;
    const myPostsIndex = postsStore.userPosts.findIndex(post => post.postId === selectedDiary.value.postId);
    if (myPostsIndex !== -1) {
      postsStore.userPosts[myPostsIndex].privacyLevel = updatedPrivacyLevel;
    }
    const allPostsIndex = postsStore.allPosts.findIndex(post => post.postId === selectedDiary.value.postId);
    if (allPostsIndex !== -1) {
      postsStore.allPosts[allPostsIndex].privacyLevel = updatedPrivacyLevel;
    }
  } catch (error) {
    console.error('Error updating post details:', error);
  }
};

const updateCorrectionRequest = async () => {
  try {
    const updates = { revisionRequested: correctionRequest.value };
    const res = await axiosInstance.put('/update-post-details', {
      postId: selectedDiary.value.postId,
      updates: updates
    });

    const updatedRevisionRequested = res.data.revisionRequested;
    const myPostsIndex = postsStore.userPosts.findIndex(post => post.postId === selectedDiary.value.postId);
    if (myPostsIndex !== -1) {
      postsStore.userPosts[myPostsIndex].revisionRequested = updatedRevisionRequested;
    }
    const allPostsIndex = postsStore.allPosts.findIndex(post => post.postId === selectedDiary.value.postId);
    if (allPostsIndex !== -1) {
      postsStore.allPosts[allPostsIndex].revisionRequested = updatedRevisionRequested;
    }
  } catch (error) {
    console.error('Failed to update correction request:', error);
  }
};

const showNextDiary = () => {
  const nextIndex = currentIndex.value - 1;
  if (nextIndex >= 0 && nextIndex < diaries.value.length) {
    selectedDiary.value = diaries.value[nextIndex];
  }
};

const showPreviousDiary = () => {
  const previousIndex = currentIndex.value + 1;
  if (previousIndex < diaries.value.length) {
    selectedDiary.value = diaries.value[previousIndex];
  }
};
</script>

<template>
  <div class="container">
    <div class="pt-14 md:pt-[104px] lg:pt-24 px-0 md:px-4 lg:px-5">
      <h2 class="font-jp text-dark text-base font-light text-center mb-8">私の日記</h2>
    </div>
    <div class="flex flex-col items-center justify-center pb-8 px-4">
      <!-- カレンダー(月の切り替えと日の選択) -->
      <DiaryCalendar
        class="mb-8"
        :anchor="anchor"
        :count="monthsCount"
        :diary-days="diaryDays"
        :selected-key="selectedKey"
        @prev="showPrevMonth"
        @next="showNextMonth"
        @select="showDiaryContent"
      />
      <!---日記リスト --->
      <!-- スマホ: 列幅 1fr / 56px / 56px / 44px、行の高さ 52px。md 以上は幅 600px で中央(従来の列幅) -->
      <div class="w-full md:w-[600px] mb-4">
        <p class="mb-5 text-xs font-semibold font-jp text-dark" data-testid="month-summary">
          {{ rangeLabel(anchor, monthsCount) }}の日記 {{ monthDiaries.length }}件
        </p>
        <div
          class="grid grid-cols-[1fr_56px_56px_44px] md:grid-cols-[2fr_1fr_1fr_1fr] items-end pb-2 md:pb-3 text-center text-xs md:text-sm font-jp text-dark border-b border-dark"
        >
          <div class="w-[106px] md:w-auto">日付</div>
          <div>コメント</div>
          <div>添削</div>
          <div>削除</div>
        </div>
        <div
          v-for="diary in monthDiaries"
          :key="diary.postId"
          class="grid grid-cols-[1fr_56px_56px_44px] md:grid-cols-[2fr_1fr_1fr_1fr] items-center md:items-stretch h-[52px] md:h-auto md:pt-2 md:pb-0.5 text-center text-xs font-jp text-dark border-b border-dark"
          :class="{ 'bg-dark/[0.07]': selectedDiary && selectedDiary.postId === diary.postId }"
          data-testid="diaries"
        >
          <div class="text-left pl-2 md:pl-0 md:text-center">
            <a href="#" @click.prevent="showDiaryContent(diary)">
              <span class="expansion inline-block text-orange" data-testid="diary-date">
                {{ formatDate(diary.createdAt) }}
              </span>
            </a>
          </div>
          <div>{{ diary.commentCount }}</div>
          <div>{{ diary.correctionCount }}</div>
          <div class="flex justify-center">
            <button
              type="button"
              class="w-11 h-11 md:w-auto md:h-auto flex items-center justify-center"
              aria-label="削除"
              @click="deleteDiary(diary.postId)"
              data-testid="delete-button"
            >
              <img src="@/assets/icons/icon_trash.svg" alt="" class="expansion w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
      <!-- 日記の内容表示部分 -->
      <div v-if="selectedDiary" class="w-full mt-8 md:mt-12 mb-4">
        <!-- 本文の上に 1 行: 左に表示言語の切り替え、右に日時 -->
        <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 mb-3 px-1">
          <span class="segmented" role="radiogroup" aria-label="テキスト表示切り替え">
            <label>
              <input type="radio" name="text-display" value="jp" checked v-model="selectedLanguage" />
              <span class="label">JP / FR</span>
            </label>
            <label>
              <input type="radio" name="text-display" value="ai" v-model="selectedLanguage" />
              <span class="label">AI / FR</span>
            </label>
          </span>
          <span class="text-dark text-xs font-en ml-auto">{{ formatDate(selectedDiary.createdAt) }}</span>
        </div>
        <BilingualCard
          :left-label="selectedLanguage === 'jp' ? 'JP' : 'AI'"
          right-label="FR"
          :left-text="selectedLanguage === 'jp' ? selectedDiary.jpText : selectedDiary.aiText"
          :right-text="selectedDiary.frText"
          inner
        />
        <!-- コメント＆添削(アイコン + 名前 + 件数) -->
        <div v-if="!selectedDiary.privacyLevel" class="flex justify-end items-center mt-1 mr-1">
          <button
            type="button"
            class="expansion inline-flex items-center gap-1 h-11 px-2 text-[13px] font-jp text-dark"
            @click="showCorrections(selectedDiary.postId, selectedDiary.correctionCount)"
            data-testid="corrections-link"
          >
            <img src="@/assets/icons/icon_edited.svg" alt="" class="w-5 h-5" aria-hidden="true" />
            添削 {{ selectedDiary.correctionCount }}
            <span aria-hidden="true">›</span>
          </button>
          <button
            type="button"
            class="expansion inline-flex items-center gap-1 h-11 px-2 text-[13px] font-jp text-dark"
            @click="showComments(selectedDiary.postId, selectedDiary.commentCount)"
            data-testid="comments-link"
          >
            <img src="@/assets/icons/icon_comment.svg" alt="" class="w-5 h-5" aria-hidden="true" />
            コメント {{ selectedDiary.commentCount }}
            <span aria-hidden="true">›</span>
          </button>
        </div>
        <!-- 添削セクション -->
        <div v-if="displayCorrections" class="flex flex-col items-center">
          <p class="font-jp text-dark text-sm font-semibold text-center mb-4">添削</p>
          <!-- 添削リスト表示 -->
          <div
            v-for="correction in corrections"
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
                <span class="font-bold text-dark" data-testid="corrector">{{ correction.username }}</span>
                <span class="text-sm text-dark">{{ correction.content }}</span>
              </div>
            </div>
            <div class="flex-none px-4 py-2 text-stone-600 text-xs md:text-sm">
              {{ timeSince(new Date(correction.createdAt)) }}
            </div>
          </div>
        </div>
        <!-- コメントセクション -->
        <div v-if="displayComments" class="flex flex-col items-center">
          <p class="font-jp text-dark text-sm font-semibold text-center mb-4">コメント</p>
          <!-- コメントリスト表示 -->
          <div
            v-for="comment in comments"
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
                <span class="font-bold text-dark" data-testid="commenter">{{ comment.username }}</span>
                <span class="text-sm text-dark">{{ comment.content }}</span>
              </div>
            </div>
            <div class="flex-none px-4 py-2 text-stone-600 text-xs md:text-sm">
              {{ timeSince(new Date(comment.createdAt)) }}
            </div>
          </div>
        </div>
        <!-- 変更ボタン類(スマホは面に 2 行、md 以上は面なしで幅 420px) -->
        <div
          class="w-full md:w-[420px] mx-auto mt-5 px-4 md:px-0 bg-white/50 md:bg-transparent rounded-3xl md:rounded-none"
        >
          <!-- 公開範囲変更 -->
          <div class="flex items-center justify-between md:justify-start min-h-[72px] md:min-h-0 md:mb-4">
            <div class="flex flex-col flex-none md:w-[60%]">
              <p class="font-jp text-dark text-[13px] md:text-sm font-semibold mb-0.5">公開範囲</p>
              <fieldset class="checkbox flex items-start">
                <label for="privacy-checkbox" class="ml-0 min-h-[44px] md:min-h-0 text-sm font-jp text-dark">
                  <input id="privacy-checkbox" type="checkbox" v-model="privacyLevel" />
                  Private
                </label>
              </fieldset>
            </div>
            <PrimaryButton @click="updatePrivacyLevel" size="sm">Update</PrimaryButton>
          </div>
          <!-- 添削リクエスト変更 -->
          <div
            class="flex items-center justify-between md:justify-start min-h-[72px] md:min-h-0 border-t border-dark/20 md:border-t-0 md:mb-5"
          >
            <div class="flex flex-col flex-none md:w-[60%]">
              <p class="font-jp text-dark text-[13px] md:text-sm font-semibold mb-0.5">添削リクエスト</p>
              <fieldset class="checkbox flex items-start">
                <label for="correction-checkbox" class="ml-0 min-h-[44px] md:min-h-0 text-sm font-jp text-dark">
                  <input id="correction-checkbox" type="checkbox" v-model="correctionRequest" />
                  ユーザー添削
                </label>
              </fieldset>
            </div>
            <PrimaryButton @click="updateCorrectionRequest" size="sm">Update</PrimaryButton>
          </div>
        </div>
        <!-- 前の日記、次の日記(2 等分、間に縦線。ない側は出さない) -->
        <div class="flex items-stretch my-4 w-full md:w-[420px] mx-auto">
          <div class="flex-1 flex justify-center">
            <button
              type="button"
              v-if="currentIndex > 0"
              class="expansion w-full h-11 text-sm font-jp text-dark"
              @click="showNextDiary"
            >
              ‹ &nbsp;前の日記
            </button>
          </div>
          <div class="w-px my-3 bg-dark/30" aria-hidden="true"></div>
          <div class="flex-1 flex justify-center">
            <button
              type="button"
              v-if="currentIndex < diaries.length - 1"
              class="expansion w-full h-11 text-sm font-jp text-dark"
              @click="showPreviousDiary"
            >
              次の日記&nbsp; ›
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.container {
  max-height: calc(100vh - (100px));
  /* height: calc(100vh - (100px)); */
  overflow-y: auto;
  /*スクロールバー非表示（IE・Edge）*/
  -ms-overflow-style: none;
  /*スクロールバー非表示（Firefox）*/
  scrollbar-width: none;
}

/*スクロールバー非表示（Chrome・Safari）*/
.container::-webkit-scrollbar {
  display: none;
}
.expansion {
  transition: transform 0.2s;
}
.expansion:hover {
  transform: scale(1.08);
}
.segmented input[type='radio'] {
  display: none;
}
.segmented .label {
  /* 右端以外の枠線 */
  border: 1px var(--custom-orange);
  border-style: solid none solid solid;
  box-sizing: border-box;

  /* 隙間を詰める */
  float: left;
  background-color: transparent;
  /* ラベルテキスト */
  color: var(--custom-orange);
  text-align: center;
  font-size: 14px;
  font-weight: 600;

  cursor: pointer;
  padding: 8px 6px;
  width: 88px;
  height: 36px;
  line-height: 18px;
}
@media (min-width: 768px) {
  .segmented .label {
    padding: 6px;
    width: 80px;
    height: 30px;
    line-height: 15px;
  }
}
/* 先頭のもの */
.segmented :first-child .label {
  /* 左上、左下の角を丸める */
  border-radius: 10px 0 0 10px;
}
/* 末尾のもの */
.segmented :last-child .label {
  /* 右端の枠線 */
  border-right-style: solid;

  /* 右上、右下の角を丸める */
  border-radius: 0 10px 10px 0;
}

.segmented input:checked + .label {
  /* 文字色を変える */
  color: var(--custom-ivory);

  /* 背景色を変える */
  background-color: var(--custom-orange);
  border-color: var(--custom-orange);
}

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
  background-color: transparent;
  border: solid var(--custom-dark);
  border-width: 1.5px !important;
}

.checkbox label:has(:checked)::before {
  background-color: var(--custom-orange);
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
</style>

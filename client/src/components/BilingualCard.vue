<script setup>
import { computed } from 'vue';
// 日本語/フランス語など、2 つの面を持つカード。スマホは上下に積み(1 枚の角丸のカードに見えるよう、上の面は上の角、下の面は下の角を丸める)、
// タブレット以上(md〜)は左右に並べる。
// 面の中身は slot(left / right)で渡す。slot を渡さないときは、読み取り専用の本文(leftText / rightText)を表示する。
const props = defineProps({
  leftLabel: { type: String, required: true },
  rightLabel: { type: String, required: true },
  leftText: { type: String, default: '' },
  rightText: { type: String, default: '' },
  leftTestId: { type: String, default: undefined },
  rightTestId: { type: String, default: undefined },
  // true のとき、左の面に read-more を付け、内側の本文を高さの上限つきでスクロールできるようにする
  scrollable: { type: Boolean, default: false },
  // true のとき、本文を <div id="scrollbar"> で包む(スクロールバーの見た目)
  inner: { type: Boolean, default: false }
});

// 長文を読む面(inner)は、スマホで少し高くする
const paneHeight = computed(() => (props.inner ? 'h-60 md:h-72' : 'h-48 md:h-72'));
</script>

<template>
  <div class="w-full">
    <div class="flex flex-col md:flex-row gap-0">
      <div class="relative w-full">
        <div class="absolute top-3 left-3 flex justify-center items-center w-9 h-9 bg-ivory rounded-full">
          <span class="text-sm font-fr">{{ leftLabel }}</span>
        </div>
        <slot name="left">
          <div
            class="lg:border-r border-ivory50 flex-1 container mx-auto p-3 pt-14 rounded-t-3xl md:rounded-tr-none md:rounded-l-3xl leading-6 font-jp bg-dark text-ivory text-sm"
            :class="[paneHeight, { 'read-more': scrollable, 'inner-pane': inner }]"
            :data-testid="leftTestId"
          >
            <div v-if="inner" id="scrollbar">
              {{ leftText }}
            </div>
            <template v-else>{{ leftText }}</template>
          </div>
        </slot>
      </div>
      <!-- スマホ・タブレットの区切り線(ラベルと本文の開始位置に揃え、カードの幅いっぱいにはしない)。PC(lg〜)は従来の面の縁の線 -->
      <div class="md:hidden bg-dark px-3" aria-hidden="true"><div class="h-px bg-ivory50"></div></div>
      <div class="hidden md:block lg:hidden w-px bg-dark" aria-hidden="true">
        <div class="w-px mt-3 h-[calc(100%-24px)] bg-ivory50"></div>
      </div>
      <div class="relative w-full">
        <div class="absolute top-3 left-3 flex justify-center items-center w-9 h-9 bg-ivory rounded-full">
          <span class="text-sm font-fr">{{ rightLabel }}</span>
        </div>
        <slot name="right">
          <div
            class="lg:border-r border-ivory50 flex-1 container mx-auto p-3 pt-14 rounded-b-3xl md:rounded-bl-none md:rounded-r-3xl leading-6 font-jp bg-dark text-ivory text-sm"
            :class="[paneHeight, { 'inner-pane': inner }]"
            :data-testid="rightTestId"
          >
            <div v-if="inner" id="scrollbar">
              {{ rightText }}
            </div>
            <template v-else>{{ rightText }}</template>
          </div>
        </slot>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* スクロールバーの設定を適用 */
.read-more > div {
  max-height: 220px;
  overflow: auto; /* スクロールバーを表示 */
}

/* スマホ・タブレット: ラベルの下から本文を区切って、本文だけをスクロールさせる(文字がラベルの下に潜らない) */
@media (max-width: 1023px) {
  .inner-pane {
    overflow: hidden;
  }
  .inner-pane > #scrollbar {
    height: 100%;
    max-height: none;
    overflow-y: auto;
  }
}

.container {
  max-height: calc(100vh - (100px));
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
</style>

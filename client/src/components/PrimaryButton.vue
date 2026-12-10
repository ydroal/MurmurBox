<script setup>
import { computed } from 'vue';

// 主ボタン(Post / Add / Update / Edit / Cancel)。位置の指定(absolute など)は呼び出し側が class で渡す。
// surface: ボタンを置く面。'paper'(紙・白の上)か 'dark'(dark の面の上)。
// size: 'md'(標準)か 'sm'(Diary の設定の Update)。
const props = defineProps({
  surface: { type: String, default: 'paper', validator: v => ['paper', 'dark'].includes(v) },
  size: { type: String, default: 'md', validator: v => ['md', 'sm'].includes(v) },
  // true のとき、スマホ(md 未満)では幅いっぱいにする(Post、Add など)。md 以上は従来の幅
  block: { type: Boolean, default: false }
});

// 枠線のボタン。通常は枠と文字だけ、hover(マウスが使える端末のみ)・押下・キーボード選択・無効の扱いは仕様の表のとおり。
// 高さ: スマホ 48px、タブレット 44px、PC は従来の大きさ(md: 40px、sm: 30px)。幅は呼び出し側が必要に応じて上書きする。
const SIZE = {
  md: 'h-12 md:h-11 lg:h-10',
  sm: 'text-sm h-11 lg:h-[30px]'
};
const SURFACE = {
  paper:
    'border-dark text-dark enabled:hover:bg-dark enabled:hover:text-ivory enabled:active:bg-dark enabled:active:text-ivory focus-visible:bg-dark focus-visible:text-ivory',
  dark: 'border-ivory text-ivory enabled:hover:bg-ivory enabled:hover:text-dark enabled:active:bg-ivory enabled:active:text-dark focus-visible:bg-ivory focus-visible:text-dark focus-visible:outline-ivory'
};
const sizeClasses = computed(() => [SIZE[props.size], props.block ? 'w-full md:w-16' : 'w-16']);
const surfaceClasses = computed(() => SURFACE[props.surface]);
</script>

<template>
  <button
    class="font-en rounded-xl border bg-transparent transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed"
    :class="[sizeClasses, surfaceClasses]"
    :data-surface="surface"
  >
    <slot />
  </button>
</template>

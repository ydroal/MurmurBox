<script setup>
// 主ボタン(Post / Add / Update / Edit / Cancel)。位置の指定(absolute など)は呼び出し側が class で渡す。
// surface: ボタンを置く面。'paper'(紙・白の上)か 'dark'(dark の面の上)。
// size: 'md'(標準)か 'sm'(Diary の設定の Update)。
defineProps({
  surface: { type: String, default: 'paper', validator: v => ['paper', 'dark'].includes(v) },
  size: { type: String, default: 'md', validator: v => ['md', 'sm'].includes(v) }
});
</script>

<template>
  <button
    class="bg-orange text-ivory font-en rounded-xl hover:bg-orange-700"
    :class="size === 'sm' ? 'text-sm w-16 h-[30px]' : 'w-16 h-10'"
    :data-surface="surface"
  >
    <slot />
  </button>
</template>

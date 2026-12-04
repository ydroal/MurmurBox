<script setup>
import { ref, computed, watch } from 'vue';
import UserIcon from '@/assets/icons/icon_user.png';

// ユーザーのアイコン画像。画像が無い、または読み込めないときは、既定のアイコンを表示する。
// class や alt は、そのまま <img> に渡る。
const props = defineProps({
  src: { type: String, default: '' }
});

const failed = ref(false);
watch(
  () => props.src,
  () => {
    failed.value = false;
  }
);
const resolved = computed(() => (!props.src || failed.value ? UserIcon : props.src));
</script>

<template>
  <img :src="resolved" @error="failed = true" />
</template>

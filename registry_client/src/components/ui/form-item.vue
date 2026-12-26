<script setup>
defineProps({
  class: { type: String, default: '' },
});
</script>

<template>
  <div class="flex flex-col gap-2" :class="$props.class">
    <slot />
  </div>
</template>

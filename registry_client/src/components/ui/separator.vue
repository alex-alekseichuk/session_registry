<script setup>
defineProps({
  class: { type: String, default: '' },
  orientation: { type: String, default: 'horizontal' },
});
</script>

<template>
  <div
    role="separator"
    :aria-orientation="orientation"
    :class="[$props.orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px', 'shrink-0 bg-border', $props.class]"
  />
</template>

<script setup>
defineProps({
  class: { type: String, default: '' },
});
</script>

<template>
  <div
    aria-hidden="true"
    class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
    :class="$props.class"
  />
</template>

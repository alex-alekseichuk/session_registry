<script setup>
defineProps({
  class: { type: String, default: '' },
});
</script>

<template>
  <p class="text-sm text-muted-foreground" :class="$props.class">
    <slot />
  </p>
</template>

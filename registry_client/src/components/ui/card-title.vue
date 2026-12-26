<script setup>
defineProps({
  class: { type: String, default: '' },
});
</script>

<template>
  <h3 class="text-2xl font-semibold tracking-tight" :class="$props.class">
    <slot />
  </h3>
</template>

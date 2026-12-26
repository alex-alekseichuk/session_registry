<script setup>
defineProps({
  class: { type: String, default: '' },
  for: { type: String, default: '' },
});
</script>

<template>
  <label :for="for" class="text-sm font-medium leading-none" :class="$props.class">
    <slot />
  </label>
</template>

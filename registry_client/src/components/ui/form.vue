<script setup>
defineProps({
  class: { type: String, default: '' },
});
</script>

<template>
  <form class="flex flex-col gap-4" :class="$props.class">
    <slot />
  </form>
</template>

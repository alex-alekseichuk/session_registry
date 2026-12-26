<script setup>
defineProps({
  class: { type: String, default: '' },
});
</script>

<template>
  <div class="rounded-xl border bg-card text-card-foreground shadow" :class="$props.class">
    <slot />
  </div>
</template>

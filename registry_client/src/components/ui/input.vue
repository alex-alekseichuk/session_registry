<script setup>
// Two-way binding: parent uses v-model="someRef" on this component.
const model = defineModel({ type: String, default: '' });

defineProps({
  class: { type: String, default: '' },
  id: { type: String, default: '' },
  type: { type: String, default: 'text' },
});
</script>

<template>
  <input
    :id="id"
    :type="type"
    v-model="model"
    class="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
    :class="$props.class"
  />
</template>

<script setup>
import { computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { toISODate, isValidISODate } from '../lib/date';
import { useAuthStore } from '../stores/auth';
import AuthPanel from '../components/admin/AuthPanel.vue';
import Dashboard from '../components/admin/Dashboard.vue';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const today = toISODate(new Date());

// The selected day comes from the URL (/admin/YYYY-MM-DD); today is the default.
const selectedDate = computed(() => {
  const d = route.params.date;
  return d && isValidISODate(d) ? d : today;
});

// Keep the URL canonical: /admin -> /admin/<date>.
watch(
  () => selectedDate.value,
  (d) => {
    const expected = `/admin/${d}`;
    if (route.path !== expected) router.replace(expected);
  },
  { immediate: true },
);
</script>

<template>
  <div class="min-h-screen bg-background text-foreground">
    <AuthPanel v-if="!auth.isAuthed" />
    <Dashboard v-else :date="selectedDate" />
  </div>
</template>

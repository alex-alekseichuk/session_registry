<script setup>
import { computed } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { toISODate } from '../../lib/date';
import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query';
import { api } from '../../api/client';
import { useAuthStore } from '../../stores/auth';
import MonthCalendar from './MonthCalendar.vue';
import TimeTable from './TimeTable.vue';
import Card from '../ui/card.vue';
import CardHeader from '../ui/card-header.vue';
import CardTitle from '../ui/card-title.vue';
import CardContent from '../ui/card-content.vue';
import Button from '../ui/button.vue';
import Loader from '../ui/loader.vue';

const props = defineProps({
  date: { type: String, required: true },
});

const auth = useAuthStore();
const qc = useQueryClient();

// Scope the caches per admin so switching accounts never shows stale data.
const adminId = computed(() => auth.adminId);

// The selected day as a reactive value. It must stay a ref inside the query
// key: vue-query only re-keys when refs it reads change, so a plain string
// read from props once in setup() would never retrigger the sessions query.
const selectedDate = computed(() => props.date);

// All the days of the admin (loaded once logged in).
const daysQuery = useQuery({
  queryKey: ['admin-days', adminId],
  queryFn: () => api.get('/admin/v1/days'),
});

// The API serializes day dates as full ISO timestamps; normalize to YYYY-MM-DD.
const loadedDays = computed(() =>
  (daysQuery.data.value ?? []).map((d) => String(d.date).slice(0, 10)),
);
const loadedDaysSet = computed(() => new Set(loadedDays.value));
const isLoadedDay = computed(() => loadedDaysSet.value.has(selectedDate.value));

// Days in the past can't be created (the API rejects them too), so the
// "Create day" button is not offered for them.
const todayIso = toISODate(new Date());
const isPastDay = computed(() => selectedDate.value < todayIso);

// Sessions of the selected day (only for days that exist on the server).
const sessionsQuery = useQuery({
  queryKey: ['admin-sessions', adminId, selectedDate],
  queryFn: () => api.get(`/admin/v1/days/${selectedDate.value}/sessions`),
  enabled: isLoadedDay,
});

const createDayMutation = useMutation({
  mutationFn: () => api.post('/admin/v1/days', { date: selectedDate.value }),
  onSuccess: () => {
    qc.invalidateQueries({ queryKey: ['admin-days', adminId.value] });
  },
});

const createSessionMutation = useMutation({
  mutationFn: ({ start, limit_num }) =>
    api.post(`/admin/v1/days/${selectedDate.value}/sessions`, { start, limit_num }),
  onSuccess: () => {
    qc.invalidateQueries({ queryKey: ['admin-sessions', adminId.value, selectedDate.value] });
  },
});

// Selecting a day (or jumping to another month) changes the URL to
// /admin/<date>; AdminPage picks the date up from the route params.
const router = useRouter();
function selectDay(iso) {
  router.push(`/admin/${iso}`);
}

// Full URL of this admin's page in the client UI (shown next to the link).
const clientPageUrl = computed(
  () => `${window.location.origin}/client/admins/${adminId.value}`,
);
</script>

<template>
  <div class="mx-auto flex min-h-screen w-full max-w-6xl flex-col">
    <header class="flex items-center justify-between border-b px-6 py-4">
      <h1 class="text-xl font-semibold">Admin</h1>
      <div class="flex items-center gap-2">
        <!-- Opens this admin's page in the client UI (canonicalizes to today's date). -->
        Client page: <RouterLink
          :to="`/client/admins/${adminId}`"
          class="mr-1 text-sm text-primary underline underline-offset-2"
        >
          {{ clientPageUrl }}
        </RouterLink>
        <Button variant="outline" @click="auth.logout()">Log out</Button>
      </div>
    </header>

    <main class="grid flex-1 gap-6 p-6 lg:grid-cols-[minmax(280px,320px)_1fr]">
      <Card>
        <CardHeader class="p-4 pb-2">
          <CardTitle class="text-lg">Month</CardTitle>
        </CardHeader>
        <CardContent class="p-4 pt-0">
          <MonthCalendar
            :date="props.date"
            :loaded-days="loadedDays"
            :highlight-today="false"
            @select="selectDay"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle class="text-lg">Time table — {{ props.date }}</CardTitle>
        </CardHeader>
        <CardContent>
          <template v-if="!isLoadedDay && isPastDay">
            <p class="text-sm text-muted-foreground">
              This day is in the past — it can't be created.
            </p>
          </template>

          <template v-else-if="!isLoadedDay">
            <p class="text-sm text-muted-foreground">
              No day for this date yet. Create it to manage sessions.
            </p>
            <div class="mt-4 flex items-center gap-3">
              <Button
                :disabled="createDayMutation.isPending.value"
                @click="createDayMutation.mutate()"
              >
                <Loader v-if="createDayMutation.isPending.value" />
                Create day
              </Button>
              <span v-if="createDayMutation.isError.value" class="text-sm text-destructive">
                {{ createDayMutation.error.value?.message }}
              </span>
            </div>
          </template>

          <template v-else-if="sessionsQuery.isLoading.value">
            <div class="flex items-center gap-2 p-4 text-sm text-muted-foreground">
              <Loader />
              Loading sessions…
            </div>
          </template>

          <template v-else-if="sessionsQuery.isError.value">
            <p class="text-sm text-destructive">
              Failed to load sessions: {{ sessionsQuery.error.value?.message }}
            </p>
          </template>

          <TimeTable
            v-else
            :sessions="sessionsQuery.data.value ?? []"
            :create="createSessionMutation.mutate"
            :busy="createSessionMutation.isPending.value"
            :error="createSessionMutation.error.value?.message"
          />
        </CardContent>
      </Card>
    </main>
  </div>
</template>

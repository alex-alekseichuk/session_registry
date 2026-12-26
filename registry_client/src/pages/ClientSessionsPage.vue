<script setup>
import { computed, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query';
import { clientApi } from '../api/client';
import { useClientAuthStore } from '../stores/clientAuth';
import { toISODate, isValidISODate } from '../lib/date';
import ClientAuthPanel from '../components/client/ClientAuthPanel.vue';
import ClientPartsList from '../components/client/ClientPartsList.vue';
import ClientTimeTable from '../components/client/ClientTimeTable.vue';
import MonthCalendar from '../components/admin/MonthCalendar.vue';
import Card from '../components/ui/card.vue';
import CardHeader from '../components/ui/card-header.vue';
import CardTitle from '../components/ui/card-title.vue';
import CardContent from '../components/ui/card-content.vue';
import Button from '../components/ui/button.vue';
import Loader from '../components/ui/loader.vue';

const props = defineProps({
  // Route /client/admins/:admin_id/:date (props: true maps by name).
  admin_id: { type: String, required: true },
  date: { type: String, required: true },
});

const auth = useClientAuthStore();
const qc = useQueryClient();
const route = useRoute();
const router = useRouter();

// Scope the caches per client; the admin and the selected day come from the URL.
const clientId = computed(() => auth.clientId);
const adminId = computed(() => Number(props.admin_id) || null);
const adminValid = computed(() => adminId.value !== null);

// The selected day comes from the URL; today is the default for a missing or
// invalid date. It stays a computed (read reactively inside the query keys).
const today = toISODate(new Date());
const selectedDate = computed(() => {
  const d = props.date;
  return d && isValidISODate(d) ? d : today;
});

// Keep the URL canonical: picking a day (or jumping to another month)
// changes the URL to /client/admins/<id>/<date>.
watch(
  selectedDate,
  (d) => {
    const expected = `/client/admins/${props.admin_id}/${d}`;
    if (route.path !== expected) router.replace(expected);
  },
  { immediate: true },
);

function selectDay(iso) {
  router.push(`/client/admins/${props.admin_id}/${iso}`);
}

// All the days of this admin, for the calendar.
const daysQuery = useQuery({
  queryKey: ['client-admin-days', clientId, adminId],
  queryFn: () => clientApi.get(`/client/v1/admin/${adminId.value}/days`),
  enabled: clientId.value !== null && adminValid.value,
});

// The API serializes day dates as full ISO timestamps; normalize to YYYY-MM-DD.
const loadedDays = computed(() =>
  (daysQuery.data.value ?? []).map((d) => String(d.date).slice(0, 10)),
);
const loadedDaysSet = computed(() => new Set(loadedDays.value));
const isLoadedDay = computed(() => loadedDaysSet.value.has(selectedDate.value));

// Sessions of the selected day (the API answers [] for days that don't exist).
const sessionsQuery = useQuery({
  queryKey: ['client-admin-sessions', clientId, adminId, selectedDate],
  queryFn: () =>
    clientApi.get(`/client/v1/admin/${adminId.value}/days/${selectedDate.value}/sessions`),
  enabled: clientId.value !== null && adminValid.value,
});

// The full list of the client's parts (right panel and the table tint).
const partsQuery = useQuery({
  queryKey: ['client-parts', clientId],
  queryFn: () => clientApi.get('/client/v1/parts'),
});

// Parts of this admin and day, used to mark taken rows in the time table.
const myParts = computed(() =>
  (partsQuery.data.value ?? []).filter(
    (p) => p.admin_id === adminId.value && String(p.date).slice(0, 10) === selectedDate.value,
  ),
);

// Days of this admin that have one of my parts; the calendar renders them
// green (green is no longer used for "today" here).
const myPartDays = computed(() =>
  (partsQuery.data.value ?? [])
    .filter((p) => p.admin_id === adminId.value)
    .map((p) => String(p.date).slice(0, 10)),
);

const takeMutation = useMutation({
  mutationFn: (session) =>
    clientApi.post(
      `/client/v1/admin/${adminId.value}/days/${selectedDate.value}/sessions/${session.start}`,
    ),
  onSuccess: () => {
    qc.invalidateQueries({ queryKey: ['client-parts', clientId.value] });
    qc.invalidateQueries({ queryKey: ['client-admin-sessions', clientId.value, adminId.value, selectedDate.value] });
  },
});

const cancelMutation = useMutation({
  mutationFn: (part) =>
    clientApi.del(
      `/client/v1/admin/${part.admin_id}/days/${String(part.date).slice(0, 10)}/sessions/${part.start}`,
    ),
  onSuccess: () => {
    qc.invalidateQueries({ queryKey: ['client-parts', clientId.value] });
    qc.invalidateQueries({ queryKey: ['client-admin-sessions', clientId.value, adminId.value, selectedDate.value] });
  },
});

const busy = computed(() => takeMutation.isPending.value || cancelMutation.isPending.value);
const busyError = computed(
  () => takeMutation.error.value?.message || cancelMutation.error.value?.message,
);
</script>

<template>
  <div class="min-h-screen bg-background text-foreground">
    <ClientAuthPanel v-if="!auth.isAuthed" />

    <div v-else class="mx-auto flex min-h-screen w-full max-w-7xl flex-col">
      <header class="flex items-center justify-between border-b px-6 py-4">
        <h1 class="text-xl font-semibold">
          Sessions
          <template v-if="adminValid"> — admin #{{ adminId }}</template>
        </h1>
        <div class="flex items-center gap-2">
          <RouterLink
            to="/client/parts"
            class="mr-1 text-sm text-primary underline underline-offset-2"
          >
            My parts
          </RouterLink>
          <Button variant="outline" @click="auth.logout()">Log out</Button>
        </div>
      </header>

      <main
        class="grid flex-1 gap-6 p-6 lg:grid-cols-[minmax(280px,320px)_1fr_minmax(260px,320px)]"
      >
        <Card>
          <CardHeader class="p-4 pb-2">
            <CardTitle class="text-lg">Month</CardTitle>
          </CardHeader>
          <CardContent class="p-4 pt-0">
            <template v-if="daysQuery.isError.value">
              <p class="text-sm text-destructive">
                Failed to load days: {{ daysQuery.error.value?.message }}
              </p>
            </template>
            <MonthCalendar
              v-else
              :date="selectedDate"
              :loaded-days="loadedDays"
              :select-only-loaded="true"
              :part-days="myPartDays"
              :highlight-today="false"
              @select="selectDay"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle class="text-lg">Time table — {{ selectedDate }}</CardTitle>
          </CardHeader>
          <CardContent>
            <template v-if="!adminValid">
              <p class="text-sm text-destructive">Unknown admin id.</p>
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

            <ClientTimeTable
              v-else
              :sessions="sessionsQuery.data.value ?? []"
              :parts="myParts"
              :take="takeMutation.mutate"
              :cancel="cancelMutation.mutate"
              :busy="busy"
              :error="busyError"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle class="text-lg">My parts</CardTitle>
          </CardHeader>
          <CardContent>
            <template v-if="partsQuery.isLoading.value">
              <div class="flex items-center gap-2 p-4 text-sm text-muted-foreground">
                <Loader />
                Loading parts…
              </div>
            </template>

            <template v-else-if="partsQuery.isError.value">
              <p class="text-sm text-destructive">
                Failed to load parts: {{ partsQuery.error.value?.message }}
              </p>
            </template>

            <ClientPartsList
              v-else
              :parts="partsQuery.data.value ?? []"
              :cancel="cancelMutation.mutate"
              :busy="busy"
              :error="busyError"
            />
          </CardContent>
        </Card>
      </main>
    </div>
  </div>
</template>

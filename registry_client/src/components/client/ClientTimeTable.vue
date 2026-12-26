<script setup>
import { computed } from 'vue';
import { formatHour } from '../../lib/date';
import Button from '../ui/button.vue';
import Loader from '../ui/loader.vue';

const props = defineProps({
  sessions: { type: Array, default: () => [] },
  // The client's parts for this admin and day: [{ admin_id, date, start }].
  parts: { type: Array, default: () => [] },
  // (session) => void — take a place in this session
  take: { type: Function, required: true },
  // (part) => void — cancel this participation
  cancel: { type: Function, required: true },
  busy: { type: Boolean, default: false },
  error: { type: String, default: '' },
});

// The hourly session for each start hour, if it exists.
const byStart = computed(() => new Map(props.sessions.map((s) => [s.start, s])));

// The part the client has for each start hour of this day, if any.
const myPartByStart = computed(
  () => new Map(props.parts.map((p) => [p.start, p])),
);

function freePlaces(session) {
  const limit = session.limit_num ?? 0;
  const reg = session.reg_num ?? 0;
  return Math.max(0, limit - reg);
}

// Row tint: green for a session the client has taken, orange for a full
// session the client is not in (it has no Take place button either).
function rowClass(start) {
  if (myPartByStart.value.has(start)) return 'bg-emerald-200';
  const session = byStart.value.get(start);
  return session && freePlaces(session) === 0 ? 'bg-orange-200' : '';
}
</script>

<template>
  <div>
    <table class="w-full border-collapse text-sm">
      <thead>
        <tr class="border-b text-left">
          <th class="py-2 pr-4 font-medium">Start time</th>
          <th class="py-2 pr-4 font-medium">Limit of places</th>
          <th class="py-2 pr-4 font-medium">Free places available</th>
          <th class="py-2 font-medium" />
        </tr>
      </thead>
      <tbody>
        <tr v-for="hour in 24" :key="hour - 1" class="border-b last:border-b-0" :class="rowClass(hour - 1)">
          <td class="py-1.5 pr-4 tabular-nums">{{ formatHour(hour - 1) }}</td>
          <td class="py-1.5 pr-4 tabular-nums">
            {{ byStart.has(hour - 1) ? byStart.get(hour - 1).limit_num ?? '—' : '—' }}
          </td>
          <td class="py-1.5 pr-4 tabular-nums">
            {{ byStart.has(hour - 1) ? freePlaces(byStart.get(hour - 1)) : '—' }}
          </td>
          <td class="py-1.5 text-right">
            <template v-if="myPartByStart.has(hour - 1)">
              <Button size="sm" :disabled="busy" @click="cancel(myPartByStart.get(hour - 1))">
                <Loader v-if="busy" />
                Cancel
              </Button>
            </template>
            <template v-else-if="byStart.has(hour - 1) && freePlaces(byStart.get(hour - 1)) > 0">
              <Button size="sm" :disabled="busy" @click="take(byStart.get(hour - 1))">
                <Loader v-if="busy" />
                Take place
              </Button>
            </template>
            <span
              v-else-if="byStart.has(hour - 1)"
              class="text-sm text-muted-foreground"
            >
              Full
            </span>
          </td>
        </tr>
      </tbody>
    </table>

    <p v-if="error" class="mt-3 text-sm text-destructive">{{ error }}</p>
  </div>
</template>

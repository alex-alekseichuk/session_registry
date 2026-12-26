<script setup>
import { computed, ref } from 'vue';
import { formatHour } from '../../lib/date';
import Button from '../ui/button.vue';
import Input from '../ui/input.vue';
import Label from '../ui/label.vue';
import Loader from '../ui/loader.vue';

const props = defineProps({
  sessions: { type: Array, default: () => [] },
  // (session) => void
  create: { type: Function, required: true },
  busy: { type: Boolean, default: false },
  error: { type: String, default: '' },
});

// The hourly session for each start hour, if it exists.
const byStart = computed(() => new Map(props.sessions.map((s) => [s.start, s])));

const openHour = ref(null);
const limitDraft = ref(1);

function openForm(start) {
  openHour.value = start;
  limitDraft.value = 1;
}

function submitSession(start) {
  const limit = Math.max(1, Math.round(Number(limitDraft.value)) || 1);
  props.create({ start, limit_num: limit });
  openHour.value = null;
}

function freePlaces(session) {
  const limit = session.limit_num ?? 0;
  const reg = session.reg_num ?? 0;
  return Math.max(0, limit - reg);
}

// Row tint: planned sessions are blue; a fully booked one (free = 0) is orange.
function rowClass(start) {
  const session = byStart.value.get(start);
  if (!session) return '';
  return freePlaces(session) === 0 ? 'bg-orange-200' : 'bg-blue-200';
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
            <template v-if="openHour === hour - 1">
              <div class="flex items-center justify-end gap-2">
                <label class="text-sm text-muted-foreground" for="session-limit">Limit</label>
                <Input
                  id="session-limit"
                  type="number"
                  min="1"
                  step="1"
                  class="h-8 w-20"
                  v-model.number="limitDraft"
                />
                <Button size="sm" :disabled="busy" @click="submitSession(hour - 1)">
                  <Loader v-if="busy" />
                  Create session
                </Button>
              </div>
            </template>
            <Button
              v-else-if="!byStart.has(hour - 1)"
              variant="outline"
              size="sm"
              @click="openForm(hour - 1)"
            >
              Add session
            </Button>
          </td>
        </tr>
      </tbody>
    </table>

    <p v-if="error" class="mt-3 text-sm text-destructive">{{ error }}</p>
  </div>
</template>

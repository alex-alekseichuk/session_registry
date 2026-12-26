<script setup>
import { RouterLink } from 'vue-router';
import { formatHour } from '../../lib/date';
import Button from '../ui/button.vue';
import Loader from '../ui/loader.vue';

const props = defineProps({
  parts: { type: Array, default: () => [] },
  // (part) => void — cancel this participation
  cancel: { type: Function, required: true },
  busy: { type: Boolean, default: false },
  error: { type: String, default: '' },
});

// The API serializes date columns as full ISO timestamps.
function dayIso(part) {
  return String(part.date).slice(0, 10);
}

function adminName(part) {
  return [part.first_name, part.last_name].filter(Boolean).join(' ') || `admin #${part.admin_id}`;
}
</script>

<template>
  <div>
    <p v-if="parts.length === 0" class="text-sm text-muted-foreground">
      No participations yet.
    </p>

    <ul v-else class="flex flex-col gap-2">
      <li
        v-for="part in parts"
        :key="`${part.admin_id}|${dayIso(part)}|${part.start}`"
        class="flex items-center gap-3 rounded-md border p-3"
      >
        <div class="min-w-0 flex-1">
          <p class="text-sm font-medium tabular-nums">
            {{ dayIso(part) }} {{ formatHour(part.start) }}
          </p>
          <p class="truncate text-sm text-muted-foreground">
            {{ adminName(part) }}
            <RouterLink
              :to="`/client/admins/${part.admin_id}/${dayIso(part)}`"
              class="text-primary underline underline-offset-2"
            >
              view
            </RouterLink>
          </p>
        </div>
        <Button size="sm" variant="outline" :disabled="busy" @click="cancel(part)">
          <Loader v-if="busy" />
          Cancel
        </Button>
      </li>
    </ul>

    <p v-if="error" class="mt-3 text-sm text-destructive">{{ error }}</p>
  </div>
</template>

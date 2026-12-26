<script setup>
import { computed, ref, watch } from 'vue';
import { monthGrid, parseISODate, shiftMonth, toISODate, WEEKDAYS } from '../../lib/date';
import Button from '../ui/button.vue';

const props = defineProps({
  date: { type: String, required: true },
  loadedDays: { type: Array, default: () => [] },
  // Client UI: only loaded days are selectable. Clicking an unloaded day —
  // or jumping to a month whose same-day-of-month is unloaded — never
  // moves the selection; it only changes the visible month.
  selectOnlyLoaded: { type: Boolean, default: false },
  // Days the user has parts in (client UI); rendered green.
  partDays: { type: Array, default: () => [] },
  // Highlight today in green. Both UIs pass false: the client UI reserves
  // green for days with the user's parts, and the admin UI no longer
  // highlights today (the selection ring marks the current day).
  highlightToday: { type: Boolean, default: true },
});
const emit = defineEmits(['select']);

// The visible month. In the admin UI the visible month always equals the
// selected month; in the client UI it can drift when the jump target is an
// unloaded day.
const view = ref(parseISODate(props.date));

watch(
  () => props.date,
  (iso) => {
    const d = parseISODate(iso);
    if (d.getFullYear() !== view.value.getFullYear() || d.getMonth() !== view.value.getMonth()) {
      view.value = d;
    }
  },
  { immediate: true },
);

// Jumping to another month moves the selection to the same day of month in
// the new month (clamped); the parent changes the URL via the select event.
// The shift is based on the visible month, not the selected day: in
// selectOnlyLoaded mode the visible month can drift away from the selected
// one, and shifting from the old month would stall or skip months.
// In selectOnlyLoaded mode an unloaded target only changes the visible
// month, never the selection.
function changeMonth(delta) {
  const next = shiftMonth(view.value, delta);
  view.value = next;
  // In selectOnlyLoaded mode, only emit select for a loaded target; otherwise
  // the visible month changes alone (the selection never moves to an
  // unloaded day). Setting view first also snaps the visible month back to
  // the selected one when the URL is already at the target date.
  if (props.selectOnlyLoaded && !loadedSet.value.has(toISODate(next))) return;
  emit('select', toISODate(next));
}

function pickDay(iso) {
  if (props.selectOnlyLoaded && !loadedSet.value.has(iso)) return;
  // Bring the clicked day's month into view even when the URL already is at
  // that date (the visible month may have drifted after unloaded jumps).
  view.value = parseISODate(iso);
  emit('select', iso);
}

const todayIso = toISODate(new Date());
// loadedDays and partDays are already normalized 'YYYY-MM-DD' strings.
const loadedSet = computed(() => new Set(props.loadedDays));
const partDaysSet = computed(() => new Set(props.partDays));
const cells = computed(() => monthGrid(view.value));

function dayClass(cell) {
  const base =
    'inline-flex h-9 w-9 items-center justify-center rounded-md text-sm transition-colors';
  const colors = [
    partDaysSet.value.has(cell.iso) || (props.highlightToday && cell.iso === todayIso)
      ? 'bg-emerald-500 text-white' // days with my parts / today
      : loadedSet.value.has(cell.iso)
        ? 'bg-blue-600 text-white' // loaded days
        : cell.iso < todayIso
          ? 'bg-neutral-300 text-neutral-600' // past days
          : 'bg-transparent text-foreground hover:bg-muted', // empty days
  ];
  const selectable = !props.selectOnlyLoaded || loadedSet.value.has(cell.iso);
  return [
    base,
    ...colors,
    cell.iso === props.date && 'ring-2 ring-foreground',
    selectable ? 'cursor-pointer' : 'cursor-default',
  ];
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <Button variant="ghost" size="icon" aria-label="Previous month" @click="changeMonth(-1)">
        ‹
      </Button>
      <div class="text-sm font-medium">
        {{ new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(view) }}
      </div>
      <Button variant="ghost" size="icon" aria-label="Next month" @click="changeMonth(1)">
        ›
      </Button>
    </div>

    <div class="grid grid-cols-7 gap-1">
      <div
        v-for="day in WEEKDAYS"
        :key="day"
        class="flex h-6 items-center justify-center text-xs font-medium text-muted-foreground"
      >
        {{ day }}
      </div>
      <button
        v-for="cell in cells"
        :key="cell.iso"
        type="button"
        :aria-label="cell.iso"
        class="h-9 w-9 rounded-md text-sm transition-colors"
        :class="dayClass(cell)"
        @click="pickDay(cell.iso)"
      >
        {{ cell.date.getDate() }}
      </button>
    </div>
  </div>
</template>

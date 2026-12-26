<script setup>
import { computed } from 'vue';
import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query';
import { clientApi } from '../api/client';
import { useClientAuthStore } from '../stores/clientAuth';
import ClientAuthPanel from '../components/client/ClientAuthPanel.vue';
import ClientPartsList from '../components/client/ClientPartsList.vue';
import Card from '../components/ui/card.vue';
import CardHeader from '../components/ui/card-header.vue';
import CardTitle from '../components/ui/card-title.vue';
import CardContent from '../components/ui/card-content.vue';
import Button from '../components/ui/button.vue';
import Loader from '../components/ui/loader.vue';

const auth = useClientAuthStore();
const qc = useQueryClient();

// Scope the cache per client so switching accounts never shows stale data.
const clientId = computed(() => auth.clientId);

const partsQuery = useQuery({
  queryKey: ['client-parts', clientId],
  queryFn: () => clientApi.get('/client/v1/parts'),
});

const cancelMutation = useMutation({
  mutationFn: (part) =>
    clientApi.del(
      `/client/v1/admin/${part.admin_id}/days/${String(part.date).slice(0, 10)}/sessions/${part.start}`,
    ),
  onSuccess: () => {
    qc.invalidateQueries({ queryKey: ['client-parts', clientId.value] });
  },
});
</script>

<template>
  <div class="min-h-screen bg-background text-foreground">
    <ClientAuthPanel v-if="!auth.isAuthed" />

    <div v-else class="mx-auto flex min-h-screen w-full max-w-3xl flex-col">
      <header class="flex items-center justify-between border-b px-6 py-4">
        <h1 class="text-xl font-semibold">My parts</h1>
        <Button variant="outline" @click="auth.logout()">Log out</Button>
      </header>

      <main class="flex-1 p-6">
        <Card>
          <CardHeader>
            <CardTitle class="text-lg">Participations</CardTitle>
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
              :busy="cancelMutation.isPending.value"
              :error="cancelMutation.error.value?.message"
            />
          </CardContent>
        </Card>
      </main>
    </div>
  </div>
</template>

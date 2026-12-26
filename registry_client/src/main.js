import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { VueQueryPlugin } from '@tanstack/vue-query';
import { QueryClient } from '@tanstack/vue-query';
import App from './App.vue';
import router from './router';
import { initAuth } from './stores/auth';
import { initClientAuth } from './stores/clientAuth';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

const app = createApp(App);
app.use(createPinia());
app.use(VueQueryPlugin, { queryClient });
app.use(router);
// Remove an expired access token from local storage on page load.
initAuth();
initClientAuth();
app.mount('#app');

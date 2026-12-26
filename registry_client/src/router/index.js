import { createRouter, createWebHistory } from 'vue-router';
import AdminPage from '../pages/AdminPage.vue';
import ClientPartsPage from '../pages/ClientPartsPage.vue';
import ClientSessionsPage from '../pages/ClientSessionsPage.vue';
import { toISODate } from '../lib/date';

// The client sessions URL is /client/admins/:admin_id/:date; shorter or
// legacy forms canonicalize to today's date.
const clientSessionsToday = (adminId) => `/client/admins/${adminId}/${toISODate(new Date())}`;

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/admin' },
    { path: '/admin', component: AdminPage, props: true },
    { path: '/admin/:date', component: AdminPage, props: true },
    { path: '/client', redirect: '/client/parts' },
    { path: '/client/parts', component: ClientPartsPage },
    { path: '/client/admins/:admin_id', redirect: (to) => clientSessionsToday(to.params.admin_id) },
    { path: '/client/admins/:admin_id/sessions', redirect: (to) => clientSessionsToday(to.params.admin_id) },
    { path: '/client/admins/:admin_id/:date', component: ClientSessionsPage, props: true },
    // Unknown /client/... URLs stay in the client area, never bounce to /admin.
    { path: '/client/:pathMatch(.*)*', redirect: '/client/parts' },
    { path: '/:pathMatch(.*)*', redirect: '/admin' },
  ],
});

export default router;

import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import AdminView from '../views/AdminView.vue'
import AboutView from '../views/AboutView.vue'
import { analytics } from '../firebase'
import { logEvent } from 'firebase/analytics'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      path: '/about',
      name: 'about',
      component: AboutView,
    },
    {
      path: '/admin',
      name: 'admin',
      component: AdminView,
    },
    {
      path: '/apps/:appId',
      name: 'app-view',
      component: HomeView, // Using HomeView to render specific apps too
    },
  ],
})

router.afterEach((to) => {
  logEvent(analytics as any, 'page_view', {
    page_title: to.name?.toString() || to.path,
    page_location: window.location.href,
    page_path: to.path
  })
})

export default router

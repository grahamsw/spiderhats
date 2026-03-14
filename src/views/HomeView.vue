<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useSiteStore } from '../store/site'

const route = useRoute()
const siteStore = useSiteStore()

onMounted(async () => {
  await siteStore.fetchConfig()
})

// If appId is in route, use it; otherwise, use the default from store
const appId = computed(() => (route.params.appId as string) || siteStore.defaultHomePageId)

// Dynamically load the component from src/apps/
const dynamicComponent = computed(() => {
  const currentAppId = appId.value
  return defineAsyncComponent(() => import(`../apps/${currentAppId}.vue`))
})
</script>

<template>
  <div class="home-view">
    <Suspense>
      <component :is="dynamicComponent" />
      <template #fallback>
        <div class="loading">Loading App...</div>
      </template>
    </Suspense>
  </div>
</template>

<style scoped>
.home-view {
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
}
.loading {
  font-family: 'Roboto Mono', monospace;
  font-size: 1.2rem;
  color: #666;
}
</style>

<script setup lang="ts">
import { useSiteStore } from '../store/site'

const siteStore = useSiteStore()

function updateDefault(id: string) {
  siteStore.setDefaultHomePage(id)
}
</script>

<template>
  <div class="admin-container">
    <div class="admin-view">
      <h1>Admin Panel</h1>
      <section>
        <h2>Default Home Page</h2>
        <ul>
          <li v-for="app in siteStore.availableApps" :key="app.id">
            <button 
              :class="{ active: siteStore.defaultHomePageId === app.id }" 
              @click="updateDefault(app.id)"
            >
              {{ app.name }}
            </button>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<style scoped>
.admin-container {
  padding: 4rem 2rem;
  max-width: 800px;
}
.admin-view {
  font-family: 'Roboto Mono', monospace;
}
h1, h2 {
  font-weight: 300;
  margin-bottom: 1.5rem;
}
ul {
  list-style: none;
  padding: 0;
}
li {
  margin-bottom: 0.5rem;
}
button {
  background: transparent;
  border: 1px solid #444;
  color: #aaa;
  padding: 0.5rem 1rem;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.2s;
}
button:hover {
  background: rgba(255, 255, 255, 0.05);
  border-color: #666;
  color: #fff;
}
button.active {
  background: #00ffcc;
  color: #0d0d12;
  border-color: #00ffcc;
}
</style>

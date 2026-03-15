<script setup lang="ts">
import { useSiteStore } from '../store/site'

const siteStore = useSiteStore()
</script>

<template>
  <nav class="side-nav">
    <div class="logo-container">
      <router-link to="/" class="logo-link" title="Spider Hats">
        <img src="../assets/hero.png" alt="Spider Hat Logo" class="logo-img">
        <span class="logo-label">spiderhats</span>
      </router-link>
    </div>
    <div class="nav-links">
      <router-link 
        v-for="app in siteStore.availableApps" 
        :key="app.id" 
        :to="`/apps/${app.id}`" 
        class="nav-item"
        :title="app.name"
      >
        <span class="dot"></span>
        <span class="label">{{ app.name }}</span>
      </router-link>
    </div>

    <router-link to="/admin" class="admin-link" title="Admin">
      <span class="label">admin</span>
    </router-link>
  </nav>
</template>

<style scoped>
.side-nav {
  position: fixed;
  left: 0;
  top: 0;
  height: 100vh;
  width: 50px;
  background: #111;
  border-right: 1px solid #222;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 2rem 0;
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
  z-index: 1000;
}

.side-nav:hover {
  width: 200px;
  box-shadow: 2px 0 20px rgba(0,0,0,0.4);
}

.logo-container {
  padding: 0 0.5rem 2rem 0.5rem;
  margin-bottom: 2rem;
  border-bottom: 1px solid #222;
  width: 100%;
}

.logo-link {
  display: flex;
  align-items: center;
  text-decoration: none;
  overflow: hidden;
}

.logo-img {
  width: 34px;
  height: 34px;
  object-fit: contain;
  border-radius: 4px;
  flex-shrink: 0;
}

.logo-label {
  margin-left: 1rem;
  font-family: 'Roboto Mono', monospace;
  font-weight: bold;
  color: #fff;
  font-size: 1rem;
  opacity: 0;
  transition: opacity 0.2s;
  white-space: nowrap;
}

.side-nav:hover .logo-label {
  opacity: 1;
}

.nav-links {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 0 1rem;
}

.nav-item {
  display: flex;
  align-items: center;
  text-decoration: none;
  color: #888;
  margin-bottom: 1.5rem;
  width: 100%;
  white-space: nowrap;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #333;
  flex-shrink: 0;
  transition: background 0.3s;
}

.nav-item.router-link-active .dot {
  background: #00ffcc;
}

.label {
  margin-left: 1.5rem;
  font-family: 'Roboto Mono', monospace;
  font-size: 0.9rem;
  opacity: 0;
  transition: opacity 0.2s;
}

.side-nav:hover .label {
  opacity: 1;
}

.divider {
  width: 100%;
  height: 1px;
  background: #222;
  margin: 1rem 0;
}

.admin-link {
  padding: 0 1rem;
  text-decoration: none;
  color: #444;
  font-family: 'Roboto Mono', monospace;
  font-size: 0.7rem;
  transition: color 0.2s;
}

.admin-link:hover {
  color: #888;
}
</style>

<script setup lang="ts">
import { useSiteStore } from '../store/site'

const siteStore = useSiteStore()
</script>

<template>
  <nav class="side-nav">
    <div class="logo-container">
      <router-link to="/" class="logo-link" title="Spider Hats">
        <img src="/spiderhat.jpg" alt="Spider Hat Logo" class="logo-img">
      </router-link>
    </div>
    <div class="nav-links">
      <router-link to="/about" class="nav-item about-item" title="About">
        <i class="pi pi-info-circle info-icon"></i>
        <span class="label">about</span>
      </router-link>

      <div class="divider"></div>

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
  display: flex;
  justify-content: center;
  transition: padding 0.3s;
}

.side-nav:hover .logo-container {
  padding: 0 1rem 2rem 1rem;
}

.logo-link {
  display: flex;
  justify-content: center;
  align-items: center;
  text-decoration: none;
  width: 100%;
}

.logo-img {
  width: 34px;
  height: 34px;
  object-fit: cover;
  border-radius: 4px;
  flex-shrink: 0;
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1), 
              height 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  border: 1px solid #333;
}

.side-nav:hover .logo-img {
  width: 160px;
  height: 160px;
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

.info-icon {
  font-size: 1.2rem;
  width: 1.2rem;
  display: flex;
  justify-content: center;
  transition: color 0.3s;
}

.nav-item.router-link-active .info-icon {
  color: #00ffcc;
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

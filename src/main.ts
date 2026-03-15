import { createApp } from 'vue'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import Aura from '@primeuix/themes/aura'
import './style.css'
import App from './App.vue'
import router from './router'

// Handle domain redirection
if (typeof window !== 'undefined' && 
    window.location.hostname !== 'localhost' && 
    window.location.hostname !== '127.0.0.1' && 
    window.location.hostname !== 'www.spiderhats.com') {
    window.location.href = 'https://www.spiderhats.com' + window.location.pathname + window.location.search + window.location.hash;
}

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)
app.use(PrimeVue, {
    theme: {
        preset: Aura,
        options: {
            darkModeSelector: '.my-app-dark', // Standard for PrimeVue 4
        }
    }
})

app.mount('#app')

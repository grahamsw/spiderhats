import { defineStore } from 'pinia'
import { ref } from 'vue'
import { db } from '../firebase'
import { doc, getDoc, setDoc } from 'firebase/firestore'

export const useSiteStore = defineStore('site', () => {
  // Optimistically load from localStorage or default to Hypercube
  const cachedDefault = localStorage.getItem('spiderhats_default_page')
  const defaultHomePageId = ref(cachedDefault || 'Hypercube')
  
  const availableApps = ref([
    { id: 'Hypercube', name: 'Hypercube' },
    { id: 'Conway', name: "Conway's Life" },
    { id: 'Synth', name: 'Polyphonic Synth' },
    { id: 'DaylightSavings', name: 'Daylight Savings' },
    { id: 'WebSonifierDemo', name: 'Web Sonifier' },
    { id: 'StarsAndStripes', name: 'Stars & Stripes' },
    { id: 'Formants', name: 'Vocal Formants' },
    { id: 'Stellations', name: 'Stellar Polyhedra' },
    { id: 'MarketLandscape', name: 'Market Landscape' },
  ])
  
  const isLoading = ref(false) // Don't block the UI by default

  async function fetchConfig() {
    // Fetch in the background without blocking the UI
    try {
      const docRef = doc(db, 'settings', 'siteConfig')
      const docSnap = await getDoc(docRef)
      if (docSnap.exists()) {
        const newDefault = docSnap.data().defaultHomePageId
        if (newDefault !== defaultHomePageId.value) {
          defaultHomePageId.value = newDefault
          localStorage.setItem('spiderhats_default_page', newDefault)
        }
      }
    } catch (error) {
      console.error('Error fetching config:', error)
    }
  }

  async function setDefaultHomePage(id: string) {
    try {
      const docRef = doc(db, 'settings', 'siteConfig')
      await setDoc(docRef, { defaultHomePageId: id }, { merge: true })
      defaultHomePageId.value = id
      localStorage.setItem('spiderhats_default_page', id)
    } catch (error) {
      console.error('Error saving config:', error)
    }
  }

  return { defaultHomePageId, availableApps, isLoading, fetchConfig, setDefaultHomePage }
})

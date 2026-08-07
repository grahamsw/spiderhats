<script setup lang="ts">
import { reactive } from 'vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import Message from 'primevue/message'

const form = reactive({
  email: '',
  message: ''
})

const state = reactive({
  submitting: false,
  success: false,
  error: null as string | null
})

const handleSubmit = async () => {
  state.submitting = true
  state.error = null
  state.success = false

  try {
    const response = await fetch('https://formspree.io/f/xvzdqqwe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(form)
    })

    if (response.ok) {
      state.success = true
      form.email = ''
      form.message = ''
    } else {
      const data = await response.json()
      if (Object.hasOwn(data, 'errors')) {
        state.error = data.errors.map((error: any) => error.message).join(', ')
      } else {
        state.error = 'Oops! There was a problem submitting your form'
      }
    }
  } catch (err) {
    state.error = 'Oops! There was a problem submitting your form'
  } finally {
    state.submitting = false
  }
}
</script>

<template>
  <div class="about-container">
    <div class="content-wrapper">
      <header class="about-header">
        <h1 class="glitch-text" data-text="ABOUT SPIDERHATS">ABOUT SPIDERHATS</h1>
        <p class="subtitle">sound and vision</p>
      </header>

      <section class="intro-section">
        <p>
          SpiderHats is a collection of visual and auditory demos of things that I find interesting. <a href="https://github.com/grahamsw/spiderhats" target="_blank">the repo</a>
        </p>
        <p>
         My main interest at the moment is sonification, particularly the aesthetic challenge of producing tolerable background noise.
         </p>

         <p>When I started looking at sonification I thought the difficulty would be creating sound that varied with data. 
          That turns out to be the easy bit. What's far harder is creating a sound that you don't want to turn off.
         </p>
         
         <p>
          Having worked with Supercollider for a few years
          I've been very impressed recently at how much can be done in the browser with WebAudio and Tone.js.

        </p>

      </section>

      <section class="contact-section">
        <h2 class="section-title">GET IN TOUCH</h2>
        <p class="section-desc">Feel free to get in touch. Particularly if you want to collaborate.</p>

        <form @submit.prevent="handleSubmit" class="contact-form">
          <div class="field">
            <label for="email">EMAIL</label>
            <InputText 
              id="email" 
              v-model="form.email" 
              type="email" 
              placeholder="you@example.com" 
              required 
              class="terminal-input"
            />
          </div>

          <div class="field">
            <label for="message">MESSAGE</label>
            <Textarea 
              id="message" 
              v-model="form.message" 
              rows="5" 
              placeholder="System query..." 
              required 
              class="terminal-input"
            />
          </div>

          <div class="actions">
            <Button 
              type="submit" 
              label="SEND MESSAGE" 
              :loading="state.submitting" 
              class="terminal-button"
            />
          </div>

          <transition name="fade">
            <div v-if="state.success" class="form-feedback success">
              <Message severity="success" :closable="false">Message transmitted successfully. Transmission received.</Message>
            </div>
          </transition>

          <transition name="fade">
            <div v-if="state.error" class="form-feedback error">
              <Message severity="error" :closable="false">{{ state.error }}</Message>
            </div>
          </transition>
        </form>
      </section>
    </div>
  </div>
</template>

<style scoped>
@font-face {
  font-family: 'Blippo';
  src: url('/fonts/Blippo-Heavy.ttf') format('truetype');
  font-weight: bold;
  font-style: normal;
}

.about-container {
  min-height: 100vh;
  padding: 4rem 2rem;
  background: #0a0a0a;
  color: #e0e0e0;
  display: flex;
  justify-content: center;
  font-family: 'Roboto Mono', monospace;
}

.content-wrapper {
  max-width: 800px;
  width: 100%;
}

.about-header {
  margin-bottom: 3rem;
  border-bottom: 1px solid #333;
  padding-bottom: 2rem;
}

.glitch-text {
  font-size: 3rem;
  font-weight: 800;
  color: #00ffcc;
  text-transform: uppercase;
  position: relative;
  text-shadow: 0 0 10px rgba(0, 255, 204, 0.3);
}

.subtitle {
  font-family: 'Blippo', sans-serif;
  color: #a0a0a0;
  font-size: 1.8rem;
  margin-top: 0.5rem;
  letter-spacing: 0.03em;
}

.intro-section {
  font-size: 1.1rem;
  line-height: 1.8;
  margin-bottom: 4rem;
}

.intro-section p {
  margin-bottom: 1.5rem;
}

.section-title {
  color: #00ffcc;
  font-size: 1.5rem;
  margin-bottom: 1rem;
  letter-spacing: 2px;
}

.section-desc {
  color: #888;
  margin-bottom: 2rem;
}

.contact-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  background: #111;
  padding: 2rem;
  border: 1px solid #222;
  border-radius: 4px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.field label {
  font-size: 0.8rem;
  color: #666;
  letter-spacing: 1px;
}

.terminal-input {
  background: #050505 !important;
  border: 1px solid #333 !important;
  color: #00ffcc !important;
  font-family: 'Roboto Mono', monospace !important;
  transition: border-color 0.3s, box-shadow 0.3s;
}

.terminal-input:focus {
  border-color: #00ffcc !important;
  box-shadow: 0 0 5px rgba(0, 255, 204, 0.2) !important;
}

.terminal-button {
  background: #00ffcc !important;
  border: none !important;
  color: #000 !important;
  font-weight: bold !important;
  padding: 0.75rem 2rem !important;
  font-family: 'Roboto Mono', monospace !important;
  letter-spacing: 1px;
}

.terminal-button:hover {
  background: #00cca3 !important;
  box-shadow: 0 0 15px rgba(0, 255, 204, 0.4) !important;
}

.form-feedback {
  margin-top: 1rem;
}

.fade-enter-active, .fade-leave-active {
  transition: opacity 0.5s;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>

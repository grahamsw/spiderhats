import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
import { getAuth } from 'firebase/auth'
import { getAnalytics } from 'firebase/analytics'

// Replace with your Firebase config from the Firebase Console
// const firebaseConfig = {
//   apiKey: "YOUR_API_KEY",
//   authDomain: "spiderhats.firebaseapp.com",
//   projectId: "spiderhats",
//   storageBucket: "spiderhats.firebasestorage.app",
//   messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
//   appId: "YOUR_APP_ID"
// }
const firebaseConfig = {
  apiKey: "AIzaSyC9MCJQXNZGOh17IXPvt9sqeiHFQEqKf8A",
  authDomain: "spiderhats-46a99.firebaseapp.com",
  projectId: "spiderhats-46a99",
  storageBucket: "spiderhats-46a99.firebasestorage.app",
  messagingSenderId: "11323126703",
  appId: "1:11323126703:web:30bd4ebc15dfcb6956f55a",
  measurementId: "G-2Y167KGEQY"
};


const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)
export const auth = getAuth(app)
export const analytics = getAnalytics(app)

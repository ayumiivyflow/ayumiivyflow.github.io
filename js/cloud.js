// Firebase connection for Ivy Flow: Authentication (email and password) and Cloud Firestore.
// The web config below is public by design; access is controlled by firestore.rules.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged }
  from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, getDoc, setDoc, deleteDoc, collection, addDoc, updateDoc, onSnapshot, query, orderBy, arrayUnion }
  from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';

const app = initializeApp({
  apiKey: 'AIzaSyByJoHf69mrNKFFj2qzgVOCfLYBvxl1doM',
  authDomain: 'ivy-flow-9eb62.firebaseapp.com',
  projectId: 'ivy-flow-9eb62',
  storageBucket: 'ivy-flow-9eb62.firebasestorage.app',
  messagingSenderId: '49481346210',
  appId: '1:49481346210:web:a0b38b34eacbdb264f7bfb'
});
const auth = getAuth(app);
// Keep a copy of the user's data on the device so the app also works offline.
const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
const clean = v => JSON.parse(JSON.stringify(v)); // Firestore rejects undefined values

const MESSAGES = {
  'auth/email-already-in-use': 'An account with this email already exists.',
  'auth/invalid-credential': 'Email or password is incorrect.',
  'auth/wrong-password': 'Email or password is incorrect.',
  'auth/user-not-found': 'Email or password is incorrect.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/weak-password': 'Password must be at least 6 characters.',
  'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
  'auth/network-request-failed': 'No internet connection. Please check your connection and try again.'
};
const friendly = e => new Error(MESSAGES[e && e.code] || (e && e.message) || 'Something went wrong.');

export const cloud = {
  onAuth(cb) { return onAuthStateChanged(auth, cb); },
  async register(email, password) {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      // The first account to sign up becomes the forum admin.
      try {
        const ref = doc(db, 'meta', 'admin');
        if (!(await getDoc(ref)).exists()) await setDoc(ref, { uid: cred.user.uid, created: Date.now() });
      } catch (e) { /* admin already claimed */ }
      return cred.user;
    } catch (e) { throw friendly(e); }
  },
  async login(email, password) {
    try { return (await signInWithEmailAndPassword(auth, email, password)).user; } catch (e) { throw friendly(e); }
  },
  logout() { return signOut(auth); },
  async isAdmin(uid) {
    try { const s = await getDoc(doc(db, 'meta', 'admin')); return s.exists() && s.data().uid === uid; } catch (e) { return false; }
  },
  async loadUser(uid) { const s = await getDoc(doc(db, 'users', uid)); return s.exists() ? s.data() : null; },
  saveUser(uid, value) { return setDoc(doc(db, 'users', uid), clean(value)); },

  // Forum
  watchForum(cb) {
    return onSnapshot(query(collection(db, 'forum'), orderBy('created', 'desc')),
      snap => cb(snap.docs.map(d => ({ id: d.id, ...d.data() }))), () => cb([]));
  },
  addPost(post) { return addDoc(collection(db, 'forum'), clean(post)); },
  addReply(id, reply) { return updateDoc(doc(db, 'forum', id), { replies: arrayUnion(clean(reply)) }); },
  report(id, uid) { return updateDoc(doc(db, 'forum', id), { reports: arrayUnion(uid) }); },
  setHidden(id, hidden) { return updateDoc(doc(db, 'forum', id), { hidden, reports: [] }); },
  deletePost(id) { return deleteDoc(doc(db, 'forum', id)); },

  // Feedback
  sendFeedback(fb) { return addDoc(collection(db, 'feedback'), clean(fb)); },
  watchFeedback(cb) {
    return onSnapshot(query(collection(db, 'feedback'), orderBy('created', 'desc')),
      snap => cb(snap.docs.map(d => ({ id: d.id, ...d.data() }))), () => cb(null));
  },

  // Partner Mode
  saveShare(code, value) { return setDoc(doc(db, 'shares', code), clean(value)); },
  deleteShare(code) { return deleteDoc(doc(db, 'shares', code)); },
  async loadShare(code) { const s = await getDoc(doc(db, 'shares', code)); return s.exists() ? s.data() : null; }
};

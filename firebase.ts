import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyC3TGRlgZVNidD7ewbNbssPsSGAv1sTYkQ",
  authDomain: "reunite-lost-found-d6c54.firebaseapp.com",
  projectId: "reunite-lost-found-d6c54",
  storageBucket: "reunite-lost-found-d6c54.firebasestorage.app",
  messagingSenderId: "722842413905",
  appId: "1:722842413905:android:197bd4d7e60465e66b0170"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;

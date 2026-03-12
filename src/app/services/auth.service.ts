import { Injectable, signal, inject } from '@angular/core';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  User,
  setPersistence,
  browserSessionPersistence
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { Router } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class AuthService {
  currentUser = signal<User | null>(null);
  isAuthReady = signal<boolean>(false);
  private router = inject(Router);

  constructor() {
    setPersistence(auth, browserSessionPersistence).catch(console.error);
    onAuthStateChanged(auth, (user) => {
      this.currentUser.set(user);
      this.isAuthReady.set(true);
      if (!user && this.router.url !== '/auth') {
        this.router.navigate(['/auth']);
      } else if (user && this.router.url === '/auth') {
        this.router.navigate(['/']);
      }
    });
  }

  async register(email: string, pass: string) {
    await setPersistence(auth, browserSessionPersistence);
    const cred = await createUserWithEmailAndPassword(auth, email, pass);
    await setDoc(doc(db, 'users', cred.user.uid), {
      email: cred.user.email,
      createdAt: new Date().toISOString()
    });
  }

  async login(email: string, pass: string) {
    await setPersistence(auth, browserSessionPersistence);
    await signInWithEmailAndPassword(auth, email, pass);
  }

  async logout() {
    await signOut(auth);
    this.router.navigate(['/auth']);
  }
}

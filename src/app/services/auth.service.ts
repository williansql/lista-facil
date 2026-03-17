import { Injectable, signal, inject } from '@angular/core';
import { Router } from '@angular/router';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  sendPasswordResetEmail, 
  updatePassword,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
  EmailAuthProvider,
  reauthenticateWithCredential
} from 'firebase/auth';
import { auth } from '../../firebase';

export interface User {
  id: string;
  email: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  currentUser = signal<User | null>(null);
  isAuthReady = signal<boolean>(false);
  private router = inject(Router);

  constructor() {
    onAuthStateChanged(auth, (user: FirebaseUser | null) => {
      if (user) {
        this.currentUser.set({
          id: user.uid,
          email: user.email || ''
        });
        if (this.router.url === '/auth') {
          this.router.navigate(['/']);
        }
      } else {
        this.currentUser.set(null);
        if (this.router.url !== '/auth') {
          this.router.navigate(['/auth']);
        }
      }
      this.isAuthReady.set(true);
    });
  }

  isAuthenticated(): boolean {
    return !!this.currentUser();
  }

  getToken(): string | null {
    return null;
  }

  async register(email: string, pass: string) {
    await createUserWithEmailAndPassword(auth, email, pass);
    this.router.navigate(['/']);
  }

  async login(email: string, pass: string) {
    await signInWithEmailAndPassword(auth, email, pass);
    this.router.navigate(['/']);
  }

  async resetPassword(email: string) {
    await sendPasswordResetEmail(auth, email);
    return true;
  }

  async changePassword(currentPass: string, newPass: string) {
    const user = auth.currentUser;
    if (!user || !user.email) throw new Error('User not logged in');
    
    const credential = EmailAuthProvider.credential(user.email, currentPass);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPass);
    return true;
  }

  async logout() {
    await signOut(auth);
    this.router.navigate(['/auth']);
  }
}

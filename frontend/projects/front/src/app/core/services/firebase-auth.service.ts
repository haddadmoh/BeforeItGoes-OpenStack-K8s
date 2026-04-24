import { Injectable } from '@angular/core';
import { signInAnonymously } from 'firebase/auth';
import { firebaseAuth } from '../firebase/firebase.config';

@Injectable({
  providedIn: 'root'
})
export class FirebaseAuthService {

  async init(): Promise<void> {
    if (firebaseAuth.currentUser) return;
    await signInAnonymously(firebaseAuth);
  }

}
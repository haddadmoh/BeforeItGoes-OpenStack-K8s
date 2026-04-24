import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';
import { getAuth } from 'firebase/auth';
import { environment } from '../../../environments/environment';

const app = initializeApp(environment.firebase);

export const firebaseDb = getDatabase(app);
export const firebaseAuth = getAuth(app);
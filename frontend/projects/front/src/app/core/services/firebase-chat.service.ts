import { Injectable } from '@angular/core';
import { firebaseDb } from '../firebase/firebase.config';
import { ref, push, set, onValue, off } from 'firebase/database';

@Injectable({
  providedIn: 'root'
})
export class FirebaseChatService {

  listen(wasteLotId: number, callback: (msgs: any[]) => void): () => void {
    const dbRef = ref(firebaseDb, `messages/lot_${wasteLotId}`);

    const unsubscribe = onValue(dbRef, snapshot => {
      const data = snapshot.val();

      if (!data) {
        callback([]);
        return;
      }

      const messages = Object.entries(data).map(([id, val]: any) => ({
        id,
        ...val
      }));

      messages.sort((a: any, b: any) => a.sentAt - b.sentAt);

      callback(messages);
    });

    return () => off(dbRef, 'value', unsubscribe);
  }

  async send(message: any): Promise<void> {
    const dbRef = ref(firebaseDb, `messages/lot_${message.wasteLotId}`);
    const newMsg = push(dbRef);

    await set(newMsg, message);
  }
}
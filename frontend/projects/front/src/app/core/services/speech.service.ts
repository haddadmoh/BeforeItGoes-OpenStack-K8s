import { Injectable, signal } from '@angular/core';

export type SpeechLang = 'fr' | 'en-US' | 'ar-SA';

@Injectable({ providedIn: 'root' })
export class SpeechService {
  private recognition: any = null;
  private resultReceived = false; // ✅

  isListening = signal(false);
  isSupported = signal(false);
  selectedLang = signal<SpeechLang>('fr');

  readonly langs: { code: SpeechLang; label: string; flag: string }[] = [
    { code: 'fr', label: 'Français', flag: '🇫🇷' },
    { code: 'en-US', label: 'English', flag: '🇺🇸' },
    { code: 'ar-SA', label: 'العربية', flag: '🇸🇦' },
  ];

  constructor() {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    this.isSupported.set(!!SpeechRecognition);
  }

  setLang(lang: SpeechLang): void {
    this.selectedLang.set(lang);
  }

  startListening(onResult: (text: string) => void, onEnd?: () => void): void {
    if (!this.isSupported()) return;

    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    this.recognition = new SpeechRecognition();
    this.recognition.lang = this.selectedLang();
    this.recognition.continuous = false;
    this.recognition.interimResults = false;
    this.resultReceived = false; // ✅

    this.recognition.onstart = () => {
      this.isListening.set(true);
      this.resultReceived = false; // ✅
    };

    this.recognition.onresult = (event: any) => {
      if (this.resultReceived) return; // ✅ évite le double
      this.resultReceived = true;
      const transcript = event.results[0][0].transcript;
      onResult(transcript);
    };

    this.recognition.onerror = () => {
      this.isListening.set(false);
      this.resultReceived = false;
    };

    this.recognition.onend = () => {
      this.isListening.set(false);
      this.resultReceived = false;
      if (onEnd) onEnd();
    };

    this.recognition.start();
  }

  stopListening(): void {
    if (this.recognition) {
      this.recognition.stop();
      this.isListening.set(false);
      this.resultReceived = false;
    }
  }
}
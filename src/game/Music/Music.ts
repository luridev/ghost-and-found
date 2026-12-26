import type { Preferences } from '@/game/types';

export class Music {
  private readonly audio = new Audio();
  private readonly listeners = new AbortController();
  private readonly failed = new Set<string>();
  private readonly tracks: Array<string>;
  private enabled: boolean;
  private readonly failedAll: () => void;
  private current = '';
  private attempt = 0;
  private blurred = false;
  private suspended = false;

  constructor(tracks: Array<string>, preferences: Preferences, failedAll: () => void) {
    this.failedAll = failedAll;
    this.enabled = preferences.music;
    this.tracks = tracks;
    this.audio.preload = 'none';
    this.audio.volume = preferences.volume;
    const { signal } = this.listeners;

    this.audio.addEventListener('ended', () => {
      this.play();
    }, { signal });

    this.audio.addEventListener('error', () => {
      if (this.audio.error !== null) {
        this.skip();
      }
    }, { signal });

    // User activation occurs on mouse down, but on release for touch and pen.
    const activate = () => {
      this.play();
    };

    document.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse') {
        activate();
      }
    }, { signal, capture: true });

    document.addEventListener('pointerup', (event) => {
      if (event.pointerType !== 'mouse') {
        activate();
      }
    }, { signal, capture: true });

    document.addEventListener('keydown', activate, { signal, capture: true });

    const resume = () => {
      if (this.current !== '' || this.failed.size > 0) {
        this.play();
      }
    };

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.pause();
      } else {
        resume();
      }
    }, { signal });

    window.addEventListener('blur', () => {
      this.blurred = true;
      this.pause();
    }, { signal });

    window.addEventListener('focus', () => {
      this.blurred = false;
      resume();
    }, { signal });

    window.addEventListener('pagehide', () => {
      this.suspended = true;
      this.pause();
    }, { signal });

    window.addEventListener('pageshow', () => {
      this.suspended = false;
      resume();
    }, { signal });
  }

  configure(preferences: Preferences): void {
    this.audio.volume = preferences.volume;

    if (this.enabled === preferences.music) {
      return;
    }

    this.enabled = preferences.music;

    if (this.enabled) {
      this.failed.clear();
      this.play();
    } else {
      this.pause();
    }
  }

  destroy(): void {
    this.listeners.abort();
    this.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
  }

  private play(): void {
    if (!this.enabled || this.blurred || this.suspended || document.hidden || !this.audio.paused) {
      return;
    }

    if (this.current === '' || this.audio.ended || this.audio.error !== null) {
      const available = this.tracks.filter((track) => !this.failed.has(track));
      const choices = available.length > 1 ? available.filter((track) => track !== this.current) : available;

      if (choices.length === 0) {
        // Stop retrying when offline. An explicit click can try again.
        this.enabled = false;
        this.failedAll();

        return;
      }

      this.current = choices[Math.floor(Math.random() * choices.length)];
      this.audio.src = this.current;
    }

    this.attempt += 1;
    const attempt = this.attempt;

    this.audio.play().catch((error: unknown) => {
      if (attempt !== this.attempt) {
        return;
      }

      // For autoplay restrictions leave the same track ready for the next gesture.
      if ((error instanceof DOMException && error.name === 'NotSupportedError') || this.audio.error !== null) {
        this.skip();
      }
    });
  }

  private skip(): void {
    this.pause();
    this.failed.add(this.current);
    this.current = '';
    this.play();
  }

  private pause(): void {
    this.attempt += 1;
    this.audio.pause();
  }
}

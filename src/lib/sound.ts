export type SoundTheme = 'campana_tuzona' | 'pulso_ejecutivo' | 'rayo_express' | 'silencio';

const STORAGE_KEY = 'tuzona_sound_theme';
const COLOR_KEY = 'tuzona_accent_theme';

export type AccentTheme = 'naranja_verde' | 'azul_oceano' | 'morado_pro' | 'esmeralda';

export function getSavedSoundTheme(): SoundTheme {
  try {
    return (localStorage.getItem(STORAGE_KEY) as SoundTheme) || 'campana_tuzona';
  } catch {
    return 'campana_tuzona';
  }
}

export function setSavedSoundTheme(theme: SoundTheme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // ignore
  }
}

export function getSavedAccentTheme(): AccentTheme {
  try {
    return (localStorage.getItem(COLOR_KEY) as AccentTheme) || 'naranja_verde';
  } catch {
    return 'naranja_verde';
  }
}

export function setSavedAccentTheme(theme: AccentTheme) {
  try {
    localStorage.setItem(COLOR_KEY, theme);
  } catch {
    // ignore
  }
}

export function playNotificationSound(overrideTheme?: SoundTheme) {
  const theme = overrideTheme ?? getSavedSoundTheme();
  if (theme === 'silencio') return;

  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, start: number, duration: number, type: OscillatorType = 'sine', peak = 0.28) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + start);

      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(peak, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + duration + 0.02);
    };

    if (theme === 'campana_tuzona') {
      // Campana cristalina doble ascendente (Mi5 -> Si5)
      playTone(659.25, 0, 0.28, 'sine', 0.3);
      playTone(987.77, 0.14, 0.45, 'triangle', 0.25);
    } else if (theme === 'pulso_ejecutivo') {
      // Doble pulso suave tipo notificación moderna (Sol5 -> Sol5)
      playTone(783.99, 0, 0.14, 'sine', 0.28);
      playTone(783.99, 0.17, 0.24, 'sine', 0.32);
    } else if (theme === 'rayo_express') {
      // Arpegio rápido de 3 notas brillantes (Do5 -> Mi5 -> Sol5)
      playTone(523.25, 0, 0.12, 'triangle', 0.25);
      playTone(659.25, 0.09, 0.12, 'triangle', 0.25);
      playTone(1046.5, 0.18, 0.35, 'sine', 0.3);
    }
  } catch {
    // Algunos navegadores requieren interacción previa del usuario
  }
}

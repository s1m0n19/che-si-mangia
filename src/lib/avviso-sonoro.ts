/**
 * Segnale del timer da cucina: tre bip generati con Web Audio (nessun file da scaricare, funziona anche
 * offline) e una vibrazione dove il dispositivo la supporta. I browser permettono l'audio solo dopo un
 * gesto: il contesto si crea e si sblocca al tocco su "Avvia"; se manca, il timer funziona lo stesso.
 */
let contesto: AudioContext | null = null;

/** Da chiamare dentro un gesto dell'utente (tocco su "Avvia" o "Riprendi"). */
export function sbloccaAudio(): void {
  try {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return;
    contesto ??= new C();
    if (contesto.state === "suspended") void contesto.resume().catch(() => {});
  } catch {
    contesto = null;
  }
}

/** Tre bip brevi; restituisce false se il browser non può suonare (il timer resta valido). */
export function suonaAvviso(): boolean {
  try {
    navigator.vibrate?.([300, 150, 300, 150, 300]);
  } catch {}
  if (!contesto || contesto.state !== "running") return false;
  try {
    const t = contesto.currentTime;
    for (let i = 0; i < 3; i++) {
      const osc = contesto.createOscillator();
      const vol = contesto.createGain();
      osc.type = "sine";
      osc.frequency.value = 880;
      vol.gain.setValueAtTime(0.0001, t + i * 0.35);
      vol.gain.exponentialRampToValueAtTime(0.35, t + i * 0.35 + 0.02);
      vol.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.35 + 0.22);
      osc.connect(vol).connect(contesto.destination);
      osc.start(t + i * 0.35);
      osc.stop(t + i * 0.35 + 0.25);
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Controlli sugli indirizzi per l'import da link (ARCHITETTURA §4.4): solo http/https verso
 * indirizzi pubblici, mai verso la rete interna (localhost, reti private, metadati del cloud).
 * Logica pura, con test.
 */

export type Social = "instagram" | "tiktok" | "facebook";

export type EsitoIndirizzo = { ok: true; url: URL } | { ok: false; problema: string };

/** Indirizzo scritto o incollato dall'utente → URL accettabile, o il motivo per cui non lo è. */
export function controllaIndirizzo(testo: string): EsitoIndirizzo {
  const t = testo.trim();
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(t) ? t : `https://${t}`);
  } catch {
    return { ok: false, problema: "Questo non sembra un indirizzo di una pagina web." };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return { ok: false, problema: "Servono indirizzi che iniziano con http o https." };
  if (url.username || url.password) return { ok: false, problema: "L'indirizzo non può contenere nome utente o password." };
  if (url.port && url.port !== "80" && url.port !== "443") return { ok: false, problema: "Questo indirizzo usa una porta non consentita." };
  const host = url.hostname.toLowerCase();
  if (!host.includes(".") || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal"))
    return { ok: false, problema: "Si possono leggere solo pagine pubbliche su internet." };
  if (indirizzoIp(host) && ipPrivato(host)) return { ok: false, problema: "Si possono leggere solo pagine pubbliche su internet." };
  return { ok: true, url };
}

/** L'host è scritto come indirizzo IP (v4 o v6 tra parentesi quadre)? */
export function indirizzoIp(host: string): boolean {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith("[") || host.includes(":");
}

function ipv4Privato(ip: string): boolean {
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((x) => !Number.isInteger(x) || x < 0 || x > 255)) return true; // malformato: meglio rifiutare
  const [a, b] = p;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) || // rete condivisa degli operatori
    (a === 169 && b === 254) || // collegamento locale e metadati del cloud
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224 // multicast e riservati
  );
}

/** Indirizzo IP non pubblico (privato, locale, riservato), v4 o v6. */
export function ipPrivato(ip: string): boolean {
  const x = ip.replace(/^\[|\]$/g, "").toLowerCase();
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(x)) return ipv4Privato(x);
  if (x === "::" || x === "::1") return true;
  const mappato = x.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (mappato) return ipv4Privato(mappato[1]);
  if (/^::ffff:/.test(x)) return true;
  return /^(fc|fd)/.test(x) || /^fe[89ab]/.test(x) || /^ff/.test(x);
}

/** Link di un social, dove la ricetta (se c'è) sta nella didascalia del post [D96]. */
export function social(url: URL): Social | null {
  const h = url.hostname.toLowerCase().replace(/^(www|m)\./, "");
  if (h === "instagram.com" || h.endsWith(".instagram.com") || h === "instagr.am") return "instagram";
  if (h === "tiktok.com" || h.endsWith(".tiktok.com")) return "tiktok";
  if (h === "facebook.com" || h.endsWith(".facebook.com") || h === "fb.watch") return "facebook";
  return null;
}

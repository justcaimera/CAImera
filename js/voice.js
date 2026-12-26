// Voz que avisa y anima, con la que trae el propio dispositivo.
const S = self.speechSynthesis; let on = true, voz = null, last = -1e9;
const choose = () => { const es = (S?.getVoices() || []).filter(v => /^es/i.test(v.lang)); voz = es.find(v => v.localService && /es[-_]ES/i.test(v.lang)) || es.find(v => v.localService) || es[0] || null; };
if (S) { choose(); S.addEventListener?.('voiceschanged', choose); }
export const canTalk = () => !!S;
export const setVoice = v => { on = v; if (!v) S?.cancel(); };
/** now: corta lo que esté diciendo. gap: segundos mínimos desde la frase anterior. */
export function say(text, { now = false, gap = 0 } = {}) {
  if (!S || !on || !text || document.hidden) return false; const t = performance.now(); if (!now && (S.speaking || t - last < gap * 1000)) return false;
  if (now) S.cancel(); const u = new SpeechSynthesisUtterance(String(text).toLowerCase()); if (voz) u.voice = voz; u.lang = voz?.lang || 'es-ES'; u.rate = 1.15; u.pitch = 1.1; S.speak(u); last = t; return true;
}
export const hush = () => S?.cancel();

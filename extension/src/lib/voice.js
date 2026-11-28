// Mistral Voxtral: speak() narrates (TTS), record() is push-to-talk dictation (STT).
// Without a Mistral key, narration falls back to the browser voice and dictation is unavailable.
import { loadSettings } from "./storage.js";

const API = "https://api.mistral.ai/v1";
let audio = null;
let token = 0;
const cache = new Map(); // text -> object URL, so repeated prompts play instantly

export function stopSpeaking() {
  token++;
  audio?.pause(); audio = null;
  globalThis.speechSynthesis?.cancel();
}

/** Speak `text` unless muted. Resolves when playback ends (or right away if muted / interrupted). */
export async function speak(text) {
  const s = await loadSettings();
  stopSpeaking();
  if (s.muted || !text) return;
  const mine = ++token;
  try {
    if (!s.mistralKey) throw new Error("no key");
    let url = cache.get(text);
    if (!url) {
      const r = await fetch(`${API}/audio/speech`, {
        method: "POST",
        headers: { Authorization: `Bearer ${s.mistralKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: s.ttsModel, input: text.slice(0, 2000), voice_id: s.voice, response_format: "mp3" }),
      });
      if (!r.ok) throw new Error(`Voxtral TTS ${r.status}`);
      const { audio_data } = await r.json();
      const bytes = Uint8Array.from(atob(audio_data), (c) => c.charCodeAt(0));
      url = URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" }));
      cache.set(text, url);
    }
    if (mine !== token) return;
    audio = new Audio(url);
    await audio.play();
    await new Promise((res) => { audio.onended = res; audio.onerror = res; audio.onpause = res; });
  } catch (e) {
    if (mine !== token) return;
    if (e.name === "NotAllowedError") return; // autoplay blocked; the text is on screen anyway
    const synth = globalThis.speechSynthesis;
    if (!synth) return;
    await new Promise((res) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-GB"; u.onend = res; u.onerror = res;
      synth.speak(u);
    });
  }
}

/** Push-to-talk. Returns { stop(): Promise<string> } that resolves with the Voxtral transcript. */
export async function record() {
  const s = await loadSettings();
  if (!s.mistralKey) throw new Error("Add a Mistral key in Settings to dictate.");
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const rec = new MediaRecorder(stream);
  const chunks = [];
  rec.ondataavailable = (e) => chunks.push(e.data);
  const stopped = new Promise((r) => { rec.onstop = r; });
  rec.start();
  return {
    async stop() {
      rec.stop(); await stopped;
      stream.getTracks().forEach((t) => t.stop());
      const form = new FormData();
      form.set("model", s.sttModel);
      form.set("file", new Blob(chunks, { type: rec.mimeType }), "speech.webm");
      const r = await fetch(`${API}/audio/transcriptions`, { method: "POST", headers: { Authorization: `Bearer ${s.mistralKey}` }, body: form });
      if (!r.ok) throw new Error(`Voxtral STT ${r.status}: ${(await r.text()).slice(0, 200)}`);
      return ((await r.json()).text || "").trim();
    },
    cancel() { try { rec.stop(); } catch { /* already stopped */ } stream.getTracks().forEach((t) => t.stop()); },
  };
}

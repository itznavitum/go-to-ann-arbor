// The chants are locally generated crowd recordings, layered in Web Audio. Only the PA uses platform speech.
export const CHANT_ASSETS = Object.freeze({
  'You suck! You suck!': new URL('../assets/audio/chant-you-suck.wav', import.meta.url).href,
  'Go Blue!': new URL('../assets/audio/chant-go-blue.wav', import.meta.url).href,
  "Let's go Blue!": new URL('../assets/audio/chant-lets-go-blue.wav', import.meta.url).href
});
export function createStadiumAudio(context, destination) {
  // A single stadium bus also silences reverb tails immediately when the visit ends.
  const output = context.createGain(); output.connect(destination);
  const gain = context.createGain(), filter = context.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 1800;
  const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate), data = buffer.getChannelData(0);
  let low = 0;
  for (let i = 0; i < data.length; i++) { low = low * 0.88 + (Math.random() * 2 - 1) * 0.12; data[i] = low; }
  const bed = context.createBufferSource(); bed.buffer = buffer; bed.loop = true;
  bed.connect(filter).connect(gain).connect(output); gain.gain.value = 0; bed.start();
  const chantBus = context.createGain(), reverb = context.createConvolver(), wet = context.createGain();
  chantBus.gain.value = 1.35; wet.gain.value = 0.24;
  const impulse = context.createBuffer(2, Math.floor(context.sampleRate * 1.7), context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const a = impulse.getChannelData(channel);
    for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / a.length, 3);
  }
  reverb.buffer = impulse; chantBus.connect(output); chantBus.connect(reverb).connect(wet).connect(output);
  const clips = new Map(), voices = new Set();
  let utterance = null, priority = 0, disposed = false, pendingChant = null, pendingPA = null, chantUntil = 0;
  const loading = Promise.all(Object.entries(CHANT_ASSETS).map(async ([text, url]) => {
    const response = await fetch(url); if (!response.ok) throw new Error(`Crowd chant ${response.status}: ${url}`);
    const decoded = await context.decodeAudioData(await response.arrayBuffer());
    if (!disposed) clips.set(text, decoded);
  })).catch(error => { if (!disposed) console.warn('[stadium audio] Crowd chant unavailable', error); });
  function stopChant() {
    pendingChant = null; chantUntil = 0;
    for (const v of [...voices]) { v.source.onended = null; v.source.stop(); v.source.disconnect(); v.gain.disconnect(); v.pan.disconnect(); voices.delete(v); }
  }
  function stopSpeech() {
    if (utterance) globalThis.speechSynthesis?.cancel();
    utterance = null; priority = 0;
  }
  function playChant(text) {
    const clip = clips.get(text); if (!clip || disposed || context.state !== 'running') return false;
    stopChant(); const now = context.currentTime;
    // Five stereo groups each contain thirty baked voices: a stadium chorus, not queued solo speech.
    for (let i = 0; i < 5; i++) {
      const source = context.createBufferSource(), volume = context.createGain(), pan = context.createStereoPanner();
      source.buffer = clip; source.playbackRate.value = 0.91 + i * 0.045; pan.pan.value = (i - 2) / 2;
      const start = now + i * 0.035, duration = clip.duration / source.playbackRate.value;
      volume.gain.setValueAtTime(0, start); volume.gain.linearRampToValueAtTime(text === 'You suck! You suck!' ? 0.34 : 0.28, start + 0.08);
      volume.gain.setValueAtTime(text === 'You suck! You suck!' ? 0.34 : 0.28, start + Math.max(0.1, duration - 0.18)); volume.gain.linearRampToValueAtTime(0, start + duration);
      source.connect(volume).connect(pan).connect(chantBus);
      const voice = { source, gain: volume, pan }; voices.add(voice);
      source.onended = () => { source.disconnect(); volume.disconnect(); pan.disconnect(); voices.delete(voice); };
      source.start(start); chantUntil = Math.max(chantUntil, start + duration);
    }
    return true;
  }
  const api = {
    update(level, pulse) {
      if (disposed) return;
      output.gain.setValueAtTime(level > 0 ? 1 : 0, context.currentTime);
      const chanting = context.currentTime < chantUntil;
      const duck = utterance ? 0.24 : chanting ? 0.12 : 1;
      if (!chanting && !voices.size && pendingPA) { const next = pendingPA; pendingPA = null; api.say(next.text, next.rank); }
      gain.gain.setTargetAtTime(Math.min(1.6, level * (0.4 + pulse * 1.15 + (chanting ? 0.45 : 0))) * duck, context.currentTime, 0.12);
    },
    say(text, rank = 1) {
      if (disposed) return false;
      if (rank === 1 && CHANT_ASSETS[text]) {
        stopSpeech();
        if (clips.has(text)) return playChant(text);
        pendingChant = text;
        void loading.then(() => { if (!disposed && pendingChant === text) { pendingChant = null; playChant(text); } });
        return true;
      }
      if (voices.size || pendingChant) { pendingPA = { text, rank }; return true; }
      if (!globalThis.speechSynthesis || !globalThis.SpeechSynthesisUtterance) return false;
      stopChant(); stopSpeech(); priority = rank;
      utterance = new SpeechSynthesisUtterance(text);
      const voice = speechSynthesis.getVoices().find(v => v.localService && /^en/.test(v.lang));
      if (voice) utterance.voice = voice;
      utterance.rate = 1.05; utterance.pitch = 0.78; utterance.volume = 1;
      const spoken = utterance;
      utterance.onend = utterance.onerror = () => { if (utterance === spoken) { utterance = null; priority = 0; } };
      speechSynthesis.speak(utterance); return true;
    },
    stop() { if (!disposed) { output.gain.setValueAtTime(0, context.currentTime); gain.gain.cancelScheduledValues(context.currentTime); gain.gain.setValueAtTime(0, context.currentTime); } pendingPA = null; stopChant(); stopSpeech(); },
    dispose() {
      if (disposed) return; pendingPA = null; stopChant(); stopSpeech(); disposed = true; clips.clear(); bed.stop();
      bed.disconnect(); filter.disconnect(); gain.disconnect(); chantBus.disconnect(); reverb.disconnect(); wet.disconnect(); output.disconnect();
    }
  };
  return api;
}

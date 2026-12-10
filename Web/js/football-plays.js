// Authored play families are data; the deterministic rules own selection and scoring.
export const PLAY_FAMILIES = ['Inside run', 'Outside run', 'QB scramble', 'Slant pass', 'Sideline out', 'Deep pass'];
export const isPass = family => family >= 3;
export function planPlay(state, random) {
  const lead = state.scores.michigan - state.scores.osu;
  const canScore = state.possession === 'osu' ? lead >= 7 : lead < 14;
  if (!state.overtime && state.down === 4) {
    const kick = state.spot >= 65;
    const eligible = state.possession === 'osu' ? lead >= 3 : lead < 14;
    return { family: kick ? 'Field goal' : 'Punt', kind: kick ? 'kick' : 'punt', gain: kick ? 0 : 32 + random() * 16,
      success: kick && eligible && random() < Math.max(0.35, 0.95 - 0.012 * (100 - state.spot)), side: 1, duration: kick ? 7 : 5 };
  }
  let index = Math.floor(random() * PLAY_FAMILIES.length);
  if (index === state.lastFamily) index = (index + 1) % PLAY_FAMILIES.length;
  const pass = isPass(index), roll = random(), interception = pass && roll < 0.05;
  let probability = 0.65;
  if (lead >= 14) probability *= state.possession === 'osu' ? 1.5 : 0.6;
  const success = !interception && roll < probability + (pass ? 0.05 : 0);
  let gain = success ? (pass ? 4 + random() * 21 : 2 + random() * 10) : pass ? 0 : -3 + random() * 4;
  // Overtime has a bounded winning possession, with a visible legal touchdown intent.
  if (state.overtime && state.otFailures >= 3) gain = 100 - state.spot;
  if (!canScore) gain = Math.min(gain, 99 - state.spot);
  return { family: PLAY_FAMILIES[index], index, kind: pass ? 'pass' : 'run', side: random() > 0.5 ? 1 : -1,
    gain: Math.max(1 - state.spot, gain), interception: state.overtime && state.otFailures >= 3 ? false : interception,
    success: state.overtime && state.otFailures >= 3 ? true : success, duration: 8 };
}

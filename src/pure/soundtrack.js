// Four arrangements of the same orbital signal. Pitches are MIDI
// offsets from the tonic and event lengths are measured in eighth notes.
const ORBITAL_MOTIF = [0, null, 7, null, 10, 7, 3, null, 2, null, 0, null, 7, 3, 2, null];
const ORBITAL_TRACKS = [
  { id: 'drydock', title: 'Drydock Signal', bpm: 108, tonic: 45, chords: [0, -4, 3, -2], arp: [0, 2, 1, 2], pulse: 0.8 },
  { id: 'ion', title: 'Ion Tides', bpm: 96, tonic: 50, chords: [0, 3, -2, -4], arp: [2, 1, 0, 1], pulse: 0.55 },
  { id: 'vector', title: 'Vector Run', bpm: 126, tonic: 40, chords: [0, -2, -4, 3], arp: [0, 1, 2, 1], pulse: 1 },
  { id: 'umbra', title: 'Umbra Relay', bpm: 104, tonic: 43, chords: [0, -4, -2, 3], arp: [1, 0, 2, 1], pulse: 0.7 }
];

// Sixteen-bar arrangements repeat with three variations. All tracks retain
// the same motif; the quieter bars leave room for a short synth solo.
function orbitalScoreEvents(trackIndex, step, scene, options = {}) {
  const track = ORBITAL_TRACKS[trackIndex];
  if (!track || !Number.isInteger(step) || step < 0) return [];
  const bar = Math.floor(step / 8), beat = step % 8;
  const section = bar % 16, variation = Math.floor(bar / 16) % 3;
  const chordOffset = track.chords[bar % track.chords.length];
  const root = track.tonic + chordOffset;
  const third = chordOffset === 0 ? 3 : 4;
  const chord = [root + 12, root + 12 + third, root + 19];
  const events = [];
  const add = (voice, midi, length, level) => events.push({ voice, midi, length, level });
  if (beat === 0) for (const note of chord) add('pad', note, 7.7, 0.028);
  if (scene === 'menu') {
    const note = ORBITAL_MOTIF[(step + variation * 4) % ORBITAL_MOTIF.length];
    if (note !== null && section >= 2 && section < 12)
      add('bell', track.tonic + 12 + note, 2.3, 0.025);
    if (beat === 4 && section % 4 !== 3) add('bell', chord[(variation + bar) % 3] + 12, 3.2, 0.022);
    if (beat === 0 && section >= 4 && section < 12) add('bass', root - 12, 4, 0.025);
    return events;
  }
  const quiet = section === 8 || section === 9;
  const solo = section >= 10 && section <= 13;
  if (!quiet && (beat === 0 || beat === 3 || beat === 4 || beat === 6)) {
    const fifth = beat === 6 && variation !== 1 ? 7 : 0;
    add('bass', root - 12 + fifth, beat === 0 ? 2.5 : 1.6, 0.075 * track.pulse);
  }
  if (section >= 2 && !quiet && (trackIndex === 2 || beat % 2 === 0)) {
    add('arp', chord[track.arp[(beat + variation) % 4]] + (beat >= 4 ? 12 : 0), 0.85, 0.032);
  }
  if (section >= 4 && !quiet && beat === 0) {
    const swell = section === 4 ? 0.55 : 1;
    for (const note of chord.slice(0, 2)) add('synth', note, 7.8, 0.035 * swell);
  }
  const motifNote = ORBITAL_MOTIF[step % ORBITAL_MOTIF.length];
  if (!solo && motifNote !== null && (scene !== 'spaceship' || beat % 2 === 0)) {
    add(options.holiday ? 'bell' : 'lead', track.tonic + 12 + motifNote, 1.7, quiet ? 0.04 : 0.052);
  }
  if (options.holiday && !quiet && beat === 4) add('bell', chord[2] + 12, 2.4, 0.024);
  if (solo) {
    // Three deterministic phrases, with rests and chord tones on strong beats.
    const phrases = [
      [0, null, 2, 1, 2, null, 1, 0],
      [2, 1, null, 0, 1, 2, null, 1],
      [0, 1, 2, null, 2, 1, 0, null]
    ];
    const note = phrases[(variation + section - 10) % 3][beat];
    if (note !== null) add('solo', chord[note] + (beat === 4 ? 12 : 0), 0.9, 0.046);
  }
  if (!quiet && (beat === 0 || beat === 4)) add('kick', 36, 0.8, 0.07 * track.pulse);
  if (!quiet && beat % 2 === 1 && (trackIndex === 2 || beat === 3 || beat === 7)) add('hat', 0, 0.45, 0.018);
  // As the board clears, add a restrained upper harmony and a percussion fill.
  if (!quiet && options.intensity >= 0.55 && beat === 4 && !solo) {
    add('bell', chord[2] + 12, 2.2, 0.018);
  }
  if (!quiet && options.intensity >= 0.8 && section % 4 === 3 && beat === 6) {
    add('hat', 0, 0.3, 0.025);
    add('kick', 36, 0.6, 0.045 * track.pulse);
  }
  return events;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ORBITAL_MOTIF, ORBITAL_TRACKS, orbitalScoreEvents };
}

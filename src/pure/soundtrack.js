// Four arrangements of the same orbital signal. Pitches are MIDI
// offsets from the tonic and event lengths are measured in eighth notes.
const ORBITAL_MOTIF = [0, null, 7, null, 10, 7, 3, null, 2, null, 0, null, 7, 3, 2, null];
const ORBITAL_TRACKS = [
  { id: 'drydock', title: 'Drydock Signal', bpm: 108, tonic: 45, chords: [0, -4, 3, -2], arp: [0, 2, 1, 2], pulse: 0.8 },
  { id: 'ion', title: 'Ion Tides', bpm: 96, tonic: 50, chords: [0, 3, -2, -4], arp: [2, 1, 0, 1], pulse: 0.55 },
  { id: 'vector', title: 'Vector Run', bpm: 126, tonic: 40, chords: [0, -2, -4, 3], arp: [0, 1, 2, 1], pulse: 1 },
  { id: 'umbra', title: 'Umbra Relay', bpm: 104, tonic: 43, chords: [0, -4, -2, 3], arp: [1, 0, 2, 1], pulse: 0.7 }
];

function orbitalScoreEvents(trackIndex, step, scene) {
  const track = ORBITAL_TRACKS[trackIndex];
  if (!track || !Number.isInteger(step) || step < 0) return [];
  const bar = Math.floor(step / 8);
  const beat = step % 8;
  const chordOffset = track.chords[bar % track.chords.length];
  const chordRoot = track.tonic + chordOffset;
  const third = chordOffset === 0 ? 3 : 4;
  const chord = [chordRoot + 12, chordRoot + 12 + third, chordRoot + 19];
  const events = [];
  const add = (voice, midi, length, level) => events.push({ voice, midi, length, level });
  if (beat === 0) for (const note of chord) add('pad', note, 7.7, 0.028);
  if (scene === 'menu') {
    if (beat === 0 || beat === 4) add('bell', chord[beat === 0 ? 0 : 2] + 12, 3.5, 0.035);
    return events;
  }
  if (beat === 0 || beat === 3 || beat === 4 || beat === 6) {
    add('bass', chordRoot - 12 + (beat === 6 ? 7 : 0), beat === 0 ? 2.5 : 1.6, 0.075 * track.pulse);
  }
  // The arpeggio arrives in bar 3 and the detuned synth in bar 5.
  if (bar >= 2 && (trackIndex === 2 || beat % 2 === 0)) {
    add('arp', chord[track.arp[beat % 4]] + (beat >= 4 ? 12 : 0), 0.85, 0.032);
  }
  if (bar >= 4 && beat === 0) {
    const swell = Math.min(1, (bar - 3) / 4);
    for (const note of chord.slice(0, 2)) add('synth', note, 7.8, 0.035 * swell);
  }
  const motifNote = ORBITAL_MOTIF[step % ORBITAL_MOTIF.length];
  if (motifNote !== null && (scene !== 'spaceship' || beat % 2 === 0)) {
    add('lead', track.tonic + 12 + motifNote, 1.7, 0.052);
  }
  if (beat === 0 || beat === 4) add('kick', 36, 0.8, 0.07 * track.pulse);
  if (beat % 2 === 1 && (trackIndex === 2 || beat === 3 || beat === 7)) add('hat', 0, 0.45, 0.018);
  return events;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ORBITAL_MOTIF, ORBITAL_TRACKS, orbitalScoreEvents };
}

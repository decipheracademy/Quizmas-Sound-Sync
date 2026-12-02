// Sound Sync Showdown · what changes at each difficulty band.
// starter = Basic 1–3, explorer = Basic 4–6, designer = JSS 1–3, pro = SS 1–3.
//
// shots:      the film (one action per shot, 3 seconds each). Two versions per band, picked at random.
// decoys:     extra sounds in the library that match nothing in the film
// markers:    show ⚡ action markers on the timeline (younger classes)
// tolFull:    a sound within this many seconds of the action gets full sync marks
// tolZero:    ...falling to zero marks at this distance
// step:       how far one press of ◀ ▶ moves (seconds)
// mix:        the volume ranges that get full balance marks (sliders 0–100), and whether the live helper shows
// fade:       good fade-in / fade-out lengths (seconds); trimMusic = the music runs on past the film and must be trimmed
export const SETTINGS = {
  starter: {
    films: [["bell", "pop", "cheer"], ["clap", "ding", "cheer"]],
    decoys: [], markers: true, snapToMarker: 0.35, tolFull: 0.3, tolZero: 1.0, step: 0.1,
    time: { 1: 150, 2: 75, 3: 80 },
    mix: { music: [20, 50], fx: [70, 100], helper: true, start: { music: 95, fx: 25 } },
    fade: { inRange: [0.5, 2.5], outRange: [1, 3], trimMusic: false, trimTol: 0 },
    words: {
      s1: "Watch the Quizmas Event Day film. The ⚡ marks show where something happens. Pick the matching sound, move the playhead to the ⚡ and press Add.",
      s2: "The music is so loud you can't hear the sound effects! Move the sliders until the effects are loud and the music is soft.",
      s3: "Make the music start softly and finish softly with a fade in and a fade out. Then watch your film!",
    },
  },
  explorer: {
    films: [["bell", "ding", "pop", "cheer"], ["clap", "shutter", "boom", "cheer"]],
    decoys: ["horn"], markers: true, snapToMarker: 0, tolFull: 0.2, tolZero: 0.7, step: 0.1,
    time: { 1: 150, 2: 70, 3: 80 },
    mix: { music: [20, 45], fx: [70, 100], helper: true, start: { music: 95, fx: 25 } },
    fade: { inRange: [0.5, 2], outRange: [1, 3], trimMusic: false, trimTol: 0 },
    words: {
      s1: "Match each sound to its action. The ⚡ marks show roughly where; line the START of the sound up with the exact moment. One sound in the library doesn't belong!",
      s2: "Balance the mix: sound effects clear and loud, music softer underneath.",
      s3: "Add a fade in at the start and a fade out at the end of the music, then preview.",
    },
  },
  designer: {
    films: [["bell", "ding", "pop", "clap", "cheer"], ["clap", "shutter", "ding", "boom", "cheer"]],
    decoys: ["horn", "boing"], markers: false, snapToMarker: 0, tolFull: 0.12, tolZero: 0.5, step: 0.05,
    time: { 1: 150, 2: 65, 3: 80 },
    mix: { music: [22, 42], fx: [72, 95], helper: false, start: { music: 95, fx: 25 } },
    fade: { inRange: [0.5, 2], outRange: [1, 2.5], trimMusic: true, trimTol: 0.25 },
    words: {
      s1: "Sync every sound effect to its action. No markers this time: scrub frame by frame (◀ ▶) to find the exact moment. Watch out for sounds that don't belong.",
      s2: "Mix it: dialogue-style clarity for the effects, music sitting underneath. Use the level meters.",
      s3: "The music runs on after the film ends. Trim it to the end of the film, then add a fade in and fade out.",
    },
  },
  pro: {
    films: [["bell", "ding", "pop", "clap", "shutter", "boom", "cheer"], ["clap", "bell", "shutter", "ding", "pop", "boom", "cheer"]],
    decoys: ["horn", "boing", "splash"], markers: false, snapToMarker: 0, tolFull: 0.06, tolZero: 0.35, step: 0.05,
    time: { 1: 160, 2: 60, 3: 75 },
    mix: { music: [24, 40], fx: [75, 92], helper: false, start: { music: 95, fx: 25 } },
    fade: { inRange: [0.5, 1.5], outRange: [1, 2], trimMusic: true, trimTol: 0.1 },
    words: {
      s1: "Spot every sync point and lay a sound on it, frame-accurate (within about 0.06 s). Three sounds in the library are distractors. Strict marking.",
      s2: "Balance the mix by ear and by meter: the effects should be at least 10 dB louder than the music. No helper.",
      s3: "Trim the music to the exact end of the picture (within 0.1 s), then shape a short fade in and a clean fade out.",
    },
  },
};

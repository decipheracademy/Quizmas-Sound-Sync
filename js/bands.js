// Sound Sync Showdown · what changes at each difficulty band.
// starter = Basic 1–3, explorer = Basic 4–6, designer = JSS 1–3, pro = SS 1–3.
//
// shots:      the film (one action per shot, 3 seconds each). Two versions per band, picked at random.
// decoys:     extra sounds in the library that match nothing in the film
// markers:    show ⚡ action markers on the timeline (younger classes)
// tolFull:    a sound within this many seconds of the action gets full sync marks
// tolZero:    ...falling to zero marks at this distance
// step:       how far one press of ◀ ▶ moves (seconds)
// start:      how the messy timeline begins: every sound is already placed at the wrong time; `missing` sounds must be
//             dragged in from the library; `extra` wrong sounds sit on the timeline and must be deleted
// mix:        the volume ranges that get full balance marks (sliders 0–100), and whether the live helper shows
// fade:       good fade-in / fade-out lengths (seconds); trimMusic = the music runs on past the film and must be trimmed
export const SETTINGS = {
  starter: {
    films: [["bell", "pop", "cheer"], ["clap", "ding", "cheer"]],
    decoys: [], markers: true, snapToMarker: 0.35, tolFull: 0.3, tolZero: 1.0, step: 0.1,
    time: { 1: 150, 2: 75, 3: 80 },
    start: { missing: 0, extra: 0 },
    mix: { music: [20, 50], fx: [70, 100], voice: [70, 100], helper: true, start: { music: 95, fx: 25, voice: 30 } },
    fade: { inRange: [0.5, 2.5], outRange: [1, 3], trimMusic: false, trimTol: 0 },
    words: {
      s1: "The sounds are on the timeline, but in the wrong places! Drag each sound block along the 🔊 row so it starts right at its ⚡ action.",
      s2: "The music is so loud you can't hear the presenter or the sound effects! Move the sliders so the voice and effects are loud and the music is soft.",
      s3: "Choose how the music starts and ends: pick a fade in and a fade out, then watch your film!",
    },
  },
  explorer: {
    films: [["bell", "ding", "pop", "cheer"], ["clap", "shutter", "boom", "cheer"]],
    decoys: ["horn"], markers: true, snapToMarker: 0, tolFull: 0.2, tolZero: 0.7, step: 0.1,
    time: { 1: 150, 2: 70, 3: 80 },
    start: { missing: 0, extra: 1 },
    mix: { music: [20, 45], fx: [70, 100], voice: [70, 100], helper: true, start: { music: 95, fx: 25, voice: 30 } },
    fade: { inRange: [0.5, 2], outRange: [1, 3], trimMusic: false, trimTol: 0 },
    words: {
      s1: "The sounds are in the wrong places. Drag each one along the timeline so it starts exactly when its action happens. One sound doesn't belong: delete it!",
      s2: "Balance the mix: the presenter's voice and the sound effects must be clear, with the music softer underneath.",
      s3: "Choose a fade in for the start of the music and a fade out for the end, then preview.",
    },
  },
  designer: {
    films: [["bell", "ding", "pop", "clap", "cheer"], ["clap", "shutter", "ding", "boom", "cheer"]],
    decoys: ["horn", "boing"], markers: false, snapToMarker: 0, tolFull: 0.12, tolZero: 0.5, step: 0.05,
    time: { 1: 150, 2: 65, 3: 80 },
    start: { missing: 1, extra: 1 },
    mix: { music: [22, 42], fx: [72, 95], voice: [75, 100], helper: false, start: { music: 95, fx: 25, voice: 30 } },
    fade: { inRange: [0.5, 2], outRange: [1, 2.5], trimMusic: true, trimTol: 0.25 },
    words: {
      s1: "Sync the soundtrack: drag every sound to its exact action (step frame by frame with ⏮ ⏭). One sound is missing: drag it in from the library. One doesn't belong: delete it.",
      s2: "Mix it: voiceover first, effects clear, music sitting underneath. Use the level readings.",
      s3: "The music runs on after the film ends: trim it to the red line, then choose suitable fades.",
    },
  },
  pro: {
    films: [["bell", "ding", "pop", "clap", "shutter", "boom", "cheer"], ["clap", "bell", "shutter", "ding", "pop", "boom", "cheer"]],
    decoys: ["horn", "boing", "splash"], markers: false, snapToMarker: 0, tolFull: 0.06, tolZero: 0.35, step: 0.05,
    time: { 1: 160, 2: 60, 3: 75 },
    start: { missing: 1, extra: 2 },
    mix: { music: [24, 40], fx: [75, 92], voice: [80, 100], helper: false, start: { music: 95, fx: 25, voice: 30 } },
    fade: { inRange: [0.5, 1.5], outRange: [1, 2], trimMusic: true, trimTol: 0.1 },
    words: {
      s1: "Conform the soundtrack: drag every sound to its frame-accurate sync point (within about 0.06 s), drag in the missing one from the library and delete the two that don't belong.",
      s2: "Balance by ear and by reading: the voiceover leads, the effects sit at least 10 dB above the music. No helper.",
      s3: "Trim the music to the exact end of the picture (within 0.1 s), then choose the most suitable fade in and fade out.",
    },
  },
};

SOUND SYNC SHOWDOWN
Quizmas Season 3 · Video Editing Track · Game 2 (with class levels)

WHAT IT IS
The Quizmas Event Day film has no sound. Students build its soundtrack in three stages:
  1. Match it   – the sounds start on the timeline in the wrong places: drag each one onto the moment of its
                  action. JSS/SS also drag a missing sound in from the library; Basic 4–SS 3 delete sounds that don't belong
  2. Balance it – set the Voiceover, Sound-effects and Music sliders so the presenter and the effects are clear
  3. Polish it  – choose a fade-in and a fade-out for the music (and, for JSS/SS, trim the music to the end of the film)
Then the finished film plays with their soundtrack.
Score out of 100: Sync 50 · Balance 25 · Fades 15 · Completion 10. Results show a level title, one strength and one tip.
All sounds and music are made inside the browser, so there are no audio files to download. The presenter's
voiceover uses the device's built-in speech voice and also shows as a caption on the film. Students need sound on
(headphones are best in a classroom).

CLASS LEVELS (chosen on the entry screen)
  Starter  · Basic 1–3 · 3 actions, ⚡ markers show where, sounds snap onto the marker, live mixing helper
  Explorer · Basic 4–6 · 4 actions, ⚡ markers, 1 sound that doesn't belong, sync within 0.2 s for full marks
  Designer · JSS 1–3   · 5 actions, no markers, 2 wrong sounds, sync within 0.12 s, dB meters, trim the music
  Pro      · SS 1–3    · 7 actions, no markers, 3 wrong sounds, sync within 0.06 s, strict mix and trim (0.1 s)
Older classes inside a band get slightly less time. Each band has two films, picked at random.

PUT IT ONLINE (same as the other Quizmas games)
  1. Create a new GitHub repository, e.g. quizmas-sound-sync.
  2. Upload everything inside this folder (index.html at the top level).
  3. In Netlify: Add new site → Import from GitHub → pick the repository → Deploy.
  Student link:    https://<your-site>.netlify.app/
  Staff dashboard: https://<your-site>.netlify.app/dashboard/   (password: admin – staff only)

SCORES
js/config.js already holds your Google Apps Script link (SHEETS_URL), so scores go to the same Google Sheet as the
other skill games. Every round counts: the scoreboard shows each student's latest score.

STAFF TEST SHORTCUT
  https://<your-site>.netlify.app/?skip=S2   jumps straight into the game as "Test Player" in SS 2
  (B1–B6, J1–J3, S1–S3). Test scores are saved with IDs starting TEST- so you can delete them.

KEYS (laptop)
Space play/pause · ← → step · A add/move sound · Delete remove sound · Ctrl+Z undo

SCOREBOARD AND CLASS (version 3)
- Students type their name and pick their class. There is no Quizmas ID.
- A student is "name + class", and the scoreboard shows each student's latest score.
- The results screen has a 🏆 Scoreboard button. It shows every position, with medals and badges.
- Projector view: open <your game link>/scoreboard/ on the big screen.
  It goes full screen, shows the top 3 on a podium and refreshes every 30 seconds.
- Staff dashboard (<your game link>/dashboard/, password from Code.gs) has switches:
  - hide or show each scoreboard;
  - reveal each Total (starts on "Results coming soon…").
- Needs Code.gs version 3 in the score sheet. See the setup guide.

# NVS Music Studio 5.10 · TikTok Smooth Export

## What changed
- Adds a dedicated 30 fps export clock for the canvas recorder.
- Uses `canvas.captureStream(0)` plus `CanvasCaptureMediaStreamTrack.requestFrame()` so frames are requested explicitly instead of relying on browser automatic canvas sampling.
- Schedules frame requests against the same Web Audio clock used by the music timeline.
- Keeps preview playback unchanged and preserves the existing MediaRecorder MP4/WebM capability detection.
- Keeps the iPhone default output at 480p to reduce thermal and memory pressure.

## Important limitation
This is still a real-time MediaRecorder export. iOS Safari can pause or delay JavaScript when the device is hot, under memory pressure, or the page is backgrounded. Explicit frame requests improve timing control but do not mathematically guarantee constant-frame-rate MP4 timestamps. The app must not claim a verified CFR file until a produced iPhone file has been inspected with ffprobe or an equivalent media inspector. WebCodecs/offline muxing remains a separate future path and must be capability-tested on actual iPhones before replacing this fallback.

## Test
Run:
```sh
npm test
```
Then test on a physical iPhone in Safari:
1. Create a 60-second portrait project with a continuous music track and moving visuals.
2. Export at 480p.
3. Save to Files, inspect the file's codec, frame timestamps, and audio/video duration.
4. Upload as a private TikTok post and compare playback after TikTok processing.

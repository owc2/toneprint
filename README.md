# Toneprint

Inspect a recording one frame at a time. Find dominant frequencies and export a spectrum to CSV.

## Quick start

Download the repository, extract it and open `index.html` in a modern browser. Everything runs locally. No build, API key or network connection required.

## Try it

Click near the end of the demo waveform. The main peak moves from roughly 440 to 880 Hz. Increase the FFT size to narrow the frequency bins, at the cost of a longer time window.

Tab to **Inspect frequency** and use the arrow keys to step through bins. Home selects 0 Hz and End selects 24 kHz. The slider reports frequency and level in dBFS. When you seek, the cursor stays at the selected frequency. Changing FFT size selects the nearest available bin. **Go to peak** returns to the loudest bin in the current frame.

## Signal path

Local file → Web Audio decode at 48 kHz → first channel → periodic Hann window → radix-2 FFT → one-sided peak amplitude in dBFS. CSV includes DC and Nyquist. Silence is floored at −120 dBFS and the graph clips at −100 dBFS. Peaks are reported at bin centers. The loudest bin may be a harmonic.

The displayed rate is the analysis rate. Web Audio resamples the recording to 48 kHz, so the original file may have a different sample rate. While a file loads or if it fails, the status names the recording that the graph and CSV export still use.

The waveform preview subsamples long files. Use short clips under 32 MB, since the browser decodes the entire recording into memory. Short frames are zero padded and may read low.

## Tests

Run `node --test test.cjs` with Node.js 20 or later. The numerical routines in `app.js` can also be imported directly from Node.

Built with OpenAI Codex.


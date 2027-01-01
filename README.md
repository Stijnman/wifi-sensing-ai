# Wavefield · Wi-Fi Sensing + AI

[Open the dashboard](https://stijnman.github.io/wifi-sensing-ai/) · [Sample capture](sample_data/sample.csi)

Watch a 30-second rolling simulation at 10 frames per second, pause it, or select **Upload ESP32 data** to inspect a recording in your browser. Reduced-motion mode starts paused. Use **Back to demo** to discard the imported view.

The plot shows mean channel magnitude. The timeline flags frames more than 15% above or below the median. Lines interpolate between samples, including gaps. This heuristic cannot establish presence, identity, posture or distance. The privacy score counts five user-reported safeguards equally. It does not scan your router.

## Run locally

Clone the project and open **start.cmd** on Windows or **start.command** on macOS. On Linux run `./start.command`. The launcher uses a running Docker engine with Compose v2 and falls back to Python when unavailable.

```sh
git clone https://github.com/Stijnman/wifi-sensing-ai.git
cd wifi-sensing-ai
python3 server.py --open
```

Alternatively run `docker compose up --build --wait`, open http://127.0.0.1:8080/ and stop with `docker compose down`. Set PORT to change the host port. GitHub Pages serves the static dashboard from main at the repository root.

## Import recordings

Use captures collected with consent. Choose a UTF-8 text file up to 5 MiB with 2–100,000 increasing timestamps. The first frame becomes time zero.

- Espressif CSI_DATA decimal I/Q logs with local_timestamp in microseconds. Include the type header ending in data for custom layouts. Binary and base64 are unsupported.
- CSV with time in seconds followed by one or more nonnegative amplitudes. Use timestamp_ms or timestamp_us in the header for other units.
- The bundled t= format in sample_data/sample.csi.

```csv
timestamp_ms,a,b
0,12,13
100,12,12
200,18,19
```

## Optional Claude analysis

Preview the summary before sending. The dashboard sends that summary and your question directly to Anthropic with your key for Claude Haiku 4.5. Charges may apply. The file, filename and checklist stay local. Browser extensions can read entered credentials. Use a trusted browser and limited key. Only the theme is saved by the app. No account or API key is needed for local analysis.

For the original CLI prompt generator run `python3 scripts/esp32_csi_to_claude.py sample_data/sample.csi`. Review its raw data and speculative prompt before sharing anything. See also [router checklist](privacy/router_checklist.md) and [RuView](https://github.com/ruvnet/RuView).

## Tests

Run `python3 -m unittest discover -s tests` and `node --test tests/csi.test.js` (Node 20+). With the server running, install Playwright in a virtual environment, run `playwright install chromium`, then `python tests/browser_smoke.py`. The browser test intercepts the Claude request using dummy credentials.

MIT

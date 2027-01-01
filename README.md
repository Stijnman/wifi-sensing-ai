# Wi-Fi Sensing + AI Hub

Combines the Claude Opus Wi-Fi CSI visualization concept (detecting and drawing human movement from router signals alone, no camera) with similar open-source projects.

## Core Idea (from @Supriik_ demo)
- Human body (mostly water) disturbs Wi-Fi signals.
- Capture CSI / beamforming data from cheap boards or routers.
- Feed to Claude (or other LLM/ML) to interpret and visualize position/activity.
- Privacy note: disable motion sensing on ISP routers; signals can pass walls.

## Similar Open-Source Projects
- **[RuView](https://github.com/ruvnet/RuView)**: Full platform on ESP32 CSI → presence, vitals, pose, activity. Highly recommended.
- **[Awesome-WiFi-CSI-Sensing](https://github.com/NTUMARS/Awesome-WiFi-CSI-Sensing)**: Curated papers, datasets, code.
- **ESP32 HAR examples**:
  - [wifi-sensing-har](https://github.com/jasminkarki/wifi-sensing-har)
  - [CSI-Sense-Zero](https://github.com/winwinashwin/CSI-Sense-Zero)
  - [WiHAR](https://github.com/TarikToha/WiHAR)
- Others: SenseFi, MM-Fi datasets, various LSTM/Transformer CSI classifiers.

## Quick Start Ideas
1. Flash ESP32 with CSI firmware (ESP-IDF / ESP-CSI).
2. Collect .csi or amplitude/phase logs.
3. Prompt Claude: "This is CSI data from one night. No camera. Describe who is in the room and their actions."
4. Train small models or use pretrained from RuView/Hugging Face for real-time.

## Privacy & Safety
- Motion sensing on Comcast/Xfinity etc. is opt-in but data may be accessible via legal process.
- Neighbors' Wi-Fi can leak presence info.
- Recommended: turn off router motion features; power cycle at night if desired.

## Contributing
PRs welcome for integrations, Claude prompt examples, ESP32 scripts, or links to new projects.

MIT License

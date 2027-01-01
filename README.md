# Wi-Fi Sensing + AI Hub

Camera-free human sensing using Wi-Fi CSI + Claude / local models.

Inspired by @Supriik_ Claude Opus demos. Combines with RuView, ESP32 projects, and open CSI research.

## Features
- Claude CSI interpretation prompts & pipeline
- ESP32 data → text prompt scripts
- Privacy checklist for ISP routers
- Docker starter
- Fine-tuning notes
- Links to production-grade stacks (RuView)

## Quick Start
```bash
git clone https://github.com/Stijnman/wifi-sensing-ai.git
cd wifi-sensing-ai
pip install -r requirements.txt
python scripts/esp32_csi_to_claude.py sample_data/sample.csi
```
Paste the printed prompt into Claude.

## Structure
```
├── scripts/          # CSI → Claude & processing
├── prompts/          # Ready-to-use Claude prompts
├── privacy/          # Router safety checklist
├── docs/             # Guides
├── sample_data/      # Placeholder CSI examples
├── docker-compose.yml
└── requirements.txt
```

## Recommended Full Stack
Use **[RuView](https://github.com/ruvnet/RuView)** for real-time presence, vitals, pose on ESP32.  
Feed its outputs or raw CSI into Claude for natural-language summaries.

## Privacy First
See `privacy/router_checklist.md`. Disable ISP motion sensing. Signals penetrate walls.

## License
MIT

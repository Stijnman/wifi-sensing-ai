#!/usr/bin/env python3
"""ESP32 / CSI log → Claude-ready prompt"""
import argparse
from pathlib import Path

def load_csi(path: str, max_chars: int = 3000) -> str:
    p = Path(path)
    if not p.exists():
        return "[No file - using placeholder] amplitude sequence: 12.3 11.8 13.1 ... motion peaks at t=47s, 120s"
    text = p.read_text(errors="ignore")
    return text[:max_chars]

def build_prompt(csi_data: str) -> str:
    return f"""This is one night of Wi-Fi CSI / router signal data. No camera, no phone on the person.
Your body is mostly water and bends the waves.

Task:
1. Describe who is present and their postures over time (lying, sitting, standing, walking).
2. Note approximate timing of major movements (e.g. gets up, walks to fridge).
3. Estimate if accuracy is ~10 cm level if trained briefly with camera.

CSI sample:
{csi_data}

Respond with clear timeline + simple ASCII or description of positions."""

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Turn CSI log into Claude prompt")
    parser.add_argument("csi_file", nargs="?", default="sample_data/sample.csi")
    parser.add_argument("--max-chars", type=int, default=3000)
    args = parser.parse_args()
    data = load_csi(args.csi_file, args.max_chars)
    print(build_prompt(data))

#!/usr/bin/env python3
"""ESP32 CSI log → Claude prompt pipeline (skeleton)"""
import argparse
import json

def load_csi(path):
    # Placeholder: parse CSI amplitude/phase from ESP32 logs
    with open(path) as f:
        return f.read()[:2000]  # truncate for demo

def build_prompt(csi_data):
    return f"""This is one night of Wi-Fi CSI signal data. No camera.
Describe who is in the room and their actions (lying, sitting, standing, walking).
Data sample:\n{csi_data}"""

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("csi_file")
    args = parser.parse_args()
    data = load_csi(args.csi_file)
    print(build_prompt(data))
    # Paste output into Claude or call Anthropic API here

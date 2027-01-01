#!/usr/bin/env python3
"""Basic CSI amplitude stats (placeholder for real processing)"""
import argparse
import statistics
from pathlib import Path

def main(path: str):
    text = Path(path).read_text(errors="ignore") if Path(path).exists() else "12.1 11.9 13.4 12.8 14.0 11.5"
    nums = []
    for tok in text.replace(",", " ").split():
        try:
            nums.append(float(tok))
        except ValueError:
            continue
    if not nums:
        print("No numeric CSI values found")
        return
    print(f"Samples: {len(nums)}")
    print(f"Mean: {statistics.mean(nums):.2f}")
    print(f"Stdev: {statistics.stdev(nums) if len(nums)>1 else 0:.2f}")
    print(f"Min/Max: {min(nums):.2f} / {max(nums):.2f}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("file", nargs="?", default="sample_data/sample.csi")
    main(parser.parse_args().file)

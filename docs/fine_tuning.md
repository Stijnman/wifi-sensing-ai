# Model Fine-tuning Guide
1. Collect labeled CSI + camera pairs (MM-Fi style).
2. Use RuView pretrained weights as base.
3. Train small LSTM/Transformer on activity labels.
4. Export quantized model for ESP32/edge.
5. Validate accuracy >80% on held-out data.

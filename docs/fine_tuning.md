# Fine-tuning & Model Notes

1. Start from RuView or public CSI HAR pretrained weights.
2. Collect paired CSI + camera labels (MM-Fi style datasets help).
3. Train lightweight LSTM / Transformer / CNN on amplitude+phase.
4. Quantize for edge (ESP32 / Pi).
5. Target >80% activity accuracy; pose is harder.
6. Always keep a camera-free inference path.

# Bibliotheken für Blender ohne Fenster. Blender selbst liegt daneben (entpackt) und wird eingebunden, siehe tools/fern.sh.
FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends libx11-6 libxi6 libxxf86vm1 libxfixes3 libxrender1 libxkbcommon0 libgl1 libegl1 libsm6 libice6 libgomp1 libfontconfig1 libfreetype6 && rm -rf /var/lib/apt/lists/*

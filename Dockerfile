FROM python:3.12-slim
WORKDIR /app
COPY server.py index.html style.css app.js csi.js ./
ENV HOST=0.0.0.0 PORT=8080
USER 65534:65534
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/', timeout=2).close()"]
CMD ["python", "-B", "server.py"]

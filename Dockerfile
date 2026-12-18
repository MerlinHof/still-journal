FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd --system --uid 10001 --create-home still && mkdir -p /app/data && chown still:still /app/data
COPY --chown=still:still server.py .
COPY --chown=still:still public ./public
USER still
ENV DATA_DIR=/app/data PYTHONDONTWRITEBYTECODE=1
EXPOSE 3000
VOLUME /app/data
CMD ["gunicorn","--bind","0.0.0.0:3000","--workers","2","--threads","4","--timeout","90","server:application"]

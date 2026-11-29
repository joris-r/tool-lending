FROM node:26-slim AS frontend
WORKDIR /build
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.14-slim
COPY --from=ghcr.io/astral-sh/uv:0.10 /uv /usr/local/bin/uv
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never
WORKDIR /app
COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY backend/src ./src
COPY --from=frontend /build/dist ./src/tool_lending/frontend
RUN uv sync --frozen --no-dev --no-editable

RUN useradd --system --uid 1000 app && mkdir /data && chown app /data
USER app
ENV HOST=0.0.0.0 PORT=8000 DATABASE_PATH=/data/tool-lending.db
VOLUME /data
EXPOSE 8000
CMD ["/app/.venv/bin/python", "-m", "tool_lending.main"]

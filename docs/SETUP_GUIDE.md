# Setup Guide

## Prerequisites

- **Node.js** 22.5+ (required for built-in `node:sqlite`; verified on Node `v26.13.0`)
- **npm** 10+

## 1. Install Dependencies

```bash
cd Aurora
npm install
```

> **Windows PowerShell Note:** If PowerShell execution policy blocks `npm.ps1`, invoke `npm.cmd` instead (e.g., `npm.cmd install`, `npm.cmd run dev`).

## 2. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Review `AURORA_SESSION_SECRET` and set a random 32+ character string for non-local use. Leave `AURORA_AI_API_KEY` blank to run Aurora AI in Local Heuristic Mode.

## 3. Start the Full-Stack Application

```bash
npm run dev
```

This launches:
- **Express API & SQLite Database** on `http://localhost:4000` (auto-creates `backend/aurora.sqlite` and seeds demonstration records on first run)
- **Vite React Frontend** on `http://localhost:5173` (proxies `/api/*` and `/uploads/*` to port `4000`)

## 4. Available Commands

| Script | Purpose |
|---|---|
| `npm run dev` | Run backend + frontend concurrently |
| `npm run dev:server` | Run Express API server with `tsx watch` |
| `npm run dev:client` | Run Vite frontend dev server only |
| `npm run typecheck` | Run TypeScript compiler check (`tsc --noEmit`) |
| `npm run build` | Build production frontend bundle into `dist/` |
| `npm test` | Run Vitest unit & integration test suites |

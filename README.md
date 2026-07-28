# Tablero de Inversión 2026 — Magdalena

Dashboard ejecutivo del Banco de Proyectos Estratégicos del Magdalena (React + Vite + TypeScript).

## Correr en local

**Requisito:** Node.js 18+

```bash
npm install
npm run dev
```

Abre http://localhost:3000

## Compilar para producción

```bash
npm run build
```

Genera la carpeta `dist/` lista para publicar (Netlify, Vercel, cualquier hosting estático).

## Deploy automático (GitHub → Netlify)

Ver [`GITHUB_DEPLOY.md`](./GITHUB_DEPLOY.md) para conectar este repositorio a Netlify y que cada `git push` publique el sitio solo.

## Datos en vivo desde Google Sheets

El dashboard puede leer los datos directamente de una hoja de Google Sheets en vez del CSV embebido en el código, para que se actualice solo cuando alguien edite la hoja.

Ver [`CONEXION_GOOGLE_SHEETS.md`](./CONEXION_GOOGLE_SHEETS.md) para la guía paso a paso. La configuración vive en [`src/config.ts`](./src/config.ts).

Mientras `src/config.ts` no tenga URLs configuradas, el dashboard sigue funcionando normalmente con los datos locales (`src/data/rawCsv.ts` y `src/data/rawCsvPriorizados.ts`).

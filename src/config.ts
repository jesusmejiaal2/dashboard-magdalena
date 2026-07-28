/**
 * CONEXIÓN A GOOGLE SHEETS (datos en vivo)
 * ------------------------------------------------------------------
 * Pega aquí las URLs de exportación CSV de tus dos Google Sheets
 * (Consolidado y Priorizados). Mientras estén vacías (''), el dashboard
 * usa los datos locales que vienen incluidos en el código (src/data).
 *
 * Cómo obtener la URL (una vez por hoja):
 *  1. Sube/mantén el CSV como Google Sheet en tu Drive.
 *  2. Archivo → Compartir → Cambia a "Cualquier persona con el enlace" → Lector.
 *  3. Copia el ID de la hoja desde la barra de direcciones:
 *     https://docs.google.com/spreadsheets/d/ESTE_ES_EL_ID/edit
 *  4. Arma la URL así (gid=0 = primera pestaña; ajústalo si usas otra pestaña):
 *     https://docs.google.com/spreadsheets/d/ESTE_ES_EL_ID/export?format=csv&gid=0
 *
 * Ver guía completa en CONEXION_GOOGLE_SHEETS.md en la raíz del proyecto.
 */

export const SHEET_CONSOLIDADO_URL = '';
export const SHEET_PRIORIZADOS_URL = '';

// Cada cuántos minutos se revisa si la hoja cambió, mientras el dashboard
// permanece abierto en el navegador (además, siempre sincroniza al cargar).
export const SYNC_INTERVAL_MINUTES = 5;

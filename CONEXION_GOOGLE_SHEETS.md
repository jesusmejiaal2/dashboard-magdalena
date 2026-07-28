# Conectar el dashboard a Google Sheets (datos en vivo)

Con esto, cada vez que edites la hoja de cálculo en Drive, el dashboard mostrará los datos nuevos automáticamente (sin que nadie tenga que tocar código ni volver a publicar el sitio).

**Ya está conectado.** `src/config.ts` apunta a tus dos hojas:
- Consolidado: https://docs.google.com/spreadsheets/d/1SvXXNTIaAuKGa4UHmisKCMwhez_aRWwYgH6VkClmJZw/edit
- Priorizados: https://docs.google.com/spreadsheets/d/1hV0afV3WA0GDJ03b0mQMSfbnapgs-lysxYxEVxTWl6M/edit

Desde ahora, edita esas hojas y el dashboard se actualiza solo. El resto de esta guía queda como referencia por si en el futuro quieres reemplazar alguna hoja o conectar una nueva.

Ya tienes en el proyecto los dos archivos de partida, listos para subir a Sheets:

- `Banco_Proyectos_v22_CONSOLIDADO.csv` (210 proyectos — alimenta todo el tablero)
- `Banco_Proyectos_v22_PRIORIZADOS.csv` (65 proyectos priorizados — alimenta la sección "Proyectos Priorizados")

## Paso 1 — Sube cada CSV como Google Sheet

1. Entra a [Google Drive](https://drive.google.com).
2. Arrastra el archivo `Banco_Proyectos_v22_CONSOLIDADO.csv` a la carpeta donde quieras guardarlo.
3. Drive lo sube como archivo CSV plano. Haz clic derecho sobre él → **Abrir con → Hojas de cálculo de Google**. Esto crea una copia editable como Google Sheet (puedes borrar el CSV original si quieres, o dejarlo).
4. Repite lo mismo con `Banco_Proyectos_v22_PRIORIZADOS.csv`.

Al final debes tener **dos Google Sheets** en tu Drive (uno por archivo).

## Paso 2 — Comparte cada hoja como pública para lectura

Esto es necesario para que el navegador del usuario pueda leer los datos sin que nadie tenga que iniciar sesión.

1. Abre la hoja → botón **Compartir** (arriba a la derecha).
2. En "Acceso general", cambia de "Restringido" a **"Cualquier persona con el enlace"**.
3. Asegúrate de que el rol sea **Lector** (no Editor).
4. Copia el enlace.

Repite para las dos hojas.

## Paso 3 — Arma la URL de exportación CSV

De la barra de direcciones de cada hoja (con la hoja abierta) copia el ID, que está entre `/d/` y `/edit`:

```
https://docs.google.com/spreadsheets/d/ESTE_ES_EL_ID/edit#gid=0
```

Con ese ID, arma la URL así (reemplaza `ESTE_ES_EL_ID`):

```
https://docs.google.com/spreadsheets/d/ESTE_ES_EL_ID/export?format=csv
```

Esto exporta siempre la primera pestaña de la hoja. Si necesitas apuntar a otra pestaña, agrégale `&gid=NUMERO` (el número se ve en la URL cuando haces clic en esa pestaña dentro de Sheets).

## Paso 4 — Pega las dos URLs en el proyecto

Abre `src/config.ts` y reemplaza:

```ts
export const SHEET_CONSOLIDADO_URL = 'https://docs.google.com/spreadsheets/d/TU_ID_CONSOLIDADO/export?format=csv';
export const SHEET_PRIORIZADOS_URL = 'https://docs.google.com/spreadsheets/d/TU_ID_PRIORIZADOS/export?format=csv';
```

Guarda, sube el cambio a GitHub (`git add . && git commit -m "conectar Google Sheets" && git push`) y Netlify republicará el sitio con la conexión activa.

## Cómo funciona después de esto

- Al abrir el dashboard, este descarga ambas hojas y arma los datos con la misma lógica que hoy usa el CSV embebido (no cambia ningún cálculo ni gráfica).
- Cada 5 minutos (mientras el dashboard sigue abierto en el navegador) vuelve a consultar la hoja por si cambió.
- Si Google Sheets no responde (sin internet, hoja no compartida, etc.), el dashboard sigue funcionando con los últimos datos que logró cargar, y muestra el indicador en rojo junto al encabezado ("Sin conexión · datos locales").
- Puedes forzar una sincronización manual haciendo clic sobre ese indicador en cualquier momento.

## Notas importantes

- **No cambies los nombres de las columnas** de las hojas — deben coincidir exactamente con los encabezados de los CSV originales (`Proyecto`, `Sector DNP`, `Municipio`, `Presupuesto`, etc.). Si cambias un encabezado, esa columna dejará de leerse.
- Puedes agregar, editar o borrar filas (proyectos) libremente; el dashboard se ajusta solo.
- Si algún valor de `Presupuesto`/`Población`/`Puntaje` queda vacío o con texto como "Por definir", el dashboard lo cuenta como 0 automáticamente (no rompe el tablero).

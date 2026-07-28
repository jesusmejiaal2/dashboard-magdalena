# Publicar en GitHub y conectar con Netlify (deploy automático)

Hoy publicas arrastrando la carpeta a Netlify manualmente. Con esto, en cambio, subes el código a un repositorio en GitHub una vez, conectas ese repositorio a Netlify, y de ahí en adelante **cada `git push` republica el sitio solo** — no vuelves a arrastrar nada.

## Paso 1 — Crea el repositorio en GitHub

1. Entra a [github.com](https://github.com) (crea una cuenta gratis si no tienes).
2. Arriba a la derecha → **+** → **New repository**.
3. Nómbralo, por ejemplo, `dashboard-magdalena`. Puede ser privado o público (privado si prefieres que no sea visible a cualquiera). No marques "Add a README" (ya tenemos uno).
4. Clic en **Create repository**. GitHub te mostrará una URL como `https://github.com/tu-usuario/dashboard-magdalena.git` — cópiala.

## Paso 2 — Sube el proyecto desde tu computador

Necesitas [Git instalado](https://git-scm.com/downloads) (una sola vez). Luego, en una terminal, dentro de la carpeta `dashboard-proyectos-del-magdalena V3`:

```bash
git init
git add .
git commit -m "Primera versión del dashboard"
git branch -M main
git remote add origin https://github.com/tu-usuario/dashboard-magdalena.git
git push -u origin main
```

(La primera vez te pedirá iniciar sesión en GitHub desde la terminal — sigue las instrucciones en pantalla.)

**Alternativa sin usar la terminal:** instala [GitHub Desktop](https://desktop.github.com/), abre la carpeta del proyecto como repositorio local ("Add existing repository"), y usa los botones "Commit" y "Publish repository" de su interfaz gráfica.

## Paso 3 — Conecta Netlify a ese repositorio

1. Entra a tu cuenta de Netlify → **Add new site → Import an existing project**.
2. Elige **GitHub** y autoriza el acceso si te lo pide.
3. Selecciona el repositorio `dashboard-magdalena`.
4. Netlify detecta automáticamente la configuración gracias al archivo `netlify.toml` incluido en el proyecto:
   - Build command: `npm run build`
   - Publish directory: `dist`
5. Clic en **Deploy site**.

Desde ahora, cada vez que hagas:

```bash
git add .
git commit -m "describe tu cambio"
git push
```

Netlify detecta el push, reconstruye el sitio y lo publica solo, en un par de minutos. Puedes ver el progreso de cada deploy en el panel de Netlify (pestaña "Deploys").

## Si prefieres que yo te ayude a hacer el push

Puedo dejarte el proyecto ya preparado (como está ahora) para que tú hagas únicamente el `git init` / `git push` desde tu computador, porque ese paso requiere tu sesión de GitHub. Si en algún momento quieres que revise errores del build o del `netlify.toml`, dime y los reviso.

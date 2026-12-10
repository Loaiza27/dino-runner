# 🦖 DinoRunner

Juego arcade estilo *runner* sin conexión construido con **React**, **Vite**, **Tailwind CSS** y **HTML5 Canvas**.

## Características

- **Física y controles fluidos:** salto, caída rápida y agacharse para esquivar obstáculos terrestres y aéreos.
- **Dificultad progresiva:** la velocidad y el ritmo de aparición de obstáculos aumentan conforme sube tu puntaje.
- **Ciclo día / noche:** cambia automáticamente cada **500 puntos** con sol/luna, estrellas y nubes con efecto *parallax*.
- **Efectos de sonido retro:** generados con **Web Audio API** (sin archivos externos) y con botón para silenciar/activar (`Mute / SFX`).
- **Récord persistente:** guarda tu mejor puntuación (`HI`) en `localStorage`.

## Controles

- **Saltar / Iniciar / Reintentar:** `Espacio`, `Flecha Arriba (↑)`, `W` o clic en el lienzo.
- **Agacharse / Caer más rápido:** `Flecha Abajo (↓)` o `S`.

## Ejecución en local

```bash
npm install
npm run dev
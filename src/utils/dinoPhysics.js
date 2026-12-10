export function hayColision(a, b) {
  // Margen interno para hacer la hitbox más justa y jugable
  const pad = 6;
  return (
    a.x + pad < b.x + b.width - pad &&
    a.x + a.width - pad > b.x + pad &&
    a.y + pad < b.y + b.height - pad &&
    a.y + a.height - pad > b.y + pad
  );
}

export function crearObstaculo(canvasWidth, groundY, speed) {
  const esAereo = Math.random() > 0.72;

  if (esAereo) {
    // Obstáculo aéreo: hay que pasar por debajo (agachado) o saltar alto
    const alturasPosibles = [groundY - 46, groundY - 78];
    const y = alturasPosibles[Math.floor(Math.random() * alturasPosibles.length)];
    return {
      tipo: 'drone',
      x: canvasWidth + 20,
      y,
      width: 42,
      height: 26,
      speed,
      animTick: 0,
    };
  }

  // Obstáculo terrestre: bloque/bug de distinto ancho o altura
  const variante = Math.floor(Math.random() * 3);
  const configs = [
    { width: 24, height: 42 },
    { width: 42, height: 36 },
    { width: 28, height: 52 },
  ];
  const cfg = configs[variante];

  return {
    tipo: 'bug',
    x: canvasWidth + 20,
    y: groundY - cfg.height,
    width: cfg.width,
    height: cfg.height,
    speed,
    animTick: 0,
  };
}
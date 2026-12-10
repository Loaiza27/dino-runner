import { useEffect, useRef, useState, useCallback } from 'react';
import { crearObstaculo, hayColision } from './utils/dinoPhysics';

const WIDTH = 820;
const HEIGHT = 260;
const GROUND_Y = 215;
const GRAVITY = 0.68;
const JUMP_FORCE = -12.8;

function crearNube(xInicial) {
  return {
    x: xInicial,
    y: 34 + Math.random() * 68,
    scale: 0.75 + Math.random() * 0.55,
    speedFactor: 0.22 + Math.random() * 0.18,
  };
}

function crearParticula(x, y, color) {
  return {
    x,
    y,
    vx: -1.5 - Math.random() * 2.5,
    vy: -0.6 - Math.random() * 2.2,
    size: 2.5 + Math.random() * 3,
    alpha: 0.9,
    color,
  };
}

function crearEstrellas(cantidad = 24) {
  return Array.from({ length: cantidad }, () => ({
    x: Math.random() * WIDTH,
    y: 16 + Math.random() * 115,
    size: Math.random() > 0.75 ? 2.5 : 1.5,
    phase: Math.random() * Math.PI * 2,
  }));
}

export default function App() {
  const canvasRef = useRef(null);
  const audioCtxRef = useRef(null);

  const [estado, setEstado] = useState('idle'); // 'idle' | 'playing' | 'gameover'
  const [score, setScore] = useState(0);
  const [isNight, setIsNight] = useState(false);
  const [muted, setMuted] = useState(false);
  const [bestScore, setBestScore] = useState(() => {
    return Number(localStorage.getItem('dino_best_score') || 0);
  });

  const playSound = useCallback((tipo) => {
    if (muted) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;

      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContextClass();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (tipo === 'jump') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(640, now + 0.11);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (tipo === 'milestone') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(587.33, now); // D5
        osc.frequency.setValueAtTime(880, now + 0.08); // A5
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.22);
      } else if (tipo === 'gameover') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(75, now + 0.28);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
      }
    } catch {
      // Ignorar si el navegador bloquea el audio en algún entorno restringido
    }
  }, [muted]);

  const gameRef = useRef({
    estado: 'idle',
    score: 0,
    lastMilestone: 0,
    isNight: false,
    speed: 6.5,
    spawnTimer: 0,
    nextSpawnIn: 75,
    runFrame: 0,
    groundOffset: 0,
    dino: {
      x: 75,
      y: GROUND_Y - 44,
      width: 38,
      height: 44,
      vy: 0,
      isGrounded: true,
      isDucking: false,
    },
    obstacles: [],
    clouds: [
      crearNube(160),
      crearNube(430),
      crearNube(690),
    ],
    stars: crearEstrellas(24),
    particles: [],
    keys: {
      duck: false,
    },
  });

  const iniciarJuego = useCallback(() => {
    const g = gameRef.current;
    g.estado = 'playing';
    g.score = 0;
    g.lastMilestone = 0;
    g.isNight = false;
    g.speed = 6.5;
    g.spawnTimer = 0;
    g.nextSpawnIn = 70;
    g.obstacles = [];
    g.particles = [];
    g.dino = {
      x: 75,
      y: GROUND_Y - 44,
      width: 38,
      height: 44,
      vy: 0,
      isGrounded: true,
      isDucking: false,
    };
    setScore(0);
    setIsNight(false);
    setEstado('playing');
  }, []);

  const saltar = useCallback(() => {
    const g = gameRef.current;
    if (g.estado === 'idle' || g.estado === 'gameover') {
      iniciarJuego();
      return;
    }
    if (g.dino.isGrounded && !g.dino.isDucking) {
      g.dino.vy = JUMP_FORCE;
      g.dino.isGrounded = false;
      playSound('jump');
      for (let i = 0; i < 7; i++) {
        g.particles.push(
          crearParticula(g.dino.x + 12, GROUND_Y - 2, '#34d399')
        );
      }
    }
  }, [iniciarJuego, playSound]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        saltar();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        gameRef.current.keys.duck = true;
        if (!gameRef.current.dino.isGrounded) {
          gameRef.current.dino.vy += 1.6;
        }
      }
    };

    const onKeyUp = (e) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        gameRef.current.keys.duck = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [saltar]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let lastScoreReported = 0;

    const dibujarAstro = (night) => {
      ctx.save();
      if (night) {
        // Luna creciente sutil
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(WIDTH - 115, 52, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#070b14';
        ctx.beginPath();
        ctx.arc(WIDTH - 109, 48, 12, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Sol cálido suave en modo día
        ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
        ctx.beginPath();
        ctx.arc(WIDTH - 115, 52, 22, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(WIDTH - 115, 52, 13, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const dibujarEstrellas = (stars, frame) => {
      ctx.save();
      stars.forEach((st) => {
        const parpadeo = 0.35 + 0.65 * Math.abs(Math.sin(frame * 0.04 + st.phase));
        ctx.fillStyle = `rgba(248, 250, 252, ${parpadeo.toFixed(2)})`;
        ctx.fillRect(st.x, st.y, st.size, st.size);
      });
      ctx.restore();
    };

    const dibujarNube = (nube, night) => {
      ctx.save();
      ctx.translate(nube.x, nube.y);
      ctx.scale(nube.scale, nube.scale);
      ctx.fillStyle = night
        ? 'rgba(148, 163, 184, 0.14)'
        : 'rgba(15, 23, 42, 0.14)';
      ctx.beginPath();
      ctx.roundRect(0, 8, 54, 16, 8);
      ctx.arc(16, 8, 10, 0, Math.PI * 2);
      ctx.arc(31, 6, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const dibujarDino = (dino, g) => {
      ctx.save();

      const alturaSobreSuelo = Math.max(0, GROUND_Y - (dino.y + dino.height));
      const escalaSombra = Math.max(0.35, 1 - alturaSobreSuelo / 160);
      ctx.fillStyle = `rgba(16, 185, 129, ${0.22 * escalaSombra})`;
      ctx.beginPath();
      ctx.ellipse(
        dino.x + dino.width / 2,
        GROUND_Y + 4,
        (dino.width * 0.55) * escalaSombra,
        4 * escalaSombra,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      ctx.fillStyle = g.estado === 'gameover' ? '#fb7185' : '#10b981';
      ctx.beginPath();
      ctx.roundRect(dino.x, dino.y, dino.width, dino.height, 7);
      ctx.fill();

      ctx.fillStyle = g.estado === 'gameover' ? '#e11d48' : '#059669';
      ctx.fillRect(dino.x + 6, dino.y - 4, 5, 4);
      ctx.fillRect(dino.x + 15, dino.y - 5, 5, 5);

      ctx.beginPath();
      ctx.moveTo(dino.x, dino.y + dino.height * 0.55);
      ctx.lineTo(dino.x - 10, dino.y + dino.height * 0.38);
      ctx.lineTo(dino.x, dino.y + dino.height * 0.8);
      ctx.closePath();
      ctx.fill();

      const eyeX = dino.x + dino.width - 11;
      const eyeY = dino.y + 8;
      if (g.estado === 'gameover') {
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(eyeX - 3, eyeY - 3);
        ctx.lineTo(eyeX + 3, eyeY + 3);
        ctx.moveTo(eyeX + 3, eyeY - 3);
        ctx.lineTo(eyeX - 3, eyeY + 3);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#090d16';
        ctx.fillRect(eyeX, eyeY, 5, 5);
        ctx.fillStyle = '#ecfdf5';
        ctx.fillRect(eyeX + 1, eyeY + 1, 2, 2);
      }

      if (dino.isGrounded) {
        ctx.fillStyle = g.estado === 'gameover' ? '#be123c' : '#047857';
        const paso = g.estado === 'playing' ? Math.floor(g.runFrame / 5) % 2 : 0;
        const leftLegY = paso === 0 ? dino.y + dino.height - 2 : dino.y + dino.height - 7;
        const rightLegY = paso === 1 ? dino.y + dino.height - 2 : dino.y + dino.height - 7;
        ctx.fillRect(dino.x + 8, leftLegY, 6, 7);
        ctx.fillRect(dino.x + 20, rightLegY, 6, 7);
      }

      ctx.restore();
    };

    const dibujarObstaculo = (obs) => {
      ctx.save();
      if (obs.tipo === 'drone') {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.roundRect(obs.x, obs.y + 4, obs.width, obs.height - 8, 6);
        ctx.fill();

        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(obs.x + 5, obs.y + 9, 7, 5);

        const rotorAncho = Math.floor(obs.animTick / 4) % 2 === 0 ? 28 : 12;
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(
          obs.x + obs.width / 2 - rotorAncho / 2,
          obs.y - 3,
          rotorAncho,
          4
        );
      } else {
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.roundRect(obs.x, obs.y, obs.width, obs.height, 5);
        ctx.fill();

        ctx.fillStyle = '#fda4af';
        ctx.fillRect(obs.x + 4, obs.y + 5, obs.width - 8, 3);

        ctx.fillStyle = '#e11d48';
        for (let px = obs.x + 5; px < obs.x + obs.width - 5; px += 9) {
          ctx.beginPath();
          ctx.moveTo(px - 3, obs.y);
          ctx.lineTo(px, obs.y - 6);
          ctx.lineTo(px + 3, obs.y);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    };

    const loop = () => {
      const g = gameRef.current;
      const dino = g.dino;

      // Fondo según ciclo día / noche
      const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      if (g.isNight) {
        grad.addColorStop(0, '#070b14');
        grad.addColorStop(1, '#0f172a');
      } else {
        grad.addColorStop(0, '#e0f2fe');
        grad.addColorStop(1, '#f8fafc');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      if (g.isNight) {
        dibujarEstrellas(g.stars, g.runFrame);
      }
      dibujarAstro(g.isNight);

      g.clouds.forEach((nube) => {
        if (g.estado === 'playing') {
          nube.x -= g.speed * nube.speedFactor;
          if (nube.x < -90) {
            nube.x = WIDTH + 40;
            nube.y = 34 + Math.random() * 68;
          }
        }
        dibujarNube(nube, g.isNight);
      });

      if (g.estado === 'playing') {
        g.groundOffset = (g.groundOffset + g.speed) % 32;
      }

      ctx.strokeStyle = g.isNight ? '#334155' : '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(WIDTH, GROUND_Y);
      ctx.stroke();

      ctx.fillStyle = g.isNight ? '#475569' : '#cbd5e1';
      for (let gx = -g.groundOffset; gx < WIDTH; gx += 32) {
        ctx.fillRect(gx + 6, GROUND_Y + 8, 10, 2);
        ctx.fillRect(gx + 20, GROUND_Y + 15, 5, 2);
      }

      if (g.estado === 'playing') {
        g.runFrame++;
        g.speed = Math.min(14.5, 6.5 + g.score * 0.004);
        g.score += 0.18;

        const currentScore = Math.floor(g.score);

        // Alternar día/noche cada 500 puntos y sonar hito cada 100 puntos
        const cicloNoche = Math.floor(currentScore / 500) % 2 === 1;
        if (cicloNoche !== g.isNight) {
          g.isNight = cicloNoche;
          setIsNight(cicloNoche);
        }

        const hitoActual = Math.floor(currentScore / 100) * 100;
        if (hitoActual > 0 && hitoActual > g.lastMilestone) {
          g.lastMilestone = hitoActual;
          playSound('milestone');
        }

        if (dino.isGrounded && !dino.isDucking && g.runFrame % 8 === 0) {
          g.particles.push(
            crearParticula(dino.x + 6, GROUND_Y - 2, g.isNight ? '#64748b' : '#94a3b8')
          );
        }

        if (currentScore !== lastScoreReported) {
          lastScoreReported = currentScore;
          setScore(currentScore);
        }

        const wantDuck = g.keys.duck && dino.isGrounded;
        if (wantDuck && !dino.isDucking) {
          dino.isDucking = true;
          dino.height = 26;
          dino.width = 48;
          dino.y = GROUND_Y - dino.height;
        } else if (!wantDuck && dino.isDucking) {
          dino.isDucking = false;
          dino.height = 44;
          dino.width = 38;
          dino.y = GROUND_Y - dino.height;
        }

        if (!dino.isGrounded) {
          dino.vy += GRAVITY;
          dino.y += dino.vy;

          if (dino.y >= GROUND_Y - dino.height) {
            dino.y = GROUND_Y - dino.height;
            dino.vy = 0;
            dino.isGrounded = true;
            for (let i = 0; i < 4; i++) {
              g.particles.push(crearParticula(dino.x + 14, GROUND_Y - 2, '#94a3b8'));
            }
          }
        }

        g.spawnTimer++;
        if (g.spawnTimer >= g.nextSpawnIn) {
          g.obstacles.push(crearObstaculo(WIDTH, GROUND_Y, g.speed));
          g.spawnTimer = 0;
          const minGap = Math.max(46, 85 - Math.floor(g.speed * 2));
          const maxGap = minGap + 45;
          g.nextSpawnIn = Math.floor(Math.random() * (maxGap - minGap + 1)) + minGap;
        }

        for (let i = g.obstacles.length - 1; i >= 0; i--) {
          const obs = g.obstacles[i];
          obs.x -= g.speed;
          obs.animTick++;

          if (hayColision(dino, obs)) {
            g.estado = 'gameover';
            setEstado('gameover');
            setScore(currentScore);
            playSound('gameover');
            for (let p = 0; p < 14; p++) {
              g.particles.push(
                crearParticula(dino.x + dino.width / 2, dino.y + dino.height / 2, '#fb7185')
              );
            }
            setBestScore((prev) => {
              const max = Math.max(prev, currentScore);
              localStorage.setItem('dino_best_score', String(max));
              return max;
            });
            break;
          }

          if (obs.x + obs.width < -30) {
            g.obstacles.splice(i, 1);
          }
        }
      }

      for (let i = g.particles.length - 1; i >= 0; i--) {
        const pt = g.particles[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.alpha -= 0.035;
        if (pt.alpha <= 0) {
          g.particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.alpha);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
        ctx.restore();
      }

      g.obstacles.forEach(dibujarObstaculo);
      dibujarDino(dino, g);

      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [playSound]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-4 select-none">
      <div className="w-full max-w-[820px] flex items-center justify-between mb-3 bg-slate-900/80 border border-slate-800 px-4 py-3 rounded-xl">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🦖</span>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-emerald-400">
              DinoRunner{' '}
              <span className="text-xs font-normal text-slate-400 ml-1">
                {isNight ? '🌙 NOCHE' : '☀️ DÍA'}
              </span>
            </h1>
            <p className="text-xs text-slate-400">
              <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-[11px] text-slate-200">Espacio</kbd> / <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-[11px] text-slate-200">↑</kbd> saltar · <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-[11px] text-slate-200">↓</kbd> / <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-[11px] text-slate-200">S</kbd> agacharse
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-5 font-mono text-sm">
          <button
            onClick={() => setMuted((m) => !m)}
            title={muted ? 'Activar sonido' : 'Silenciar'}
            className="bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2.5 py-1 rounded-lg text-xs transition cursor-pointer"
          >
            {muted ? '🔇 Mute' : '🔊 SFX'}
          </button>
          <span className="text-slate-400">
            HI <strong className="text-amber-400">{String(bestScore).padStart(5, '0')}</strong>
          </span>
          <span className="text-slate-200 bg-slate-950 border border-slate-800 px-3 py-1 rounded-lg">
            PTS <strong className="text-emerald-400">{String(score).padStart(5, '0')}</strong>
          </span>
        </div>
      </div>

      <div className="relative w-full max-w-[820px] rounded-2xl overflow-hidden border border-slate-800 shadow-[0_0_50px_rgba(16,185,129,0.08)]">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          onClick={saltar}
          className="w-full h-auto block cursor-pointer"
        />

        {estado === 'idle' && (
          <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3">
            <p className="text-lg font-bold text-white">Presiona Espacio o haz clic para empezar</p>
            <button
              onClick={iniciarJuego}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-5 py-2.5 rounded-xl transition cursor-pointer shadow-lg shadow-emerald-500/20"
            >
              Jugar ahora
            </button>
          </div>
        )}

        {estado === 'gameover' && (
          <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3">
            <p className="text-2xl font-extrabold text-rose-400 tracking-wider">GAME OVER</p>
            <p className="text-sm text-slate-300 font-mono">
              Puntaje final: <strong className="text-white">{score}</strong>
            </p>
            <button
              onClick={iniciarJuego}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-5 py-2.5 rounded-xl transition cursor-pointer shadow-lg shadow-emerald-500/20"
            >
              Reintentar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
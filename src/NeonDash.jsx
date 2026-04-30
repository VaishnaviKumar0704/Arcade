import React, { useEffect, useMemo, useRef, useState } from "react";

const GAME_W = 960;
const GAME_H = 540;
const PLAYER_SIZE = 18;
const GRAVITY = 0.28;
const LIFT = -0.52;
const MAX_VY = 6.2;
const SCROLL_SPEED = 2.45;
const STAR_R = 8;
const COIN_R = 6;

const rectsOverlap = (a, b) =>
  a.x < b.x + b.w &&
  a.x + a.w > b.x &&
  a.y < b.y + b.h &&
  a.y + a.h > b.y;

const circleRectOverlap = (cx, cy, r, rect) => {
  const nearestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const nearestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy <= r * r;
};

const dist = (x1, y1, x2, y2) => Math.hypot(x1 - x2, y1 - y2);

function buildLevel(raw, index) {
  return {
    id: index + 1,
    name: raw.name,
    length: raw.length,
    playerStart: raw.playerStart || { x: 90, y: GAME_H / 2 },
    walls: raw.walls || [],
    spikes: raw.spikes || [],
    stars: raw.stars || [],
    coins: raw.coins || [],
    rotators: raw.rotators || [],
    boosters: raw.boosters || [],
    finish: raw.finish,
    hint: raw.hint,
  };
}

const LEVELS = [
  buildLevel(
    {
      name: "Easy Flow",
      length: 2400,
      hint: "Much easier. Hold gently to rise, release to fall.",
      walls: [
        { x: 0, y: 0, w: 90, h: 140 },
        { x: 0, y: 400, w: 90, h: 140 },

        { x: 320, y: 0, w: 34, h: 170 },
        { x: 320, y: 330, w: 34, h: 210 },

        { x: 700, y: 0, w: 34, h: 120 },
        { x: 700, y: 260, w: 34, h: 280 },

        { x: 1080, y: 0, w: 34, h: 220 },
        { x: 1080, y: 380, w: 34, h: 160 },

        { x: 1480, y: 0, w: 34, h: 130 },
        { x: 1480, y: 280, w: 34, h: 260 },

        { x: 1880, y: 0, w: 34, h: 210 },
        { x: 1880, y: 365, w: 34, h: 175 },
      ],
      spikes: [
        { x: 520, y: 205, w: 22, h: 82 },
        { x: 1290, y: 120, w: 22, h: 82 },
        { x: 1680, y: 290, w: 22, h: 82 },
      ],
      rotators: [
        { x: 905, y: 175, arm: 55, speed: 0.03, size: 14 },
      ],
      boosters: [{ x: 2100, y: 425, w: 90, h: 16, force: -8.2 }],
      stars: [
        { x: 590, y: 430 },
        { x: 1240, y: 300 },
        { x: 2070, y: 145 },
      ],
      coins: [
        { x: 190, y: 285 },
        { x: 225, y: 255 },
        { x: 260, y: 225 },
        { x: 820, y: 115 },
        { x: 855, y: 115 },
        { x: 890, y: 115 },
        { x: 1600, y: 430 },
        { x: 1635, y: 430 },
        { x: 1670, y: 430 },
      ],
      finish: { x: 2240, y: 160, w: 36, h: 210 },
    },
    0
  ),

  buildLevel(
    {
      name: "Soft Panic",
      length: 2800,
      hint: "Still easy, but with a few more hazards.",
      walls: [
        { x: 0, y: 0, w: 90, h: 140 },
        { x: 0, y: 400, w: 90, h: 140 },

        { x: 310, y: 0, w: 34, h: 220 },
        { x: 310, y: 370, w: 34, h: 170 },

        { x: 660, y: 0, w: 34, h: 120 },
        { x: 660, y: 250, w: 34, h: 290 },

        { x: 1030, y: 0, w: 34, h: 260 },
        { x: 1030, y: 410, w: 34, h: 130 },

        { x: 1420, y: 0, w: 34, h: 150 },
        { x: 1420, y: 300, w: 34, h: 240 },

        { x: 1820, y: 0, w: 34, h: 250 },
        { x: 1820, y: 395, w: 34, h: 145 },

        { x: 2240, y: 0, w: 34, h: 150 },
        { x: 2240, y: 290, w: 34, h: 250 },
      ],
      spikes: [
        { x: 490, y: 220, w: 22, h: 78 },
        { x: 1210, y: 315, w: 22, h: 78 },
        { x: 2010, y: 140, w: 22, h: 78 },
      ],
      rotators: [
        { x: 850, y: 400, arm: 55, speed: 0.035, size: 14 },
        { x: 1600, y: 165, arm: 55, speed: -0.032, size: 14 },
      ],
      boosters: [
        { x: 950, y: 425, w: 90, h: 16, force: -8.5 },
        { x: 2360, y: 425, w: 90, h: 16, force: -8.5 },
      ],
      stars: [
        { x: 720, y: 420 },
        { x: 1540, y: 110 },
        { x: 2390, y: 420 },
      ],
      coins: [
        { x: 210, y: 315 },
        { x: 245, y: 315 },
        { x: 280, y: 315 },
        { x: 1130, y: 110 },
        { x: 1165, y: 110 },
        { x: 1200, y: 110 },
        { x: 2090, y: 430 },
        { x: 2125, y: 430 },
        { x: 2160, y: 430 },
      ],
      finish: { x: 2570, y: 150, w: 36, h: 220 },
    },
    1
  ),

  buildLevel(
    {
      name: "Final Glide",
      length: 3200,
      hint: "Last level, but still fair.",
      walls: [
        { x: 0, y: 0, w: 90, h: 140 },
        { x: 0, y: 400, w: 90, h: 140 },

        { x: 340, y: 0, w: 34, h: 190 },
        { x: 340, y: 340, w: 34, h: 200 },

        { x: 760, y: 0, w: 34, h: 130 },
        { x: 760, y: 270, w: 34, h: 270 },

        { x: 1180, y: 0, w: 34, h: 250 },
        { x: 1180, y: 400, w: 34, h: 140 },

        { x: 1610, y: 0, w: 34, h: 120 },
        { x: 1610, y: 280, w: 34, h: 260 },

        { x: 2040, y: 0, w: 34, h: 240 },
        { x: 2040, y: 390, w: 34, h: 150 },

        { x: 2480, y: 0, w: 34, h: 140 },
        { x: 2480, y: 300, w: 34, h: 240 },
      ],
      spikes: [
        { x: 610, y: 150, w: 22, h: 78 },
        { x: 1420, y: 210, w: 22, h: 78 },
        { x: 2235, y: 135, w: 22, h: 78 },
      ],
      rotators: [
        { x: 980, y: 425, arm: 55, speed: 0.035, size: 14 },
        { x: 1820, y: 170, arm: 60, speed: -0.035, size: 14 },
      ],
      boosters: [
        { x: 1085, y: 425, w: 95, h: 16, force: -8.8 },
        { x: 2720, y: 425, w: 95, h: 16, force: -8.8 },
      ],
      stars: [
        { x: 1090, y: 420 },
        { x: 1910, y: 105 },
        { x: 2760, y: 420 },
      ],
      coins: [
        { x: 210, y: 285 },
        { x: 245, y: 250 },
        { x: 280, y: 215 },
        { x: 1320, y: 430 },
        { x: 1355, y: 430 },
        { x: 1390, y: 430 },
        { x: 2310, y: 110 },
        { x: 2345, y: 110 },
        { x: 2380, y: 110 },
      ],
      finish: { x: 2970, y: 155, w: 36, h: 210 },
    },
    2
  ),
];

function createInitialState(level) {
  return {
    player: {
      x: level.playerStart.x,
      y: level.playerStart.y,
      w: PLAYER_SIZE,
      h: PLAYER_SIZE,
      vy: 0,
      angle: 0,
      alive: true,
      trail: [],
    },
    cameraX: 0,
    starsCollected: new Set(),
    coinsCollected: new Set(),
    finished: false,
    dead: false,
    deaths: 0,
    time: 0,
  };
}

export default function NeonDash() {
  const [screen, setScreen] = useState("menu");
  const [levelIndex, setLevelIndex] = useState(0);
  const [best, setBest] = useState(() => {
    const raw = localStorage.getItem("neondash-best");
    return raw ? JSON.parse(raw) : { coins: 0, unlocked: 1 };
  });
  const [message, setMessage] = useState("");
  const [inputHeld, setInputHeld] = useState(false);
  const [game, setGame] = useState(() => createInitialState(LEVELS[0]));

  const rafRef = useRef(null);
  const lastTimeRef = useRef(0);

  const currentLevel = useMemo(() => LEVELS[levelIndex], [levelIndex]);

  const persistBest = (next) => {
    setBest(next);
    localStorage.setItem("neondash-best", JSON.stringify(next));
  };

  const startGame = (index) => {
    setLevelIndex(index);
    setGame(createInitialState(LEVELS[index]));
    setScreen("intro");
    setMessage(LEVELS[index].hint);
  };

  const restartLevel = () => {
    setGame(createInitialState(currentLevel));
    setInputHeld(false);
    setScreen("playing");
    setMessage("");
  };

  const killNow = () => {
    setGame((g) => ({
      ...g,
      dead: true,
      player: { ...g.player, alive: false },
      deaths: g.deaths + 1,
    }));
    setScreen("dead");
  };

  const nextLevel = () => {
    if (levelIndex + 1 < LEVELS.length) {
      const unlocked = Math.max(best.unlocked, levelIndex + 2);
      persistBest({ ...best, unlocked });
      startGame(levelIndex + 1);
    } else {
      setScreen("all-clear");
    }
  };

  useEffect(() => {
    if (screen !== "playing") return;

    const onKeyDown = (e) => {
      if (["ArrowUp", "KeyW", "Space"].includes(e.code)) {
        e.preventDefault();
        setInputHeld(true);
      }
      if (e.code === "KeyR") {
        restartLevel();
      }
    };

    const onKeyUp = (e) => {
      if (["ArrowUp", "KeyW", "Space"].includes(e.code)) {
        e.preventDefault();
        setInputHeld(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [screen, currentLevel]);

  useEffect(() => {
    if (screen !== "playing") return;

    const loop = (t) => {
      if (!lastTimeRef.current) lastTimeRef.current = t;
      const dt = Math.min(1.5, (t - lastTimeRef.current) / 16.6667);
      lastTimeRef.current = t;

      setGame((prev) => {
        if (prev.dead || prev.finished) return prev;

        const level = currentLevel;
        const player = { ...prev.player };

        player.vy += (inputHeld ? LIFT : GRAVITY) * dt;
        player.vy = Math.max(-6.2, Math.min(MAX_VY, player.vy));
        player.y += player.vy * dt;
        player.x += SCROLL_SPEED * dt;
        player.angle += 0.1 * dt + Math.abs(player.vy) * 0.012;

        player.trail = [
          { x: player.x + player.w / 2, y: player.y + player.h / 2, life: 1 },
          ...player.trail.map((p) => ({ ...p, life: p.life - 0.05 * dt })),
        ]
          .filter((p) => p.life > 0)
          .slice(0, 20);

        for (const b of level.boosters) {
          if (rectsOverlap(player, b)) {
            player.vy = Math.min(player.vy, b.force);
          }
        }

        if (player.y < 0 || player.y + player.h > GAME_H) {
          setTimeout(killNow, 0);
          return prev;
        }

        for (const wall of level.walls) {
          if (rectsOverlap(player, wall)) {
            setTimeout(killNow, 0);
            return prev;
          }
        }

        for (const spike of level.spikes) {
          if (rectsOverlap(player, spike)) {
            setTimeout(killNow, 0);
            return prev;
          }
        }

        for (const r of level.rotators) {
          const ang = prev.time * r.speed;
          const tipX = r.x + Math.cos(ang) * r.arm;
          const tipY = r.y + Math.sin(ang) * r.arm;

          const hit =
            circleRectOverlap(tipX, tipY, r.size, player) ||
            circleRectOverlap(r.x, r.y, 10, player);

          if (hit) {
            setTimeout(killNow, 0);
            return prev;
          }
        }

        const starsCollected = new Set(prev.starsCollected);
        level.stars.forEach((s, i) => {
          if (
            !starsCollected.has(i) &&
            dist(player.x + player.w / 2, player.y + player.h / 2, s.x, s.y) <
              18
          ) {
            starsCollected.add(i);
          }
        });

        const coinsCollected = new Set(prev.coinsCollected);
        level.coins.forEach((c, i) => {
          if (
            !coinsCollected.has(i) &&
            dist(player.x + player.w / 2, player.y + player.h / 2, c.x, c.y) <
              16
          ) {
            coinsCollected.add(i);
          }
        });

        const justFinished = rectsOverlap(player, level.finish);
        if (justFinished) {
          setTimeout(() => {
            const unlocked = Math.max(best.unlocked, levelIndex + 2);
            const nextBest = {
              coins: best.coins + coinsCollected.size,
              unlocked,
            };
            persistBest(nextBest);
            setScreen("won");
          }, 0);
        }

        return {
          ...prev,
          player,
          time: prev.time + dt,
          starsCollected,
          coinsCollected,
          finished: justFinished,
          cameraX: Math.max(0, player.x - 200),
        };
      });

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafRef.current);
      lastTimeRef.current = 0;
    };
  }, [screen, inputHeld, currentLevel, best, levelIndex]);

  const level = currentLevel;
  const player = game.player;
  const cameraX = game.cameraX;
  const renderObjectX = (x) => x - cameraX;

  return (
    <div
      style={root}
      onMouseDown={() => screen === "playing" && setInputHeld(true)}
      onMouseUp={() => setInputHeld(false)}
      onMouseLeave={() => setInputHeld(false)}
      onTouchStart={() => screen === "playing" && setInputHeld(true)}
      onTouchEnd={() => setInputHeld(false)}
    >
      <div style={outer}>
        <div style={topBar}>
          <div>
            <h1 style={title}>NEON DASH</h1>
            <p style={subTitle}>
              Wide gaps, fair traps, actually beatable.
            </p>
          </div>

          <div style={topStats}>
            <div style={statPill}>Coins: {best.coins}</div>
            <div style={statPill}>
              Unlocked: {Math.min(best.unlocked, LEVELS.length)}/{LEVELS.length}
            </div>
          </div>
        </div>

        <div style={gameShell}>
          {screen === "menu" && (
            <div style={overlayCenter}>
              <div style={miniTag}>React Game</div>
              <h2 style={menuTitle}>Pick a level</h2>
              <p style={menuText}>
                Hold <b>W</b>, <b>↑</b>, <b>Space</b>, or mouse to go up. Release
                to fall. Press <b>R</b> to restart.
              </p>

              <div style={levelGrid}>
                {LEVELS.map((lvl, i) => {
                  const locked = i + 1 > best.unlocked;
                  return (
                    <button
                      key={lvl.id}
                      disabled={locked}
                      onClick={() => startGame(i)}
                      style={{
                        ...levelCard,
                        ...(locked ? levelCardLocked : levelCardActive),
                      }}
                    >
                      <div style={levelSmall}>Level {lvl.id}</div>
                      <div style={levelBig}>{lvl.name}</div>
                      <div style={levelHint}>
                        {locked ? "Locked" : lvl.hint}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {screen === "intro" && (
            <div style={overlayCenter}>
              <div style={dialogBox}>
                <div style={dialogSmall}>Level {level.id}</div>
                <h2 style={dialogTitle}>{level.name}</h2>
                <p style={dialogText}>{message}</p>
                <div style={dialogInfo}>
                  <p>Hold W / ↑ / Space / Mouse to go up</p>
                  <p>Release to go down</p>
                  <p>Press R to restart</p>
                </div>
                <button
                  onClick={() => {
                    setGame(createInitialState(level));
                    setScreen("playing");
                  }}
                  style={startBtn}
                >
                  Start Run
                </button>
              </div>
            </div>
          )}

          {(screen === "playing" || screen === "dead" || screen === "won") && (
            <div style={playArea}>
              <div style={hud}>
                <div style={hudPill}>
                  Level {level.id}: {level.name}
                </div>
                <div style={hudRight}>
                  <div style={hudPill}>Stars {game.starsCollected.size}/3</div>
                  <div style={hudPill}>Coins {game.coinsCollected.size}</div>
                </div>
              </div>

              <svg viewBox={`0 0 ${GAME_W} ${GAME_H}`} style={svgStyle}>
                <defs>
                  <linearGradient id="bgGrid" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#071122" />
                    <stop offset="100%" stopColor="#0b1738" />
                  </linearGradient>

                  <linearGradient id="wallGlow" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#22d3ee" />
                    <stop offset="100%" stopColor="#2563eb" />
                  </linearGradient>

                  <linearGradient id="finishGlow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#86efac" />
                    <stop offset="100%" stopColor="#22c55e" />
                  </linearGradient>

                  <filter id="neonBlur">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                <rect
                  x="0"
                  y="0"
                  width={GAME_W}
                  height={GAME_H}
                  fill="url(#bgGrid)"
                />

                {Array.from({ length: 22 }).map((_, i) => (
                  <line
                    key={`v-${i}`}
                    x1={i * 60 - (cameraX % 60)}
                    y1="0"
                    x2={i * 60 - (cameraX % 60)}
                    y2={GAME_H}
                    stroke="rgba(34,211,238,0.10)"
                  />
                ))}

                {Array.from({ length: 10 }).map((_, i) => (
                  <line
                    key={`h-${i}`}
                    x1="0"
                    y1={i * 60}
                    x2={GAME_W}
                    y2={i * 60}
                    stroke="rgba(34,211,238,0.07)"
                  />
                ))}

                {level.boosters.map((b, i) => (
                  <g key={`b-${i}`}>
                    <rect
                      x={renderObjectX(b.x)}
                      y={b.y}
                      width={b.w}
                      height={b.h}
                      rx="8"
                      fill="rgba(244,114,182,0.35)"
                      stroke="#f472b6"
                      filter="url(#neonBlur)"
                    />
                    <path
                      d={`M ${renderObjectX(b.x + 12)} ${b.y + b.h - 3} L ${renderObjectX(
                        b.x + b.w / 2
                      )} ${b.y + 3} L ${renderObjectX(b.x + b.w - 12)} ${
                        b.y + b.h - 3
                      }`}
                      fill="none"
                      stroke="#fff"
                      strokeWidth="3"
                    />
                  </g>
                ))}

                {level.walls.map((w, i) => (
                  <rect
                    key={`w-${i}`}
                    x={renderObjectX(w.x)}
                    y={w.y}
                    width={w.w}
                    height={w.h}
                    rx="8"
                    fill="url(#wallGlow)"
                    opacity="0.9"
                    filter="url(#neonBlur)"
                  />
                ))}

                {level.spikes.map((s, i) => (
                  <g key={`s-${i}`} filter="url(#neonBlur)">
                    <rect
                      x={renderObjectX(s.x)}
                      y={s.y}
                      width={s.w}
                      height={s.h}
                      rx="5"
                      fill="#ef4444"
                      opacity="0.15"
                    />
                    {Array.from({
                      length: Math.max(3, Math.floor(s.h / 18)),
                    }).map((__, j) => {
                      const parts = Math.max(3, Math.floor(s.h / 18));
                      const segH = s.h / parts;
                      const sy = s.y + j * segH;

                      return (
                        <polygon
                          key={j}
                          points={`${renderObjectX(s.x)},${sy} ${renderObjectX(
                            s.x + s.w
                          )},${sy + segH / 2} ${renderObjectX(s.x)},${
                            sy + segH
                          }`}
                          fill="#fb7185"
                          stroke="#fecdd3"
                        />
                      );
                    })}
                  </g>
                ))}

                {level.rotators.map((r, i) => {
                  const ang = game.time * r.speed;
                  const tipX = renderObjectX(r.x + Math.cos(ang) * r.arm);
                  const tipY = r.y + Math.sin(ang) * r.arm;
                  const baseX = renderObjectX(r.x);
                  const baseY = r.y;

                  return (
                    <g key={`rot-${i}`} filter="url(#neonBlur)">
                      <line
                        x1={baseX}
                        y1={baseY}
                        x2={tipX}
                        y2={tipY}
                        stroke="#f472b6"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                      <circle cx={baseX} cy={baseY} r="10" fill="#fde047" />
                      <circle cx={tipX} cy={tipY} r={r.size} fill="#f43f5e" />
                    </g>
                  );
                })}

                {level.stars.map((s, i) => {
                  if (game.starsCollected.has(i)) return null;
                  const x = renderObjectX(s.x);
                  const y = s.y;

                  return (
                    <g key={`star-${i}`} filter="url(#neonBlur)">
                      <polygon
                        points={`${x},${y - STAR_R} ${x + STAR_R * 0.35},${
                          y - STAR_R * 0.3
                        } ${x + STAR_R},${y - STAR_R * 0.2} ${
                          x + STAR_R * 0.5
                        },${y + STAR_R * 0.2} ${x + STAR_R * 0.6},${
                          y + STAR_R
                        } ${x},${y + STAR_R * 0.45} ${x - STAR_R * 0.6},${
                          y + STAR_R
                        } ${x - STAR_R * 0.5},${y + STAR_R * 0.2} ${
                          x - STAR_R
                        },${y - STAR_R * 0.2} ${x - STAR_R * 0.35},${
                          y - STAR_R * 0.3
                        }`}
                        fill="#fde047"
                        stroke="#fff8c5"
                      />
                    </g>
                  );
                })}

                {level.coins.map((c, i) => {
                  if (game.coinsCollected.has(i)) return null;
                  return (
                    <g key={`coin-${i}`} filter="url(#neonBlur)">
                      <circle
                        cx={renderObjectX(c.x)}
                        cy={c.y}
                        r={COIN_R}
                        fill="#a855f7"
                      />
                      <circle
                        cx={renderObjectX(c.x)}
                        cy={c.y}
                        r={COIN_R - 2}
                        fill="#e879f9"
                        opacity="0.8"
                      />
                    </g>
                  );
                })}

                <g filter="url(#neonBlur)">
                  <rect
                    x={renderObjectX(level.finish.x)}
                    y={level.finish.y}
                    width={level.finish.w}
                    height={level.finish.h}
                    rx="8"
                    fill="url(#finishGlow)"
                  />
                  <text
                    x={renderObjectX(level.finish.x - 10)}
                    y={level.finish.y - 12}
                    fill="#bbf7d0"
                    fontSize="16"
                    fontWeight="bold"
                  >
                    FINISH
                  </text>
                </g>

                {player.trail.map((p, i) => (
                  <circle
                    key={`trail-${i}`}
                    cx={renderObjectX(p.x)}
                    cy={p.y}
                    r={8 * p.life}
                    fill={`rgba(34,211,238,${p.life * 0.35})`}
                  />
                ))}

                <g
                  transform={`translate(${renderObjectX(
                    player.x + player.w / 2
                  )}, ${player.y + player.h / 2}) rotate(${player.angle * 30})`}
                >
                  <circle r="13" fill="#22d3ee" filter="url(#neonBlur)" />
                  <circle r="7" fill="#ecfeff" />
                  <path
                    d="M -3 -1 Q 0 3 3 -1"
                    fill="none"
                    stroke="#082f49"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </g>
              </svg>

              {screen === "dead" && (
                <div style={fullOverlay}>
                  <div style={deadBox}>
                    <div style={deadSmall}>Crash</div>
                    <h3 style={deadTitle}>You got neon-zapped</h3>
                    <p style={deadText}>
                      Try again! NOOB!
                    </p>
                    <div style={deadBtnRow}>
                      <button onClick={restartLevel} style={deadMainBtn}>
                        Restart
                      </button>
                      <button
                        onClick={() => setScreen("menu")}
                        style={deadAltBtn}
                      >
                        Menu
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {screen === "won" && (
                <div style={fullOverlay}>
                  <div style={winBox}>
                    <div style={deadSmall}>Level Clear</div>
                    <h3 style={deadTitle}>Run complete!</h3>
                    <p style={deadText}>
                      Stars collected: {game.starsCollected.size}/3 • Coins:{" "}
                      {game.coinsCollected.size}
                    </p>
                    <div style={deadBtnRow}>
                      {levelIndex + 1 < LEVELS.length ? (
                        <button onClick={nextLevel} style={winMainBtn}>
                          Next Level
                        </button>
                      ) : (
                        <button
                          onClick={() => setScreen("all-clear")}
                          style={winMainBtn}
                        >
                          Finish Game
                        </button>
                      )}
                      <button
                        onClick={() => setScreen("menu")}
                        style={deadAltBtn}
                      >
                        Menu
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {screen === "all-clear" && (
            <div style={overlayCenter}>
              <div style={dialogBox}>
                <div style={dialogSmall}>Completed</div>
                <h2 style={dialogTitle}>You beat all levels</h2>
                <p style={dialogText}>
                  This is the easier flying version with fair passages.
                </p>
                <div style={deadBtnRow}>
                  <button onClick={() => setScreen("menu")} style={startBtn}>
                    Back to Menu
                  </button>
                  <button onClick={() => startGame(0)} style={deadAltBtn}>
                    Play Again
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const root = {
  minHeight: "100vh",
  width: "100%",
  background: "#050816",
  color: "white",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "16px",
  boxSizing: "border-box",
};

const outer = {
  width: "100%",
  maxWidth: "1200px",
};

const topBar = {
  marginBottom: "16px",
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "12px",
};

const title = {
  fontSize: "40px",
  fontWeight: 900,
  letterSpacing: "0.18em",
  color: "#67e8f9",
  margin: 0,
  textShadow: "0 0 14px rgba(34,211,238,0.7)",
};

const subTitle = {
  margin: "6px 0 0 0",
  fontSize: "14px",
  color: "rgba(255,255,255,0.75)",
};

const topStats = {
  display: "flex",
  gap: "10px",
  flexWrap: "wrap",
};

const statPill = {
  borderRadius: "18px",
  border: "1px solid rgba(34,211,238,0.28)",
  background: "rgba(255,255,255,0.05)",
  padding: "10px 14px",
  fontSize: "14px",
};

const gameShell = {
  position: "relative",
  overflow: "hidden",
  borderRadius: "28px",
  border: "1px solid rgba(34,211,238,0.24)",
  background:
    "radial-gradient(circle at top, rgba(34,211,238,0.10), transparent 35%), radial-gradient(circle at bottom, rgba(217,70,239,0.10), transparent 35%), #0a0f22",
  boxShadow: "0 0 60px rgba(0,255,255,0.08)",
  minHeight: "540px",
};

const overlayCenter = {
  minHeight: "540px",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  textAlign: "center",
  padding: "24px",
  boxSizing: "border-box",
};

const miniTag = {
  marginBottom: "16px",
  display: "inline-block",
  borderRadius: "999px",
  border: "1px solid rgba(34,211,238,0.3)",
  background: "rgba(34,211,238,0.10)",
  padding: "6px 16px",
  fontSize: "11px",
  textTransform: "uppercase",
  letterSpacing: "0.3em",
  color: "#bae6fd",
};

const menuTitle = {
  fontSize: "48px",
  fontWeight: 900,
  margin: 0,
};

const menuText = {
  marginTop: "12px",
  maxWidth: "700px",
  color: "rgba(255,255,255,0.75)",
  fontSize: "16px",
  lineHeight: 1.5,
};

const levelGrid = {
  marginTop: "28px",
  width: "100%",
  maxWidth: "900px",
  display: "grid",
  gap: "16px",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
};

const levelCard = {
  borderRadius: "24px",
  padding: "20px",
  textAlign: "left",
  transition: "0.2s",
};

const levelCardActive = {
  border: "1px solid rgba(34,211,238,0.30)",
  background: "rgba(34,211,238,0.10)",
  cursor: "pointer",
  color: "white",
};

const levelCardLocked = {
  border: "1px solid rgba(255,255,255,0.08)",
  background: "rgba(255,255,255,0.04)",
  cursor: "not-allowed",
  color: "rgba(255,255,255,0.35)",
};

const levelSmall = {
  fontSize: "11px",
  textTransform: "uppercase",
  letterSpacing: "0.24em",
  color: "#bae6fd",
};

const levelBig = {
  marginTop: "10px",
  fontSize: "28px",
  fontWeight: 800,
};

const levelHint = {
  marginTop: "10px",
  fontSize: "14px",
  lineHeight: 1.4,
  color: "rgba(255,255,255,0.72)",
};

const dialogBox = {
  maxWidth: "700px",
  borderRadius: "30px",
  border: "1px solid rgba(34,211,238,0.35)",
  background: "rgba(9,17,38,0.95)",
  padding: "32px",
  boxShadow: "0 0 40px rgba(34,211,238,0.15)",
};

const dialogSmall = {
  fontSize: "12px",
  textTransform: "uppercase",
  letterSpacing: "0.35em",
  color: "#f0abfc",
};

const dialogTitle = {
  fontSize: "42px",
  fontWeight: 900,
  color: "#67e8f9",
  margin: "10px 0 0 0",
};

const dialogText = {
  marginTop: "16px",
  fontSize: "18px",
  color: "rgba(255,255,255,0.82)",
  lineHeight: 1.5,
};

const dialogInfo = {
  marginTop: "20px",
  fontSize: "14px",
  color: "rgba(255,255,255,0.66)",
  lineHeight: 1.7,
};

const startBtn = {
  marginTop: "24px",
  borderRadius: "999px",
  background: "#22d3ee",
  color: "#082f49",
  border: "none",
  padding: "14px 28px",
  fontSize: "16px",
  fontWeight: 800,
  cursor: "pointer",
};

const playArea = {
  position: "relative",
  height: "540px",
  width: "100%",
  overflow: "hidden",
};

const hud = {
  position: "absolute",
  top: 0,
  left: 0,
  zIndex: 20,
  width: "100%",
  display: "flex",
  justifyContent: "space-between",
  padding: "14px",
  boxSizing: "border-box",
  flexWrap: "wrap",
  gap: "10px",
};

const hudRight = {
  display: "flex",
  gap: "10px",
  flexWrap: "wrap",
};

const hudPill = {
  borderRadius: "999px",
  border: "1px solid rgba(34,211,238,0.28)",
  background: "rgba(7,17,34,0.80)",
  padding: "10px 14px",
  fontSize: "14px",
  backdropFilter: "blur(6px)",
};

const svgStyle = {
  width: "100%",
  height: "100%",
  display: "block",
};

const fullOverlay = {
  position: "absolute",
  inset: 0,
  zIndex: 30,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "rgba(2,6,23,0.7)",
  backdropFilter: "blur(4px)",
};

const deadBox = {
  borderRadius: "28px",
  border: "1px solid rgba(251,113,133,0.30)",
  background: "rgba(16,9,20,0.92)",
  padding: "32px",
  textAlign: "center",
  boxShadow: "0 0 40px rgba(244,63,94,0.14)",
};

const winBox = {
  borderRadius: "28px",
  border: "1px solid rgba(74,222,128,0.30)",
  background: "rgba(7,24,15,0.92)",
  padding: "32px",
  textAlign: "center",
  boxShadow: "0 0 40px rgba(74,222,128,0.14)",
};

const deadSmall = {
  fontSize: "12px",
  textTransform: "uppercase",
  letterSpacing: "0.35em",
  color: "#fda4af",
};

const deadTitle = {
  marginTop: "10px",
  fontSize: "40px",
  fontWeight: 900,
  color: "white",
};

const deadText = {
  marginTop: "12px",
  fontSize: "16px",
  color: "rgba(255,255,255,0.72)",
};

const deadBtnRow = {
  marginTop: "24px",
  display: "flex",
  justifyContent: "center",
  gap: "12px",
  flexWrap: "wrap",
};

const deadMainBtn = {
  borderRadius: "999px",
  background: "#fb7185",
  color: "#1f2937",
  border: "none",
  padding: "12px 22px",
  fontWeight: 800,
  fontSize: "15px",
  cursor: "pointer",
};

const winMainBtn = {
  borderRadius: "999px",
  background: "#4ade80",
  color: "#052e16",
  border: "none",
  padding: "12px 22px",
  fontWeight: 800,
  fontSize: "15px",
  cursor: "pointer",
};

const deadAltBtn = {
  borderRadius: "999px",
  border: "1px solid rgba(255,255,255,0.15)",
  background: "transparent",
  color: "white",
  padding: "12px 22px",
  fontWeight: 800,
  fontSize: "15px",
  cursor: "pointer",
};
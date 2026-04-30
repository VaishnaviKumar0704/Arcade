import React, { useEffect, useMemo, useState } from "react";

const ROWS = 6;
const COLS = 8;
const CELL = 78;
const PAD = 18;

const DIRS = {
  up: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};

function reflectSlash(dir) {
  if (dir === "up") return "right";
  if (dir === "right") return "up";
  if (dir === "down") return "left";
  return "down";
}

function reflectBackslash(dir) {
  if (dir === "up") return "left";
  if (dir === "left") return "up";
  if (dir === "down") return "right";
  return "down";
}

function inBounds(x, y) {
  return x >= 0 && x < COLS && y >= 0 && y < ROWS;
}

const BASE_LEVELS = [
  {
  id: 1,
  name: "Real Puzzle",

  source: { x: 0, y: 5, dir: "right", on: true },

  robots: [
    { x: 3, y: 3 },
    { x: 6, y: 1 },
    { x: 7, y: 4 },
  ],

  mirrors: [
    // MAIN SOLUTION PATH
    { x: 2, y: 5, kind: "/" },     // → ↑
    { x: 2, y: 3, kind: "\\" },    // ↑ →  (hits robot 1)
    { x: 5, y: 3, kind: "/" },     // → ↑
    { x: 5, y: 1, kind: "\\" },    // ↑ →  (hits robot 2)
    { x: 7, y: 1, kind: "/" },     // → ↓
    { x: 7, y: 4, kind: "\\" },    // ↓ →  (hits robot 3)

    // DISTRACTION MIRRORS (fake paths)
    { x: 1, y: 4, kind: "/" },
    { x: 3, y: 5, kind: "\\" },
    { x: 4, y: 2, kind: "/" },
    { x: 6, y: 4, kind: "\\" },
    { x: 4, y: 4, kind: "/" },
  ],

    blocks: [],
  },

  {
    id: 2,
    name: "Mirror Maze II",
    source: { x: 0, y: 0, dir: "right", on: true },
    robots: [
      { x: 1, y: 4 },
      { x: 5, y: 2 },
      { x: 7, y: 5 },
    ],
    mirrors: [
      { x: 3, y: 0, kind: "/" },
      { x: 3, y: 4, kind: "\\" },
      { x: 0, y: 4, kind: "/" },
      { x: 0, y: 2, kind: "\\" },
      { x: 7, y: 2, kind: "/" },

      { x: 2, y: 1, kind: "/" },
      { x: 5, y: 0, kind: "\\" },
      { x: 6, y: 3, kind: "/" },
      { x: 4, y: 5, kind: "\\" },
      { x: 2, y: 3, kind: "\\" },
    ],
    blocks: [],
  },

  {
    id: 3,
    name: "Mirror Maze III",
    source: { x: 7, y: 0, dir: "left", on: true },
    robots: [
      { x: 5, y: 2 },
      { x: 7, y: 2 },
    ],
    mirrors: [
      { x: 5, y: 0, kind: "\\" },
      { x: 5, y: 4, kind: "/" },
      { x: 7, y: 4, kind: "\\" },

      { x: 6, y: 1, kind: "/" },
      { x: 4, y: 1, kind: "\\" },
      { x: 3, y: 3, kind: "/" },
      { x: 1, y: 3, kind: "\\" },
      { x: 1, y: 5, kind: "/" },
      { x: 4, y: 5, kind: "\\" },
    ],
    blocks: [],
  },

  {
    id: 4,
    name: "Mirror Maze IV",
    source: { x: 0, y: 3, dir: "right", on: true },
    robots: [
      { x: 4, y: 1 },
      { x: 3, y: 4 },
      { x: 1, y: 2 },
    ],
    mirrors: [
      { x: 2, y: 3, kind: "\\" },
      { x: 2, y: 1, kind: "/" },
      { x: 6, y: 1, kind: "/" },
      { x: 6, y: 4, kind: "\\" },
      { x: 1, y: 4, kind: "/" },

      { x: 4, y: 0, kind: "\\" },
      { x: 5, y: 2, kind: "/" },
      { x: 7, y: 2, kind: "\\" },
      { x: 5, y: 5, kind: "/" },
      { x: 0, y: 1, kind: "\\" },
    ],
    blocks: [{ x: 5, y: 3 }],
  },

  {
    id: 5,
    name: "Mirror Maze V",
    source: { x: 7, y: 5, dir: "left", on: true },
    robots: [
      { x: 5, y: 5 },
      { x: 5, y: 2 },
      { x: 2, y: 2 },
      { x: 2, y: 4 },
    ],
    mirrors: [
      { x: 3, y: 5, kind: "/" },
      { x: 3, y: 2, kind: "\\" },
      { x: 0, y: 2, kind: "/" },
      { x: 0, y: 4, kind: "\\" },

      { x: 6, y: 4, kind: "/" },
      { x: 6, y: 1, kind: "\\" },
      { x: 4, y: 1, kind: "/" },
      { x: 1, y: 1, kind: "\\" },
      { x: 1, y: 3, kind: "/" },
      { x: 4, y: 4, kind: "\\" },
      { x: 7, y: 3, kind: "/" },
    ],
    blocks: [{ x: 4, y: 3 }],
  },
];

function cloneLevel(base) {
  return {
    ...base,
    source: { ...base.source },
    robots: base.robots.map((r) => ({ ...r })),
    mirrors: base.mirrors.map((m) => ({ ...m })),
    blocks: base.blocks.map((b) => ({ ...b })),
  };
}

function getMirrorAt(level, x, y) {
  return level.mirrors.find((m) => m.x === x && m.y === y) || null;
}

function getRobotAt(level, x, y) {
  return level.robots.find((r) => r.x === x && r.y === y) || null;
}

function hasBlock(level, x, y) {
  return level.blocks.some((b) => b.x === x && b.y === y);
}

function computeLaser(level) {
  if (!level.source.on) {
    return { segments: [], awake: [] };
  }

  const segments = [];
  const awakeSet = new Set();
  const visited = new Set();

  let x = level.source.x;
  let y = level.source.y;
  let dir = level.source.dir;

  for (let i = 0; i < 300; i++) {
    const stateKey = `${x},${y},${dir}`;
    if (visited.has(stateKey)) break;
    visited.add(stateKey);

    const step = DIRS[dir];
    const nx = x + step.x;
    const ny = y + step.y;

    segments.push({
      x1: x,
      y1: y,
      x2: nx,
      y2: ny,
    });

    if (!inBounds(nx, ny)) break;
    if (hasBlock(level, nx, ny)) break;

    const robot = getRobotAt(level, nx, ny);
    if (robot) {
      awakeSet.add(`${nx},${ny}`);
      x = nx;
      y = ny;
      continue;
    }

    const mirror = getMirrorAt(level, nx, ny);
    if (mirror) {
      dir = mirror.kind === "/" ? reflectSlash(dir) : reflectBackslash(dir);
      x = nx;
      y = ny;
      continue;
    }

    x = nx;
    y = ny;
  }

  return {
    segments,
    awake: [...awakeSet],
  };
}

export default function LaserBots() {
  const [levels, setLevels] = useState(BASE_LEVELS.map(cloneLevel));
  const [screen, setScreen] = useState("menu");
  const [levelIndex, setLevelIndex] = useState(0);
  const [moves, setMoves] = useState(0);
  const [laserPhase, setLaserPhase] = useState(0);

  const currentLevel = levels[levelIndex];
  const laser = useMemo(() => computeLaser(currentLevel), [currentLevel]);

  const awakeCount = laser.awake.length;
  const totalRobots = currentLevel.robots.length;
  const complete = totalRobots > 0 && awakeCount === totalRobots;

  useEffect(() => {
    const id = setInterval(() => {
      setLaserPhase((p) => (p + 6) % 1000);
    }, 40);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (screen === "playing" && complete) {
      setScreen("won");
    }
  }, [screen, complete]);

  const boardWidth = COLS * CELL + PAD * 2;
  const boardHeight = ROWS * CELL + PAD * 2;

  const startLevel = (idx) => {
    setLevelIndex(idx);
    setMoves(0);
    setScreen("playing");
  };

  const resetLevel = () => {
    setLevels((prev) =>
      prev.map((lvl, idx) => (idx === levelIndex ? cloneLevel(BASE_LEVELS[idx]) : lvl))
    );
    setMoves(0);
    setScreen("playing");
  };

  const rotateMirror = (x, y) => {
    if (screen !== "playing") return;

    setLevels((prev) =>
      prev.map((lvl, idx) => {
        if (idx !== levelIndex) return lvl;
        const next = cloneLevel(lvl);
        const mirror = next.mirrors.find((m) => m.x === x && m.y === y);
        if (!mirror) return lvl;
        mirror.kind = mirror.kind === "/" ? "\\" : "/";
        return next;
      })
    );

    setMoves((m) => m + 1);
  };

  const toggleSource = () => {
    if (screen !== "playing") return;

    setLevels((prev) =>
      prev.map((lvl, idx) => {
        if (idx !== levelIndex) return lvl;
        const next = cloneLevel(lvl);
        next.source.on = !next.source.on;
        return next;
      })
    );

    setMoves((m) => m + 1);
  };

  const nextLevel = () => {
    if (levelIndex < levels.length - 1) {
      startLevel(levelIndex + 1);
    } else {
      setScreen("done");
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.shell}>
        <div style={styles.header}>
          <div>
            <h1 style={styles.title}>LASERBOTS</h1>
            <p style={styles.subtitle}>
              Rotate mirrors and guide the live laser to wake every robot.
            </p>
          </div>

          {screen !== "menu" && (
            <div style={styles.stats}>
              <div style={styles.pill}>Level {currentLevel.id}</div>
              <div style={styles.pill}>Moves {moves}</div>
              <div style={styles.pill}>
                Awake {awakeCount}/{totalRobots}
              </div>
            </div>
          )}
        </div>

        {screen === "menu" && (
          <div style={styles.menuCard}>
            <h2 style={styles.menuTitle}>Choose a level</h2>
            <p style={styles.menuText}>
              Click a mirror to rotate it. Click the source to switch the laser on or off.
            </p>

            <div style={styles.levelGrid}>
              {levels.map((lvl, i) => (
                <button
                  key={lvl.id}
                  style={styles.levelBtn}
                  onClick={() => startLevel(i)}
                >
                  Level {lvl.id}: {lvl.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {(screen === "playing" || screen === "won" || screen === "done") && (
          <div style={styles.gameWrap}>
            <div style={{ ...styles.board, width: boardWidth, height: boardHeight }}>
              <svg width={boardWidth} height={boardHeight}>
                <defs>
                  <filter id="glow">
                    <feGaussianBlur stdDeviation="5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>

                  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#071226" />
                    <stop offset="100%" stopColor="#0b1738" />
                  </linearGradient>
                </defs>

                <rect
                  x="0"
                  y="0"
                  width={boardWidth}
                  height={boardHeight}
                  rx="28"
                  fill="url(#bg)"
                />

                {Array.from({ length: COLS + 1 }).map((_, i) => (
                  <line
                    key={`v-${i}`}
                    x1={PAD + i * CELL}
                    y1={PAD}
                    x2={PAD + i * CELL}
                    y2={PAD + ROWS * CELL}
                    stroke="rgba(110,252,255,0.12)"
                  />
                ))}

                {Array.from({ length: ROWS + 1 }).map((_, i) => (
                  <line
                    key={`h-${i}`}
                    x1={PAD}
                    y1={PAD + i * CELL}
                    x2={PAD + COLS * CELL}
                    y2={PAD + i * CELL}
                    stroke="rgba(110,252,255,0.12)"
                  />
                ))}

                {Array.from({ length: ROWS }).map((_, y) =>
                  Array.from({ length: COLS }).map((__, x) => {
                    const px = PAD + x * CELL;
                    const py = PAD + y * CELL;
                    const mirror = getMirrorAt(currentLevel, x, y);
                    const robot = getRobotAt(currentLevel, x, y);
                    const block = hasBlock(currentLevel, x, y);
                    const sourceHere =
                      currentLevel.source.x === x && currentLevel.source.y === y;
                    const robotAwake = laser.awake.includes(`${x},${y}`);

                    return (
                      <g key={`${x}-${y}`}>
                        <rect
                          x={px + 4}
                          y={py + 4}
                          width={CELL - 8}
                          height={CELL - 8}
                          rx="16"
                          fill="rgba(255,255,255,0.03)"
                        />

                        {block && (
                          <rect
                            x={px + 16}
                            y={py + 16}
                            width={CELL - 32}
                            height={CELL - 32}
                            rx="10"
                            fill="#0b1020"
                            stroke="#ffffff"
                            strokeWidth="3"
                          />
                        )}

                        {sourceHere && (
                          <g onClick={toggleSource} style={{ cursor: "pointer" }}>
                            <circle
                              cx={px + CELL / 2}
                              cy={py + CELL / 2}
                              r="22"
                              fill={currentLevel.source.on ? "#6efcff" : "#335b66"}
                              filter={currentLevel.source.on ? "url(#glow)" : ""}
                            />
                            <circle
                              cx={px + CELL / 2}
                              cy={py + CELL / 2}
                              r="10"
                              fill="#eaffff"
                            />
                          </g>
                        )}

                        {mirror && (
                          <g
                            onClick={() => rotateMirror(x, y)}
                            style={{ cursor: "pointer" }}
                          >
                            <rect
                              x={px + 14}
                              y={py + 14}
                              width={CELL - 28}
                              height={CELL - 28}
                              rx="12"
                              fill="rgba(255,217,106,0.12)"
                              stroke="#ffd96a"
                            />
                            <line
                              x1={mirror.kind === "/" ? px + CELL - 18 : px + 18}
                              y1={py + 18}
                              x2={mirror.kind === "/" ? px + 18 : px + CELL - 18}
                              y2={py + CELL - 18}
                              stroke="#ffd96a"
                              strokeWidth="8"
                              strokeLinecap="round"
                              filter="url(#glow)"
                            />
                          </g>
                        )}

                        {robot && (
                          <g>
                            <rect
                              x={px + 18}
                              y={py + 18}
                              width={CELL - 36}
                              height={CELL - 30}
                              rx="12"
                              fill={robotAwake ? "#7eff98" : "#4c5b55"}
                              filter={robotAwake ? "url(#glow)" : ""}
                            />
                            <circle cx={px + 30} cy={py + 34} r="4" fill="#082f17" />
                            <circle cx={px + 48} cy={py + 34} r="4" fill="#082f17" />
                            <rect
                              x={px + 26}
                              y={py + 48}
                              width="26"
                              height="7"
                              rx="3"
                              fill="#082f17"
                            />
                          </g>
                        )}
                      </g>
                    );
                  })
                )}

                {laser.segments.map((seg, idx) => {
                  const x1 = PAD + seg.x1 * CELL + CELL / 2;
                  const y1 = PAD + seg.y1 * CELL + CELL / 2;
                  const x2 = PAD + seg.x2 * CELL + CELL / 2;
                  const y2 = PAD + seg.y2 * CELL + CELL / 2;

                  return (
                    <g key={idx}>
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="#32dfff"
                        strokeWidth="10"
                        strokeLinecap="round"
                        filter="url(#glow)"
                        opacity="0.9"
                      />
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="#eaffff"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray="16 12"
                        strokeDashoffset={-laserPhase}
                        opacity="0.95"
                      />
                    </g>
                  );
                })}
              </svg>
            </div>

            <div style={styles.controls}>
              <button style={styles.actionBtn} onClick={resetLevel}>
                Reset
              </button>
              <button style={styles.actionBtnAlt} onClick={() => setScreen("menu")}>
                Menu
              </button>
            </div>
          </div>
        )}

        {screen === "won" && (
          <div style={styles.overlay}>
            <div style={styles.overlayCard}>
              <div style={styles.overlaySmall}>All robots awake</div>
              <h3 style={styles.overlayTitle}>Level Clear</h3>
              <p style={styles.overlayText}>
                Nice. The live laser is working now.
              </p>
              <div style={styles.overlayRow}>
                <button style={styles.actionBtn} onClick={nextLevel}>
                  {levelIndex < levels.length - 1 ? "Next Level" : "Finish"}
                </button>
                <button
                  style={styles.actionBtnAlt}
                  onClick={() => setScreen("menu")}
                >
                  Menu
                </button>
              </div>
            </div>
          </div>
        )}

        {screen === "done" && (
          <div style={styles.menuCard}>
            <h2 style={styles.menuTitle}>You cleared all levels</h2>
            <p style={styles.menuText}>Your reflection puzzle game is ready.</p>
            <button style={styles.actionBtn} onClick={() => setScreen("menu")}>
              Back to Menu
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    width: "100%",
    background: "linear-gradient(135deg, #060816, #0d1532)",
    color: "white",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "18px",
    boxSizing: "border-box",
  },
  shell: {
    width: "100%",
    maxWidth: "1100px",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    marginBottom: "14px",
  },
  title: {
    margin: 0,
    fontSize: "48px",
    fontWeight: 900,
    letterSpacing: "0.18em",
    color: "#6efcff",
    textShadow: "0 0 16px rgba(110,252,255,0.65)",
  },
  subtitle: {
    margin: "8px 0 0 0",
    color: "rgba(255,255,255,0.78)",
    fontSize: "16px",
  },
  stats: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
  },
  pill: {
    padding: "10px 14px",
    borderRadius: "999px",
    border: "1px solid rgba(110,252,255,0.25)",
    background: "rgba(255,255,255,0.05)",
  },
  menuCard: {
    borderRadius: "28px",
    border: "1px solid rgba(110,252,255,0.22)",
    background: "rgba(255,255,255,0.04)",
    padding: "28px",
    textAlign: "center",
  },
  menuTitle: {
    fontSize: "36px",
    margin: 0,
  },
  menuText: {
    fontSize: "17px",
    lineHeight: 1.55,
    color: "rgba(255,255,255,0.8)",
    maxWidth: "760px",
    margin: "14px auto 0",
  },
  levelGrid: {
    marginTop: "24px",
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "14px",
  },
  levelBtn: {
    padding: "16px",
    borderRadius: "18px",
    border: "1px solid rgba(110,252,255,0.25)",
    background: "rgba(110,252,255,0.08)",
    color: "white",
    fontWeight: 700,
    fontSize: "16px",
    cursor: "pointer",
  },
  gameWrap: {
    position: "relative",
  },
  board: {
    margin: "0 auto",
    borderRadius: "28px",
    overflow: "hidden",
    border: "1px solid rgba(110,252,255,0.22)",
    boxShadow: "0 0 40px rgba(110,252,255,0.12)",
  },
  controls: {
    marginTop: "16px",
    display: "flex",
    justifyContent: "center",
    gap: "12px",
  },
  actionBtn: {
    padding: "12px 22px",
    borderRadius: "16px",
    border: "none",
    background: "#6efcff",
    color: "#08203b",
    fontWeight: 800,
    fontSize: "15px",
    cursor: "pointer",
  },
  actionBtnAlt: {
    padding: "12px 22px",
    borderRadius: "16px",
    border: "1px solid rgba(255,255,255,0.15)",
    background: "transparent",
    color: "white",
    fontWeight: 800,
    fontSize: "15px",
    cursor: "pointer",
  },
  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(2,6,23,0.68)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "16px",
    zIndex: 50,
  },
  overlayCard: {
    borderRadius: "28px",
    padding: "30px",
    textAlign: "center",
    background: "rgba(9,17,38,0.96)",
    border: "1px solid rgba(110,252,255,0.22)",
    minWidth: "320px",
  },
  overlaySmall: {
    textTransform: "uppercase",
    letterSpacing: "0.25em",
    color: "#ffb2df",
    fontSize: "12px",
  },
  overlayTitle: {
    fontSize: "40px",
    margin: "10px 0 0 0",
  },
  overlayText: {
    marginTop: "12px",
    color: "rgba(255,255,255,0.8)",
    fontSize: "16px",
  },
  overlayRow: {
    marginTop: "20px",
    display: "flex",
    justifyContent: "center",
    gap: "12px",
    flexWrap: "wrap",
  },
};
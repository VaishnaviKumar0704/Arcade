import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const WIDTH = 1200;
const HEIGHT = 680;

const GRAVITY = 0.35;          // lower gravity = bullet travels farther
const MOVE_SPEED = 2.6;

const MAX_CHARGE = 100;
const CHARGE_RATE = 1.0;       // faster charging
const MIN_POWER = 7;           // stronger minimum shot
const MAX_POWER = 18;          // stronger max shot
const ANGLE_SPEED = 0.05;      // faster nozzle movement

const TANK_W = 40;
const TANK_H = 18;
const TANK_RENDER_H = TANK_H + 30;
const WHEEL_R = 6;

const BULLET_R = 5;
const BARREL_LEN = 38;
const BLAST_RADIUS = 30;

const PLAYER_COLORS = ["#60a5fa", "#f472b6"];
const MIN_ANGLE = -Math.PI;
const MAX_ANGLE = 0;
const STARTING_LIVES = 3;

const BARREL_PIVOT_X = 20;
const BARREL_PIVOT_Y = TANK_RENDER_H - 17;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

function groundHeightAt(x, terrain) {
  const idx = clamp(Math.floor(x), 0, terrain.length - 1);
  return terrain[idx];
}

function createTerrain(difficulty = "medium") {
  const terrain = Array(WIDTH).fill(0);

  let base = 470;
  let a1 = 16, a2 = 9, a3 = 4;
  let f1 = 0.009, f2 = 0.021, f3 = 0.041;

  if (difficulty === "easy") {
    base = 485;
    a1 = 8; a2 = 4; a3 = 2;
    f1 = 0.006; f2 = 0.013; f3 = 0.025;
  } else if (difficulty === "hard") {
    base = 455;
    a1 = 24; a2 = 15; a3 = 7;
    f1 = 0.012; f2 = 0.028; f3 = 0.055;
  }

  for (let x = 0; x < WIDTH; x++) {
    const noise =
      Math.sin(x * f1) * a1 +
      Math.sin(x * f2) * a2 +
      Math.sin(x * f3) * a3;
    terrain[x] = base + noise;
  }

  return terrain;
}

function carveCrater(terrain, cx, radius, depth = 26) {
  const next = [...terrain];
  const start = clamp(Math.floor(cx - radius), 0, WIDTH - 1);
  const end = clamp(Math.floor(cx + radius), 0, WIDTH - 1);

  for (let x = start; x <= end; x++) {
    const dx = x - cx;
    const ratio = Math.abs(dx) / radius;
    if (ratio <= 1) {
      const curve = Math.cos((ratio * Math.PI) / 2);
      next[x] += curve * depth;
    }
  }

  return next;
}

function getTankY(x, terrain) {
  return groundHeightAt(x + TANK_W / 2, terrain) - TANK_H - 5;
}

function createPlayers(terrain) {
  return [
    {
      id: 0,
      x: 120,
      y: getTankY(120, terrain),
      angle: -Math.PI / 4,
      angleDir: 1,
      hp: 100,
      lives: STARTING_LIVES,
      score: 0,
      smoking: false,
      destroyed: false,
    },
    {
      id: 1,
      x: WIDTH - 120 - TANK_W,
      y: getTankY(WIDTH - 120 - TANK_W, terrain),
      angle: -3 * Math.PI / 4,
      angleDir: -1,
      hp: 100,
      lives: STARTING_LIVES,
      score: 0,
      smoking: false,
      destroyed: false,
    },
  ];
}

function barrelTip(player) {
  const baseX = player.x + BARREL_PIVOT_X;
  const baseY = player.y + BARREL_PIVOT_Y;

  return {
    x: baseX + Math.cos(player.angle) * (BARREL_LEN + 8),
    y: baseY + Math.sin(player.angle) * (BARREL_LEN + 8),
  };
}

function angleDeg(rad) {
  return Math.round((rad * 180) / Math.PI);
}

function normalizeAngleForDisplay(angle) {
  let deg = angleDeg(angle);
  while (deg < 0) deg += 360;
  while (deg >= 360) deg -= 360;
  return deg;
}

function describeTurn(turn) {
  return turn === 0 ? "Blue tank" : "Pink tank";
}

export default function CannonDuelGame() {
  const [difficulty, setDifficulty] = useState("medium");
  const [terrain, setTerrain] = useState(() => createTerrain("medium"));
  const [players, setPlayers] = useState(() => {
    const t = createTerrain("medium");
    return createPlayers(t);
  });
  const [turn, setTurn] = useState(0);
  const [charging, setCharging] = useState(false);
  const [charge, setCharge] = useState(0);
  const [projectile, setProjectile] = useState(null);
  const [message, setMessage] = useState(
    "Blue tank starts. Move with left/right. Hold Space to charge and release to fire."
  );
  const [winner, setWinner] = useState(null);
  const [explosion, setExplosion] = useState(null);
  const [finalBlast, setFinalBlast] = useState(null);
  const [showRules, setShowRules] = useState(true);

  const keysRef = useRef({ left: false, right: false, space: false });
  const turnRef = useRef(turn);
  const chargingRef = useRef(charging);
  const chargeRef = useRef(charge);
  const projectileRef = useRef(projectile);
  const terrainRef = useRef(terrain);
  const playersRef = useRef(players);

  useEffect(() => {
    turnRef.current = turn;
  }, [turn]);

  useEffect(() => {
    chargingRef.current = charging;
  }, [charging]);

  useEffect(() => {
    projectileRef.current = projectile;
  }, [projectile]);

  useEffect(() => {
    terrainRef.current = terrain;
  }, [terrain]);

  useEffect(() => {
    playersRef.current = players;
  }, [players]);

  useEffect(() => {
    chargeRef.current = charge;
  }, [charge]);

  useEffect(() => {
    function onKeyDown(e) {
      if (["ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
      if (winner !== null || showRules) return;

      if (e.code === "ArrowLeft") keysRef.current.left = true;
      if (e.code === "ArrowRight") keysRef.current.right = true;

      if (
        e.code === "Space" &&
        !e.repeat &&
        !projectileRef.current &&
        !chargingRef.current
      ) {
        keysRef.current.space = true;
        setCharging(true);
        setCharge(0);
      }
    }

    function onKeyUp(e) {
      if (["ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();

      if (e.code === "ArrowLeft") keysRef.current.left = false;
      if (e.code === "ArrowRight") keysRef.current.right = false;

      if (e.code === "Space") {
        keysRef.current.space = false;
        if (
          chargingRef.current &&
          !projectileRef.current &&
          winner === null &&
          !showRules
        ) {
          fireShot();
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [winner, showRules]);

  useEffect(() => {
    let frame;

    function tick() {
      if (winner === null && !showRules) {
        updateCurrentTank();
        updateAngles();

        if (chargingRef.current) {
          setCharge((c) => Math.min(MAX_CHARGE, c + CHARGE_RATE));
        }

        if (projectileRef.current) {
          updateProjectile();
        }
      }

      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [winner, showRules]);

  function resetMatch(newDifficulty = difficulty) {
    const t = createTerrain(newDifficulty);
    setDifficulty(newDifficulty);
    setTerrain(t);
    setPlayers(createPlayers(t));
    setTurn(0);
    setCharge(0);
    setCharging(false);
    setProjectile(null);
    setWinner(null);
    setExplosion(null);
    setFinalBlast(null);
    setShowRules(true);
    setMessage("Blue tank starts. Move with left/right. Hold Space to charge and release to fire.");
  }

  function updateCurrentTank() {
    if (projectileRef.current || chargingRef.current) return;

    const movingLeft = keysRef.current.left;
    const movingRight = keysRef.current.right;
    if (!movingLeft && !movingRight) return;

    setPlayers((prev) => {
      const next = [...prev];
      const idx = turnRef.current;
      const me = { ...next[idx] };

      let dx = 0;
      if (movingLeft) dx -= MOVE_SPEED;
      if (movingRight) dx += MOVE_SPEED;
      if (dx === 0) return prev;

      const middle = WIDTH / 2;
      const minX = 8;
      const maxX = WIDTH - TANK_W - 8;
      let proposedX = me.x + dx;

      if (idx === 0) {
        proposedX = clamp(proposedX, minX, middle - TANK_W - 6);
      } else {
        proposedX = clamp(proposedX, middle + 6, maxX);
      }

      if (Math.abs(proposedX - me.x) < 0.01) return prev;

      me.x = proposedX;
      me.y = getTankY(me.x, terrainRef.current);
      next[idx] = me;
      return next;
    });
  }

  function updateAngles() {
    if (projectileRef.current || chargingRef.current) return;

    setPlayers((prev) => {
      const next = [...prev];
      const idx = turnRef.current;
      const me = { ...next[idx] };

      me.angle += ANGLE_SPEED * me.angleDir;

      if (me.angle >= MAX_ANGLE) {
        me.angle = MAX_ANGLE;
        me.angleDir = -1;
      }

      if (me.angle <= MIN_ANGLE) {
        me.angle = MIN_ANGLE;
        me.angleDir = 1;
      }

      next[idx] = me;
      return next;
    });
  }

  function fireShot() {
    const shooter = playersRef.current[turnRef.current];
    const tip = barrelTip(shooter);

    const currentCharge = chargeRef.current;
    const power = MIN_POWER + (currentCharge / MAX_CHARGE) * MAX_POWER;

    const vx = Math.cos(shooter.angle) * power;
    const vy = Math.sin(shooter.angle) * power;

    setProjectile({
      x: tip.x,
      y: tip.y,
      vx,
      vy,
      shooter: shooter.id,
    });

    setCharging(false);
    setCharge(0);
    setMessage(
      `${describeTurn(shooter.id)} fired with power ${Math.round(power)}.`
    );
  }

  function switchTurn(nextMessage) {
    setProjectile(null);
    setCharging(false);
    setCharge(0);
    setTurn((t) => 1 - t);
    setMessage(nextMessage || `${describeTurn(1 - turnRef.current)} turn.`);
  }

  function applyExplosion(x, y) {
    setExplosion({ x, y, id: Date.now() + Math.random() });
    setTimeout(() => setExplosion(null), 350);
  }

  function applyFinalBlast(x, y) {
    setFinalBlast({ x, y, id: Date.now() + Math.random() });
    setTimeout(() => setFinalBlast(null), 1200);
  }

  function updateProjectile() {
    const p = projectileRef.current;
    if (!p) return;

    const nx = p.x + p.vx;
    const ny = p.y + p.vy;
    const nvx = p.vx;
    const nvy = p.vy + GRAVITY;

    if (nx < 0 || nx > WIDTH || ny > HEIGHT) {
      switchTurn(`${describeTurn(1 - p.shooter)} turn. Shot went out of bounds.`);
      return;
    }

    const groundY = groundHeightAt(nx, terrainRef.current);
    if (ny + BULLET_R >= groundY) {
      applyExplosion(nx, groundY - 4);

      const nextTerrain = carveCrater(terrainRef.current, nx, BLAST_RADIUS, 32);
      setTerrain(nextTerrain);

      setPlayers((prev) =>
        prev.map((player) => ({
          ...player,
          y: getTankY(player.x, nextTerrain),
        }))
      );

      switchTurn(`${describeTurn(1 - p.shooter)} turn. Shot missed and made a crater.`);
      return;
    }

    const target = playersRef.current.find((player) => {
      if (player.id === p.shooter) return false;
      const cx = player.x + TANK_W / 2;
      const cy = player.y + TANK_H / 2;
      return distance(nx, ny, cx, cy) < 20;
    });

    if (target) {
      applyExplosion(nx, ny);

      setPlayers((prev) => {
        const next = prev.map((pl) => {
          if (pl.id === target.id) {
            const remainingLives = pl.lives - 1;
            const resetX = pl.id === 0 ? 120 : WIDTH - 120 - TANK_W;

            if (remainingLives > 0) {
              return {
                ...pl,
                hp: 100,
                lives: remainingLives,
                x: resetX,
                y: getTankY(resetX, terrainRef.current),
                smoking: true,
                destroyed: false,
              };
            }

            return {
              ...pl,
              hp: 0,
              lives: 0,
              smoking: true,
              destroyed: true,
            };
          }

          if (pl.id === p.shooter) {
            return {
              ...pl,
              score: pl.score + 100,
            };
          }

          return pl;
        });

        const hit = next.find((pl) => pl.id === target.id);

        if (hit.lives <= 0) {
          const blastX = hit.x + TANK_W / 2;
          const blastY = hit.y + TANK_H / 2;
          applyFinalBlast(blastX, blastY);

          setTimeout(() => {
            setWinner(p.shooter);
            setMessage(`${describeTurn(p.shooter)} wins!`);
          }, 900);
        } else {
          setTimeout(() => {
            setTurn(1 - p.shooter);
            setMessage(
              `${describeTurn(1 - p.shooter)} turn. Direct hit! ${describeTurn(target.id)} lost a life.`
            );
          }, 0);
        }

        return next;
      });

      setProjectile(null);
      setCharging(false);
      setCharge(0);
      return;
    }

    setProjectile({
      ...p,
      x: nx,
      y: ny,
      vx: nvx,
      vy: nvy,
    });
  }

  const stars = useMemo(
    () =>
      Array.from({ length: 85 }).map((_, i) => ({
        id: i,
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 75}%`,
        size: 1 + Math.random() * 3,
        delay: Math.random() * 2,
      })),
    []
  );

  function renderTerrainPath() {
    let d = `M 0 ${HEIGHT} L 0 ${terrain[0]}`;
    for (let x = 1; x < terrain.length; x += 4) {
      d += ` L ${x} ${terrain[x]}`;
    }
    d += ` L ${WIDTH} ${terrain[terrain.length - 1]} L ${WIDTH} ${HEIGHT} Z`;
    return d;
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(180deg,#030014 0%,#050217 100%)",
        color: "white",
        padding: "16px",
      }}
    >
      <div style={{ maxWidth: "1500px", margin: "0 auto" }}>
        <div
          style={{
            borderRadius: "28px",
            border: "1px solid rgba(255,255,255,0.1)",
            background: "rgba(0,0,0,0.3)",
            padding: "12px",
            boxShadow: "0 20px 60px rgba(0,0,0,0.45)",
          }}
        >
          <div
            style={{
              marginBottom: "12px",
              display: "flex",
              justifyContent: "space-between",
              gap: "12px",
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <div>
              <h1 style={{ margin: 0, fontSize: "44px" }}>Cannon Duel</h1>
              <p style={{ margin: "6px 0 0 0", color: "rgba(255,255,255,0.7)" }}>
                Turn-based tank duel in space. Move, charge, and fire.
              </p>
            </div>

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
              <select
                value={difficulty}
                onChange={(e) => resetMatch(e.target.value)}
                style={{
                  border: "1px solid rgba(255,255,255,0.15)",
                  background: "rgba(255,255,255,0.1)",
                  color: "white",
                  padding: "12px 14px",
                  borderRadius: "16px",
                  fontWeight: 600,
                }}
              >
                <option value="easy">Easy Terrain</option>
                <option value="medium">Medium Terrain</option>
                <option value="hard">Difficult Terrain</option>
              </select>

              <div style={topBadgeStyle}>
                Turn:{" "}
                <span style={{ color: PLAYER_COLORS[turn], fontWeight: 700 }}>
                  {describeTurn(turn)}
                </span>
              </div>

              <button
                onClick={() => resetMatch(difficulty)}
                style={{
                  border: "1px solid rgba(255,255,255,0.15)",
                  background: "rgba(255,255,255,0.1)",
                  color: "white",
                  padding: "12px 18px",
                  borderRadius: "16px",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                Restart
              </button>
            </div>
          </div>

          <div
            style={{
              marginBottom: "12px",
              borderRadius: "18px",
              border: "1px solid rgba(255,255,255,0.1)",
              background: "rgba(0,0,0,0.25)",
              padding: "14px 16px",
              fontSize: "18px",
              color: "rgba(255,255,255,0.92)",
            }}
          >
            {message}
          </div>

          <div
            style={{
              position: "relative",
              overflow: "hidden",
              borderRadius: "26px",
              border: "1px solid rgba(255,255,255,0.1)",
              background:
                "radial-gradient(circle at top, #1b1464, transparent 45%), linear-gradient(180deg, #05032b 0%, #09061c 55%, #0b0512 100%)",
              aspectRatio: `${WIDTH}/${HEIGHT}`,
              width: "100%",
            }}
          >
            {stars.map((star) => (
              <motion.div
                key={star.id}
                style={{
                  position: "absolute",
                  borderRadius: "999px",
                  background: "white",
                  left: star.left,
                  top: star.top,
                  width: star.size,
                  height: star.size,
                }}
                animate={{ opacity: [0.3, 1, 0.3], scale: [1, 1.4, 1] }}
                transition={{ duration: 2 + Math.random(), repeat: Infinity, delay: star.delay }}
              />
            ))}

            <motion.div
              style={{
                position: "absolute",
                top: "12%",
                left: "-10%",
                width: "140px",
                height: "4px",
                background: "linear-gradient(90deg, white, transparent)",
                borderRadius: "999px",
                boxShadow: "0 0 14px white",
                zIndex: 3,
              }}
              animate={{ left: ["-10%", "110%"], top: ["12%", "26%"] }}
              transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 4 }}
            />

            <motion.div
              style={{
                position: "absolute",
                left: "6%",
                top: "18%",
                width: "170px",
                height: "170px",
                borderRadius: "50%",
                background: "radial-gradient(circle at 30% 30%, #7c6cff, #3b2f9e)",
                opacity: 0.75,
              }}
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 6, repeat: Infinity }}
            />

            <motion.div
              style={{
                position: "absolute",
                right: "10%",
                top: "10%",
                width: "150px",
                height: "150px",
                borderRadius: "50%",
                background: "radial-gradient(circle at 30% 30%, #ff9de2, #a84bc2)",
                opacity: 0.95,
              }}
              animate={{ y: [0, 12, 0] }}
              transition={{ duration: 5, repeat: Infinity }}
            />

            <motion.div
              style={{
                position: "absolute",
                right: "7.5%",
                top: "8.5%",
                width: "220px",
                height: "220px",
                borderRadius: "50%",
                border: "10px solid rgba(209,193,255,0.42)",
                transform: "rotate(-22deg)",
                boxShadow: "0 0 10px rgba(255,255,255,0.1)",
              }}
              animate={{ rotate: [-22, -20, -22] }}
              transition={{ duration: 6, repeat: Infinity }}
            />

            <motion.div
              style={{
                position: "absolute",
                right: "23%",
                top: "30%",
                width: "92px",
                height: "92px",
                borderRadius: "50%",
                background: "radial-gradient(circle at 35% 35%, #7da2ff, #3a49b3)",
                opacity: 0.75,
              }}
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 4.6, repeat: Infinity }}
            />

            <motion.div
              style={{
                position: "absolute",
                left: "30%",
                top: "8%",
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                background: "radial-gradient(circle at 35% 35%, #ffd78f, #ff9a3c)",
                opacity: 0.85,
              }}
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 5.5, repeat: Infinity }}
            />

            <div
              style={{
                position: "absolute",
                left: "50%",
                top: 0,
                bottom: 0,
                width: "2px",
                background: "linear-gradient(180deg, transparent, rgba(255,255,255,0.2), transparent)",
              }}
            />

            <svg
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
              viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="groundFill" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#63c5ff" />
                  <stop offset="55%" stopColor="#2387dd" />
                  <stop offset="100%" stopColor="#103b92" />
                </linearGradient>
              </defs>
              <path d={renderTerrainPath()} fill="url(#groundFill)" />
            </svg>

            {players.map((player) => {
              const baseX = (player.x / WIDTH) * 100;
              const baseY = (player.y / HEIGHT) * 100;

              return (
                <div key={player.id}>
                  {!player.destroyed && (
                    <motion.div
                      style={{
                        position: "absolute",
                        left: `${baseX}%`,
                        top: `${baseY}%`,
                        width: TANK_W,
                        height: TANK_RENDER_H,
                      }}
                    >
                      {player.smoking && (
                        <>
                          <motion.div
                            style={{
                              position: "absolute",
                              bottom: "22px",
                              left: "8px",
                              width: "14px",
                              height: "14px",
                              borderRadius: "999px",
                              background: "rgba(255,255,255,0.4)",
                              filter: "blur(2px)",
                            }}
                            animate={{ y: [-2, -18], x: [0, -4], opacity: [0.7, 0] }}
                            transition={{ duration: 1.2, repeat: Infinity }}
                          />
                          <motion.div
                            style={{
                              position: "absolute",
                              bottom: "26px",
                              left: "15px",
                              width: "18px",
                              height: "18px",
                              borderRadius: "999px",
                              background: "rgba(203,213,225,0.35)",
                              filter: "blur(3px)",
                            }}
                            animate={{ y: [0, -22], x: [0, 5], opacity: [0.65, 0] }}
                            transition={{ duration: 1.4, repeat: Infinity, delay: 0.3 }}
                          />
                        </>
                      )}

                      <div
                        style={{
                          position: "absolute",
                          bottom: 0,
                          left: 4,
                          display: "flex",
                          gap: "10px",
                        }}
                      >
                        <div
                          style={{
                            width: WHEEL_R * 2,
                            height: WHEEL_R * 2,
                            borderRadius: "999px",
                            background: "#0f172a",
                            border: "2px solid rgba(255,255,255,0.3)",
                          }}
                        />
                        <div
                          style={{
                            width: WHEEL_R * 2,
                            height: WHEEL_R * 2,
                            borderRadius: "999px",
                            background: "#0f172a",
                            border: "2px solid rgba(255,255,255,0.3)",
                          }}
                        />
                      </div>

                      <div
                        style={{
                          position: "absolute",
                          bottom: "7px",
                          left: 0,
                          width: `${TANK_W}px`,
                          height: `${TANK_H}px`,
                          borderRadius: "12px",
                          border: "1px solid rgba(255,255,255,0.2)",
                          background: PLAYER_COLORS[player.id],
                        }}
                      />

                      <div
                        style={{
                          position: "absolute",
                          bottom: "13px",
                          left: "20px",
                          transformOrigin: "left center",
                          width: BARREL_LEN,
                          height: "6px",
                          borderRadius: "999px",
                          background: "rgba(255,255,255,0.9)",
                          transform: `rotate(${player.angle}rad)`,
                          boxShadow: "0 0 10px rgba(255,255,255,0.35)",
                        }}
                      />

                      <div
                        style={{
                          position: "absolute",
                          bottom: "11px",
                          left: "16px",
                          width: "11px",
                          height: "11px",
                          borderRadius: "999px",
                          background: "rgba(255,255,255,0.95)",
                        }}
                      />

                      <div
                        style={{
                          position: "absolute",
                          bottom: "-18px",
                          left: "50%",
                          transform: "translateX(-50%)",
                          display: "flex",
                          gap: "6px",
                        }}
                      >
                        {Array.from({ length: STARTING_LIVES }).map((_, i) => (
                          <div
                            key={i}
                            style={{
                              width: "10px",
                              height: "10px",
                              borderRadius: "999px",
                              background:
                                i < player.lives ? "#22c55e" : "rgba(255,255,255,0.15)",
                              boxShadow:
                                i < player.lives
                                  ? "0 0 8px rgba(34,197,94,0.9)"
                                  : "none",
                            }}
                          />
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {!player.destroyed && (
                    <div
                      style={{
                        position: "absolute",
                        left: `${baseX}%`,
                        top: `${Math.max(1, baseY - 6)}%`,
                        zIndex: 20,
                        borderRadius: "999px",
                        background: "rgba(0,0,0,0.45)",
                        padding: "6px 10px",
                        fontSize: "12px",
                        fontWeight: 700,
                        color: PLAYER_COLORS[player.id],
                      }}
                    >
                      Score {player.score}
                    </div>
                  )}
                </div>
              );
            })}

            {projectile && (
              <motion.div
                style={{
                  position: "absolute",
                  zIndex: 30,
                  borderRadius: "999px",
                  background: "#fde047",
                  boxShadow: "0 0 14px rgba(253,224,71,0.9)",
                  width: BULLET_R * 2,
                  height: BULLET_R * 2,
                  left: `${(projectile.x / WIDTH) * 100}%`,
                  top: `${(projectile.y / HEIGHT) * 100}%`,
                  transform: "translate(-50%, -50%)",
                }}
              />
            )}

            {explosion && (
              <motion.div
                style={{
                  position: "absolute",
                  zIndex: 40,
                  borderRadius: "999px",
                  background: "rgba(253,186,116,0.8)",
                  boxShadow: "0 0 30px rgba(251,146,60,0.95)",
                  left: `${(explosion.x / WIDTH) * 100}%`,
                  top: `${(explosion.y / HEIGHT) * 100}%`,
                  transform: "translate(-50%, -50%)",
                }}
                initial={{ width: 10, height: 10, opacity: 1 }}
                animate={{ width: 70, height: 70, opacity: 0 }}
                transition={{ duration: 0.35 }}
              />
            )}

            {finalBlast && (
              <>
                <motion.div
                  style={{
                    position: "absolute",
                    zIndex: 70,
                    left: `${(finalBlast.x / WIDTH) * 100}%`,
                    top: `${(finalBlast.y / HEIGHT) * 100}%`,
                    transform: "translate(-50%, -50%)",
                    borderRadius: "999px",
                    background: "rgba(255,140,0,0.95)",
                    boxShadow: "0 0 60px rgba(255,120,0,1)",
                  }}
                  initial={{ width: 20, height: 20, opacity: 1 }}
                  animate={{ width: 180, height: 180, opacity: 0 }}
                  transition={{ duration: 0.8 }}
                />
                <motion.div
                  style={{
                    position: "absolute",
                    zIndex: 71,
                    left: `${(finalBlast.x / WIDTH) * 100}%`,
                    top: `${(finalBlast.y / HEIGHT) * 100}%`,
                    transform: "translate(-50%, -50%)",
                    borderRadius: "999px",
                    background: "rgba(255,255,180,0.95)",
                    boxShadow: "0 0 100px rgba(255,255,180,1)",
                  }}
                  initial={{ width: 10, height: 10, opacity: 1 }}
                  animate={{ width: 90, height: 90, opacity: 0 }}
                  transition={{ duration: 0.45 }}
                />
                {Array.from({ length: 10 }).map((_, i) => (
                  <motion.div
                    key={i}
                    style={{
                      position: "absolute",
                      zIndex: 72,
                      left: `${(finalBlast.x / WIDTH) * 100}%`,
                      top: `${(finalBlast.y / HEIGHT) * 100}%`,
                      width: "14px",
                      height: "14px",
                      borderRadius: "999px",
                      background: i % 2 === 0 ? "#fde047" : "#fb7185",
                      boxShadow: "0 0 16px rgba(255,255,255,0.7)",
                    }}
                    initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                    animate={{
                      x: Math.cos((i / 10) * Math.PI * 2) * 120,
                      y: Math.sin((i / 10) * Math.PI * 2) * 120,
                      opacity: 0,
                      scale: 0.2,
                    }}
                    transition={{ duration: 0.9 }}
                  />
                ))}
              </>
            )}

            {charging && (
              <div
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "12px",
                  zIndex: 30,
                  width: "320px",
                  transform: "translateX(-50%)",
                  borderRadius: "999px",
                  border: "1px solid rgba(255,255,255,0.15)",
                  background: "rgba(0,0,0,0.45)",
                  padding: "8px",
                }}
              >
                <div
                  style={{
                    marginBottom: "6px",
                    textAlign: "center",
                    fontSize: "12px",
                    fontWeight: 500,
                    color: "rgba(255,255,255,0.8)",
                  }}
                >
                  Charge Power
                </div>
                <div
                  style={{
                    height: "12px",
                    overflow: "hidden",
                    borderRadius: "999px",
                    background: "rgba(255,255,255,0.1)",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${charge}%`,
                      borderRadius: "999px",
                      background: "linear-gradient(90deg, #38bdf8, #fde047, #f472b6)",
                    }}
                  />
                </div>
              </div>
            )}

            <AnimatePresence>
              {showRules && (
                <motion.div
                  style={{
                    position: "absolute",
                    inset: 0,
                    zIndex: 60,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "rgba(0,0,0,0.58)",
                    padding: "24px",
                  }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <motion.div
                    style={{
                      width: "min(680px, 95%)",
                      borderRadius: "30px",
                      border: "1px solid rgba(255,255,255,0.15)",
                      background: "rgba(8,8,30,0.92)",
                      boxShadow: "0 24px 70px rgba(0,0,0,0.55)",
                      padding: "28px",
                    }}
                    initial={{ scale: 0.9, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.92, opacity: 0 }}
                  >
                    <div style={{ fontSize: "38px", fontWeight: 900, marginBottom: "8px" }}>
                      How to Play Cannon Duel
                    </div>
                    <div
                      style={{
                        color: "rgba(255,255,255,0.78)",
                        marginBottom: "18px",
                        fontSize: "17px",
                      }}
                    >
                      Two tanks face each other and take turns battling on destructible terrain.
                    </div>

                    <div style={{ display: "grid", gap: "12px" }}>
                      <div style={ruleStyle}>← / → move the current tank freely on its own side</div>
                      <div style={ruleStyle}>Tanks cannot cross the middle of the screen</div>
                      <div style={ruleStyle}>The nozzle moves above the tank through 180° and reverses smoothly</div>
                      <div style={ruleStyle}>Press and hold Space to stop the nozzle and charge the shot</div>
                      <div style={ruleStyle}>Release Space to fire. Longer hold = more power</div>
                      <div style={ruleStyle}>If the bullet misses and hits the ground, it creates a crater</div>
                      <div style={ruleStyle}>A direct hit removes 1 life and gives 100 points to the attacker</div>
                      <div style={ruleStyle}>Each tank has 3 lives shown as green circles under the tank</div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginTop: "22px",
                        gap: "12px",
                        flexWrap: "wrap",
                      }}
                    >
                      <div style={{ color: "rgba(255,255,255,0.82)" }}>Terrain difficulty:</div>

                      <select
                        value={difficulty}
                        onChange={(e) => setDifficulty(e.target.value)}
                        style={{
                          border: "1px solid rgba(255,255,255,0.15)",
                          background: "rgba(255,255,255,0.1)",
                          color: "white",
                          padding: "10px 14px",
                          borderRadius: "14px",
                          fontWeight: 600,
                        }}
                      >
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Difficult</option>
                      </select>

                      <button
                        onClick={() => {
                          const t = createTerrain(difficulty);
                          setTerrain(t);
                          setPlayers(createPlayers(t));
                          setTurn(0);
                          setCharge(0);
                          setCharging(false);
                          setProjectile(null);
                          setWinner(null);
                          setExplosion(null);
                          setFinalBlast(null);
                          setShowRules(false);
                          setMessage("Blue tank starts. Move with left/right. Hold Space to charge and release to fire.");
                        }}
                        style={{
                          border: "1px solid rgba(255,255,255,0.15)",
                          background: "linear-gradient(90deg,#3b82f6,#8b5cf6)",
                          color: "white",
                          padding: "12px 22px",
                          borderRadius: "16px",
                          cursor: "pointer",
                          fontWeight: 700,
                          fontSize: "16px",
                        }}
                      >
                        OK, Start Game
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {winner !== null && (
              <motion.div
                style={{
                  position: "absolute",
                  inset: 0,
                  zIndex: 50,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "rgba(0,0,0,0.45)",
                }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <motion.div
                  style={{
                    borderRadius: "28px",
                    border: "1px solid rgba(255,255,255,0.15)",
                    background: "rgba(0,0,0,0.55)",
                    padding: "24px 32px",
                    textAlign: "center",
                    boxShadow: "0 20px 60px rgba(0,0,0,0.45)",
                  }}
                  initial={{ scale: 0.8, y: 20 }}
                  animate={{ scale: 1, y: 0 }}
                >
                  <div
                    style={{
                      marginBottom: "8px",
                      fontSize: "42px",
                      fontWeight: 900,
                      color: PLAYER_COLORS[winner],
                    }}
                  >
                    {winner === 0 ? "Blue Tank Wins!" : "Pink Tank Wins!"}
                  </div>
                  <div style={{ color: "rgba(255,255,255,0.8)" }}>
                    Press Restart to play again.
                  </div>
                </motion.div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const topBadgeStyle = {
  borderRadius: "14px",
  border: "1px solid rgba(255,255,255,0.1)",
  background: "rgba(255,255,255,0.06)",
  padding: "10px 14px",
  color: "rgba(255,255,255,0.9)",
  fontSize: "14px",
};

const ruleStyle = {
  borderRadius: "16px",
  border: "1px solid rgba(255,255,255,0.1)",
  background: "rgba(255,255,255,0.05)",
  padding: "14px 16px",
  color: "rgba(255,255,255,0.9)",
  fontSize: "15px",
};
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import "./index.css";

const SIZE = 8;
const PIT_COUNT = 8;
const WUMPUS_COUNT = 2;
const GOLD_COUNT = 2;
const MAX_HINTS = 3;

function key(x, y) {
  return `${x},${y}`;
}

function inBounds(x, y) {
  return x >= 0 && y >= 0 && x < SIZE && y < SIZE;
}

function neighbors(x, y) {
  return [
    [x + 1, y],
    [x - 1, y],
    [x, y + 1],
    [x, y - 1],
  ].filter(([nx, ny]) => inBounds(nx, ny));
}

function randomEmptyCell(blocked) {
  while (true) {
    const x = Math.floor(Math.random() * SIZE);
    const y = Math.floor(Math.random() * SIZE);
    const k = key(x, y);
    if (!blocked.has(k)) return { x, y };
  }
}

function createEntities(count, blocked) {
  const items = [];
  for (let i = 0; i < count; i++) {
    const cell = randomEmptyCell(blocked);
    items.push(cell);
    blocked.add(key(cell.x, cell.y));
  }
  return items;
}

function createGame() {
  const blocked = new Set([key(0, 0), key(1, 0), key(0, 1), key(1, 1)]);

  const wumpuses = createEntities(WUMPUS_COUNT, blocked).map((w, index) => ({
    id: `w${index}`,
    x: w.x,
    y: w.y,
    alive: true,
  }));

  const golds = createEntities(GOLD_COUNT, blocked).map((g, index) => ({
    id: `g${index}`,
    x: g.x,
    y: g.y,
    collected: false,
  }));

  const pits = createEntities(PIT_COUNT, blocked);

  return {
    agent: { x: 0, y: 0, dir: "right" },
    wumpuses,
    golds,
    pits,
    score: 0,
    arrows: 3,
    collectedGoldCount: 0,
    gameOver: false,
    win: false,
    revealAll: false,
    message:
      "Use arrow keys to move. Space shoots. Collect both golds and return to start.",
    visited: new Set([key(0, 0)]),
    goldBanner: false,
    log: ["Game started."],
    hintsUsed: 0,
  };
}

function hasPit(game, x, y) {
  return game.pits.some((p) => p.x === x && p.y === y);
}

function getAliveWumpusAt(game, x, y) {
  return game.wumpuses.find((w) => w.alive && w.x === x && w.y === y);
}

function getUncollectedGoldAt(game, x, y) {
  return game.golds.find((g) => !g.collected && g.x === x && g.y === y);
}

function getPercepts(game, x, y) {
  const nbs = neighbors(x, y);

  return {
    breeze: nbs.some(([nx, ny]) => hasPit(game, nx, ny)),
    stench: nbs.some(([nx, ny]) => getAliveWumpusAt(game, nx, ny)),
    glitter: !!getUncollectedGoldAt(game, x, y),
  };
}

function isVisible(game, x, y) {
  return game.revealAll || game.visited.has(key(x, y));
}

function directionDelta(dir) {
  if (dir === "up") return [0, -1];
  if (dir === "down") return [0, 1];
  if (dir === "left") return [-1, 0];
  return [1, 0];
}

function turnAgentToward(currentDir, dx, dy) {
  if (dx === 1) return "right";
  if (dx === -1) return "left";
  if (dy === 1) return "down";
  return "up";
}

function addLog(text, currentLog) {
  return [text, ...currentLog].slice(0, 8);
}

function createSafeGameState(game, percepts) {
  return {
    position: game.agent,
    score: game.score,
    arrows: game.arrows,
    goldCollected: `${game.collectedGoldCount}/${GOLD_COUNT}`,
    hintsUsed: `${game.hintsUsed}/${MAX_HINTS}`,
    percepts,
    visitedCells: Array.from(game.visited),
    recentActions: game.log.slice(0, 4),
  };
}

function localAIResponse(type, game, percepts) {
  const state = createSafeGameState(game, percepts);

  if (type === "rules") {
    return `Rules: Move through the cave, collect both golds, and return to (0,0). Breeze means a pit is nearby. Stench means a Wumpus is nearby. Glitter means gold is on your current cell. Use arrows carefully because missed arrows reduce your score.`;
  }

  if (type === "strategy") {
    return `Strategy: Explore slowly and use percepts as clues. If you sense breeze or stench, avoid rushing into unvisited nearby cells. Try to build a safe path back to (0,0), because collecting gold is not enough — you must return safely.`;
  }

  if (type === "hint") {
    if (percepts.glitter) {
      return `Fair hint: You are on a very valuable cell. Think about collecting before moving away.`;
    }

    if (percepts.breeze && percepts.stench) {
      return `Fair hint: This is a high-risk area because both pit and Wumpus danger are nearby. Prefer going back to a visited safe cell instead of guessing.`;
    }

    if (percepts.breeze) {
      return `Fair hint: A pit may be next to you. Avoid entering unknown neighboring cells unless you have no safer option.`;
    }

    if (percepts.stench) {
      return `Fair hint: A Wumpus may be nearby. Face the suspected direction before shooting, but remember arrows are limited.`;
    }

    return `Fair hint: Your current cell seems safe. Expanding toward an unvisited neighbor is reasonable, but keep track of your return path.`;
  }

  return `AI analyzed the current state: ${JSON.stringify(state)}`;
}

async function getAIResponse(type, game, percepts) {
  const gameState = createSafeGameState(game, percepts);

  try {
    const response = await fetch("/api/ai-assistant", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type,
        game: "Wumpus World",
        gameState,
        instruction:
          "Give short, helpful, non-spoiler guidance. Do not reveal hidden pit, gold, or Wumpus locations.",
      }),
    });

    if (!response.ok) throw new Error("API unavailable");

    const data = await response.json();
    return data.reply || localAIResponse(type, game, percepts);
  } catch {
    return localAIResponse(type, game, percepts);
  }
}

export default function App() {
  const [game, setGame] = useState(createGame());
  const [aiMessages, setAiMessages] = useState([
    {
      role: "assistant",
      text: "Hi! I am your fair AI game assistant. I can explain rules, suggest strategy, or give limited non-spoiler hints.",
    },
  ]);
  const [aiLoading, setAiLoading] = useState(false);

  const audioRef = useRef(null);
  const lastPerceptsRef = useRef({
    breeze: false,
    stench: false,
    glitter: false,
  });

  const percepts = useMemo(
    () => getPercepts(game, game.agent.x, game.agent.y),
    [game]
  );

  function restartGame() {
    setGame(createGame());
    setAiMessages([
      {
        role: "assistant",
        text: "New game started. I can help, but hints are limited and cost points.",
      },
    ]);
  }

  async function askAI(type) {
    if (aiLoading) return;

    if (type === "hint" && game.hintsUsed >= MAX_HINTS) {
      setAiMessages((prev) => [
        {
          role: "assistant",
          text: "You have used all 3 hints. Try using your percepts and visited cells now.",
        },
        ...prev,
      ]);
      return;
    }

    if (type === "hint") {
      setGame((g) => ({
        ...g,
        hintsUsed: g.hintsUsed + 1,
        score: g.score - 10,
        log: addLog("AI hint used. -10 score.", g.log),
      }));
    }

    const userLabel =
      type === "rules"
        ? "Explain rules"
        : type === "strategy"
        ? "Suggest strategy"
        : "Give fair hint";

    setAiMessages((prev) => [{ role: "user", text: userLabel }, ...prev]);
    setAiLoading(true);

    const reply = await getAIResponse(type, game, percepts);

    setAiMessages((prev) => [{ role: "assistant", text: reply }, ...prev]);
    setAiLoading(false);
  }

  function getAudioContext() {
    if (audioRef.current) return audioRef.current;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    audioRef.current = new AudioCtx();
    return audioRef.current;
  }

  function playTone(type, frequency, duration = 0.12, volume = 0.03) {
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);

    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      ctx.currentTime + duration
    );

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  function playMoveSound() {
    playTone("triangle", 240, 0.08, 0.018);
  }

  function playBreezeSound() {
    playTone("sine", 460, 0.18, 0.015);
  }

  function playStenchSound() {
    playTone("sawtooth", 150, 0.18, 0.02);
  }

  function playGlitterSound() {
    playTone("triangle", 900, 0.12, 0.025);
    setTimeout(() => playTone("triangle", 1200, 0.12, 0.02), 80);
  }

  function playLoseSound() {
    playTone("sawtooth", 220, 0.15, 0.03);
    setTimeout(() => playTone("sawtooth", 150, 0.18, 0.025), 100);
  }

  function playWinSound() {
    playTone("triangle", 523, 0.1, 0.025);
    setTimeout(() => playTone("triangle", 659, 0.1, 0.025), 100);
    setTimeout(() => playTone("triangle", 784, 0.14, 0.025), 200);
  }

  function playMissArrowSound() {
    playTone("square", 300, 0.08, 0.02);
    setTimeout(() => playTone("square", 220, 0.08, 0.015), 70);
  }

  function playScreamSound() {
    playTone("sawtooth", 900, 0.15, 0.04);
    setTimeout(() => playTone("sawtooth", 700, 0.18, 0.04), 80);
    setTimeout(() => playTone("sawtooth", 500, 0.22, 0.04), 180);
    setTimeout(() => playTone("triangle", 300, 0.25, 0.03), 280);
  }

  function showGoldBanner() {
    setGame((g) => ({ ...g, goldBanner: true }));
    setTimeout(() => {
      setGame((g) => ({ ...g, goldBanner: false }));
    }, 1400);
  }

  function moveTo(nx, ny, newDir) {
    setGame((g) => {
      if (g.gameOver) return g;

      if (!inBounds(nx, ny)) {
        playMoveSound();
        return {
          ...g,
          agent: { ...g.agent, dir: newDir ?? g.agent.dir },
          message: "You hit a wall.",
          score: g.score - 1,
          log: addLog("Hit a wall.", g.log),
        };
      }

      const visited = new Set(g.visited);
      visited.add(key(nx, ny));

      if (hasPit(g, nx, ny)) {
        playLoseSound();
        return {
          ...g,
          agent: { x: nx, y: ny, dir: newDir ?? g.agent.dir },
          visited,
          gameOver: true,
          revealAll: true,
          message: "You fell into a pit!",
          score: g.score - 100,
          log: addLog(`Moved to (${nx}, ${ny}) and fell into a pit.`, g.log),
        };
      }

      const hitWumpus = getAliveWumpusAt(g, nx, ny);
      if (hitWumpus) {
        playLoseSound();
        return {
          ...g,
          agent: { x: nx, y: ny, dir: newDir ?? g.agent.dir },
          visited,
          gameOver: true,
          revealAll: true,
          message: "A Wumpus got you!",
          score: g.score - 100,
          log: addLog(
            `Moved to (${nx}, ${ny}) and got eaten by a Wumpus.`,
            g.log
          ),
        };
      }

      let golds = [...g.golds];
      let collectedGoldCount = g.collectedGoldCount;
      let score = g.score - 1;
      let message = "Moved safely.";

      const goldHere = getUncollectedGoldAt(g, nx, ny);
      if (goldHere) {
        golds = g.golds.map((gold) =>
          gold.id === goldHere.id ? { ...gold, collected: true } : gold
        );
        collectedGoldCount += 1;
        score += 50;
        message = `Gold found! ${collectedGoldCount}/${GOLD_COUNT} collected.`;
        playGlitterSound();
        setTimeout(() => showGoldBanner(), 0);
      } else {
        playMoveSound();
      }

      const won = collectedGoldCount === GOLD_COUNT && nx === 0 && ny === 0;

      if (won) {
        playWinSound();
        return {
          ...g,
          agent: { x: nx, y: ny, dir: newDir ?? g.agent.dir },
          visited,
          golds,
          collectedGoldCount,
          gameOver: true,
          win: true,
          revealAll: true,
          message: "You returned home with both golds. You win!",
          score: score + 150,
          log: addLog("Returned to start with all gold. Victory!", g.log),
        };
      }

      return {
        ...g,
        agent: { x: nx, y: ny, dir: newDir ?? g.agent.dir },
        visited,
        golds,
        collectedGoldCount,
        message,
        score,
        log: addLog(`Moved to (${nx}, ${ny}).`, g.log),
      };
    });
  }

  function shootArrow() {
    setGame((g) => {
      if (g.gameOver) return g;

      if (g.arrows <= 0) {
        return {
          ...g,
          message: "No arrows left.",
          log: addLog("Tried to shoot with no arrows left.", g.log),
        };
      }

      const [dx, dy] = directionDelta(g.agent.dir);
      let cx = g.agent.x + dx;
      let cy = g.agent.y + dy;
      let hitId = null;

      while (inBounds(cx, cy)) {
        const target = g.wumpuses.find(
          (w) => w.alive && w.x === cx && w.y === cy
        );
        if (target) {
          hitId = target.id;
          break;
        }
        cx += dx;
        cy += dy;
      }

      if (hitId) {
        playScreamSound();
        const updated = g.wumpuses.map((w) =>
          w.id === hitId ? { ...w, alive: false } : w
        );

        return {
          ...g,
          wumpuses: updated,
          arrows: g.arrows - 1,
          score: g.score + 40,
          message: "You shot one Wumpus! Loud scream!",
          log: addLog("Arrow hit a Wumpus. Scream!", g.log),
        };
      }

      playMissArrowSound();
      return {
        ...g,
        arrows: g.arrows - 1,
        score: g.score - 10,
        message: "Arrow missed.",
        log: addLog("Arrow missed.", g.log),
      };
    });
  }

  useEffect(() => {
    function onKey(e) {
      if (game.gameOver) {
        if (e.key.toLowerCase() === "r") restartGame();
        return;
      }

      if (e.key === "ArrowUp") {
        e.preventDefault();
        moveTo(game.agent.x, game.agent.y - 1, "up");
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        moveTo(game.agent.x, game.agent.y + 1, "down");
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        moveTo(game.agent.x - 1, game.agent.y, "left");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        moveTo(game.agent.x + 1, game.agent.y, "right");
      } else if (e.code === "Space") {
        e.preventDefault();
        shootArrow();
      } else if (e.key.toLowerCase() === "r") {
        restartGame();
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [game]);

  useEffect(() => {
    const prev = lastPerceptsRef.current;

    if (percepts.breeze && !prev.breeze) playBreezeSound();
    if (percepts.stench && !prev.stench) playStenchSound();
    if (percepts.glitter && !prev.glitter) playGlitterSound();

    lastPerceptsRef.current = percepts;
  }, [percepts]);

  return (
    <div className="page">
      <div className="layout">
        <div className="panel main-panel">
          <div className="topbar">
            <div>
              <h1>Wumpus World Cave</h1>
              <p>
                Arrow keys move • Space shoots • R restarts • AI gives fair
                non-spoiler help
              </p>
            </div>

            <div className="badges">
              <span className="badge">Score: {game.score}</span>
              <span className="badge">Arrows: {game.arrows}</span>
              <span className="badge">
                Gold: {game.collectedGoldCount}/{GOLD_COUNT}
              </span>
              <span className="badge">Facing: {game.agent.dir}</span>
              <span className="badge">
                AI Hints: {game.hintsUsed}/{MAX_HINTS}
              </span>
            </div>
          </div>

          <AnimatePresence>
            {game.goldBanner && (
              <motion.div
                className="gold-banner"
                initial={{ scale: 0.2, opacity: 0, rotate: -10 }}
                animate={{ scale: 1, opacity: 1, rotate: [0, 4, -4, 0] }}
                exit={{ scale: 0.6, opacity: 0 }}
                transition={{ duration: 0.7 }}
              >
                GOLD FOUND!
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-8">
            {Array.from({ length: SIZE * SIZE }).map((_, i) => {
              const x = i % SIZE;
              const y = Math.floor(i / SIZE);

              const visible = isVisible(game, x, y);
              const isAgent = game.agent.x === x && game.agent.y === y;
              const isPitCell = hasPit(game, x, y);
              const aliveWumpus = game.wumpuses.find(
                (w) => w.alive && w.x === x && w.y === y
              );
              const deadWumpus = game.wumpuses.find(
                (w) => !w.alive && w.x === x && w.y === y
              );
              const goldCell = game.golds.find(
                (g) => !g.collected && g.x === x && g.y === y
              );

              const cellPercepts = visible
                ? getPercepts(game, x, y)
                : { breeze: false, stench: false, glitter: false };

              return (
                <motion.div
                  key={key(x, y)}
                  className={`tile ${visible ? "tile-visible" : "tile-hidden"}`}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.15 }}
                >
                  <div className="coord">({x},{y})</div>

                  <div className="tile-content">
                    {visible && isPitCell && (
                      <motion.div
                        className="entity"
                        animate={{ scale: [1, 0.97, 1] }}
                        transition={{ duration: 1.8, repeat: Infinity }}
                      >
                        🕳️
                      </motion.div>
                    )}

                    {visible && aliveWumpus && (
                      <motion.div
                        className="entity"
                        animate={{ y: [0, -2, 0], rotate: [0, -3, 3, 0] }}
                        transition={{ duration: 1.6, repeat: Infinity }}
                      >
                        👾
                      </motion.div>
                    )}

                    {visible && deadWumpus && <div className="entity">☠️</div>}

                    {visible && goldCell && (
                      <motion.div
                        className="entity"
                        animate={{
                          scale: [1, 1.08, 1],
                          rotate: [0, 8, -8, 0],
                        }}
                        transition={{ duration: 1.4, repeat: Infinity }}
                      >
                        💰
                      </motion.div>
                    )}

                    {isAgent && (
                      <motion.div
                        className="agent"
                        key={`${game.agent.x}-${game.agent.y}-${game.agent.dir}`}
                        initial={{ scale: 0.7, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.15 }}
                      >
                        🧍
                      </motion.div>
                    )}

                    <div className="labels">
                      {visible && cellPercepts.breeze && (
                        <span className="label breeze">Breeze</span>
                      )}
                      {visible && cellPercepts.stench && (
                        <span className="label stench">Stench</span>
                      )}
                      {visible && cellPercepts.glitter && (
                        <span className="label glitter">Glitter</span>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div className="buttons">
            <button onClick={() => moveTo(game.agent.x, game.agent.y - 1, "up")}>
              Up
            </button>
            <button
              onClick={() => moveTo(game.agent.x - 1, game.agent.y, "left")}
            >
              Left
            </button>
            <button
              onClick={() => moveTo(game.agent.x + 1, game.agent.y, "right")}
            >
              Right
            </button>
            <button
              onClick={() => moveTo(game.agent.x, game.agent.y + 1, "down")}
            >
              Down
            </button>
            <button onClick={shootArrow}>Shoot Arrow</button>
            <button onClick={restartGame}>Restart</button>
          </div>
        </div>

        <div className="side">
          <div className="panel ai-panel">
            <h2>AI Game Assistant</h2>
            <p className="ai-note">
              Fair mode: hints are limited, cost -10 score, and do not reveal
              hidden locations.
            </p>

            <div className="ai-buttons">
              <button onClick={() => askAI("rules")}>Explain Rules</button>
              <button onClick={() => askAI("strategy")}>Suggest Strategy</button>
              <button
                onClick={() => askAI("hint")}
                disabled={game.hintsUsed >= MAX_HINTS}
              >
                Fair Hint
              </button>
            </div>

            {aiLoading && <div className="ai-loading">AI is thinking...</div>}

            <div className="ai-chat">
              {aiMessages.map((msg, index) => (
                <div
                  key={index}
                  className={`ai-message ${
                    msg.role === "user" ? "ai-user" : "ai-assistant"
                  }`}
                >
                  {msg.text}
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <h2>Status</h2>
            <div className="message">{game.message}</div>
            <div className="info-box">
              Position: ({game.agent.x}, {game.agent.y})
            </div>
            <div className="info-box">Facing: {game.agent.dir}</div>
            <div className="info-box">
              Percepts:
              <div className="percept-list">
                <span>{percepts.breeze ? "Breeze" : "-"}</span>
                <span>{percepts.stench ? "Stench" : "-"}</span>
                <span>{percepts.glitter ? "Glitter" : "-"}</span>
              </div>
            </div>
            <div className="info-box">
              Goal: collect both golds, survive, and return to (0,0)
            </div>
          </div>

          <div className="panel">
            <h2>Recent Actions</h2>
            {game.log.map((item, index) => (
              <div key={index} className="info-box">
                {item}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
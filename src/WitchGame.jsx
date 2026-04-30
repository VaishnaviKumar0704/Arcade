import React, { useEffect, useMemo, useRef, useState } from "react";
import houseBg from "./assets/house.png";
import mapBg from "./assets/map.png";

const LEVELS = 5;
const MAP_POSITIONS = [
  { left: "11%", top: "76%" },
  { left: "29%", top: "50%" },
  { left: "48%", top: "59%" },
  { left: "70%", top: "58%" },
  { left: "83%", top: "24%" },
];

const LEVEL_REQUIREMENTS = {
  1: 5,
  2: 6,
  3: 7,
  4: 8,
  5: 10,
};

const PIXEL_FONT = '"Courier New", monospace';

export default function WitchGame() {
  const [screen, setScreen] = useState("intro");
  const [dialogStep, setDialogStep] = useState(0);
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [totalPotions, setTotalPotions] = useState(0);
  const [mapWitchIndex, setMapWitchIndex] = useState(0);
  const [mapMessage, setMapMessage] = useState("Start your magical journey!");
  const [mapAnimating, setMapAnimating] = useState(false);
  const [currentLevelPotions, setCurrentLevelPotions] = useState(0);
  const [levelCompleted, setLevelCompleted] = useState([]);

  const goToMap = () => {
    setScreen("map");
    setMapMessage(`Level ${level} is ready!`);
  };

  const startPotionPhase = () => {
    setScreen("potion");
  };

  const onPotionPhaseComplete = (caughtThisRound) => {
    setCurrentLevelPotions(caughtThisRound);
    if (level === 1) setScreen("maze");
    else if (level === 2) setScreen("memory");
    else if (level === 3) setScreen("whack");
    else if (level === 4) setScreen("numbers");
    else setScreen("dragon");
  };

  const animateToNextLevel = () => {
    if (level >= LEVELS) {
      setScreen("victory");
      return;
    }

    setScreen("map");
    setMapMessage(`Level ${level} cleared! Jumping to Level ${level + 1}...`);
    setMapAnimating(true);

    setTimeout(() => {
      setMapWitchIndex((prev) => Math.min(prev + 1, MAP_POSITIONS.length - 1));
    }, 200);

    setTimeout(() => {
      setLevel((prev) => prev + 1);
      setMapAnimating(false);
      setMapMessage(`Level ${level + 1} unlocked!`);
    }, 1300);
  };

  const markLevelComplete = () => {
    setLevelCompleted((prev) => [...new Set([...prev, level])]);
    animateToNextLevel();
  };

  return (
    <div style={styles.root}>
      {screen === "intro" && (
        <IntroScreen
          houseBg={houseBg}
          dialogStep={dialogStep}
          onNext={() => {
            if (dialogStep < 1) setDialogStep(dialogStep + 1);
            else goToMap();
          }}
        />
      )}

      {screen === "map" && (
        <MapScreen
          mapBg={mapBg}
          level={level}
          mapWitchIndex={mapWitchIndex}
          mapAnimating={mapAnimating}
          mapMessage={mapMessage}
          onEnterLevel={startPotionPhase}
          levelCompleted={levelCompleted}
        />
      )}

      {screen === "potion" && (
        <PotionCatcher
          level={level}
          score={score}
          setScore={setScore}
          setTotalPotions={setTotalPotions}
          onComplete={onPotionPhaseComplete}
        />
      )}

      {screen === "maze" && (
        <MazeMiniGame
          level={level}
          score={score}
          onWin={markLevelComplete}
        />
      )}

      {screen === "memory" && (
        <MemoryMiniGame
          level={level}
          score={score}
          onWin={markLevelComplete}
        />
      )}

      {screen === "whack" && (
        <WhackAMoleMiniGame
          level={level}
          score={score}
          onWin={markLevelComplete}
        />
      )}

      {screen === "numbers" && (
        <NumberTapMiniGame
          level={level}
          score={score}
          onWin={markLevelComplete}
        />
      )}

      {screen === "dragon" && (
        <DragonBossFight
          level={level}
          score={score}
          totalPotions={totalPotions}
          currentLevelPotions={currentLevelPotions}
          onWin={() => {
            setLevelCompleted((prev) => [...new Set([...prev, 5])]);
            setScreen("victory");
          }}
        />
      )}

      {screen === "victory" && (
        <VictoryScreen score={score} totalPotions={totalPotions} />
      )}
    </div>
  );
}

function IntroScreen({ houseBg, dialogStep, onNext }) {
  const lines = [
    `Little witch, listen carefully!

There are 5 magical levels in this adventure.
Before every level, you must collect potions.
Every potion gives you +10 points.
Every poison takes away -5 points.`,
    `After collecting enough potions, you must clear a mini game.

Level 1 → Maze
Level 2 → Memory Flip
Level 3 → Whack a Mole
Level 4 → Number Tap
Level 5 → Dragon Dungeon

Collect power. Survive the trials. Defeat the dragon!`,
  ];

  return (
    <div style={styles.scene}>
      <img src={houseBg} alt="Witch House" style={styles.fullBg} />
      <div style={styles.introOverlay} />
      <div style={styles.witchIntro}>🧙‍♀️</div>

      <div style={styles.dialogBubble}>
        <div style={styles.dialogTitle}>WITCH'S GUIDE</div>
        <div style={styles.dialogText}>{lines[dialogStep]}</div>
        <button style={styles.primaryBtn} onClick={onNext}>
          {dialogStep === 1 ? "Open Map →" : "Next →"}
        </button>
      </div>
    </div>
  );
}

function MapScreen({
  mapBg,
  level,
  mapWitchIndex,
  mapAnimating,
  mapMessage,
  onEnterLevel,
  levelCompleted,
}) {
  return (
    <div style={styles.scene}>
      <img src={mapBg} alt="Level Map" style={styles.fullBg} />
      <div style={styles.mapShade} />

      <div style={styles.topHud}>
        <div style={styles.pixelBadge}>CURRENT LEVEL: {level}</div>
      </div>

      <div
        style={{
          ...styles.mapWitch,
          left: MAP_POSITIONS[mapWitchIndex].left,
          top: MAP_POSITIONS[mapWitchIndex].top,
          transform: mapAnimating
            ? "translate(-50%, -50%) scale(1.25) translateY(-24px)"
            : "translate(-50%, -50%) scale(1)",
        }}
      >
        🧙‍♀️
      </div>

      {MAP_POSITIONS.map((pos, i) => {
        const num = i + 1;
        const cleared = levelCompleted.includes(num);
        const active = num === level;
        return (
          <div
            key={num}
            style={{
              ...styles.levelMarker,
              left: pos.left,
              top: pos.top,
              borderColor: active ? "#fff4a3" : cleared ? "#7efcb2" : "#ffffff66",
              boxShadow: active
                ? "0 0 20px #ffd86b"
                : cleared
                ? "0 0 12px #7efcb2"
                : "none",
            }}
          >
            {num}
          </div>
        );
      })}

      <div style={styles.mapPanel}>
        <div style={styles.pixelTitle}>MAGIC WORLD MAP</div>
        <div style={styles.dialogTextSmall}>{mapMessage}</div>
        <button style={styles.primaryBtn} onClick={onEnterLevel}>
          Enter Level {level}
        </button>
      </div>
    </div>
  );
}

function PotionCatcher({ level, score, setScore, setTotalPotions, onComplete }) {
  const areaRef = useRef(null);
  const [witchX, setWitchX] = useState(260);
  const [items, setItems] = useState([]);
  const [caughtPotions, setCaughtPotions] = useState(0);
  const [missed, setMissed] = useState(0);
  const spawnRef = useRef(null);
  const fallRef = useRef(null);
  const itemIdRef = useRef(0);
  const needed = LEVEL_REQUIREMENTS[level];

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowLeft") {
        setWitchX((x) => Math.max(20, x - 30));
      } else if (e.key === "ArrowRight") {
        setWitchX((x) => Math.min(520, x + 30));
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    spawnRef.current = setInterval(() => {
      const isPotion = Math.random() > 0.28;
      const x = Math.floor(Math.random() * 540) + 20;
      setItems((prev) => [
        ...prev,
        {
          id: itemIdRef.current++,
          x,
          y: -20,
          type: isPotion ? "potion" : "poison",
          speed: 4 + level * 0.8 + Math.random() * 1.4,
        },
      ]);
    }, Math.max(380, 900 - level * 100));

    fallRef.current = setInterval(() => {
      setItems((prev) => {
        const next = [];
        for (const item of prev) {
          const newY = item.y + item.speed;
          const caught =
            newY > 450 &&
            newY < 520 &&
            Math.abs(item.x - witchX - 36) < 52;

          if (caught) {
            if (item.type === "potion") {
              setScore((s) => s + 10);
              setTotalPotions((p) => p + 1);
              setCaughtPotions((p) => p + 1);
            } else {
              setScore((s) => Math.max(0, s - 5));
            }
            continue;
          }

          if (newY > 560) {
            if (item.type === "potion") {
              setMissed((m) => m + 1);
            }
            continue;
          }

          next.push({ ...item, y: newY });
        }
        return next;
      });
    }, 40);

    return () => {
      clearInterval(spawnRef.current);
      clearInterval(fallRef.current);
    };
  }, [level, witchX, setScore, setTotalPotions]);

  useEffect(() => {
    if (caughtPotions >= needed) {
      clearInterval(spawnRef.current);
      clearInterval(fallRef.current);
      const t = setTimeout(() => onComplete(caughtPotions), 700);
      return () => clearTimeout(t);
    }
  }, [caughtPotions, needed, onComplete]);

  return (
    <div style={styles.miniRoot}>
      <div style={styles.hudRow}>
        <div style={styles.pixelBadge}>LEVEL {level}</div>
        <div style={styles.pixelBadge}>SCORE: {score}</div>
        <div style={styles.pixelBadge}>
          POTIONS: {caughtPotions}/{needed}
        </div>
      </div>

      <div style={styles.pixelTitle}>COLLECT THE POTIONS</div>
      <div style={styles.dialogTextSmall}>
        Catch potions for +10 points. Avoid poison or lose 5 points.
      </div>

      <div ref={areaRef} style={styles.catcherArea}>
        <div style={styles.catcherStars} />
        {items.map((item) => (
          <div
            key={item.id}
            style={{
              ...styles.fallingItem,
              left: item.x,
              top: item.y,
            }}
          >
            {item.type === "potion" ? "🧪" : "☠️"}
          </div>
        ))}

        <div style={{ ...styles.witchBasket, left: witchX }}>
          <div style={styles.witchEmoji}>🧙‍♀️</div>
          <div style={styles.basket}>🧺</div>
        </div>
      </div>

      {caughtPotions >= needed && (
        <div style={styles.readyBanner}>Enough potions collected! Mini game unlocked!</div>
      )}

      <div style={styles.dialogTextSmall}>
        Use ← and → to move
      </div>
    </div>
  );
}

function MazeMiniGame({ level, score, onWin }) {
  const maze = [
    ["S", ".", "#", ".", ".", ".", "."],
    ["#", ".", "#", ".", "#", "#", "."],
    [".", ".", ".", ".", ".", "#", "."],
    [".", "#", "#", "#", ".", "#", "."],
    [".", "#", ".", ".", ".", ".", "."],
    [".", "#", ".", "#", "#", "#", "."],
    [".", ".", ".", ".", ".", "E", "."],
  ];

  const [pos, setPos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const onKey = (e) => {
      let dx = 0;
      let dy = 0;
      if (e.key === "ArrowUp") dy = -1;
      else if (e.key === "ArrowDown") dy = 1;
      else if (e.key === "ArrowLeft") dx = -1;
      else if (e.key === "ArrowRight") dx = 1;
      else return;

      setPos((p) => {
        const nx = p.x + dx;
        const ny = p.y + dy;
        if (nx < 0 || ny < 0 || nx >= 7 || ny >= 7) return p;
        if (maze[ny][nx] === "#") return p;
        return { x: nx, y: ny };
      });
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (maze[pos.y][pos.x] === "E") {
      const t = setTimeout(onWin, 500);
      return () => clearTimeout(t);
    }
  }, [pos, onWin]);

  return (
    <MiniShell title="LEVEL 1 - MAZE" score={score}>
      <div style={styles.dialogTextSmall}>Guide the witch to the glowing exit.</div>
      <div style={styles.mazeGrid}>
        {maze.flatMap((row, y) =>
          row.map((cell, x) => {
            const isPlayer = pos.x === x && pos.y === y;
            return (
              <div
                key={`${x}-${y}`}
                style={{
                  ...styles.mazeCell,
                  background:
                    cell === "#"
                      ? "#1a1f33"
                      : cell === "E"
                      ? "#204f2d"
                      : "#3a335e",
                }}
              >
                {cell === "E" ? "✨" : isPlayer ? "🧙‍♀️" : ""}
              </div>
            );
          })
        )}
      </div>
    </MiniShell>
  );
}

function MemoryMiniGame({ level, score, onWin }) {
  const initialCards = useMemo(() => {
    const base = ["🧪", "🌙", "✨", "🔮", "🪄", "🌟"];
    const picked = base.slice(0, 4);
    const cards = [...picked, ...picked]
      .map((value, i) => ({ id: i, value, matched: false }))
      .sort(() => Math.random() - 0.5);
    return cards;
  }, []);

  const [cards, setCards] = useState(initialCards);
  const [flipped, setFlipped] = useState([]);

  useEffect(() => {
    if (cards.every((c) => c.matched)) {
      const t = setTimeout(onWin, 600);
      return () => clearTimeout(t);
    }
  }, [cards, onWin]);

  useEffect(() => {
    if (flipped.length !== 2) return;
    const [a, b] = flipped;
    if (cards[a].value === cards[b].value) {
      setCards((prev) =>
        prev.map((c, idx) =>
          idx === a || idx === b ? { ...c, matched: true } : c
        )
      );
      setFlipped([]);
    } else {
      const t = setTimeout(() => setFlipped([]), 700);
      return () => clearTimeout(t);
    }
  }, [flipped, cards]);

  const handleClick = (index) => {
    if (flipped.length === 2) return;
    if (flipped.includes(index)) return;
    if (cards[index].matched) return;
    setFlipped((prev) => [...prev, index]);
  };

  return (
    <MiniShell title="LEVEL 2 - MEMORY FLIP" score={score}>
      <div style={styles.dialogTextSmall}>Flip the cards and match the pairs.</div>
      <div style={styles.memoryGrid}>
        {cards.map((card, index) => {
          const open = flipped.includes(index) || card.matched;
          return (
            <button
              key={card.id}
              onClick={() => handleClick(index)}
              style={{
                ...styles.memoryCard,
                background: open ? "#fff1c6" : "#3e2b70",
                color: open ? "#26164f" : "#fff",
              }}
            >
              {open ? card.value : "?"}
            </button>
          );
        })}
      </div>
    </MiniShell>
  );
}

function WhackAMoleMiniGame({ level, score, onWin }) {
  const [active, setActive] = useState(0);
  const [hits, setHits] = useState(0);
  const neededHits = 10;

  useEffect(() => {
    const t = setInterval(() => {
      setActive(Math.floor(Math.random() * 9));
    }, 650);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (hits >= neededHits) {
      const t = setTimeout(onWin, 500);
      return () => clearTimeout(t);
    }
  }, [hits, onWin]);

  return (
    <MiniShell title="LEVEL 3 - WHACK A MOLE" score={score}>
      <div style={styles.dialogTextSmall}>Whack the magical mole 10 times.</div>
      <div style={styles.whackGrid}>
        {Array.from({ length: 9 }).map((_, i) => (
          <button
            key={i}
            onClick={() => {
              if (i === active) setHits((h) => h + 1);
            }}
            style={styles.whackHole}
          >
            <div style={styles.holeInner}>{i === active ? "🐹" : ""}</div>
          </button>
        ))}
      </div>
      <div style={styles.pixelBadge}>
        HITS: {hits}/{neededHits}
      </div>
    </MiniShell>
  );
}

function NumberTapMiniGame({ level, score, onWin }) {
  const [numbers, setNumbers] = useState(() =>
    Array.from({ length: 9 }, (_, i) => i + 1).sort(() => Math.random() - 0.5)
  );
  const [nextNumber, setNextNumber] = useState(1);

  useEffect(() => {
    if (nextNumber > 9) {
      const t = setTimeout(onWin, 500);
      return () => clearTimeout(t);
    }
  }, [nextNumber, onWin]);

  return (
    <MiniShell title="LEVEL 4 - NUMBER TAP" score={score}>
      <div style={styles.dialogTextSmall}>Click the numbers in order: 1 → 2 → 3 ...</div>
      <div style={styles.numberGrid}>
        {numbers.map((num) => (
          <button
            key={num}
            disabled={num < nextNumber}
            onClick={() => {
              if (num === nextNumber) setNextNumber((n) => n + 1);
            }}
            style={{
              ...styles.numberBtn,
              opacity: num < nextNumber ? 0.35 : 1,
            }}
          >
            {num}
          </button>
        ))}
      </div>
      <div style={styles.pixelBadge}>NEXT: {nextNumber <= 9 ? nextNumber : "DONE!"}</div>
    </MiniShell>
  );
}

function DragonBossFight({ level, score, totalPotions, currentLevelPotions, onWin }) {
  const [dragonHp, setDragonHp] = useState(10 + currentLevelPotions);
  const [ammo, setAmmo] = useState(Math.max(8, totalPotions));
  const [fireballs, setFireballs] = useState([]);
  const [witchX, setWitchX] = useState(260);
  const fireId = useRef(0);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowLeft") setWitchX((x) => Math.max(50, x - 35));
      else if (e.key === "ArrowRight") setWitchX((x) => Math.min(520, x + 35));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const spawn = setInterval(() => {
      setFireballs((prev) => [
        ...prev,
        {
          id: fireId.current++,
          x: Math.floor(Math.random() * 520) + 40,
          y: 80,
          speed: 5 + Math.random() * 2,
        },
      ]);
    }, 850);

    const move = setInterval(() => {
      setFireballs((prev) => {
        const next = [];
        for (const f of prev) {
          const ny = f.y + f.speed;
          const hitWitch = ny > 430 && Math.abs(f.x - witchX - 30) < 44;
          if (hitWitch) {
            setAmmo((a) => Math.max(0, a - 1));
            continue;
          }
          if (ny < 540) next.push({ ...f, y: ny });
        }
        return next;
      });
    }, 40);

    return () => {
      clearInterval(spawn);
      clearInterval(move);
    };
  }, [witchX]);

  useEffect(() => {
    if (dragonHp <= 0) {
      const t = setTimeout(onWin, 600);
      return () => clearTimeout(t);
    }
  }, [dragonHp, onWin]);

  return (
    <MiniShell title="LEVEL 5 - DRAGON DUNGEON" score={score}>
      <div style={styles.dialogTextSmall}>
        Use your collected potions as magic shots. Click CAST to damage the dragon.
      </div>

      <div style={styles.dragonArena}>
        <div style={styles.dungeonBg} />
        <div style={styles.dragon}>🐉</div>
        <div style={styles.dragonHpBarWrap}>
          <div
            style={{
              ...styles.dragonHpBar,
              width: `${Math.max(0, (dragonHp / (10 + currentLevelPotions)) * 100)}%`,
            }}
          />
        </div>

        {fireballs.map((f) => (
          <div
            key={f.id}
            style={{
              ...styles.fireball,
              left: f.x,
              top: f.y,
            }}
          >
            🔥
          </div>
        ))}

        <div style={{ ...styles.bossWitch, left: witchX }}>🧙‍♀️</div>
      </div>

      <div style={styles.hudRow}>
        <div style={styles.pixelBadge}>DRAGON HP: {dragonHp}</div>
        <div style={styles.pixelBadge}>MAGIC AMMO: {ammo}</div>
      </div>

      <button
        style={styles.primaryBtn}
        disabled={ammo <= 0 || dragonHp <= 0}
        onClick={() => {
          if (ammo <= 0) return;
          setAmmo((a) => a - 1);
          setDragonHp((hp) => Math.max(0, hp - 1));
        }}
      >
        CAST SPELL ✨
      </button>
    </MiniShell>
  );
}

function VictoryScreen({ score, totalPotions }) {
  return (
    <div style={styles.victoryWrap}>
      <div style={styles.pixelTitleBig}>YOU DEFEATED THE DRAGON!</div>
      <div style={styles.victoryEmoji}>🧙‍♀️✨🐉</div>
      <div style={styles.pixelBadge}>FINAL SCORE: {score}</div>
      <div style={styles.pixelBadge}>TOTAL POTIONS: {totalPotions}</div>
      <div style={styles.dialogTextSmall}>
        The kingdom is safe. The little witch wins!
      </div>
    </div>
  );
}

function MiniShell({ title, score, children }) {
  return (
    <div style={styles.miniRoot}>
      <div style={styles.hudRow}>
        <div style={styles.pixelBadge}>{title}</div>
        <div style={styles.pixelBadge}>SCORE: {score}</div>
      </div>
      {children}
    </div>
  );
}

const styles = {
  root: {
    minHeight: "100vh",
    background: "#090b16",
    color: "#fff7dc",
    fontFamily: PIXEL_FONT,
    imageRendering: "pixelated",
  },

  scene: {
    position: "relative",
    width: "100%",
    height: "100vh",
    overflow: "hidden",
    background: "#090b16",
  },

  fullBg: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    imageRendering: "pixelated",
  },

  introOverlay: {
    position: "absolute",
    inset: 0,
    background: "linear-gradient(to top, rgba(0,0,0,0.45), rgba(0,0,0,0.1))",
  },

  witchIntro: {
    position: "absolute",
    left: "18%",
    bottom: "18%",
    fontSize: "92px",
    filter: "drop-shadow(0 0 10px rgba(255,220,120,0.3))",
  },

  dialogBubble: {
    position: "absolute",
    right: "6%",
    bottom: "10%",
    width: "430px",
    maxWidth: "90vw",
    background: "#1a1630",
    border: "4px solid #f4d084",
    borderRadius: "18px",
    padding: "18px",
    boxShadow: "0 0 0 4px #5e3555 inset",
  },

  dialogTitle: {
    fontWeight: "bold",
    color: "#ffe38e",
    fontSize: "24px",
    marginBottom: "12px",
    textShadow: "2px 2px #3d2449",
  },

  dialogText: {
    whiteSpace: "pre-line",
    lineHeight: 1.6,
    fontSize: "17px",
    marginBottom: "14px",
  },

  dialogTextSmall: {
    whiteSpace: "pre-line",
    lineHeight: 1.5,
    fontSize: "18px",
    textAlign: "center",
    color: "#f7e8ba",
  },

  topHud: {
    position: "absolute",
    top: 18,
    left: "50%",
    transform: "translateX(-50%)",
    zIndex: 3,
  },

  mapShade: {
    position: "absolute",
    inset: 0,
    background: "rgba(20, 10, 35, 0.12)",
  },

  mapWitch: {
    position: "absolute",
    fontSize: "44px",
    zIndex: 5,
    transition: "all 1s cubic-bezier(.2,.9,.2,1)",
    filter: "drop-shadow(0 0 12px #fff1a8)",
  },

  levelMarker: {
    position: "absolute",
    width: 54,
    height: 54,
    marginLeft: -27,
    marginTop: -27,
    borderRadius: "50%",
    background: "rgba(20,18,50,0.72)",
    border: "4px solid #ffffff55",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "28px",
    fontWeight: "bold",
    color: "#ffe38e",
    zIndex: 4,
  },

  mapPanel: {
    position: "absolute",
    bottom: 24,
    left: "50%",
    transform: "translateX(-50%)",
    width: "min(620px, 92vw)",
    background: "rgba(15, 12, 38, 0.92)",
    border: "4px solid #f0cb77",
    borderRadius: "18px",
    padding: "18px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    alignItems: "center",
    zIndex: 6,
  },

  pixelTitle: {
    fontSize: "30px",
    fontWeight: "bold",
    color: "#ffe38e",
    textShadow: "2px 2px #41264f",
    textAlign: "center",
  },

  pixelTitleBig: {
    fontSize: "46px",
    fontWeight: "bold",
    color: "#ffe38e",
    textShadow: "3px 3px #41264f",
    textAlign: "center",
  },

  primaryBtn: {
    background: "#f0c76e",
    color: "#2b173f",
    border: "3px solid #6f445e",
    borderRadius: "12px",
    padding: "12px 20px",
    fontSize: "18px",
    fontWeight: "bold",
    cursor: "pointer",
    fontFamily: PIXEL_FONT,
  },

  miniRoot: {
    minHeight: "100vh",
    background:
      "radial-gradient(circle at top, #23173d 0%, #120d23 55%, #090b16 100%)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "18px",
    padding: "24px",
    boxSizing: "border-box",
  },

  hudRow: {
    display: "flex",
    gap: "14px",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
  },

  pixelBadge: {
    background: "#1e1536",
    border: "3px solid #f0cb77",
    borderRadius: "12px",
    padding: "10px 14px",
    color: "#ffe9a8",
    fontWeight: "bold",
    fontSize: "18px",
    textAlign: "center",
  },

  catcherArea: {
    position: "relative",
    width: "min(620px, 92vw)",
    height: "560px",
    background: "linear-gradient(to bottom, #11162f, #1f2c54, #33476a)",
    border: "4px solid #f0cb77",
    borderRadius: "18px",
    overflow: "hidden",
  },

  catcherStars: {
    position: "absolute",
    inset: 0,
    background:
      "radial-gradient(circle at 20% 15%, #fff8 0 1px, transparent 2px), radial-gradient(circle at 40% 10%, #fff8 0 1px, transparent 2px), radial-gradient(circle at 72% 18%, #fff8 0 1px, transparent 2px), radial-gradient(circle at 84% 8%, #fff8 0 1px, transparent 2px)",
    pointerEvents: "none",
  },

  fallingItem: {
    position: "absolute",
    fontSize: "34px",
    pointerEvents: "none",
  },

  witchBasket: {
    position: "absolute",
    bottom: 20,
    width: 72,
    textAlign: "center",
  },

  witchEmoji: {
    fontSize: "40px",
    lineHeight: 1,
  },

  basket: {
    fontSize: "36px",
    marginTop: -6,
  },

  readyBanner: {
    background: "#23411f",
    border: "3px solid #9cffae",
    borderRadius: "12px",
    padding: "12px 18px",
    color: "#d7ffe1",
    fontSize: "18px",
    fontWeight: "bold",
  },

  mazeGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(7, 64px)",
    gap: "6px",
    marginTop: "8px",
  },

  mazeCell: {
    width: 64,
    height: 64,
    border: "3px solid #7360aa",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "28px",
    borderRadius: "10px",
  },

  memoryGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 96px)",
    gap: "14px",
    marginTop: 8,
  },

  memoryCard: {
    width: 96,
    height: 110,
    borderRadius: "14px",
    border: "3px solid #d6b56d",
    fontSize: "34px",
    fontWeight: "bold",
    cursor: "pointer",
    fontFamily: PIXEL_FONT,
  },

  whackGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 120px)",
    gap: "18px",
    marginTop: 10,
  },

  whackHole: {
    width: 120,
    height: 100,
    borderRadius: "18px",
    border: "3px solid #3f294f",
    background: "#2a1d36",
    cursor: "pointer",
    padding: 0,
  },

  holeInner: {
    width: "100%",
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "42px",
  },

  numberGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 110px)",
    gap: "16px",
    marginTop: 10,
  },

  numberBtn: {
    width: 110,
    height: 110,
    borderRadius: "18px",
    border: "3px solid #f0cb77",
    background: "#2c2154",
    color: "#ffe8a9",
    fontSize: "34px",
    fontWeight: "bold",
    cursor: "pointer",
    fontFamily: PIXEL_FONT,
  },

  dragonArena: {
    position: "relative",
    width: "min(640px, 92vw)",
    height: "520px",
    borderRadius: "18px",
    overflow: "hidden",
    border: "4px solid #f0cb77",
    background:
      "linear-gradient(to bottom, #20122c 0%, #3a1c2b 45%, #1d0c12 100%)",
  },

  dungeonBg: {
    position: "absolute",
    inset: 0,
    background:
      "radial-gradient(circle at 50% 15%, rgba(255,120,60,0.18), transparent 18%), linear-gradient(to top, rgba(0,0,0,0.28), rgba(0,0,0,0.12))",
  },

  dragon: {
    position: "absolute",
    top: 56,
    left: "50%",
    transform: "translateX(-50%)",
    fontSize: "110px",
    filter: "drop-shadow(0 0 14px rgba(255,90,30,0.4))",
  },

  dragonHpBarWrap: {
    position: "absolute",
    top: 24,
    left: "50%",
    transform: "translateX(-50%)",
    width: "70%",
    height: 22,
    background: "#2d1730",
    border: "3px solid #ffd79d",
    borderRadius: "12px",
    overflow: "hidden",
  },

  dragonHpBar: {
    height: "100%",
    background: "linear-gradient(90deg, #ff7a61, #ffd56a)",
  },

  fireball: {
    position: "absolute",
    fontSize: "34px",
  },

  bossWitch: {
    position: "absolute",
    bottom: 26,
    fontSize: "52px",
    transition: "left 0.08s linear",
  },

  victoryWrap: {
    minHeight: "100vh",
    background:
      "radial-gradient(circle at top, #2f1b4d 0%, #120d23 56%, #090b16 100%)",
    display: "flex",
    flexDirection: "column",
    gap: "20px",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px",
  },

  victoryEmoji: {
    fontSize: "74px",
  },
};
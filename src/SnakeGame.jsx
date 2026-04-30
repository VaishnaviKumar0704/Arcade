import React, { useEffect, useRef, useState } from "react";
import classicCover from "./assets/classic.png";
import horrorCover from "./assets/horror.png";
import pinkCover from "./assets/pink.png";

const CANVAS_SIZE = 620;
const TILE_SIZE = 20;
const COLS = CANVAS_SIZE / TILE_SIZE;
const ROWS = CANVAS_SIZE / TILE_SIZE;

export default function SnakeGame() {
  const canvasRef = useRef(null);
  const gameLoopRef = useRef(null);
  const swordLoopRef = useRef(null);

  const [screen, setScreen] = useState("select");
  const [theme, setTheme] = useState("classic");
  const [score, setScore] = useState(0);
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState("Click a theme to start");

  const [snake, setSnake] = useState([
    { x: 8, y: 15 },
    { x: 7, y: 15 },
    { x: 6, y: 15 },
  ]);
  const [direction, setDirection] = useState({ x: 1, y: 0 });
  const [nextDirection, setNextDirection] = useState({ x: 1, y: 0 });
  const [food, setFood] = useState({ x: 12, y: 12 });
  const [sword, setSword] = useState(null);

  const snakeRef = useRef(snake);
  const directionRef = useRef(direction);
  const nextDirectionRef = useRef(nextDirection);
  const foodRef = useRef(food);
  const swordRef = useRef(sword);
  const themeRef = useRef(theme);
  const runningRef = useRef(running);

  useEffect(() => {
    snakeRef.current = snake;
  }, [snake]);

  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  useEffect(() => {
    nextDirectionRef.current = nextDirection;
  }, [nextDirection]);

  useEffect(() => {
    foodRef.current = food;
  }, [food]);

  useEffect(() => {
    swordRef.current = sword;
  }, [sword]);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    runningRef.current = running;
  }, [running]);

  const stopLoops = () => {
    clearInterval(gameLoopRef.current);
    clearInterval(swordLoopRef.current);
  };

  const isOnSnake = (x, y, body = snakeRef.current) => {
    return body.some((part) => part.x === x && part.y === y);
  };

  const getRandomFreeCell = (body = snakeRef.current, blocked = []) => {
    let pos;
    do {
      pos = {
        x: Math.floor(Math.random() * COLS),
        y: Math.floor(Math.random() * ROWS),
      };
    } while (
      isOnSnake(pos.x, pos.y, body) ||
      blocked.some((cell) => cell && cell.x === pos.x && cell.y === pos.y)
    );
    return pos;
  };

  const resetGameState = (selectedTheme) => {
    const initialSnake = [
      { x: 8, y: 15 },
      { x: 7, y: 15 },
      { x: 6, y: 15 },
    ];

    setSnake(initialSnake);
    setDirection({ x: 1, y: 0 });
    setNextDirection({ x: 1, y: 0 });
    setFood({ x: 12, y: 12 });
    setSword(selectedTheme === "horror" ? { x: 20, y: 8 } : null);
    setScore(0);
    setMessage("Use Arrow Keys to Play");
  };

  const startSelectedTheme = (selectedTheme) => {
    stopLoops();

    setTheme(selectedTheme);
    resetGameState(selectedTheme);
    setScreen("play");
    setRunning(true);

    gameLoopRef.current = setInterval(() => {
      stepGame();
    }, selectedTheme === "horror" ? 105 : 120);

    if (selectedTheme === "horror") {
      swordLoopRef.current = setInterval(() => {
        moveSword();
      }, 2500);
    }
  };

  const backToSelection = () => {
    stopLoops();
    setRunning(false);
    setScreen("select");
    setMessage("Click a theme to start");
  };

  const endGame = (reason) => {
    stopLoops();
    setRunning(false);
    setMessage(reason);
  };

  const moveSword = () => {
    if (themeRef.current !== "horror" || !runningRef.current) return;

    const newSword = getRandomFreeCell(snakeRef.current, [foodRef.current]);
    setSword(newSword);
  };

  const stepGame = () => {
    const currentSnake = snakeRef.current;
    const currentDir = nextDirectionRef.current;
    const currentFood = foodRef.current;
    const currentSword = swordRef.current;
    const currentTheme = themeRef.current;

    setDirection(currentDir);

    const head = {
      x: currentSnake[0].x + currentDir.x,
      y: currentSnake[0].y + currentDir.y,
    };

    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
      endGame("Game Over - You hit the wall");
      return;
    }

    if (currentSnake.some((part) => part.x === head.x && part.y === head.y)) {
      endGame("Game Over - You hit yourself");
      return;
    }

    if (
      currentTheme === "horror" &&
      currentSword &&
      head.x === currentSword.x &&
      head.y === currentSword.y
    ) {
      endGame("Game Over - You touched the sword");
      return;
    }

    let newSnake = [head, ...currentSnake];

    if (head.x === currentFood.x && head.y === currentFood.y) {
      setScore((prev) => prev + 1);
      const newFood = getRandomFreeCell(
        newSnake,
        currentTheme === "horror" ? [currentSword] : []
      );
      setFood(newFood);
    } else {
      newSnake.pop();
    }

    setSnake(newSnake);
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      if (!runningRef.current) return;

      const dir = directionRef.current;

      if (e.key === "ArrowUp" && dir.y !== 1) {
        setNextDirection({ x: 0, y: -1 });
      } else if (e.key === "ArrowDown" && dir.y !== -1) {
        setNextDirection({ x: 0, y: 1 });
      } else if (e.key === "ArrowLeft" && dir.x !== 1) {
        setNextDirection({ x: -1, y: 0 });
      } else if (e.key === "ArrowRight" && dir.x !== -1) {
        setNextDirection({ x: 1, y: 0 });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    drawGame();
  }, [snake, food, sword, theme, running, message, score, screen]);

  useEffect(() => {
    return () => stopLoops();
  }, []);

  const drawBackground = (ctx) => {
    if (theme === "classic") {
      ctx.fillStyle = "#7a5430";
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          if ((x + y) % 2 === 0) {
            ctx.fillStyle = "rgba(255,255,255,0.04)";
            ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
          }
        }
      }
    } else if (theme === "horror") {
      const grad = ctx.createLinearGradient(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      grad.addColorStop(0, "#220000");
      grad.addColorStop(0.45, "#6d0d0d");
      grad.addColorStop(1, "#b11919");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      ctx.fillStyle = "rgba(0,0,0,0.12)";
      for (let i = 0; i < 60; i++) {
        ctx.fillRect((i * 31) % CANVAS_SIZE, (i * 47) % CANVAS_SIZE, 100, 2);
      }
    } else {
      const grad = ctx.createLinearGradient(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      grad.addColorStop(0, "#ffd9ef");
      grad.addColorStop(0.5, "#ffd0ea");
      grad.addColorStop(1, "#fff0f8");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          if ((x + y) % 2 === 0) {
            ctx.fillStyle = "rgba(255,255,255,0.16)";
            ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
          }
        }
      }
    }
  };

  const drawSnakePart = (ctx, part, index) => {
    const x = part.x * TILE_SIZE;
    const y = part.y * TILE_SIZE;
    const cx = x + TILE_SIZE / 2;
    const cy = y + TILE_SIZE / 2;

    if (theme === "classic") {
      ctx.beginPath();
      ctx.fillStyle = index === 0 ? "#4b9d39" : "#6db74d";
      ctx.arc(cx, cy, index === 0 ? 9 : 8, 0, Math.PI * 2);
      ctx.fill();

      if (index === 0) {
        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(x + 7, y + 8, 2.2, 0, Math.PI * 2);
        ctx.arc(x + 13, y + 8, 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#111";
        ctx.beginPath();
        ctx.arc(x + 7, y + 8, 1, 0, Math.PI * 2);
        ctx.arc(x + 13, y + 8, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme === "horror") {
      ctx.fillStyle = index === 0 ? "#f5efe4" : "#ddd5c8";
      roundRect(ctx, x + 2, y + 3, TILE_SIZE - 4, TILE_SIZE - 6, 5);
      ctx.fill();

      ctx.strokeStyle = "#a39b91";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 5, y + 6);
      ctx.lineTo(x + 15, y + 14);
      ctx.moveTo(x + 15, y + 6);
      ctx.lineTo(x + 5, y + 14);
      ctx.stroke();

      if (index === 0) {
        ctx.fillStyle = "#250000";
        ctx.beginPath();
        ctx.arc(x + 7, y + 8, 1.8, 0, Math.PI * 2);
        ctx.arc(x + 13, y + 8, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const grad = ctx.createLinearGradient(x, y, x + TILE_SIZE, y + TILE_SIZE);
      grad.addColorStop(0, "#6f38ff");
      grad.addColorStop(0.5, "#4f78ff");
      grad.addColorStop(1, "#6ed3ff");

      ctx.fillStyle = grad;
      roundRect(ctx, x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2, 8);
      ctx.fill();

      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 1;
      roundRect(ctx, x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2, 8);
      ctx.stroke();

      if (index === 0) {
        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(x + 7, y + 8, 2, 0, Math.PI * 2);
        ctx.arc(x + 13, y + 8, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#2e2b66";
        ctx.beginPath();
        ctx.arc(x + 7, y + 8, 1, 0, Math.PI * 2);
        ctx.arc(x + 13, y + 8, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  const drawFood = (ctx) => {
    const x = food.x * TILE_SIZE;
    const y = food.y * TILE_SIZE;

    if (theme === "classic") {
      const cx = x + 10;
      const cy = y + 11;

      ctx.fillStyle = "#db2525";
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#8b1111";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.strokeStyle = "#3e7f20";
      ctx.beginPath();
      ctx.moveTo(cx, y + 5);
      ctx.lineTo(cx + 1, y + 2);
      ctx.stroke();

      ctx.fillStyle = "#59b24d";
      ctx.beginPath();
      ctx.ellipse(cx + 4, y + 6, 4, 2, -0.7, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme === "horror") {
      ctx.strokeStyle = "#f2e8d8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 10);
      ctx.lineTo(x + 16, y + 10);
      ctx.stroke();

      ctx.fillStyle = "#f2e8d8";
      ctx.beginPath();
      ctx.arc(x + 4, y + 10, 3, 0, Math.PI * 2);
      ctx.arc(x + 16, y + 10, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "#8c5a3d";
      ctx.fillRect(x + 9, y + 10, 2, 7);

      const petals = [
        [10, 6],
        [6, 10],
        [14, 10],
        [8, 13],
        [12, 13],
      ];

      ctx.fillStyle = "#ffb6d9";
      petals.forEach(([px, py]) => {
        ctx.beginPath();
        ctx.ellipse(x + px, y + py, 3.2, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = "#ff6ab8";
      ctx.beginPath();
      ctx.arc(x + 10, y + 10, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const drawSword = (ctx) => {
    if (theme !== "horror" || !sword) return;

    const x = sword.x * TILE_SIZE;
    const y = sword.y * TILE_SIZE;

    ctx.save();
    ctx.translate(x + TILE_SIZE / 2, y + TILE_SIZE / 2);
    ctx.rotate(Math.PI / 4);

    ctx.fillStyle = "#dfdfdf";
    ctx.fillRect(-2, -10, 4, 16);

    ctx.fillStyle = "#4b2222";
    ctx.fillRect(-6, 5, 12, 4);

    ctx.fillStyle = "#704040";
    ctx.fillRect(-3, 8, 6, 5);

    ctx.restore();
  };

  const drawOverlayIfStopped = (ctx) => {
    if (running) return;

    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.font = "bold 42px Arial";
    ctx.fillText("Snake Game", CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 20);

    ctx.font = "20px Arial";
    ctx.fillText(message, CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 20);
  };

  const drawGame = () => {
    const canvas = canvasRef.current;
    if (!canvas || screen !== "play") return;

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    drawBackground(ctx);
    drawSword(ctx);
    drawFood(ctx);
    snake.forEach((part, index) => drawSnakePart(ctx, part, index));
    drawOverlayIfStopped(ctx);
  };

  if (screen === "select") {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "radial-gradient(circle at top, #4a1f0f 0%, #1a0905 75%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "28px",
          color: "white",
          padding: "30px",
        }}
      >
        <h1 style={{ fontSize: "64px", margin: 0, color: "#f7d2a7" }}>Snake Dreams</h1>
        <p style={{ fontSize: "26px", margin: 0, color: "#f1cfb4" }}>
          Choose a theme to play
        </p>

        <div
          style={{
            display: "flex",
            gap: "26px",
            flexWrap: "wrap",
            justifyContent: "center",
          }}
        >
          <img
            src={classicCover}
            alt="Classic Theme"
            onClick={() => startSelectedTheme("classic")}
            style={coverStyle}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-8px) scale(1.03)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0) scale(1)";
            }}
          />

          <img
            src={horrorCover}
            alt="Horror Theme"
            onClick={() => startSelectedTheme("horror")}
            style={coverStyle}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-8px) scale(1.03)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0) scale(1)";
            }}
          />

          <img
            src={pinkCover}
            alt="Cute Pink Theme"
            onClick={() => startSelectedTheme("pink")}
            style={coverStyle}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-8px) scale(1.03)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0) scale(1)";
            }}
          />
        </div>

        <div style={{ fontSize: "22px", color: "#f1cfb4", textAlign: "center" }}>
          Click any theme card to open the game
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #1b1b1b, #2a2a2a)",
        color: "white",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "20px",
      }}
    >
      <div
        style={{
          width: "min(96vw, 980px)",
          display: "grid",
          gridTemplateColumns: "280px 1fr",
          gap: "20px",
          background: "rgba(255,255,255,0.08)",
          padding: "20px",
          borderRadius: "24px",
          boxShadow: "0 18px 50px rgba(0,0,0,0.35)",
        }}
      >
        <div
          style={{
            background: "rgba(255,255,255,0.08)",
            borderRadius: "20px",
            padding: "18px",
          }}
        >
          <h1 style={{ marginTop: 0 }}>Snake Dreams</h1>
          <p style={{ fontSize: "14px", opacity: 0.9, lineHeight: 1.5 }}>
            Theme: <b>{theme === "pink" ? "Cute Pink" : capitalize(theme)}</b>
          </p>

          <div
            style={{
              background: "rgba(255,255,255,0.08)",
              borderRadius: "16px",
              padding: "12px",
              marginBottom: "12px",
            }}
          >
            <div style={{ fontSize: "12px", opacity: 0.7 }}>Score</div>
            <div style={{ fontSize: "24px", fontWeight: "bold" }}>{score}</div>
          </div>

          <div style={{ display: "grid", gap: "10px" }}>
            <button
              onClick={() => startSelectedTheme(theme)}
              style={actionBtn("linear-gradient(135deg, #4facfe, #00f2fe)", "white")}
            >
              Restart
            </button>

            <button
              onClick={backToSelection}
              style={actionBtn("linear-gradient(135deg, #ff9a9e, #fecfef)", "#6a234f")}
            >
              Back to Theme Selection
            </button>
          </div>

          <div style={{ marginTop: "16px", fontSize: "13px", lineHeight: 1.6 }}>
            <b>Controls</b>
            <br />
            Arrow keys → move
            <br />
            <br />
            <b>Special</b>
            <br />
            Horror theme sword changes position every few seconds.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_SIZE}
            height={CANVAS_SIZE}
            style={{
              width: "min(92vw, 620px)",
              height: "min(92vw, 620px)",
              borderRadius: "24px",
              boxShadow: "0 20px 45px rgba(0,0,0,0.35)",
              background: "#222",
            }}
          />
        </div>
      </div>
    </div>
  );
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function actionBtn(background, color) {
  return {
    border: "none",
    borderRadius: "14px",
    padding: "12px",
    fontWeight: "bold",
    cursor: "pointer",
    background,
    color,
    fontSize: "14px",
  };
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const coverStyle = {
  width: "330px",
  height: "470px",
  objectFit: "cover",
  borderRadius: "22px",
  cursor: "pointer",
  boxShadow: "0 16px 40px rgba(0,0,0,0.45)",
  transition: "transform 0.2s ease",
};
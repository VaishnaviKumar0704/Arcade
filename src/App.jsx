import { useState } from "react";
import CannonDuelGame from "./CannonDuel";
import WumpusWorld from "./WumpusWorld";
import SnakeGame from "./SnakeGame";
import WitchGame from "./WitchGame";
import Skullbound from "./Skullbound";
import NeonDash from "./NeonDash";
import LaserBots from "./LaserBots";

const games = [
  {
    id: "wumpus",
    title: "Wumpus World",
    emoji: "👾",
    desc: "Explore caves, collect gold, survive danger.",
    gradient: "linear-gradient(135deg, #6b3f1d, #1b0f08)",
  },
  {
    id: "cannon",
    title: "Cannon Duel",
    emoji: "💥",
    desc: "Aim, charge, and defeat your opponent.",
    gradient: "linear-gradient(135deg, #7a2e1f, #1b0805)",
  },
  {
    id: "snake",
    title: "Snake Game",
    emoji: "🐍",
    desc: "Eat, grow, dodge, and beat your score.",
    gradient: "linear-gradient(135deg, #236b3b, #071b0d)",
  },
  {
    id: "witch",
    title: "Witch Game",
    emoji: "🧙‍♀️",
    desc: "Potion levels, mini games, and magic.",
    gradient: "linear-gradient(135deg, #5b2a86, #10051c)",
  },
  {
    id: "skull",
    title: "Skullbound",
    emoji: "💀",
    desc: "Dark platform adventure with spooky vibes.",
    gradient: "linear-gradient(135deg, #4b4b4b, #080808)",
  },
  {
    id: "neon",
    title: "NeonDash",
    emoji: "⚡",
    desc: "Fast neon movement and glowing obstacles.",
    gradient: "linear-gradient(135deg, #123cff, #09051f)",
  },
  {
    id: "laserbots",
    title: "LaserBots",
    emoji: "🤖",
    desc: "Mirror logic, lasers, and robot puzzles.",
    gradient: "linear-gradient(135deg, #0abdc6, #07151f)",
  },
];

export default function App() {
  const [game, setGame] = useState(null);

  const renderBackButton = () => (
    <div style={backWrapper}>
      <button onClick={() => setGame(null)} style={backBtn}>
        ← Back to Arcade
      </button>
    </div>
  );

  if (game === "cannon") {
    return (
      <div style={pageBg}>
        {renderBackButton()}
        <CannonDuelGame />
      </div>
    );
  }

  if (game === "wumpus") {
    return (
      <div style={pageBg}>
        {renderBackButton()}
        <WumpusWorld />
      </div>
    );
  }

  if (game === "snake") {
    return (
      <div style={pageBg}>
        {renderBackButton()}
        <SnakeGame />
      </div>
    );
  }

  if (game === "witch") {
    return (
      <div style={witchPageBg}>
        {renderBackButton()}
        <WitchGame />
      </div>
    );
  }

  if (game === "skull") {
    return (
      <div style={witchPageBg}>
        {renderBackButton()}
        <Skullbound />
      </div>
    );
  }

  if (game === "neon") {
    return (
      <div style={neonPageBg}>
        {renderBackButton()}
        <NeonDash />
      </div>
    );
  }

  if (game === "laserbots") {
    return (
      <div style={neonPageBg}>
        {renderBackButton()}
        <LaserBots />
      </div>
    );
  }

  return (
    <div style={homePage}>
      <div style={glowCircleOne}></div>
      <div style={glowCircleTwo}></div>

      <div style={arcadeShell}>
        <div style={header}>
          <div style={miniTag}>INSERT COIN • PRESS PLAY • LEVEL UP</div>
          <h1 style={title}>🕹️ Pixel Arcade</h1>
          <p style={subtitle}>
            Choose your game and enter the arena
          </p>
        </div>

        <div style={cardsGrid}>
          {games.map((item) => (
            <button
              key={item.id}
              onClick={() => setGame(item.id)}
              style={{
                ...gameCard,
                background: item.gradient,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "translateY(-8px) scale(1.03)";
                e.currentTarget.style.boxShadow =
                  "0 0 28px rgba(255, 194, 87, 0.5)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0) scale(1)";
                e.currentTarget.style.boxShadow =
                  "0 12px 28px rgba(0,0,0,0.45)";
              }}
            >
              <div style={cardImage}>
                <span style={cardEmoji}>{item.emoji}</span>
              </div>

              <div style={cardContent}>
                <h2 style={cardTitle}>{item.title}</h2>
                <p style={cardDesc}>{item.desc}</p>
                <div style={playPill}>▶ PLAY NOW</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const pageBg = {
  minHeight: "100vh",
  width: "100%",
  background: "linear-gradient(135deg, #1e0b00, #120700)",
  position: "relative",
  overflow: "hidden",
};

const witchPageBg = {
  minHeight: "100vh",
  width: "100%",
  background: "#090b16",
  position: "relative",
  overflow: "hidden",
};

const neonPageBg = {
  minHeight: "100vh",
  width: "100%",
  background: "linear-gradient(135deg, #050816, #0b1026)",
  position: "relative",
  overflow: "hidden",
};

const backWrapper = {
  padding: "20px",
  position: "absolute",
  top: 0,
  left: 0,
  zIndex: 100,
};

const backBtn = {
  padding: "12px 22px",
  borderRadius: "18px",
  border: "2px solid rgba(255,255,255,0.25)",
  cursor: "pointer",
  fontWeight: "bold",
  fontSize: "16px",
  background: "linear-gradient(135deg, #ff9f1c, #c86b1c)",
  color: "white",
  boxShadow: "0 0 18px rgba(255, 159, 28, 0.45)",
};

const homePage = {
  minHeight: "100vh",
  width: "100%",
  color: "white",
  background:
    "radial-gradient(circle at top, #3b0f5f 0%, #180622 35%, #07020d 100%)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  padding: "35px",
  position: "relative",
  overflow: "hidden",
  boxSizing: "border-box",
};

const glowCircleOne = {
  position: "absolute",
  width: "360px",
  height: "360px",
  borderRadius: "50%",
  background: "rgba(255, 0, 153, 0.18)",
  filter: "blur(40px)",
  top: "-80px",
  left: "-80px",
};

const glowCircleTwo = {
  position: "absolute",
  width: "420px",
  height: "420px",
  borderRadius: "50%",
  background: "rgba(0, 221, 255, 0.16)",
  filter: "blur(45px)",
  bottom: "-100px",
  right: "-100px",
};

const arcadeShell = {
  width: "min(96vw, 1250px)",
  minHeight: "85vh",
  background: "rgba(5, 5, 18, 0.78)",
  border: "2px solid rgba(255,255,255,0.12)",
  borderRadius: "34px",
  padding: "34px",
  boxShadow:
    "0 0 35px rgba(255, 0, 153, 0.22), inset 0 0 40px rgba(0, 221, 255, 0.08)",
  backdropFilter: "blur(10px)",
  position: "relative",
  zIndex: 2,
  boxSizing: "border-box",
};

const header = {
  textAlign: "center",
  marginBottom: "34px",
};

const miniTag = {
  display: "inline-block",
  padding: "8px 16px",
  borderRadius: "999px",
  background: "rgba(255,255,255,0.08)",
  border: "1px solid rgba(255,255,255,0.16)",
  color: "#ffd166",
  fontSize: "13px",
  letterSpacing: "2px",
  fontWeight: "bold",
  marginBottom: "14px",
};

const title = {
  fontSize: "clamp(42px, 7vw, 82px)",
  margin: "0",
  fontWeight: "900",
  letterSpacing: "1px",
  textShadow:
    "0 0 14px rgba(255, 255, 255, 0.4), 0 0 28px rgba(255, 0, 153, 0.45)",
};

const subtitle = {
  fontSize: "clamp(18px, 2.5vw, 28px)",
  marginTop: "12px",
  color: "#d8d7ff",
};

const cardsGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
  gap: "22px",
};

const gameCard = {
  minHeight: "280px",
  borderRadius: "28px",
  border: "2px solid rgba(255,255,255,0.16)",
  padding: "0",
  overflow: "hidden",
  color: "white",
  cursor: "pointer",
  boxShadow: "0 12px 28px rgba(0,0,0,0.45)",
  transition: "0.25s ease",
  textAlign: "left",
};

const cardImage = {
  height: "135px",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  background:
    "radial-gradient(circle, rgba(255,255,255,0.18), rgba(255,255,255,0.02))",
  borderBottom: "1px solid rgba(255,255,255,0.16)",
};

const cardEmoji = {
  fontSize: "72px",
  filter: "drop-shadow(0 0 12px rgba(255,255,255,0.45))",
};

const cardContent = {
  padding: "20px",
};

const cardTitle = {
  margin: "0 0 10px 0",
  fontSize: "25px",
};

const cardDesc = {
  margin: "0 0 18px 0",
  color: "rgba(255,255,255,0.78)",
  lineHeight: "1.4",
  fontSize: "14px",
};

const playPill = {
  display: "inline-block",
  padding: "9px 13px",
  borderRadius: "999px",
  background: "rgba(0,0,0,0.35)",
  border: "1px solid rgba(255,255,255,0.18)",
  fontSize: "12px",
  fontWeight: "900",
  letterSpacing: "1px",
};
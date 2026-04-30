import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.post("/api/ai-assistant", async (req, res) => {
  try {
    const { type, game, gameState, instruction } = req.body;

    const response = await client.responses.create({
      model: "gpt-4.1-mini",
      instructions: `
You are a fair AI assistant for a Wumpus World game.
Your job is to help the player without cheating.

Rules:
- Do not reveal exact hidden pit, gold, or Wumpus locations.
- Give short answers.
- Give strategy based only on visible game state.
- If asked for a hint, make it non-spoiler.
- Keep the game challenging.
`,
      input: `
Request type: ${type}
Game: ${game}
Instruction: ${instruction}

Current game state:
${JSON.stringify(gameState, null, 2)}
`,
    });

    res.json({
      reply: response.output_text,
    });
  } catch (error) {
    console.error("OpenAI error:", error);
    res.status(500).json({
      reply: "AI assistant is unavailable right now. Please try again.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`AI backend running on http://localhost:${PORT}`);
});
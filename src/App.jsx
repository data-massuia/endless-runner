import { useState, useEffect, useRef, useCallback } from "react";
import { db } from "./firebase";
import {
  collection,
  addDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import {
  createGameState,
  update,
  draw,
  handleInput,
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
} from "./game/engine";

function App() {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const animFrameRef = useRef(null);

  const [screen, setScreen] = useState("menu"); // menu, playing, gameOver
  const [playerName, setPlayerName] = useState("");
  const [finalScore, setFinalScore] = useState(0);
  const [finalCoins, setFinalCoins] = useState(0);
  const [finalDistance, setFinalDistance] = useState(0);
  const [leaderboard, setLeaderboard] = useState([]);
  const [scoreSaved, setScoreSaved] = useState(false);

  // ---- FIREBASE REAL-TIME LEADERBOARD (from Project 9!) ----
  useEffect(() => {
    const q = query(
      collection(db, "runner_scores"),
      orderBy("score", "desc"),
      limit(10)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLeaderboard(
        snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
      );
    });
    return () => unsubscribe();
  }, []);

  // ---- START GAME ----
  function startGame() {
    if (!playerName.trim()) return;
    gameRef.current = createGameState();
    setScoreSaved(false);
    setScreen("playing");
  }

  // ---- GAME LOOP (Canvas — from Project 3!) ----
  useEffect(() => {
    if (screen !== "playing") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    function loop() {
      const state = gameRef.current;
      if (!state) return;

      update(state);
      draw(ctx, state);

      if (state.gameOver) {
        setFinalScore(state.score);
        setFinalCoins(state.coins);
        setFinalDistance(Math.floor(state.distance));
        setScreen("gameOver");
        saveScore(state.score, state.coins, Math.floor(state.distance));
        return;
      }

      animFrameRef.current = requestAnimationFrame(loop);
    }

    animFrameRef.current = requestAnimationFrame(loop);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [screen]);

  // ---- KEYBOARD INPUT ----
  const onKeyDown = useCallback((e) => {
    if (!gameRef.current) return;
    switch (e.key) {
      case "ArrowLeft":
      case "a":
        handleInput(gameRef.current, "left");
        break;
      case "ArrowRight":
      case "d":
        handleInput(gameRef.current, "right");
        break;
      case "ArrowUp":
      case "w":
      case " ":
        e.preventDefault();
        handleInput(gameRef.current, "jump");
        break;
      case "ArrowDown":
      case "s":
        handleInput(gameRef.current, "slide");
        break;
    }
  }, []);

  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onKeyDown]);

  // ---- TOUCH INPUT (swipe detection) ----
  const touchStartRef = useRef(null);

  useEffect(() => {
    function onTouchStart(e) {
      touchStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
    }

    function onTouchEnd(e) {
      if (!touchStartRef.current || !gameRef.current) return;
      const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
      const dy = e.changedTouches[0].clientY - touchStartRef.current.y;

      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      if (absDx > 30 || absDy > 30) {
        if (absDx > absDy) {
          handleInput(gameRef.current, dx > 0 ? "right" : "left");
        } else {
          handleInput(gameRef.current, dy > 0 ? "slide" : "jump");
        }
      }
      touchStartRef.current = null;
    }

    window.addEventListener("touchstart", onTouchStart);
    window.addEventListener("touchend", onTouchEnd);
    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, []);

  // ---- SAVE SCORE TO FIREBASE ----
  async function saveScore(score, coins, distance) {
    try {
      await addDoc(collection(db, "runner_scores"), {
        name: playerName.trim(),
        score,
        coins,
        distance,
        createdAt: serverTimestamp(),
      });
      setScoreSaved(true);
    } catch (error) {
      console.error("Error saving score:", error);
    }
  }

  // ---- LIVE HUD (reads from gameRef during gameplay) ----
  const [hudData, setHudData] = useState({ score: 0, coins: 0, distance: 0, speed: 4, shield: false, magnet: false, multiplier: 1 });
  useEffect(() => {
    if (screen !== "playing") return;
    const interval = setInterval(() => {
      const s = gameRef.current;
      if (s) {
        setHudData({
          score: s.score,
          coins: s.coins,
          distance: Math.floor(s.distance),
          speed: s.speed.toFixed(1),
          shield: s.shield,
          magnet: s.magnet,
          multiplier: s.multiplier,
        });
      }
    }, 100);
    return () => clearInterval(interval);
  }, [screen]);

  const medals = ["🥇", "🥈", "🥉"];

  // ===========================
  // RENDER
  // ===========================
  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 flex flex-col items-center justify-center p-4">
      {/* ---- MENU ---- */}
      {screen === "menu" && (
        <div className="w-full max-w-md space-y-6 text-center">
          <div className="text-6xl mb-2">🚀</div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
            Endless Runner
          </h1>
          <p className="text-slate-400">
            Dodge obstacles, collect coins, and race for the leaderboard!
          </p>

          <div className="space-y-2 text-sm text-slate-500">
            <p>⬅️➡️ Switch lanes &nbsp; ⬆️ Jump &nbsp; ⬇️ Slide</p>
            <p>🛡 Shield &nbsp; 🧲 Magnet &nbsp; x2 Multiplier &nbsp; ⚡ Speed</p>
          </div>

          <input
            type="text"
            placeholder="Enter your name"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && startGame()}
            className="w-full p-4 bg-slate-800 border-2 border-slate-700 rounded-xl text-center text-lg
                       focus:border-cyan-400 focus:outline-none"
          />

          <button
            onClick={startGame}
            disabled={!playerName.trim()}
            className="w-full py-4 bg-cyan-500 text-slate-900 font-bold rounded-xl text-lg
                       hover:bg-cyan-400 transition-colors cursor-pointer
                       disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Start Running
          </button>

          {/* Leaderboard */}
          <Leaderboard scores={leaderboard} medals={medals} />
        </div>
      )}

      {/* ---- PLAYING ---- */}
      {screen === "playing" && (
        <div className="relative">
          {/* HUD overlay */}
          <div className="absolute top-2 left-2 right-2 z-10 flex justify-between items-start pointer-events-none">
            <div className="bg-black/50 rounded-lg px-3 py-1.5 backdrop-blur-sm">
              <p className="text-xs text-slate-400">Score</p>
              <p className="text-lg font-bold text-cyan-400">{hudData.score.toLocaleString()}</p>
            </div>
            <div className="flex gap-2">
              {hudData.shield && (
                <span className="bg-emerald-500/30 text-emerald-300 px-2 py-1 rounded text-xs font-bold">🛡 Shield</span>
              )}
              {hudData.magnet && (
                <span className="bg-purple-500/30 text-purple-300 px-2 py-1 rounded text-xs font-bold">🧲 Magnet</span>
              )}
              {hudData.multiplier > 1 && (
                <span className="bg-orange-500/30 text-orange-300 px-2 py-1 rounded text-xs font-bold">x{hudData.multiplier}</span>
              )}
            </div>
            <div className="bg-black/50 rounded-lg px-3 py-1.5 backdrop-blur-sm text-right">
              <p className="text-xs text-slate-400">Coins</p>
              <p className="text-lg font-bold text-yellow-400">🪙 {hudData.coins}</p>
            </div>
          </div>

          {/* Distance + Speed at bottom */}
          <div className="absolute bottom-2 left-2 right-2 z-10 flex justify-between pointer-events-none">
            <span className="bg-black/50 rounded px-2 py-1 text-xs text-slate-400 backdrop-blur-sm">
              {hudData.distance}m
            </span>
            <span className="bg-black/50 rounded px-2 py-1 text-xs text-slate-400 backdrop-blur-sm">
              Speed: {hudData.speed}
            </span>
          </div>

          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="rounded-xl border border-slate-700 block"
          />
        </div>
      )}

      {/* ---- GAME OVER ---- */}
      {screen === "gameOver" && (
        <div className="w-full max-w-md space-y-6 text-center">
          <div className="text-5xl">💥</div>
          <h2 className="text-3xl font-bold text-red-400">Game Over</h2>

          <div className="grid grid-cols-3 gap-4">
            <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
              <p className="text-xs text-slate-500 uppercase">Score</p>
              <p className="text-2xl font-bold text-cyan-400">{finalScore.toLocaleString()}</p>
            </div>
            <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
              <p className="text-xs text-slate-500 uppercase">Coins</p>
              <p className="text-2xl font-bold text-yellow-400">{finalCoins}</p>
            </div>
            <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
              <p className="text-xs text-slate-500 uppercase">Distance</p>
              <p className="text-2xl font-bold text-emerald-400">{finalDistance}m</p>
            </div>
          </div>

          <p className="text-sm text-slate-500">
            {scoreSaved ? "✅ Score saved to leaderboard!" : "⏳ Saving..."}
          </p>

          <div className="flex gap-4">
            <button
              onClick={startGame}
              className="flex-1 py-3 bg-cyan-500 text-slate-900 font-bold rounded-xl
                         hover:bg-cyan-400 transition-colors cursor-pointer"
            >
              Run Again
            </button>
            <button
              onClick={() => setScreen("menu")}
              className="flex-1 py-3 border-2 border-slate-700 text-slate-400 font-bold rounded-xl
                         hover:border-slate-500 transition-colors cursor-pointer"
            >
              Menu
            </button>
          </div>

          <Leaderboard scores={leaderboard} medals={medals} highlight={playerName.trim()} />
        </div>
      )}
    </div>
  );
}

// ---- LEADERBOARD COMPONENT ----
function Leaderboard({ scores, medals, highlight }) {
  if (scores.length === 0) {
    return (
      <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700 text-center">
        <p className="text-slate-500">No scores yet. Be the first!</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden">
      <h2 className="text-center font-bold text-sm uppercase text-slate-500 py-3 border-b border-slate-700">
        Top 10 Leaderboard
      </h2>
      <div className="divide-y divide-slate-700/50">
        {scores.map((score, i) => (
          <div
            key={score.id}
            className={`flex items-center gap-3 px-4 py-2.5 ${
              highlight && score.name === highlight ? "bg-cyan-500/10" : ""
            }`}
          >
            <span className="w-8 text-center text-lg">
              {medals[i] || <span className="text-slate-600 text-sm">{i + 1}</span>}
            </span>
            <span className="flex-1 font-semibold truncate">{score.name}</span>
            <span className="text-cyan-400 font-bold text-sm">{score.score.toLocaleString()}</span>
            <span className="text-slate-500 text-xs w-12 text-right">{score.distance}m</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;

"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Phase = "menu" | "battle" | "reward" | "gameover";

type Card = {
  id: string;
  name: string;
  type: string;
  description: string;
  icon: string;
};

const TEXTS = [
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
  "Praesent commodo cursus magna vel scelerisque nisl consectetur et.",
  "Curabitur blandit tempus porttitor maecenas faucibus mollis interdum.",
  "Donec ullamcorper nulla non metus auctor fringilla aenean lacinia.",
  "Nullam quis risus eget urna mollis ornare vel eu leo integer.",
  "Aenean eu leo quam pellentesque ornare sem lacinia quam venenatis.",
];

const ALL_CARDS: Card[] = [
  { id: "rapid", name: "Rapid Fingers", type: "POWER", description: "+15% attack from WPM", icon: ">>" },
  { id: "perfect", name: "Perfect Strike", type: "CRITICAL", description: "+20% damage on full accuracy", icon: "✦" },
  { id: "second", name: "Second Chance", type: "DEFENSE", description: "Ignore the first enemy hit", icon: "◆" },
  { id: "heart", name: "Iron Resolve", type: "VITALITY", description: "+25 maximum HP and heal", icon: "+" },
  { id: "combo", name: "Rune Combo", type: "POWER", description: "+2 damage for every 10 characters", icon: "×" },
];

export default function Home() {
  const [phase, setPhase] = useState<Phase>("menu");
  const [stage, setStage] = useState(1);
  const [text, setText] = useState(TEXTS[0]);
  const [input, setInput] = useState("");
  const [playerHp, setPlayerHp] = useState(100);
  const [playerMaxHp, setPlayerMaxHp] = useState(100);
  const [enemyHp, setEnemyHp] = useState(70);
  const [enemyMaxHp, setEnemyMaxHp] = useState(70);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [errors, setErrors] = useState(0);
  const [damageFlash, setDamageFlash] = useState(false);
  const [cards, setCards] = useState<string[]>([]);
  const [bestStage, setBestStage] = useState(0);
  const [bestWpm, setBestWpm] = useState(0);
  const [rewardCards, setRewardCards] = useState<Card[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setBestStage(Number(localStorage.getItem("typebound-best-stage") || 0));
      setBestWpm(Number(localStorage.getItem("typebound-best-wpm") || 0));
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!startedAt || phase !== "battle") return;
    const timer = window.setInterval(() => setElapsed((Date.now() - startedAt) / 1000), 100);
    return () => window.clearInterval(timer);
  }, [startedAt, phase]);

  useEffect(() => {
    if (phase !== "battle" || !startedAt) return;
    const enemyAttack = window.setInterval(() => {
      setPlayerHp((hp) => {
        if (cards.includes("second")) {
          setCards((owned) => owned.filter((card) => card !== "second"));
          return hp;
        }
        const damage = 5 + Math.floor(stage * 1.5);
        setDamageFlash(true);
        window.setTimeout(() => setDamageFlash(false), 260);
        const next = Math.max(0, hp - damage);
        if (next === 0) setPhase("gameover");
        return next;
      });
    }, 4300);
    return () => window.clearInterval(enemyAttack);
  }, [phase, startedAt, stage, cards]);

  const wpm = useMemo(() => {
    if (!elapsed || elapsed < 1) return 0;
    return Math.round(input.trim().split(/\s+/).filter(Boolean).length / (elapsed / 60));
  }, [input, elapsed]);

  const accuracy = useMemo(() => {
    if (!input.length) return 100;
    return Math.max(0, Math.round(((input.length - errors) / input.length) * 100));
  }, [input, errors]);

  const startRun = () => {
    setPhase("battle");
    setStage(1);
    setPlayerHp(100);
    setPlayerMaxHp(100);
    setEnemyHp(70);
    setEnemyMaxHp(70);
    setText(TEXTS[Math.floor(Math.random() * TEXTS.length)]);
    setInput("");
    setErrors(0);
    setElapsed(0);
    setStartedAt(null);
    setCards([]);
  };

  const handleInput = (value: string) => {
    if (phase !== "battle") return;
    if (!startedAt) setStartedAt(Date.now());
    if (value.length > text.length) return;

    if (value.length > input.length) {
      const addedIndex = value.length - 1;
      if (value[addedIndex] !== text[addedIndex]) setErrors((count) => count + 1);
    }
    setInput(value);

    if (value === text) {
      const nextElapsed = startedAt ? (Date.now() - startedAt) / 1000 : 1;
      const words = text.trim().split(/\s+/).length;
      const finalWpm = Math.max(1, Math.round(words / (nextElapsed / 60)));
      const finalAccuracy = Math.max(0, Math.round(((value.length - errors) / value.length) * 100));
      let damage = Math.round(finalWpm * 0.45 + finalAccuracy * 0.45);
      if (cards.includes("rapid")) damage = Math.round(damage * 1.15);
      if (cards.includes("perfect") && finalAccuracy === 100) damage = Math.round(damage * 1.20);
      if (cards.includes("combo")) damage += Math.floor(text.length / 10) * 2;

      setEnemyHp((hp) => {
        const next = Math.max(0, hp - damage);
        if (next === 0) {
          setRewardCards([...ALL_CARDS].sort(() => Math.random() - 0.5).slice(0, 3));
          setPhase("reward");
          if (stage > bestStage) {
            setBestStage(stage);
            localStorage.setItem("typebound-best-stage", String(stage));
          }
          if (finalWpm > bestWpm) {
            setBestWpm(finalWpm);
            localStorage.setItem("typebound-best-wpm", String(finalWpm));
          }
        }
        return next;
      });
      setInput("");
    }
  };

  const chooseCard = (card: Card) => {
    setCards((owned) => (owned.includes(card.id) ? owned : [...owned, card.id]));
    if (card.id === "heart") {
      setPlayerMaxHp((maxHp) => maxHp + 25);
      setPlayerHp((hp) => Math.min(hp + 25, playerMaxHp + 25));
    }

    const nextStage = stage + 1;
    setStage(nextStage);
    const nextEnemyMax = 55 + nextStage * 20;
    setEnemyMaxHp(nextEnemyMax);
    setEnemyHp(nextEnemyMax);
    setText(TEXTS[(nextStage - 1) % TEXTS.length]);
    setInput("");
    setErrors(0);
    setElapsed(0);
    setStartedAt(null);
    setPhase("battle");
  };

  const enemyName = stage % 4 === 0 ? "The Lorem Knight" : stage % 3 === 0 ? "Ink Golem" : "Text Wraith";

  return (
    <main className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setPhase("menu")} aria-label="Return to menu">
          <span className="brand-mark">T</span>
          <span>TYPEBOUND</span>
        </button>
        <div className="top-stats">
          <span>Best floor <strong>{bestStage || "—"}</strong></span>
          <span>Best WPM <strong>{bestWpm || "—"}</strong></span>
        </div>
      </header>

      {phase === "menu" && (
        <section className="menu">
          <div className="eyebrow">A KEYBOARD ROGUELIKE</div>
          <h1>Turn every <em>keystroke</em><br />into a weapon.</h1>
          <p>Descend through an endless archive. Type the manuscript to defeat the creatures that guard each floor.</p>
          <button className="primary-button" onClick={startRun}>Begin run <span>→</span></button>
          <div className="menu-rules">
            <span><b>01</b> TYPE ACCURATELY</span>
            <span><b>02</b> BUILD COMBOS</span>
            <span><b>03</b> CHOOSE YOUR RELIC</span>
          </div>
        </section>
      )}

      {phase === "battle" && (
        <section className="battle">
          <div className="floor-label">FLOOR {String(stage).padStart(2, "0")}</div>
          <div className="arena">
            <div className="combatant player">
              <div className="combatant-name">THE SCRIBE</div>
              <div className="avatar player-avatar" aria-hidden="true">
                <div className="hood" />
                <div className="face">• ᴗ •</div>
              </div>
              <div className="health-row">
                <span>HP</span>
                <div className="health-bar"><div style={{ width: `${(playerHp / playerMaxHp) * 100}%` }} /></div>
                <strong>{playerHp}/{playerMaxHp}</strong>
              </div>
            </div>
            <div className="versus">VS</div>
            <div className={`combatant enemy ${damageFlash ? "damaged" : ""}`}>
              <div className="combatant-name">{enemyName.toUpperCase()}</div>
              <div className="avatar enemy-avatar" aria-hidden="true">
                <div className="enemy-face">× • ×</div>
              </div>
              <div className="health-row enemy-health">
                <span>HP</span>
                <div className="health-bar"><div style={{ width: `${(enemyHp / enemyMaxHp) * 100}%` }} /></div>
                <strong>{enemyHp}/{enemyMaxHp}</strong>
              </div>
            </div>
          </div>

          <div className="typing-panel" onClick={() => inputRef.current?.focus()}>
            <div className="panel-meta">
              <span>WPM <strong>{wpm}</strong></span>
              <span>ACC <strong>{accuracy}%</strong></span>
              <span>TIME <strong>{elapsed.toFixed(1)}s</strong></span>
            </div>
            <div className="manuscript">
              {[...text].map((character, index) => {
                let className = "pending";
                if (index < input.length) className = input[index] === character ? "correct" : "wrong";
                if (index === input.length) className += " current";
                return <span className={className} key={`${character}-${index}`}>{character}</span>;
              })}
            </div>
            <input
              ref={inputRef}
              className="typing-input"
              value={input}
              onChange={(event) => handleInput(event.target.value)}
              onPaste={(event) => event.preventDefault()}
              autoFocus
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-label="Type the manuscript"
            />
            <div className="progress-dots">
              {[...text].map((_, index) => <i key={index} className={index < input.length ? "filled" : ""} />)}
            </div>
          </div>
        </section>
      )}

      {phase === "reward" && (
        <section className="reward">
          <div className="eyebrow">FLOOR {String(stage).padStart(2, "0")} CLEARED</div>
          <h2>Choose a relic</h2>
          <p>The archive offers one gift. Choose wisely.</p>
          <div className="card-grid">
            {rewardCards.map((card, index) => (
              <button className="relic-card" key={card.id} onClick={() => chooseCard(card)}>
                <span className="card-index">0{index + 1}</span>
                <span className="card-icon">{card.icon}</span>
                <span className="card-type">{card.type}</span>
                <strong>{card.name}</strong>
                <span className="card-description">{card.description}</span>
                <span className="take-card">Take relic →</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {phase === "gameover" && (
        <section className="gameover">
          <div className="eyebrow">THE ARCHIVE CLAIMS ANOTHER</div>
          <h2>Run ended</h2>
          <div className="end-stats">
            <div><span>Floor reached</span><strong>{stage}</strong></div>
            <div><span>Relics found</span><strong>{cards.length}</strong></div>
            <div><span>Current WPM</span><strong>{wpm}</strong></div>
          </div>
          <button className="primary-button" onClick={startRun}>Try again <span>→</span></button>
        </section>
      )}
    </main>
  );
}

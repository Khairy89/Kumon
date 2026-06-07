"use client";

import Image from "next/image";
import {
  BarChart3,
  Check,
  ChevronRight,
  PencilLine,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
} from "lucide-react";
import { CSSProperties, FormEvent, useMemo, useState } from "react";

type Difficulty = "easy" | "medium" | "challenge";

type Problem = {
  minuend: number;
  subtrahend: number;
  answer: number;
  difficulty: Difficulty;
};

type BorrowMark = {
  from: number;
  to: number;
  fromValue: number;
  toValue: number;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const difficultyLabels: Record<Difficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  challenge: "Challenge",
};

const starterProblem: Problem = {
  minuend: 304,
  subtrahend: 128,
  answer: 176,
  difficulty: "medium",
};

function buildBorrowMarks(minuend: number, subtrahend: number) {
  const top = String(minuend).split("").map(Number);
  const bottom = String(subtrahend).padStart(top.length, "0").split("").map(Number);
  const working = [...top];
  const marks: BorrowMark[] = [];

  for (let i = working.length - 1; i >= 0; i -= 1) {
    if (working[i] < bottom[i]) {
      let lender = i - 1;
      while (lender >= 0 && working[lender] === 0) {
        working[lender] = 9;
        lender -= 1;
      }

      if (lender >= 0) {
        working[lender] -= 1;
        working[i] += 10;
        marks.push({
          from: lender,
          to: i,
          fromValue: working[lender],
          toValue: working[i],
        });
      }
    }
  }

  return marks;
}

function createLocalProblem(difficulty: Difficulty): Problem {
  const ranges = {
    easy: [20, 99, 1],
    medium: [100, 999, 10],
    challenge: [1000, 9999, 100],
  } satisfies Record<Difficulty, [number, number, number]>;

  const [min, max, subMin] = ranges[difficulty];
  const minuend = Math.floor(Math.random() * (max - min + 1)) + min;
  const subtrahend = Math.floor(Math.random() * (minuend - subMin + 1)) + subMin;

  return {
    minuend,
    subtrahend,
    answer: minuend - subtrahend,
    difficulty,
  };
}

function playTone(correct: boolean) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  const context = new AudioContextClass();
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = "sine";
  oscillator.frequency.value = correct ? 880 : 220;
  gain.gain.setValueAtTime(0.12, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.35);

  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.35);
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}

export default function Home() {
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [problem, setProblem] = useState<Problem>(starterProblem);
  const [customQuestion, setCustomQuestion] = useState("304-128");
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("Ready for your next subtraction mission.");
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [streak, setStreak] = useState(0);
  const [soundOn, setSoundOn] = useState(true);

  const marks = useMemo(
    () => buildBorrowMarks(problem.minuend, problem.subtrahend),
    [problem],
  );
  const columns = useMemo(() => {
    const top = String(problem.minuend).split("");
    const bottom = String(problem.subtrahend).padStart(top.length, "0").split("");
    const result = String(problem.answer).padStart(top.length, "0").split("");
    return top.map((digit, index) => ({
      top: digit,
      bottom: bottom[index],
      result: result[index],
      markFrom: marks.find((mark) => mark.from === index),
      markTo: marks.find((mark) => mark.to === index),
    }));
  }, [marks, problem]);

  const accuracy = attempts ? Math.round((correct / attempts) * 100) : 0;

  async function loadProblem(nextDifficulty = difficulty) {
    try {
      const response = await fetch(`${API_URL}/api/problem?difficulty=${nextDifficulty}`);
      if (!response.ok) throw new Error("Problem request failed");
      setProblem(await response.json());
    } catch {
      setProblem(createLocalProblem(nextDifficulty));
    }

    setAnswer("");
    setLastCorrect(null);
    setFeedback("Line up the columns, then subtract from right to left.");
  }

  function loadCustomQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const match = customQuestion.replace(/\s/g, "").match(/^(\d+)-(\d+)$/);
    if (!match) {
      setLastCorrect(false);
      setFeedback("Type one question like 304-128.");
      return;
    }

    const minuend = Number(match[1]);
    const subtrahend = Number(match[2]);
    if (subtrahend > minuend) {
      setLastCorrect(false);
      setFeedback("Use a first number that is bigger than the second number.");
      return;
    }

    setProblem({
      minuend,
      subtrahend,
      answer: minuend - subtrahend,
      difficulty,
    });
    setAnswer("");
    setLastCorrect(null);
    setFeedback("Your question is loaded. Solve it one column at a time.");
  }

  async function submitAnswer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const numericAnswer = Number(answer);
    if (!Number.isFinite(numericAnswer)) return;

    let isCorrect = numericAnswer === problem.answer;
    let expected = problem.answer;

    try {
      const response = await fetch(`${API_URL}/api/check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          minuend: problem.minuend,
          subtrahend: problem.subtrahend,
          answer: numericAnswer,
        }),
      });
      if (response.ok) {
        const data = await response.json();
        isCorrect = data.correct;
        expected = data.expected;
      }
    } catch {
      // Offline practice still works with the same answer logic.
    }

    setAttempts((value) => value + 1);
    setCorrect((value) => value + (isCorrect ? 1 : 0));
    setStreak((value) => (isCorrect ? value + 1 : 0));
    setLastCorrect(isCorrect);
    setFeedback(isCorrect ? "Correct! You earned three stars." : `Almost. The answer is ${expected}.`);

    if (soundOn) playTone(isCorrect);
  }

  function resetProgress() {
    setAttempts(0);
    setCorrect(0);
    setStreak(0);
    setFeedback("Progress reset. Fresh page, fresh focus.");
    setLastCorrect(null);
  }

  return (
    <main className="app-shell">
      <section className="practice-pane" aria-label="Subtraction practice">
        <header className="topbar">
          <div className="brand-lockup">
            <Image src="/kumon-logo.png" alt="Kumon logo" width={54} height={54} priority />
            <div>
              <p>Subtraction Lab</p>
              <h1>Borrowing Practice</h1>
            </div>
          </div>
          <button
            className={`icon-button ${soundOn ? "active" : ""}`}
            type="button"
            onClick={() => setSoundOn((value) => !value)}
            aria-label={soundOn ? "Turn sound off" : "Turn sound on"}
            title={soundOn ? "Turn sound off" : "Turn sound on"}
          >
            <Volume2 size={20} />
          </button>
        </header>

        <div className="mode-row" aria-label="Choose difficulty">
          {(["easy", "medium", "challenge"] as Difficulty[]).map((level) => (
            <button
              key={level}
              className={difficulty === level ? "selected" : ""}
              type="button"
              onClick={() => {
                setDifficulty(level);
                void loadProblem(level);
              }}
            >
              {difficultyLabels[level]}
            </button>
          ))}
        </div>

        <form className="question-form" onSubmit={loadCustomQuestion}>
          <label htmlFor="custom-question">Your question</label>
          <div className="question-control">
            <input
              id="custom-question"
              value={customQuestion}
              onChange={(event) => setCustomQuestion(event.target.value)}
              placeholder="304-128"
            />
            <button type="submit">
              <PencilLine size={20} />
              Load
            </button>
          </div>
        </form>

        <div
          className="problem-board"
          style={{ "--columns": columns.length } as CSSProperties}
        >
          <div className="borrow-row" aria-hidden="true">
            <span />
            {columns.map((column, index) => (
              <span key={`borrow-${index}`} className="borrow-mark">
                {column.markFrom ? column.markFrom.fromValue : column.markTo ? column.markTo.toValue : ""}
              </span>
            ))}
          </div>

          <div className="number-row">
            <span />
            {columns.map((column, index) => (
              <span key={`top-${index}`} className={column.markFrom ? "struck digit" : "digit"}>
                {column.top}
              </span>
            ))}
          </div>

          <div className="number-row subtract-row">
            <span className="operator">-</span>
            {columns.map((column, index) => (
              <span key={`bottom-${index}`} className="digit">
                {column.bottom}
              </span>
            ))}
          </div>

          <div className="answer-line" />

          <div className="number-row result-row">
            <span />
            {columns.map((column, index) => (
              <span key={`result-${index}`} className="digit muted-result">
                {lastCorrect === true ? column.result : ""}
              </span>
            ))}
          </div>
        </div>

        <form className="answer-form" onSubmit={submitAnswer}>
          <label htmlFor="answer">Answer</label>
          <div className="answer-control">
            <input
              id="answer"
              inputMode="numeric"
              pattern="[0-9]*"
              value={answer}
              onChange={(event) => setAnswer(event.target.value.replace(/\D/g, ""))}
              placeholder="Type here"
            />
            <button type="submit">
              <Check size={20} />
              Check
            </button>
          </div>
        </form>

        <div className={`feedback ${lastCorrect === false ? "needs-work" : ""}`}>
          <Sparkles size={20} />
          <span>{feedback}</span>
        </div>

        <div className="action-row">
          <button className="secondary-button" type="button" onClick={resetProgress}>
            <RotateCcw size={18} />
            Reset
          </button>
          <button className="next-button" type="button" onClick={() => void loadProblem()}>
            Next
            <ChevronRight size={20} />
          </button>
        </div>
      </section>

      <aside className="dashboard" aria-label="Parent dashboard">
        <div className="dashboard-heading">
          <BarChart3 size={22} />
          <div>
            <p>Parent Dashboard</p>
            <h2>Today&apos;s Progress</h2>
          </div>
        </div>

        <div className="star-strip" aria-label={`${lastCorrect ? 3 : 0} stars earned`}>
          {[0, 1, 2].map((star) => (
            <Star
              key={star}
              size={32}
              className={lastCorrect ? "star earned" : "star"}
              fill="currentColor"
            />
          ))}
        </div>

        <div className="stats-grid">
          <div>
            <span>{attempts}</span>
            <p>Attempts</p>
          </div>
          <div>
            <span>{correct}</span>
            <p>Correct</p>
          </div>
          <div>
            <span>{streak}</span>
            <p>Streak</p>
          </div>
          <div>
            <span>{accuracy}%</span>
            <p>Accuracy</p>
          </div>
        </div>

        <div className="progress-track">
          <div style={{ width: `${accuracy}%` }} />
        </div>

        <section className="teacher-note">
          <h3>Focus Skill</h3>
          <p>
            This session highlights regrouping across place values, using orange marks to show
            where a digit lends and where ten is added.
          </p>
        </section>
      </aside>
    </main>
  );
}

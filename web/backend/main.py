from random import randint
from typing import Literal

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


app = FastAPI(title="Kumon Subtraction API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


Difficulty = Literal["easy", "medium", "challenge"]


class Problem(BaseModel):
    minuend: int
    subtrahend: int
    answer: int
    difficulty: Difficulty


class CheckRequest(BaseModel):
    minuend: int = Field(ge=0)
    subtrahend: int = Field(ge=0)
    answer: int = Field(ge=0)


class CheckResponse(BaseModel):
    correct: bool
    expected: int
    stars: int
    message: str


class ProgressRequest(BaseModel):
    attempts: int = Field(ge=0)
    correct: int = Field(ge=0)
    streak: int = Field(ge=0)


def generate_problem(difficulty: Difficulty) -> Problem:
    if difficulty == "easy":
        minuend = randint(20, 99)
        subtrahend = randint(1, minuend)
    elif difficulty == "medium":
        minuend = randint(100, 999)
        subtrahend = randint(10, minuend)
    else:
        minuend = randint(1000, 9999)
        subtrahend = randint(100, minuend)

    return Problem(
        minuend=minuend,
        subtrahend=subtrahend,
        answer=minuend - subtrahend,
        difficulty=difficulty,
    )


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/problem", response_model=Problem)
def problem(difficulty: Difficulty = "medium") -> Problem:
    return generate_problem(difficulty)


@app.post("/api/check", response_model=CheckResponse)
def check_answer(payload: CheckRequest) -> CheckResponse:
    expected = payload.minuend - payload.subtrahend
    correct = payload.answer == expected
    return CheckResponse(
        correct=correct,
        expected=expected,
        stars=3 if correct else 0,
        message="Great work!" if correct else "Try the columns again.",
    )


@app.post("/api/progress")
def progress(payload: ProgressRequest) -> dict[str, int | float]:
    accuracy = round((payload.correct / payload.attempts) * 100, 1) if payload.attempts else 0
    return {
        "attempts": payload.attempts,
        "correct": payload.correct,
        "streak": payload.streak,
        "accuracy": accuracy,
    }

import { describe, expect, it } from "vitest";
import { addDays } from "../src/lib/dates";
import { dueWords, newWordState, review } from "../src/lib/leitner";
import { currentStreak, markGoal, reconcile, type StreakState } from "../src/lib/streak";
import { journalXp, levelFromXp, levelProgress, xpForLevel } from "../src/lib/xp";

describe("Leitner", () => {
  const t = "2026-01-10";
  it("monte d'une boîte si correct, revient en boîte 1 si faux", () => {
    let s = newWordState(t);
    expect(s.box).toBe(1);
    s = review(s, true, t);
    expect(s.box).toBe(2);
    expect(s.due).toBe(addDays(t, 2));
    s = review(s, true, t);
    expect(s.box).toBe(3);
    expect(s.due).toBe(addDays(t, 4));
    s = review(s, false, t);
    expect(s.box).toBe(1);
    expect(s.wrong).toBe(1);
  });
  it("plafonne à la boîte 5 (16 jours)", () => {
    let s = newWordState(t);
    for (let i = 0; i < 10; i++) s = review(s, true, t);
    expect(s.box).toBe(5);
    expect(s.due).toBe(addDays(t, 16));
  });
  it("liste les mots dus, les plus ratés d'abord", () => {
    const words = {
      a: { ...newWordState(t), due: t, wrong: 0 },
      b: { ...newWordState(t), due: t, wrong: 3 },
      c: { ...newWordState(t), due: addDays(t, 1) },
    };
    expect(dueWords(words, t)).toEqual(["b", "a"]);
  });
});

describe("série", () => {
  const base: StreakState = { goalDays: [], frozenDays: [], freezes: 0, best: 0 };
  it("compte les jours consécutifs, aujourd'hui non fait ne casse pas", () => {
    const s = { ...base, goalDays: ["2026-03-01", "2026-03-02", "2026-03-03"] };
    expect(currentStreak(s, "2026-03-03")).toBe(3);
    expect(currentStreak(s, "2026-03-04")).toBe(3);
    expect(currentStreak(s, "2026-03-05")).toBe(0);
  });
  it("traverse les changements de mois et d'heure d'été", () => {
    const s = { ...base, goalDays: ["2026-03-28", "2026-03-29", "2026-03-30", "2026-03-31", "2026-04-01"] };
    expect(currentStreak(s, "2026-04-01")).toBe(5);
  });
  it("un gel protège un jour manqué", () => {
    const s = { ...base, goalDays: ["2026-03-01", "2026-03-02"], freezes: 1 };
    const r = reconcile(s, "2026-03-04"); // le 3 est manqué
    expect(r.freezes).toBe(0);
    expect(r.frozenDays).toEqual(["2026-03-03"]);
    expect(currentStreak(r, "2026-03-04")).toBe(2);
    expect(currentStreak(markGoal(r, "2026-03-04"), "2026-03-04")).toBe(3);
  });
  it("sans assez de gels, la série est perdue", () => {
    const s = { ...base, goalDays: ["2026-03-01"], freezes: 1 };
    const r = reconcile(s, "2026-03-05"); // 3 jours manqués
    expect(r.freezes).toBe(1);
    expect(currentStreak(r, "2026-03-05")).toBe(0);
  });
  it("garde le record", () => {
    let s = base;
    for (const d of ["2026-03-01", "2026-03-02", "2026-03-03"]) s = markGoal(s, d);
    expect(s.best).toBe(3);
  });
});

describe("XP et niveaux", () => {
  it("niveau n → n+1 demande 50 × n XP", () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(2)).toBe(50);
    expect(xpForLevel(3)).toBe(150);
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(49)).toBe(1);
    expect(levelFromXp(50)).toBe(2);
    expect(levelFromXp(160)).toBe(3);
    expect(levelProgress(160)).toEqual({ level: 3, into: 10, needed: 150 });
  });
  it("journal : 1 XP / 5 min, plafond 15 par jour", () => {
    expect(journalXp(30, 0)).toBe(6);
    expect(journalXp(120, 6)).toBe(9);
    expect(journalXp(200, 15)).toBe(0);
  });
});

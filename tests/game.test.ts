import { describe, expect, it } from "vitest";
import { LESSON_BY_DAY } from "../src/content/index";
import { buy, canStart, finishSession, goalReached, loseHeart, type SessionResult } from "../src/lib/game";
import { defaultProgress, exportJson, parseImport, migrate, SCHEMA_VERSION } from "../src/lib/progress";

const today = "2026-05-01";
const lessonResult = (day: number, correct = 20, total = 20): SessionResult => ({
  mode: "lesson",
  lesson: LESSON_BY_DAY[day],
  correct,
  total,
  seconds: 600,
  words: {},
  speakSuccess: 0,
});

describe("cœurs et leçons", () => {
  it("leçon parfaite : 15 XP, 10 gemmes, mots introduits", () => {
    const o = finishSession(defaultProgress(today), lessonResult(1), today);
    expect(o.xp).toBe(15);
    expect(o.gems).toBe(10);
    expect(Object.keys(o.progress.words).length).toBe(LESSON_BY_DAY[1].newWords.length);
    expect(o.newBadges.map((b) => b.id)).toContain("first-lesson");
  });
  it("leçon refaite : 5 XP", () => {
    const p = finishSession(defaultProgress(today), lessonResult(1), today).progress;
    expect(finishSession(p, lessonResult(1), today).xp).toBe(5);
  });
  it("max 2 leçons nouvelles par jour", () => {
    let p = defaultProgress(today);
    p = finishSession(p, lessonResult(1), today).progress;
    p = finishSession(p, lessonResult(2), today).progress;
    expect(canStart(p, LESSON_BY_DAY[3], today)).toBe("daily-limit");
    expect(canStart(p, LESSON_BY_DAY[3], "2026-05-02")).toBe(null);
  });
  it("leçon verrouillée tant que la précédente n'est pas faite", () => {
    expect(canStart(defaultProgress(today), LESSON_BY_DAY[2], today)).toBe("locked");
  });
  it("0 cœur bloque les leçons, l'entraînement rend +1 cœur", () => {
    let p = defaultProgress(today);
    p = finishSession(p, lessonResult(1), "2026-04-30").progress;
    for (let i = 0; i < 5; i++) p = loseHeart(p);
    expect(p.hearts).toBe(0);
    expect(canStart(p, LESSON_BY_DAY[2], today)).toBe("no-hearts");
    const o = finishSession(p, { mode: "practice", correct: 8, total: 10, seconds: 300, words: {}, speakSuccess: 0 }, today);
    expect(o.progress.hearts).toBe(1);
  });
  it("objectif 30 min atteint après la leçon (aucun mot dû)", () => {
    const p = { ...defaultProgress(today), settings: { ...defaultProgress().settings, goalMinutes: 30 as const } };
    const o = finishSession(p, lessonResult(1), today);
    expect(o.goalJustReached).toBe(true);
    expect(goalReached(o.progress, today)).toBe(true);
    expect(o.progress.streak.goalDays).toContain(today);
  });
});

describe("boutique", () => {
  it("achète un gel, refuse au-delà de 2 ou sans gemmes", () => {
    let p = { ...defaultProgress(today), gems: 200 };
    p = buy(p, "freeze").progress;
    p = buy(p, "freeze").progress;
    expect(p.streak.freezes).toBe(2);
    expect(p.gems).toBe(100);
    expect(buy(p, "freeze").error).toBeTruthy();
    expect(buy({ ...p, gems: 10 }, "sunglasses").error).toBeTruthy();
  });
});

describe("sauvegarde", () => {
  it("export puis import restitue la progression", () => {
    const p = finishSession(defaultProgress(today), lessonResult(1), today).progress;
    const back = parseImport(exportJson(p));
    expect(back.xp).toBe(p.xp);
    expect(back.lessons).toEqual(p.lessons);
  });
  it("refuse un fichier invalide ou d'une version future", () => {
    expect(() => parseImport("pas du json")).toThrow();
    expect(() => parseImport(JSON.stringify({ foo: 1 }))).toThrow();
    expect(() => migrate({ ...defaultProgress(), schemaVersion: SCHEMA_VERSION + 1 })).toThrow();
  });
  it("complète les champs manquants", () => {
    const partial: any = { ...defaultProgress(today) };
    delete partial.inventory;
    delete partial.settings.mic;
    const p = migrate(partial);
    expect(p.inventory.owned).toEqual([]);
    expect(p.settings.mic).toBe(true);
  });
});

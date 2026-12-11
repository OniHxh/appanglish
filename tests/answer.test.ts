import { describe, expect, it } from "vitest";
import { isCorrect, isDictationCorrect, normalize, speechSimilarity, SPEAK_THRESHOLD, tokenize } from "../src/lib/answer";

describe("correction", () => {
  it("ignore casse, ponctuation finale et espaces", () => {
    expect(isCorrect("  hello,   i am rocky ", "Hello, I am Rocky.")).toBe(true);
    expect(normalize("What’s  UP?!")).toBe("what's up");
  });
  it("accepte les contractions dans les deux sens", () => {
    expect(isCorrect("I'm happy", "I am happy.")).toBe(true);
    expect(isCorrect("I do not know", "I don't know.")).toBe(true);
    expect(isCorrect("She isn't here", "She is not here")).toBe(true);
  });
  it("refuse une mauvaise réponse et une réponse vide", () => {
    expect(isCorrect("I is happy", "I am happy")).toBe(false);
    expect(isCorrect("", "I am happy")).toBe(false);
  });
  it("accepte les variantes", () => {
    expect(isCorrect("Hi there", "Hello there", ["Hi there"])).toBe(true);
  });
  it("découpe les phrases en étiquettes", () => {
    expect(tokenize("Hello, I am Rocky.")).toEqual(["Hello", "I", "am", "Rocky"]);
  });
});

describe("dictée", () => {
  it("tolère une faute de frappe sur un mot long", () => {
    expect(isDictationCorrect("Where is the airprot?", "Where is the airport?")).toBe(true);
  });
  it("refuse deux fautes ou une faute sur un mot court", () => {
    expect(isDictationCorrect("Whare is the airprot", "Where is the airport")).toBe(false);
    expect(isDictationCorrect("I em here", "I am here")).toBe(false);
  });
});

describe("prononciation", () => {
  it("similarité parfaite et partielle", () => {
    expect(speechSimilarity("hi how are you", "Hi, how are you?")).toBe(1);
    expect(speechSimilarity("hi how are", "Hi, how are you?")).toBe(0.75);
    expect(speechSimilarity("I'm fine thank you", "I am fine, thank you.")).toBeGreaterThanOrEqual(SPEAK_THRESHOLD);
    expect(speechSimilarity("banana", "Where is my bag?")).toBeLessThan(SPEAK_THRESHOLD);
  });
});

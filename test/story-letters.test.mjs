import { test } from "node:test";
import assert from "node:assert/strict";
import { letterPieces } from "../skills/unslop/scripts/story-letters.mjs";

// Each piece of a swap's new text animates in its own inline-block, so a
// piece that starts with a combining mark renders apart from its letter.
const startsWithMark = (piece) => /^\p{M}/u.test(piece);

test("Latin text animates one letter at a time", () => {
  assert.deepEqual(letterPieces("October"), ["O", "c", "t", "o", "b", "e", "r"]);
});

test("Arabic animates a whole word at a time", () => {
  assert.deepEqual(letterPieces("مرحبا"), ["مرحبا"]);
});

test("Arabic extended blocks animate a whole word at a time", () => {
  // U+08A0 is Arabic Extended-A and U+0870 is Arabic Extended-B; both join
  // like the main Arabic block, so a per-letter split breaks the word.
  assert.deepEqual(letterPieces("\u08A0\u08A1"), ["\u08A0\u08A1"]);
  assert.deepEqual(letterPieces("\u0870\u0871"), ["\u0870\u0871"]);
});

test("Thai vowel and tone marks stay on their consonants", () => {
  assert.deepEqual(letterPieces("สวัสดี"), ["ส", "วั", "ส", "ดี"]);
});

for (const [script, word] of [["Devanagari", "नमस्ते"], ["Bengali", "নমস্কার"], ["Tamil", "வணக்கம்"]]) {
  test(`${script} vowel signs and viramas stay on their letters`, () => {
    const pieces = letterPieces(word);
    assert.equal(pieces.join(""), word);
    assert.ok(pieces.length > 1, "the word should still animate in pieces");
    assert.deepEqual(pieces.filter(startsWithMark), [], `pieces: ${JSON.stringify(pieces)}`);
  });
}

test("an accent written as a combining mark stays on its letter", () => {
  assert.deepEqual(letterPieces("Cafe\u0301"), ["C", "a", "f", "e\u0301"]);
});

test("an emoji with a skin tone, a flag and a family stay whole", () => {
  // The family is three people joined by zero-width joiners.
  const family = "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}";
  assert.deepEqual(letterPieces("👋🏽"), ["👋🏽"]);
  assert.deepEqual(letterPieces("🇮🇳"), ["🇮🇳"]);
  assert.deepEqual(letterPieces(family), [family]);
});

test("the function works from its source alone, as story.mjs puts it into the page", () => {
  const injected = new Function(`return ${letterPieces}`)();
  for (const word of ["October", "مرحبا", "नमस्ते", "สวัสดี"]) {
    assert.deepEqual(injected(word), letterPieces(word));
  }
});

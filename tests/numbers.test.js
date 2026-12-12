import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  standardReading, allReadings, randomReading, toKanji, checkAnswer, normalizeRomaji, segments, MAX,
} from '../numbers.js';

const std = (n) => standardReading(n).romaji;

test('standard readings', () => {
  const cases = {
    1: 'ichi', 4: 'yon', 7: 'nana', 9: 'kyuu', 10: 'juu', 11: 'juu ichi', 14: 'juu yon',
    20: 'nijuu', 40: 'yonjuu', 99: 'kyuujuu kyuu', 100: 'hyaku', 123: 'hyaku nijuu san',
    300: 'sanbyaku', 600: 'roppyaku', 800: 'happyaku', 1000: 'sen', 3000: 'sanzen',
    8000: 'hassen', 3500: 'sanzen gohyaku', 10000: 'ichiman', 11000: 'ichiman sen',
    40000: 'yonman', 80000: 'hachiman', 99999: 'kyuuman kyuusen kyuuhyaku kyuujuu kyuu',
    100000: 'juuman', 10001: 'ichiman ichi', 68304: 'rokuman hassen sanbyaku yon',
  };
  for (const [n, r] of Object.entries(cases)) assert.equal(std(Number(n)), r, `n=${n}`);
});

test('kana', () => {
  assert.equal(standardReading(3600).kana, 'さんぜんろっぴゃく');
  assert.equal(standardReading(100000).kana, 'じゅうまん');
});

test('variants', () => {
  assert.deepEqual(allReadings(4).sort(), ['shi', 'yon']);
  assert.deepEqual(allReadings(79).sort(), ['nanajuu ku', 'nanajuu kyuu', 'shichijuu ku', 'shichijuu kyuu']);
  assert.ok(allReadings(11000).includes('ichiman issen'));
  assert.deepEqual(allReadings(1000), ['sen']);
  assert.deepEqual(allReadings(400), ['yonhyaku']);
});

test('randomReading is always a valid reading', () => {
  for (let i = 0; i < 2000; i++) {
    const n = 1 + Math.floor(Math.random() * MAX);
    assert.ok(allReadings(n).includes(randomReading(n).romaji));
  }
});

test('randomReading can pick variants', () => {
  assert.equal(randomReading(7, () => 0).romaji, 'nana');
  assert.equal(randomReading(7, () => 0.99).romaji, 'shichi');
});

test('kanji', () => {
  const cases = { 1: '一', 10: '十', 15: '十五', 100: '百', 123: '百二十三', 1000: '千', 3500: '三千五百',
    10000: '一万', 11111: '一万千百十一', 40404: '四万四百四', 100000: '十万' };
  for (const [n, k] of Object.entries(cases)) assert.equal(toKanji(Number(n)), k);
});

test('grading accepts spelling variations', () => {
  assert.ok(checkAnswer(123, 'hyaku nijuu san'));
  assert.ok(checkAnswer(123, 'hyakunijusan'));
  assert.ok(checkAnswer(123, 'Hyaku Nijū San'));
  assert.ok(checkAnswer(10, 'jyuu'));
  assert.ok(checkAnswer(99, 'kyujuu ku'));
  assert.ok(checkAnswer(97, 'kyuujuu shichi'));
  assert.ok(checkAnswer(97, 'kyuujuu nana'));
  assert.ok(checkAnswer(4, 'si'));
  assert.ok(checkAnswer(1000, 'sen'));
  assert.ok(checkAnswer(600, 'roppyaku'));
});

test('grading rejects wrong sound changes and wrong numbers', () => {
  assert.ok(!checkAnswer(600, 'rokuhyaku'));
  assert.ok(!checkAnswer(300, 'sanhyaku'));
  assert.ok(!checkAnswer(3000, 'sansen'));
  assert.ok(!checkAnswer(8000, 'hachisen'));
  assert.ok(!checkAnswer(123, 'hyaku nijuu yon'));
  assert.ok(!checkAnswer(123, ''));
});

test('grading accepts digits', () => {
  assert.ok(checkAnswer(123, '123'));
  assert.ok(checkAnswer(12345, '12,345'));
  assert.ok(checkAnswer(12345, ' 12345 '));
  assert.ok(!checkAnswer(12345, '12346'));
});

test('no two numbers share a normalized reading', () => {
  const seen = new Map();
  for (let n = 1; n <= MAX; n++) {
    for (const r of allReadings(n)) {
      const k = normalizeRomaji(r);
      if (seen.has(k) && seen.get(k) !== n) assert.fail(`${k}: ${seen.get(k)} vs ${n}`);
      seen.set(k, n);
    }
  }
});

test('range checks', () => {
  assert.throws(() => segments(0));
  assert.throws(() => segments(100001));
});

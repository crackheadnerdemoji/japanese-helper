// Number -> Japanese reading converter (1 to 100,000).
// Each number is broken into segments; each segment has one or more valid
// readings (e.g. 4 = yon / shi). The app picks one reading per segment at
// random to speak, and accepts any combination when grading.

const DIGIT_KANJI = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

// Ones place. First entry is the standard reading, the rest are variants.
const ONES = {
  1: [['ichi', 'いち']],
  2: [['ni', 'に']],
  3: [['san', 'さん']],
  4: [['yon', 'よん'], ['shi', 'し']],
  5: [['go', 'ご']],
  6: [['roku', 'ろく']],
  7: [['nana', 'なな'], ['shichi', 'しち']],
  8: [['hachi', 'はち']],
  9: [['kyuu', 'きゅう'], ['ku', 'く']],
};

const TENS = {
  1: [['juu', 'じゅう']],
  2: [['nijuu', 'にじゅう']],
  3: [['sanjuu', 'さんじゅう']],
  4: [['yonjuu', 'よんじゅう']],
  5: [['gojuu', 'ごじゅう']],
  6: [['rokujuu', 'ろくじゅう']],
  7: [['nanajuu', 'ななじゅう'], ['shichijuu', 'しちじゅう']],
  8: [['hachijuu', 'はちじゅう']],
  9: [['kyuujuu', 'きゅうじゅう']],
};

const HUNDREDS = {
  1: [['hyaku', 'ひゃく']],
  2: [['nihyaku', 'にひゃく']],
  3: [['sanbyaku', 'さんびゃく']],
  4: [['yonhyaku', 'よんひゃく']],
  5: [['gohyaku', 'ごひゃく']],
  6: [['roppyaku', 'ろっぴゃく']],
  7: [['nanahyaku', 'ななひゃく']],
  8: [['happyaku', 'はっぴゃく']],
  9: [['kyuuhyaku', 'きゅうひゃく']],
};

const THOUSANDS = {
  1: [['sen', 'せん'], ['issen', 'いっせん']],
  2: [['nisen', 'にせん']],
  3: [['sanzen', 'さんぜん']],
  4: [['yonsen', 'よんせん']],
  5: [['gosen', 'ごせん']],
  6: [['rokusen', 'ろくせん']],
  7: [['nanasen', 'ななせん']],
  8: [['hassen', 'はっせん']],
  9: [['kyuusen', 'きゅうせん']],
};

// Multiplier before man: 1-10 (100,000 = juuman).
const MAN = {
  1: [['ichiman', 'いちまん']],
  2: [['niman', 'にまん']],
  3: [['sanman', 'さんまん']],
  4: [['yonman', 'よんまん']],
  5: [['goman', 'ごまん']],
  6: [['rokuman', 'ろくまん']],
  7: [['nanaman', 'ななまん']],
  8: [['hachiman', 'はちまん']],
  9: [['kyuuman', 'きゅうまん']],
  10: [['juuman', 'じゅうまん']],
};

const toOpts = (list) => list.map(([romaji, kana]) => ({ romaji, kana }));

export const MIN = 1;
export const MAX = 100000;

/** Segments for n: array of arrays of {romaji, kana}. */
export function segments(n) {
  if (!Number.isInteger(n) || n < MIN || n > MAX) {
    throw new RangeError(`number must be an integer ${MIN}-${MAX}`);
  }
  const segs = [];
  const man = Math.floor(n / 10000);
  const rest = n % 10000;
  const th = Math.floor(rest / 1000);
  const hu = Math.floor((rest % 1000) / 100);
  const te = Math.floor((rest % 100) / 10);
  const on = rest % 10;
  if (man) segs.push(toOpts(MAN[man]));
  if (th) {
    // "issen" is only natural after man (ichiman issen); a bare 1000 is "sen".
    const opts = th === 1 && !man ? [THOUSANDS[1][0]] : THOUSANDS[th];
    segs.push(toOpts(opts));
  }
  if (hu) segs.push(toOpts(HUNDREDS[hu]));
  if (te) segs.push(toOpts(TENS[te]));
  if (on) segs.push(toOpts(ONES[on]));
  return segs;
}

/** The standard (first-choice) reading. */
export function standardReading(n) {
  const segs = segments(n);
  return {
    romaji: segs.map((s) => s[0].romaji).join(' '),
    kana: segs.map((s) => s[0].kana).join(''),
  };
}

/** A random reading: each segment picks the standard form or a variant. */
export function randomReading(n, rand = Math.random) {
  const segs = segments(n);
  const picks = segs.map((s) => s[Math.floor(rand() * s.length) % s.length]);
  return {
    romaji: picks.map((p) => p.romaji).join(' '),
    kana: picks.map((p) => p.kana).join(''),
  };
}

/** Every valid reading (romaji, space separated). */
export function allReadings(n) {
  return segments(n).reduce(
    (acc, seg) => acc.flatMap((prefix) => seg.map((o) => (prefix ? `${prefix} ${o.romaji}` : o.romaji))),
    [''],
  );
}

/** Kanji numeral, e.g. 3500 -> 三千五百, 100000 -> 十万. */
export function toKanji(n) {
  const man = Math.floor(n / 10000);
  const rest = n % 10000;
  let out = '';
  if (man) out += (man === 10 ? '十' : DIGIT_KANJI[man]) + '万';
  const parts = [
    [Math.floor(rest / 1000), '千'],
    [Math.floor((rest % 1000) / 100), '百'],
    [Math.floor((rest % 100) / 10), '十'],
  ];
  for (const [d, unit] of parts) {
    if (d) out += (d === 1 ? '' : DIGIT_KANJI[d]) + unit;
  }
  if (rest % 10) out += DIGIT_KANJI[rest % 10];
  return out;
}

/**
 * Normalize romaji so spelling differences don't matter:
 * case, spaces, hyphens, apostrophes, macrons (jū), long vowels (juu/ju),
 * and common Kunrei/wapuro spellings (si, ti, zyu, jyu).
 */
export function normalizeRomaji(s) {
  return s
    .toLowerCase()
    .normalize('NFC')
    .replace(/[āâ]/g, 'a')
    .replace(/[īî]/g, 'i')
    .replace(/[ūû]/g, 'u')
    .replace(/[ēê]/g, 'e')
    .replace(/[ōô]/g, 'o')
    .replace(/[\s\-'’.,]/g, '')
    .replace(/(zy|jy)/g, 'j')
    .replace(/si/g, 'shi')
    .replace(/ti/g, 'chi')
    .replace(/ou/g, 'o')
    .replace(/([aiueo])\1+/g, '$1');
}

/**
 * Grade an answer. Digits (e.g. "123" or "12,345") are compared as a number;
 * anything else is compared as romaji against every valid reading.
 */
export function checkAnswer(n, input) {
  const trimmed = String(input).trim();
  if (!trimmed) return false;
  const digits = trimmed.replace(/[,\s_]/g, '');
  if (/^\d+$/.test(digits)) return Number(digits) === n;
  const given = normalizeRomaji(trimmed);
  return allReadings(n).some((r) => normalizeRomaji(r) === given);
}

export function randomNumber(rand = Math.random) {
  return MIN + Math.floor(rand() * (MAX - MIN + 1));
}

import {
  randomNumber, randomReading, standardReading, allReadings, toKanji, checkAnswer,
} from './numbers.js';

const $ = (id) => document.getElementById(id);
const els = {
  play: $('play'), slow: $('slow'), form: $('answer-form'), answer: $('answer'), check: $('check'),
  hint: $('hint'), skip: $('skip'), hintBox: $('hint-box'), result: $('result'), next: $('next'),
  score: $('score'), streak: $('streak'), best: $('best'), voice: $('voice'), rate: $('rate'),
  rateVal: $('rate-val'), variants: $('variants'), reset: $('reset'), warning: $('voice-warning'),
};

const STORE = 'jp-numbers-v1';
const saved = JSON.parse(localStorage.getItem(STORE) || '{}');
const stats = { correct: 0, total: 0, streak: 0, best: 0, ...saved.stats };
const prefs = { voice: '', rate: 1, variants: true, ...saved.prefs };

let current = null; // { n, reading, hints, answered }
let voices = [];

function save() {
  localStorage.setItem(STORE, JSON.stringify({ stats, prefs }));
}

function renderStats() {
  els.score.textContent = `${stats.correct} / ${stats.total}`;
  els.streak.textContent = stats.streak;
  els.best.textContent = stats.best;
}

// ---------- Speech ----------
function loadVoices() {
  voices = speechSynthesis.getVoices().filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith('ja'));
  els.voice.innerHTML = '';
  for (const v of voices) {
    const opt = document.createElement('option');
    opt.value = v.voiceURI;
    opt.textContent = `${v.name} (${v.lang})`;
    if (v.voiceURI === prefs.voice) opt.selected = true;
    els.voice.append(opt);
  }
  if (!voices.length) {
    const opt = document.createElement('option');
    opt.textContent = 'Default (no Japanese voice found)';
    els.voice.append(opt);
  }
  els.warning.hidden = voices.length > 0 || speechSynthesis.getVoices().length === 0;
}

let speakTimer = null;
const SPEAK_DELAY_MS = 1000;

// Wait a moment before speaking so the audio output can wake up; otherwise
// many devices clip the start of the first word. The leading "、" adds a
// short silent lead-in for the same reason.
function speak(rate) {
  if (!current) return;
  speechSynthesis.cancel();
  clearTimeout(speakTimer);
  const text = current.reading.kana;
  speakTimer = setTimeout(() => sayNow(text, rate), SPEAK_DELAY_MS);
}

function sayNow(text, rate) {
  const u = new SpeechSynthesisUtterance(`、${text}`);
  u.lang = 'ja-JP';
  const v = voices.find((x) => x.voiceURI === prefs.voice) || voices[0];
  if (v) u.voice = v;
  u.rate = rate;
  speechSynthesis.speak(u);
}

// ---------- Game ----------
function newRound() {
  const n = randomNumber();
  const reading = prefs.variants ? randomReading(n) : standardReading(n);
  current = { n, reading, hints: 0, answered: false };
  els.answer.value = '';
  els.answer.disabled = false;
  els.check.disabled = false;
  els.hint.disabled = false;
  els.skip.disabled = false;
  els.slow.disabled = false;
  els.play.textContent = '🔊 Replay';
  els.hintBox.hidden = true;
  els.hintBox.innerHTML = '';
  els.result.hidden = true;
  els.next.hidden = true;
  speak(prefs.rate);
  els.answer.focus();
}

function showHint() {
  if (!current || current.answered) return;
  current.hints += 1;
  const { n, reading } = current;
  const digits = String(n).length;
  const lines = [`It's a ${digits}-digit number starting with ${String(n)[0]}.`];
  if (current.hints >= 2) lines.push(`Kana: <span lang="ja">${reading.kana}</span>`);
  if (current.hints >= 3) lines.push(`Kanji: <span lang="ja">${toKanji(n)}</span>`);
  els.hintBox.innerHTML = lines.join('<br>');
  els.hintBox.hidden = false;
  if (current.hints >= 3) els.hint.disabled = true;
}

function finish(correct, skipped = false) {
  current.answered = true;
  stats.total += 1;
  if (correct) {
    stats.correct += 1;
    // Answers that used a hint count as correct but don't build the streak.
    if (!current.hints) stats.streak += 1;
  } else {
    stats.streak = 0;
  }
  stats.best = Math.max(stats.best, stats.streak);
  save();
  renderStats();

  const { n, reading } = current;
  const std = standardReading(n);
  const others = allReadings(n).filter((r) => r !== reading.romaji);
  const title = correct ? (current.hints ? 'Correct! (with hint)' : 'Correct! 正解') : skipped ? 'Answer' : 'Not quite';
  els.result.className = `result ${correct ? 'ok' : 'bad'}`;
  els.result.innerHTML = `
    <h2>${title}</h2>
    <dl>
      <dt>Number</dt><dd>${n.toLocaleString('en-US')}</dd>
      <dt>Kanji</dt><dd class="kanji" lang="ja">${toKanji(n)}</dd>
      <dt>You heard</dt><dd>${reading.romaji}</dd>
      <dt>Kana</dt><dd lang="ja">${reading.kana}</dd>
      ${std.romaji !== reading.romaji ? `<dt>Standard</dt><dd>${std.romaji}</dd>` : ''}
      ${!correct && !skipped ? `<dt>You typed</dt><dd>${escapeHtml(els.answer.value)}</dd>` : ''}
    </dl>
    ${others.length ? `<p class="also">Also accepted: ${others.join(', ')}</p>` : ''}`;
  els.result.hidden = false;
  els.answer.disabled = true;
  els.check.disabled = true;
  els.hint.disabled = true;
  els.skip.disabled = true;
  els.next.hidden = false;
  els.next.focus();
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ---------- Events ----------
els.play.addEventListener('click', () => (current ? speak(prefs.rate) : newRound()));
els.slow.addEventListener('click', () => speak(Math.max(0.4, prefs.rate * 0.6)));
els.form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!current || current.answered || !els.answer.value.trim()) return;
  finish(checkAnswer(current.n, els.answer.value));
});
els.hint.addEventListener('click', showHint);
els.skip.addEventListener('click', () => current && !current.answered && finish(false, true));
els.next.addEventListener('click', newRound);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && current?.answered && document.activeElement !== els.next) {
    e.preventDefault();
    newRound();
  }
});

els.voice.addEventListener('change', () => { prefs.voice = els.voice.value; save(); });
els.rate.value = prefs.rate;
els.rateVal.textContent = Number(prefs.rate).toFixed(1);
els.rate.addEventListener('input', () => {
  prefs.rate = Number(els.rate.value);
  els.rateVal.textContent = prefs.rate.toFixed(1);
  save();
});
els.variants.checked = prefs.variants;
els.variants.addEventListener('change', () => { prefs.variants = els.variants.checked; save(); });
els.reset.addEventListener('click', () => {
  Object.assign(stats, { correct: 0, total: 0, streak: 0, best: 0 });
  save();
  renderStats();
});

renderStats();
if ('speechSynthesis' in window) {
  loadVoices();
  speechSynthesis.addEventListener('voiceschanged', loadVoices);
} else {
  els.warning.hidden = false;
  els.warning.textContent = 'This browser does not support speech. Try Chrome, Safari or Edge.';
}

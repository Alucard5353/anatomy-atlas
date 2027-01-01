/**
 * src/slice_quiz.js — Self-contained Slice Blind-Pin Quiz mode.
 * Reuses the active slice's deduplicated hit list to mask one target pill ("?"),
 * highlight its dot/leader line, present 4 choices from the same slice, and track score/streak.
 */

let _quizActive = false;
let _quizCardEl = null;
let _quizScore = 0;
let _quizTotal = 0;
let _quizStreak = 0;
let _quizLastTargetKey = '';
let _quizCurrentTarget = null;
let _quizAnswered = false;
let _maskedPillBackup = null;

function ensureQuizCardEl() {
  if (_quizCardEl) return _quizCardEl;
  const el = document.createElement('div');
  el.id = 'slice-blind-quiz-card';
  el.style.cssText = [
    'position:fixed',
    'left:50%',
    'bottom:96px',
    'transform:translateX(-50%)',
    'z-index:34',
    'display:none',
    'width:min(420px, calc(100vw - 24px))',
    'padding:12px 14px',
    'border-radius:12px',
    'background:rgba(15,23,42,0.94)',
    'border:1px solid rgba(56,189,248,0.45)',
    'box-shadow:0 12px 32px rgba(0,0,0,0.45)',
    'backdrop-filter:blur(10px)',
    'color:#f1f5f9',
    'font-size:13px',
    'pointer-events:auto'
  ].join(';');
  document.body.appendChild(el);
  _quizCardEl = el;
  return el;
}

function restoreMaskedPill() {
  if (!_maskedPillBackup) return;
  const { overlay, key, origText, pill, dot, line } = _maskedPillBackup;
  if (pill) {
    pill.textContent = origText;
    pill.style.background = '';
    pill.style.borderColor = _maskedPillBackup.origBorder || '';
    pill.style.fontWeight = '';
    pill.style.zIndex = '';
    pill.classList.remove('is-hovered', 'is-hover-active');
  }
  if (dot) dot.classList.remove('is-hovered', 'is-hover-active');
  if (line) line.classList.remove('is-hovered', 'is-hover-active');
  if (overlay) {
    overlay.classList.remove('has-hovered-label', 'has-hover');
  }
  _maskedPillBackup = null;
}

function maskTargetPill(targetKey) {
  restoreMaskedPill();
  const overlay = document.getElementById('slice-callout-layer');
  if (!overlay || !targetKey) return;
  const safeSel = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(targetKey) : targetKey.replace(/"/g, '\\"');
  const pill = overlay.querySelector(`.slice-hit-chip[data-key="${safeSel}"]`);
  const dot = overlay.querySelector(`.slice-hit-dot[data-key="${safeSel}"]`);
  const line = overlay.querySelector(`.slice-leader-line[data-key="${safeSel}"]`);
  if (!pill) return;
  _maskedPillBackup = {
    overlay,
    key: targetKey,
    origText: pill.textContent,
    origBorder: pill.style.borderColor,
    pill,
    dot,
    line
  };
  pill.textContent = '?';
  pill.style.fontWeight = '700';
  pill.style.borderColor = '#facc15';
  pill.style.zIndex = '12';
  pill.classList.add('is-hovered', 'is-hover-active');
  if (dot) dot.classList.add('is-hovered', 'is-hover-active');
  if (line) line.classList.add('is-hovered', 'is-hover-active');
  overlay.classList.add('has-hovered-label', 'has-hover');
}

function pickChoices(items, target) {
  const sameSys = items.filter((it) => it.key !== target.key && it.sys === target.sys && it.name !== target.name);
  const others = items.filter((it) => it.key !== target.key && it.sys !== target.sys && it.name !== target.name);
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  };
  const distractors = shuffle(sameSys).concat(shuffle(others)).slice(0, 3);
  return shuffle([target, ...distractors]);
}

export function isSliceBlindPinQuizActive() {
  return _quizActive;
}

export function syncSliceBlindPinMask() {
  if (_quizActive && _quizCurrentTarget && !_quizAnswered) {
    maskTargetPill(_quizCurrentTarget.key);
  }
}

function renderQuizCard(choices, ctx) {
  const card = ensureQuizCardEl();
  card.style.display = 'block';
  card.innerHTML = '';

  const header = document.createElement('div');
  header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;';
  const title = document.createElement('span');
  title.style.cssText = 'font-weight:700;color:#38bdf8;';
  title.textContent = 'Slice Blind-Pin Quiz';
  const stats = document.createElement('span');
  stats.style.cssText = 'font-size:12px;color:#cbd5e1;';
  stats.textContent = `Score ${_quizScore}/${_quizTotal} · Streak ${_quizStreak}`;
  header.appendChild(title);
  header.appendChild(stats);
  card.appendChild(header);

  const prompt = document.createElement('div');
  prompt.style.cssText = 'font-size:12px;color:#e2e8f0;margin-bottom:8px;';
  prompt.textContent = 'Identify the highlighted structure marked "?" on this slice:';
  card.appendChild(prompt);

  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px;';

  const buttons = [];
  choices.forEach((choice) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = choice.name;
    btn.style.cssText = 'padding:7px 8px;border-radius:8px;border:1px solid rgba(148,163,184,0.35);background:rgba(30,41,59,0.9);color:#f8fafc;font-size:12px;text-align:left;cursor:pointer;line-height:1.25;';
    btn.addEventListener('click', () => {
      if (_quizAnswered) return;
      _quizAnswered = true;
      _quizTotal++;
      const isCorrect = choice.key === _quizCurrentTarget.key;
      if (isCorrect) {
        _quizScore++;
        _quizStreak++;
      } else {
        _quizStreak = 0;
      }
      stats.textContent = `Score ${_quizScore}/${_quizTotal} · Streak ${_quizStreak}`;
      buttons.forEach((b, idx) => {
        b.disabled = true;
        b.style.cursor = 'default';
        const c = choices[idx];
        if (c.key === _quizCurrentTarget.key) {
          b.style.background = 'rgba(16,185,129,0.28)';
          b.style.borderColor = '#34d399';
        } else if (c.key === choice.key && !isCorrect) {
          b.style.background = 'rgba(239,68,68,0.28)';
          b.style.borderColor = '#f87171';
        } else {
          b.style.opacity = '0.6';
        }
      });
      if (_maskedPillBackup && _maskedPillBackup.pill) {
        _maskedPillBackup.pill.textContent = _quizCurrentTarget.name;
        _maskedPillBackup.pill.style.borderColor = isCorrect ? '#34d399' : '#f87171';
      }
      prompt.textContent = isCorrect
        ? `Correct! ${_quizCurrentTarget.name}`
        : `Answer: ${_quizCurrentTarget.name}`;
    });
    buttons.push(btn);
    grid.appendChild(btn);
  });
  card.appendChild(grid);

  const footer = document.createElement('div');
  footer.style.cssText = 'display:flex;justify-content:space-between;gap:8px;';
  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.textContent = 'Next Pin';
  nextBtn.style.cssText = 'flex:1;padding:6px 10px;border-radius:8px;border:1px solid rgba(56,189,248,0.55);background:rgba(14,165,233,0.2);color:#e0f2fe;font-weight:600;cursor:pointer;';
  nextBtn.addEventListener('click', () => nextSliceBlindPinQuestion(ctx));

  const exitBtn = document.createElement('button');
  exitBtn.type = 'button';
  exitBtn.textContent = 'Exit Quiz';
  exitBtn.style.cssText = 'padding:6px 12px;border-radius:8px;border:1px solid rgba(148,163,184,0.4);background:rgba(30,41,59,0.85);color:#cbd5e1;cursor:pointer;';
  exitBtn.addEventListener('click', () => exitSliceBlindPinQuiz(ctx));

  footer.appendChild(nextBtn);
  footer.appendChild(exitBtn);
  card.appendChild(footer);
}

export function nextSliceBlindPinQuestion(ctx) {
  const items = typeof ctx?.getSliceActiveItems === 'function' ? ctx.getSliceActiveItems() : [];
  if (!Array.isArray(items) || items.length < 4) {
    exitSliceBlindPinQuiz(ctx);
    return false;
  }
  const pool = items.filter((it) => it && it.key && it.name);
  if (pool.length < 4) return false;
  let candidates = pool.filter((it) => it.key !== _quizLastTargetKey);
  if (!candidates.length) candidates = pool;
  const target = candidates[Math.floor(Math.random() * candidates.length)];
  _quizCurrentTarget = target;
  _quizLastTargetKey = target.key;
  _quizAnswered = false;
  const choices = pickChoices(pool, target);
  maskTargetPill(target.key);
  renderQuizCard(choices, ctx);
  return true;
}

export function startSliceBlindPinQuiz(ctx) {
  _quizActive = true;
  _quizScore = 0;
  _quizTotal = 0;
  _quizStreak = 0;
  _quizLastTargetKey = '';
  if (typeof ctx?.onEnter === 'function') ctx.onEnter();
  return nextSliceBlindPinQuestion(ctx);
}

export function exitSliceBlindPinQuiz(ctx) {
  _quizActive = false;
  _quizCurrentTarget = null;
  _quizAnswered = false;
  restoreMaskedPill();
  if (_quizCardEl) _quizCardEl.style.display = 'none';
  if (typeof ctx?.onExit === 'function') ctx.onExit();
}

'use strict';

/**
 * visual-solve.js — 解き方を見せる「1マスずつ」「1行・1列ずつ」の解答
 *
 *   1. まず解答の手順を記録する（列→行の順に1本ずつ解き、そのとき決まったマスを記録。
 *      進まなくなったら詰め処理。通常の解答と同じ順番・同じ論理）
 *   2. 記録を、画面の書き換えごと（最速）に 1マス または 1本ずつ 再生する。
 *      いま処理している行・列は黄色で示す。大きい問題は「速さ」で1回に進める量を増やせる。
 *
 * 依存（グローバル）: lineSolve, intensiveLineSolve（solver.js）, App, el, validateHints,
 *                     setStatus, updateSolveRate（main.js）
 */
const VisualSolve = (() => {
  const UNK = -1;
  let _run = null;   // 実行中の再生 { mode, raf, ... }

  const t = (key, fallback, params) => {
    if (typeof I18n === 'undefined') return fallback;
    const s = I18n.t(key, params);
    return s === key ? fallback : s;
  };

  /** 解答の手順を記録する。events: [{ kind:'row'|'col', index, cells:[[r,c,v],...] }] */
  function trace(rowHints, colHints) {
    const R = rowHints.length, C = colHints.length;
    const grid = Array.from({ length: R }, () => new Array(C).fill(UNK));
    const events = [];
    let contradiction = false;

    const pass = (solveLine) => {
      let changed = 0;
      for (let c = 0; c < C && !contradiction; c++) {             // 列（VBA版と同じく縦が先）
        const col = grid.map(row => row[c]);
        if (col.every(v => v !== UNK)) continue;
        const next = solveLine(colHints[c], col);
        if (next === null) { contradiction = true; break; }
        const cells = [];
        for (let r = 0; r < R; r++) if (grid[r][c] === UNK && next[r] !== UNK) { grid[r][c] = next[r]; cells.push([r, c, next[r]]); }
        if (cells.length) { events.push({ kind: 'col', index: c, cells }); changed += cells.length; }
      }
      for (let r = 0; r < R && !contradiction; r++) {             // 行
        if (grid[r].every(v => v !== UNK)) continue;
        const next = solveLine(rowHints[r], grid[r]);
        if (next === null) { contradiction = true; break; }
        const cells = [];
        for (let c = 0; c < C; c++) if (grid[r][c] === UNK && next[c] !== UNK) { grid[r][c] = next[c]; cells.push([r, c, next[c]]); }
        if (cells.length) { events.push({ kind: 'row', index: r, cells }); changed += cells.length; }
      }
      return changed;
    };

    let stuck = 0;
    for (let i = 0; i < 500 && !contradiction; i++) {
      if (grid.every(row => row.every(v => v !== UNK))) break;
      if (pass(lineSolve) > 0) { stuck = 0; continue; }
      if (contradiction) break;
      if (pass(intensiveLineSolve) > 0) { stuck = 0; continue; }   // 詰め処理
      if (++stuck >= 2) break;
    }
    const known = grid.reduce((a, row) => a + row.filter(v => v !== UNK).length, 0);
    return { events, contradiction, rate: known / (R * C), solved: known === R * C && !contradiction };
  }

  // ─── 画面への反映 ─────────────────────────────────────────

  function _hintCell(kind, index) {
    const hi = App.hintInput;
    return kind === 'row' ? (hi._rowCells || [])[index] : (hi._colCells || [])[index];
  }

  /** いま処理している行・列を黄色で示す（前の強調は消す） */
  function _highlight(kind, index) {
    const gc = App.gridCanvas, ctx = gc.ctx, cs = gc.cellSize;
    if (_run.hl) {
      const p = _run.hl;
      if (p.kind === 'row') for (let c = 0; c < gc.cols; c++) gc._renderCell(p.index, c);
      else for (let r = 0; r < gc.rows; r++) gc._renderCell(r, p.index);
      const old = _hintCell(p.kind, p.index);
      if (old) old.classList.remove('vs-active');
    }
    _run.hl = kind ? { kind, index } : null;
    if (!kind) return;
    ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
    if (kind === 'row') ctx.fillRect(0, index * cs, gc.cols * cs, cs);
    else ctx.fillRect(index * cs, 0, cs, gc.rows * cs);
    const cell = _hintCell(kind, index);
    if (cell) cell.classList.add('vs-active');
  }

  function _apply([r, c, v]) {
    App.gridCanvas.grid[r][c] = v;
  }

  // ─── 再生 ─────────────────────────────────────────────────

  function start(mode) {
    if (_run) { stop(t('solver.visualStopped', '⏹ 表示を止めました')); return; }
    if (App.solving) return;
    if (typeof stopAutoStep === 'function') stopAutoStep();

    const rowHints = App.hintInput.getRowHints();
    const colHints = App.hintInput.getColHints();
    if (!validateHints(rowHints, colHints)) return;

    const result = trace(rowHints, colHints);
    App.gridCanvas.reset();
    updateSolveRate(0);

    // 1マスずつ: 決まったマスを1つずつ。1行・1列ずつ: 1本ぶんをまとめて
    const steps = mode === 'cell'
      ? result.events.flatMap(ev => ev.cells.map(cell => ({ kind: ev.kind, index: ev.index, cells: [cell] })))
      : result.events;
    const total = App.rows * App.cols;
    let known = 0, i = 0;

    _run = { mode, result, raf: 0, hl: null };
    _setButtons(mode);

    const frame = () => {
      if (!_run) return;
      const speed = Math.max(1, parseInt(el.visualSpeed && el.visualSpeed.value, 10) || 1);
      let last = null;
      for (let k = 0; k < speed && i < steps.length; k++, i++) {
        const s = steps[i];
        s.cells.forEach(cell => { _apply(cell); known++; });
        last = s;
      }
      if (last) {
        // 変わった行・列だけ描き直し、処理中の線を強調
        if (last.kind === 'row') for (let c = 0; c < App.cols; c++) App.gridCanvas._renderCell(last.index, c);
        else for (let r = 0; r < App.rows; r++) App.gridCanvas._renderCell(r, last.index);
        if (speed > 1) App.gridCanvas.render();
        _highlight(last.kind, last.index);
        updateSolveRate(known / total);
        setStatus(`${mode === 'cell' ? t('solver.byCellRunning', '1マスずつ表示中') : t('solver.byLineRunning', '1行・1列ずつ表示中')}… ${i}/${steps.length}`);
      }
      if (i < steps.length) { _run.raf = requestAnimationFrame(frame); return; }
      _finish();
    };
    _run.raf = requestAnimationFrame(frame);
  }

  function _finish() {
    const r = _run.result;
    _highlight(null);
    App.gridCanvas.render();
    _run = null;
    _setButtons(null);
    const warn = App.hintWarning ? ` ／ ${App.hintWarning}` : '';
    const pct = Math.round(r.rate * 100);
    if (r.contradiction) setStatus(`矛盾を検出しました（${pct}% まで確定。ヒントを確認してください）${warn}`, 'error');
    else if (r.solved) setStatus(`解答完了！${warn}`, warn ? 'error' : 'success');
    else setStatus(`解答一部完了: ${pct}% 確定${warn}`, warn ? 'error' : '');
  }

  /** 再生を止める（問題の読み込みやリセットのときにも呼ぶ） */
  function stop(message) {
    if (!_run) return;
    cancelAnimationFrame(_run.raf);
    _highlight(null);
    App.gridCanvas.render();
    _run = null;
    _setButtons(null);
    if (message) setStatus(message);
  }

  function _setButtons(running) {
    const set = (btn, mode, label, stopLabel) => {
      if (!btn) return;
      btn.textContent = running === mode ? stopLabel : label;
      btn.classList.toggle('btn-primary', running === mode);
      btn.classList.toggle('btn-secondary', running !== mode);
      btn.disabled = !!running && running !== mode;
    };
    const stopLabel = t('solver.visualStop', '■ 停止');
    set(el.btnByCell, 'cell', t('solver.byCell', '🔲 1マスずつ'), stopLabel);
    set(el.btnByLine, 'line', t('solver.byLine', '📏 1行・1列ずつ'), stopLabel);
    [el.btnSolve, el.btnStep, el.btnAutoStep].forEach(b => { if (b) b.disabled = !!running; });
  }

  function init() {
    el.btnByCell   = document.getElementById('btn-by-cell');
    el.btnByLine   = document.getElementById('btn-by-line');
    el.visualSpeed = document.getElementById('visual-speed');
    if (!el.btnByCell) return;
    el.btnByCell.addEventListener('click', () => start('cell'));
    el.btnByLine.addEventListener('click', () => start('line'));
    document.addEventListener('langchange', () => { if (!_run) _setButtons(null); });
    // 画面が描き直されたら（ズーム・読み込み）強調はやり直さない（再生中は次の書き換えで戻る）
  }

  return { init, start, stop, trace };
})();

document.addEventListener('DOMContentLoaded', () => VisualSolve.init());

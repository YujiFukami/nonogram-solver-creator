/**
 * line-demo.js — 技術解説ページの「1列ソルバーを試す」
 *
 * マス数と数字を入れ、マスをクリックして黒・白を置くと、
 *   ・数字ごとの範囲の表
 *   ・数字ごとのパターン行列（OK / NG）
 *   ・確定するマス
 * をその場で表示する。並べ方をすべて数えるので、答えは厳密（本文の規則で決まらないマスも決まる）。
 * 図の見た目は tools/algo-figs.js と同じクラス（af-*）を使う。
 */
(function () {
  'use strict';
  const root = document.getElementById('line-demo');
  if (!root) return;
  const ja = (document.documentElement.lang || 'ja') === 'ja';
  const T = (j, e) => (ja ? j : e);
  const MAX_N = 25;
  const MAX_WAYS = 200000;

  let n = 10;
  let clues = [3, 2, 1];
  let cells = new Array(n).fill(0);          // 0 未確定 / 1 黒 / 2 白

  root.innerHTML = `
    <div class="ld-form">
      <label>${T('マス数', 'Cells')} <input type="number" id="ld-n" min="1" max="${MAX_N}" value="${n}"></label>
      <label>${T('数字', 'Clues')} <input type="text" id="ld-clues" value="${clues.join(' ')}" inputmode="numeric"></label>
      <button type="button" id="ld-clear">${T('黒・白を消す', 'Clear cells')}</button>
    </div>
    <p class="ld-help">${T('下の列のマスをクリックすると「未確定 → 黒 → 白」と切り替わります。', 'Click a cell below to cycle unknown → black → white.')}</p>
    <div id="ld-input" class="ld-input"></div>
    <div id="ld-msg" class="ld-msg" aria-live="polite"></div>
    <div id="ld-out" class="af-scroll"></div>`;
  const $ = id => root.querySelector('#' + id);

  /** 並べ方をすべて列挙（各数字の開始位置の配列） */
  function enumerate() {
    const m = clues.length;
    const ways = [];
    const suffix = new Array(m + 1).fill(0);   // 数字 k 以降に必要な最小マス数
    for (let k = m - 1; k >= 0; k--) suffix[k] = clues[k] + (k < m - 1 ? 1 + suffix[k + 1] : 0);
    const starts = new Array(m);
    let overflow = false;
    (function rec(k, from) {
      if (overflow) return;
      if (k === m) {
        for (let i = from; i < n; i++) if (cells[i] === 1) return;   // 最後のブロックの後に黒があれば不可
        if (ways.length >= MAX_WAYS) { overflow = true; return; }
        ways.push(starts.slice());
        return;
      }
      const h = clues[k];
      for (let s = from; s + suffix[k] <= n; s++) {
        if (s > from && cells[s - 1] === 1) break;                    // 間（白になるマス）に黒があれば、以降も不可
        let ok = true;
        for (let i = s; i < s + h; i++) if (cells[i] === 2) { ok = false; break; }
        if (!ok) continue;
        if (s + h < n && cells[s + h] === 1) continue;                // ブロックの直後が黒なら不可
        starts[k] = s;
        rec(k + 1, s + h + 1);
      }
    })(0, 0);
    return { ways, overflow };
  }

  const cellHtml = (ch, ci) => {
    switch (ch) {
      case 'b': return '<span class="af-c af-b"></span>';
      case '.': return '<span class="af-c af-w">・</span>';
      case 'o': return `<span class="af-c af-o k${ci % 3}"></span>`;
      case 'N': return '<span class="af-c af-b af-new"></span>';
      case 'n': return '<span class="af-c af-w af-new">・</span>';
      case 'p': return `<span class="af-c af-p k${ci % 3}"></span>`;
      default: return '<span class="af-c"></span>';
    }
  };
  const lineHtml = (arr, ci, label) =>
    `<div class="af-row">${label != null ? `<span class="af-lab">${label}</span>` : ''}<span class="af-line">${arr.map(ch => cellHtml(ch, ci)).join('')}</span></div>`;

  function renderInput() {
    const head = Array.from({ length: n }, (_, i) => `<span class="af-c af-h">${i + 1}</span>`).join('');
    const body = cells.map((c, i) =>
      `<button type="button" class="af-c ld-cell ${c === 1 ? 'af-b' : c === 2 ? 'af-w' : ''}" data-i="${i}" aria-label="${i + 1}">${c === 2 ? '・' : ''}</button>`).join('');
    $('ld-input').innerHTML = `<div class="af-row"><span class="af-line af-hline">${head}</span></div><div class="af-row"><span class="af-line">${body}</span></div>`;
  }

  function render() {
    renderInput();
    const out = $('ld-out');
    const msg = $('ld-msg');
    const sum = clues.reduce((a, b) => a + b, 0) + Math.max(0, clues.length - 1);
    if (!clues.length) { msg.textContent = T('数字を入れてください（例: 3 2 1）', 'Enter clues (e.g. 3 2 1)'); out.innerHTML = ''; return; }
    if (sum > n) { msg.textContent = T(`数字が長すぎます（最低 ${sum} マス必要）`, `Clues too long (needs at least ${sum} cells)`); out.innerHTML = ''; return; }
    const { ways, overflow } = enumerate();
    if (overflow) { msg.textContent = T('並べ方が多すぎるので、マスか数字を減らしてください', 'Too many placements; use fewer cells or clues'); out.innerHTML = ''; return; }
    if (!ways.length) { msg.innerHTML = `<strong class="ld-bad">${T('矛盾しています：この状態に合う並べ方がありません', 'Contradiction: no placement fits these cells')}</strong>`; out.innerHTML = ''; return; }

    const m = clues.length;
    // 数字ごとの「事前の範囲」（他のマスを見ない）と、実際に取りうる開始位置
    const pre = [];
    let left = 0;
    for (let k = 0; k < m; k++) { pre.push({ s0: left }); left += clues[k] + 1; }
    let right = n;
    for (let k = m - 1; k >= 0; k--) { pre[k].s1 = right - clues[k]; right -= clues[k] + 1; }
    const possible = clues.map(() => new Set());
    ways.forEach(w => w.forEach((s, k) => possible[k].add(s)));

    // 確定するマス
    const blackCnt = new Array(n).fill(0);
    ways.forEach(w => w.forEach((s, k) => { for (let i = s; i < s + clues[k]; i++) blackCnt[i]++; }));
    const result = blackCnt.map((c, i) => {
      if (c === ways.length) return cells[i] === 1 ? 'b' : 'N';
      if (c === 0) return cells[i] === 2 ? '.' : 'n';
      return ' ';
    });
    const newCnt = result.filter(ch => ch === 'N' || ch === 'n').length;
    msg.innerHTML = T(`この状態に合う並べ方：<strong>${ways.length}</strong> 通り ／ 新しく決まるマス：<strong>${newCnt}</strong>`,
      `Placements that fit: <strong>${ways.length}</strong> / newly fixed cells: <strong>${newCnt}</strong>`);

    // 範囲の表
    const tableRows = clues.map((h, k) => {
      const ps = [...possible[k]];
      const a = Math.min(...ps), b = Math.max(...ps) + h - 1;
      const arr = Array.from({ length: n }, (_, i) => {
        if (i < a || i > b) return '.';
        const always = ps.every(s => i >= s && i < s + h);
        return always ? 'b' : 'o';
      });
      return `<div class="af-row"><span class="af-lab af-lab-k k${k % 3}">${h}</span><span class="af-line">${arr.map(ch => cellHtml(ch, k)).join('')}</span></div>`;
    }).join('');

    // パターン行列（事前の範囲の中の全パターン。この状態に合わないものは NG）
    const mats = clues.map((h, k) => {
      const { s0, s1 } = pre[k];
      const width = s1 + h - s0;
      const rows = [];
      for (let s = s0; s <= s1; s++) {
        const arr = Array.from({ length: width }, (_, j) => (j >= s - s0 && j < s - s0 + h ? 'p' : ' '));
        const ok = possible[k].has(s);
        rows.push(`<div class="af-row${ok ? '' : ' af-ngrow'}"><span class="af-line">${arr.map(ch => cellHtml(ch, k)).join('')}</span><span class="af-st af-${ok ? 'ok' : 'ng'}">${ok ? 'OK' : 'NG'}</span></div>`);
      }
      return `<div class="af-col"><div class="af-ctitle">${T(`数字${h}：${s0 + 1}〜${s1 + h}マス目`, `Clue ${h}: cells ${s0 + 1}–${s1 + h}`)}</div><div class="af-pm">${rows.join('')}</div></div>`;
    }).join('');

    out.innerHTML = `<div class="af-stack">
      <div class="af-ctitle">${T('数字ごとの範囲', 'Range of each clue')}</div>
      <div class="af-table">${tableRows}</div>
      <div class="af-down"><span class="af-arrow">↓</span></div>
      <div class="af-ctitle">${T('パターン行列', 'Pattern matrices')}</div>
      <div class="af-cols">${mats}</div>
      <div class="af-down"><span class="af-arrow">↓</span><span class="af-dtext">${T('OK のパターンすべてに共通するマスが確定', 'Cells shared by every OK pattern are fixed')}</span></div>
      ${lineHtml(result, 0, T('結果', 'Result'))}
    </div>`;
  }

  root.addEventListener('click', e => {
    const b = e.target.closest('.ld-cell');
    if (!b) return;
    const i = +b.dataset.i;
    cells[i] = (cells[i] + 1) % 3;
    render();
  });
  $('ld-n').addEventListener('change', () => {
    n = Math.max(1, Math.min(MAX_N, parseInt($('ld-n').value, 10) || 10));
    $('ld-n').value = n;
    cells = new Array(n).fill(0);
    render();
  });
  $('ld-clues').addEventListener('input', () => {
    clues = ($('ld-clues').value.match(/\d+/g) || []).map(Number).filter(x => x > 0).slice(0, 12);
    render();
  });
  $('ld-clear').addEventListener('click', () => { cells = new Array(n).fill(0); render(); });
  render();
})();

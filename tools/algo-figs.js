/**
 * algo-figs.js — 技術解説ページの図と数式を HTML / MathML で作る（build-pages.js から呼ぶ）
 *
 * 本文（content/{lang}/algorithm.html）に
 *   <!--fig:名前-->   … 図（figure）。番号は出てくる順に自動で付ける
 *   <!--math:名前-->  … 数式（MathML）
 * と書くと、ここで作った HTML に置き換わる。画像ではなく文字なので、検索にも拾われ、拡大してもくっきりする。
 *
 * マスの書き方（1文字 = 1マス）
 *   ' ' 未確定   'b' 黒   '.' 白（・）   'o' 範囲内の未確定（数字の色）
 *   'R' 追加された黒   'W' 追加された白   'N' 新しく決まった黒   'n' 新しく決まった白
 *   '0'〜'9' 数値（数値モード）
 */
'use strict';

const CLUE_LABEL = ['3', '2', '1'];          // 例の数字（色の順：オレンジ・青・黄）

const L = (lang, ja, en) => (lang === 'ja' ? ja : en);
const escH = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ─── 部品 ────────────────────────────────────────────────

function cell(ch, ci, numeric) {
  const cls = ['af-c'];
  let txt = '';
  switch (ch) {
    case ' ': break;
    case 'b': cls.push('af-b'); break;
    case '.': cls.push('af-w'); txt = '・'; break;
    case 'o': cls.push('af-o'); break;
    case 'R': cls.push('af-b', 'af-add'); break;
    case 'W': cls.push('af-w', 'af-add'); txt = '・'; break;
    case 'N': cls.push('af-b', 'af-new'); break;
    case 'n': cls.push('af-w', 'af-new'); txt = '・'; break;
    default:
      txt = ch;
      cls.push('af-num');
      if (numeric && ch !== '0') cls.push('af-o');
      if (numeric && ch === '0') cls.push('af-zero');
  }
  if (ci != null && (cls.includes('af-o'))) cls.push('k' + ci);
  return `<span class="${cls.join(' ')}">${txt}</span>`;
}

/** 1列（ラベル付き） */
function line(s, { label = '', ci = null, numeric = false, red = [] } = {}) {
  const cells = [...s].map((ch, i) => {
    let h = cell(ch, ci, numeric);
    if (red.includes(i)) h = h.replace('class="af-c', 'class="af-c af-red');
    return h;
  }).join('');
  return `<div class="af-row">${label ? `<span class="af-lab">${escH(label)}</span>` : ''}<span class="af-line">${cells}</span></div>`;
}

function header(n) {
  let h = '';
  for (let i = 1; i <= n; i++) h += `<span class="af-c af-h">${i}</span>`;
  return `<div class="af-row"><span class="af-lab af-lab-k"></span><span class="af-line af-hline">${h}</span></div>`;
}

/** 範囲の表（数字ごとに1行） rows: [ci, 's'] */
function table(rows, { head = false, numeric = false } = {}) {
  const n = rows[0][1].length;
  const body = rows.map(([ci, s]) =>
    `<div class="af-row"><span class="af-lab af-lab-k k${ci}">${CLUE_LABEL[ci]}</span><span class="af-line">${[...s].map(ch => cell(ch, ci, numeric)).join('')}</span></div>`).join('');
  return `<div class="af-table">${head ? header(n) : ''}${body}</div>`;
}

/** パターン行列 rows: ['11100', 'ok'|'ng'|''] */
function pm(rows, ci, { numeric = false, zeroNg = false } = {}) {
  const body = rows.map(([s, st]) => {
    const cells = [...s].map(ch => {
      if (zeroNg && st === 'ng') return numeric ? '<span class="af-c af-num af-zero">0</span>' : '<span class="af-c"></span>';
      if (ch === '1') return numeric ? `<span class="af-c af-num af-o k${ci}">1</span>` : `<span class="af-c af-p k${ci}"></span>`;
      return numeric ? '<span class="af-c af-num af-zero">0</span>' : '<span class="af-c"></span>';
    }).join('');
    const tag = st && !zeroNg ? `<span class="af-st af-${st}">${st.toUpperCase()}</span>` : '<span class="af-st"></span>';
    return `<div class="af-row${st === 'ng' && !zeroNg ? ' af-ngrow' : ''}"><span class="af-line">${cells}</span>${tag}</div>`;
  }).join('');
  return `<div class="af-pm">${body}</div>`;
}

const down = (text = '') => `<div class="af-down"><span class="af-arrow">↓</span>${text ? `<span class="af-dtext">${text}</span>` : ''}</div>`;
const note = text => `<div class="af-note">${text}</div>`;
const col = (title, ...items) => `<div class="af-col">${title ? `<div class="af-ctitle">${title}</div>` : ''}${items.join('')}</div>`;
const cols = (...c) => `<div class="af-cols">${c.join('')}</div>`;
const stack = (...items) => `<div class="af-stack">${items.join('')}</div>`;

// ─── 例のデータ（10マス・数字「3 2 1」） ───────────────────

const T0 = [[0, 'ooooo.....'], [1, '....oooo..'], [2, '.......ooo']];
const T1 = [[0, 'ooboo.....'], [1, '....oooo..'], [2, '.......ooo']];

// ─── 図 ──────────────────────────────────────────────────

const FIGS = {
  rules: lang => ({
    cap: L(lang, 'マスの3つの状態と、数字ごとの「範囲」の表し方', 'The three cell states and how the range of each clue is shown'),
    body: stack(
      cols(
        col(L(lang, '未確定', 'Unknown'), line(' ')),
        col(L(lang, '黒マス（●）', 'Black (●)'), line('b')),
        col(L(lang, '白マス（・）', 'White (・)'), line('.')),
        col(L(lang, '数字3が置けるマス', 'Cells clue 3 may use'), line('o', { ci: 0 })),
        col(L(lang, '数字2', 'Clue 2'), line('o', { ci: 1 })),
        col(L(lang, '数字1', 'Clue 1'), line('o', { ci: 2 })),
      ),
      cols(
        col(L(lang, '追加されたマス', 'Newly given cell'), line('RW')),
        col(L(lang, '新しく決まったマス', 'Newly deduced cell'), line('Nn')),
      ),
    ),
  }),

  initial: lang => ({
    cap: L(lang, '初回解答：10マスに「3 2 1」。数字ごとにパターンを並べ、全パターンに共通するマスを確定させる',
      'First pass: clues "3 2 1" in 10 cells. List the patterns of each clue and fix the cells common to all patterns'),
    body: stack(
      line('          ', { label: '3 2 1' }),
      down(L(lang, '数字ごとに、置ける範囲（開始位置〜終了位置）を求める', 'Find the range (start to end) of each clue')),
      table(T0, { head: true }),
      down(L(lang, '範囲の中で、数字の置き方（パターン）をすべて並べる', 'List every placement (pattern) inside each range')),
      cols(
        col(L(lang, '数字3：1〜5マス目', 'Clue 3: cells 1–5'), pm([['11100', ''], ['01110', ''], ['00111', '']], 0), down(), line('ooboo', { ci: 0 })),
        col(L(lang, '数字2：5〜8マス目', 'Clue 2: cells 5–8'), pm([['1100', ''], ['0110', ''], ['0011', '']], 1), down(), line('oooo', { ci: 1 })),
        col(L(lang, '数字1：8〜10マス目', 'Clue 1: cells 8–10'), pm([['100', ''], ['010', ''], ['001', '']], 2), down(), line('ooo', { ci: 2 })),
      ),
      note(L(lang, 'すべての行で塗られている列だけが黒（数字3の3マス目）', 'Only a column filled in every row becomes black (cell 3 for clue 3)')),
      down(L(lang, '表に戻し、縦に見る：どれかの行が ● なら黒、全部の行が ・ なら白', 'Back to the table, read each column: black if any row is ●, white if every row is ・')),
      table(T1),
      down(),
      line('  N       ', { label: '3 2 1' }),
    ),
  }),

  black1: lang => ({
    cap: L(lang, '追加回答（黒マスが増え、当てはまる数字が1つだけ）：パターンを OK / NG に分け、OK だけの共通部分を新しい解にする',
      'Update (a black cell is added and only one clue can cover it): split the patterns into OK / NG and keep the part common to the OK ones'),
    body: stack(
      line('  b       ', { label: L(lang, '前回', 'Before') }),
      line(' R        ', { label: L(lang, '追加', 'Added') }),
      note(L(lang, '2マス目に届くのは数字3だけ（数字2は5〜8、数字1は8〜10マス目）', 'Only clue 3 can reach cell 2 (clue 2 covers 5–8, clue 1 covers 8–10)')),
      table(T1),
      down(),
      col(L(lang, '数字3：1〜5マス目', 'Clue 3: cells 1–5'),
        line('obboo', { ci: 0 }),
        down(L(lang, '黒マスをすべて含むパターンだけ OK', 'Only patterns that contain every black cell are OK')),
        pm([['11100', 'ok'], ['01110', 'ok'], ['00111', 'ng']], 0),
        down(L(lang, 'NG の行を消して共通部分をとる', 'Drop the NG rows and take the common part')),
        pm([['11100', 'ok'], ['01110', 'ok'], ['00111', 'ng']], 0, { zeroNg: true }),
        down(),
        line('obbo.', { ci: 0 })),
      down(L(lang, '数字3の範囲が1〜4マス目に縮む', 'The range of clue 3 shrinks to cells 1–4')),
      table([[0, 'obbo......'], [1, '....oooo..'], [2, '.......ooo']]),
      down(),
      line(' bb       ', { label: L(lang, '新しい解', 'New') }),
    ),
  }),

  black2: lang => ({
    cap: L(lang, '追加回答（黒マス、範囲の連鎖）：数字1の終了位置が前へずれると、前にある数字2・3の終了位置も連鎖してずれる',
      'Update with a chain of ranges: when the end of clue 1 moves left, the ends of clues 2 and 3 before it move too'),
    body: stack(
      line('  b       ', { label: L(lang, '前回', 'Before') }),
      line('        R ', { label: L(lang, '追加', 'Added') }),
      note(L(lang, '9マス目に届くのは数字1だけ', 'Only clue 1 can reach cell 9')),
      table(T1),
      down(),
      col(L(lang, '数字1：8〜10マス目', 'Clue 1: cells 8–10'),
        line('obo', { ci: 2 }), down(), pm([['100', 'ng'], ['010', 'ok'], ['001', 'ng']], 2), down(), line('.b.', { ci: 2 })),
      down(L(lang, '数字1は9マス目に決定。数字2は7マス目まで、数字3は4マス目までに縮む（間に白が1マス必要）',
        'Clue 1 is fixed at cell 9. Clue 2 must end by cell 7 and clue 3 by cell 4 (one white cell between blocks)')),
      table([[0, 'oobo......'], [1, '....ooo...'], [2, '........b.']]),
      down(L(lang, '縮んだ範囲で、もう一度パターンを調べる', 'Check the patterns again in the narrower ranges')),
      cols(
        col(L(lang, '数字3：1〜4マス目', 'Clue 3: cells 1–4'), line('oobo', { ci: 0 }), down(), pm([['1110', 'ok'], ['0111', 'ok']], 0), down(), line('obbo', { ci: 0 })),
        col(L(lang, '数字2：5〜7マス目', 'Clue 2: cells 5–7'), line('ooo', { ci: 1 }), down(), pm([['110', 'ok'], ['011', 'ok']], 1), down(), line('obo', { ci: 1 })),
      ),
      down(),
      table([[0, 'obbo......'], [1, '....obo...'], [2, '........b.']]),
      down(),
      line(' Nb  N nbn', { label: L(lang, '新しい解', 'New') }),
    ),
  }),

  black3a: lang => ({
    cap: L(lang, '追加回答（黒マスに当てはまる数字が2つ）その1：場合分けして両方に共通する部分だけを確定。この例では新しく決まるマスはない',
      'Update when two clues can cover the black cell (1): solve each case and keep only what both share. Here nothing new is found'),
    body: stack(
      line('  b       ', { label: L(lang, '前回', 'Before') }),
      line('    R     ', { label: L(lang, '追加', 'Added') }),
      note(L(lang, '5マス目には数字3と数字2の両方が届く', 'Both clue 3 and clue 2 can reach cell 5')),
      table(T1),
      down(),
      cols(
        col(L(lang, '数字3だった場合', 'If it is clue 3'), table([[0, '..bbb.....'], [1, '......bb..'], [2, '.........b']]), down(), line('..bbb.bb.b')),
        col(L(lang, '数字2だった場合', 'If it is clue 2'), table([[0, 'bbb.......'], [1, '....bb....'], [2, '.......ooo']]), down(), line('bbb.bb.   ')),
      ),
      down(L(lang, '両方で同じになったマスだけを確定', 'Fix only the cells that agree in both cases')),
      line('  b b     ', { label: L(lang, '新しい解', 'New') }),
    ),
  }),

  black3b: lang => ({
    cap: L(lang, '追加回答（黒マスに当てはまる数字が2つ）その2：両方の場合で9マス目が白になるので、9マス目は白に確定',
      'Update when two clues can cover the black cell (2): cell 9 is white in both cases, so it is fixed as white'),
    body: stack(
      line('  b       ', { label: L(lang, '前回', 'Before') }),
      line('       R  ', { label: L(lang, '追加', 'Added') }),
      note(L(lang, '8マス目には数字2と数字1の両方が届く', 'Both clue 2 and clue 1 can reach cell 8')),
      table(T1),
      down(),
      cols(
        col(L(lang, '数字2だった場合', 'If it is clue 2'), table([[0, 'ooboo.....'], [1, '......bb..'], [2, '.........b']]), down(), line('  b  .bb.b')),
        col(L(lang, '数字1だった場合', 'If it is clue 1'), table([[0, 'bbb.......'], [1, '....bb....'], [2, '.......b..']]), down(), line('bbb.bb.b..')),
      ),
      down(L(lang, '両方で同じになったマスだけを確定', 'Fix only the cells that agree in both cases')),
      line('  b    bn ', { label: L(lang, '新しい解', 'New') }),
    ),
  }),

  white1: lang => ({
    cap: L(lang, '追加回答（白マスが増え、当てはまる数字が1つ）：白マスを含むパターンを NG にする',
      'Update (a white cell is added, one clue applies): patterns containing the white cell are NG'),
    body: stack(
      line('  b       ', { label: L(lang, '前回', 'Before') }),
      line('   W      ', { label: L(lang, '追加', 'Added') }),
      table(T1),
      down(),
      col(L(lang, '数字3：1〜5マス目', 'Clue 3: cells 1–5'),
        line('oob.o', { ci: 0 }), down(), pm([['11100', 'ok'], ['01110', 'ng'], ['00111', 'ng']], 0), down(), line('bbb..', { ci: 0 })),
      down(),
      table([[0, 'bbb.......'], [1, '....oooo..'], [2, '.......ooo']]),
      down(),
      line('NNb.      ', { label: L(lang, '新しい解', 'New') }),
    ),
  }),

  white2: lang => ({
    cap: L(lang, '追加回答（白マス、開始位置の連鎖）：数字3の開始位置が2つ後ろへずれ、数字2・1も連鎖して1列全部が決まる',
      'Update with a chain of starts: the start of clue 3 moves two cells right, clues 2 and 1 follow, and the whole line is solved'),
    body: stack(
      line('  b       ', { label: L(lang, '前回', 'Before') }),
      line(' W        ', { label: L(lang, '追加', 'Added') }),
      table(T1),
      down(),
      col(L(lang, '数字3：1〜5マス目', 'Clue 3: cells 1–5'),
        line('o.boo', { ci: 0 }), down(), pm([['11100', 'ng'], ['01110', 'ng'], ['00111', 'ok']], 0), down(), line('..bbb', { ci: 0 })),
      down(L(lang, '数字3は3〜5マス目 → 数字2は7マス目から、数字1は10マス目から', 'Clue 3 is cells 3–5 → clue 2 starts at 7 or later, clue 1 at 10')),
      table([[0, '..bbb.....'], [1, '......oo..'], [2, '.........o']]),
      down(L(lang, '範囲が数字の長さと同じになったので、そのまま黒', 'Each range is now exactly as long as its clue, so it is black')),
      table([[0, '..bbb.....'], [1, '......bb..'], [2, '.........b']]),
      down(),
      line('n.bNNnNNnN', { label: L(lang, '新しい解', 'New') }),
    ),
  }),

  white3: lang => ({
    cap: L(lang, '追加回答（白マスに当てはまる数字が2つ）：白は「どの数字にとっても白」なので、両方のパターン行列にそのまま当てはめる',
      'Update when two clues cover the white cell: a white cell is white for every clue, so apply it to both pattern matrices'),
    body: stack(
      line('  b       ', { label: L(lang, '前回', 'Before') }),
      line('    W     ', { label: L(lang, '追加', 'Added') }),
      table(T1),
      down(),
      cols(
        col(L(lang, '数字3：1〜5マス目', 'Clue 3: cells 1–5'), line('oobo.', { ci: 0 }), down(), pm([['11100', 'ok'], ['01110', 'ok'], ['00111', 'ng']], 0), down(), line('obbo.', { ci: 0 })),
        col(L(lang, '数字2：5〜8マス目', 'Clue 2: cells 5–8'), line('.ooo', { ci: 1 }), down(), pm([['1100', 'ng'], ['0110', 'ok'], ['0011', 'ok']], 1), down(), line('.obo', { ci: 1 })),
      ),
      down(L(lang, '数字2の開始位置が6マス目に → 数字1は9マス目から', 'Clue 2 now starts at cell 6 → clue 1 starts at cell 9 or later')),
      table([[0, 'obbo......'], [1, '.....obo..'], [2, '........oo']]),
      down(),
      line(' Nb . N   ', { label: L(lang, '新しい解', 'New') }),
    ),
  }),

  run: lang => ({
    cap: L(lang, '連続する黒マス：k マス続く黒には k 以上の数字しか入らない。両端の外側1マスには k+1 以上の数字しか入らない',
      'A run of k black cells can only belong to a clue of k or more; the cell just outside each end needs a clue of k+1 or more'),
    body: cols(
      col(L(lang, '黒が2マス続く場合', 'Two black cells in a row'),
        line('    bb    ', { label: L(lang, '状態', 'Line') }),
        down(L(lang, 'そのマスを黒にしたら何マス続くか', 'Run length if the cell were black')),
        line('   3223   ', { label: L(lang, '必要な長さ', 'Needs') }),
        down(L(lang, '数字2・1に当てはめると', 'Applied to clues 2 and 1')),
        table([[1, '   .oo.   '], [2, '   ....   ']])),
      col(L(lang, '黒が4マス続く場合', 'Four black cells in a row'),
        line('    bbbb  ', { label: L(lang, '状態', 'Line') }),
        down(),
        line('   544445 ', { label: L(lang, '必要な長さ', 'Needs') })),
    ),
  }),

  gap: lang => ({
    cap: L(lang, '黒マスが飛び飛びの場合：間のマスを黒にすると両側がつながるので、必要な長さは「左の長さ＋右の長さ−1」になる',
      'Separated black cells: filling a gap joins both sides, so the length needed is "left + right − 1"'),
    body: cols(
      col(L(lang, '例1：4・6マス目が黒', 'Example 1: cells 4 and 6 are black'),
        line('   b b    ', { label: L(lang, '状態', 'Line') }),
        down(),
        line('  212     ', { label: L(lang, '4の黒だけ', 'Cell 4 only') }),
        line('    212   ', { label: L(lang, '6の黒だけ', 'Cell 6 only') }),
        down(L(lang, '5マス目：2＋2−1＝3', 'Cell 5: 2 + 2 − 1 = 3')),
        line('  21312   ', { label: L(lang, '必要な長さ', 'Needs') })),
      col(L(lang, '例2：3・4・6マス目が黒', 'Example 2: cells 3, 4 and 6 are black'),
        line('  bb b    ', { label: L(lang, '状態', 'Line') }),
        down(),
        line(' 3223     ', { label: L(lang, '3・4の黒', 'Cells 3–4') }),
        line('    212   ', { label: L(lang, '6の黒', 'Cell 6') }),
        down(L(lang, '5マス目：3＋2−1＝4', 'Cell 5: 3 + 2 − 1 = 4')),
        line(' 322412   ', { label: L(lang, '必要な長さ', 'Needs') })),
    ),
  }),

  numInitial: lang => ({
    cap: L(lang, '数値で表した初回解答（白＝0・未確定＝1・黒＝2）：パターン行列の列の合計がパターン数と等しい列が黒',
      'The first pass in numbers (white = 0, unknown = 1, black = 2): a column whose sum equals the number of patterns is black'),
    body: stack(
      line('          ', { label: '3 2 1' }),
      down(),
      table([[0, '1111100000'], [1, '0000111100'], [2, '0000000111']], { head: true, numeric: true }),
      down(),
      cols(
        col(L(lang, '数字3', 'Clue 3'), pm([['11100', ''], ['01110', ''], ['00111', '']], 0, { numeric: true }), down(L(lang, '列の合計', 'Column sums')), line('12321'), down(L(lang, '合計＝3 なら 2', 'sum = 3 → 2')), line('11211', { ci: 0, numeric: true })),
        col(L(lang, '数字2', 'Clue 2'), pm([['1100', ''], ['0110', ''], ['0011', '']], 1, { numeric: true }), down(L(lang, '列の合計', 'Column sums')), line('1221'), down(), line('1111', { ci: 1, numeric: true })),
        col(L(lang, '数字1', 'Clue 1'), pm([['100', ''], ['010', ''], ['001', '']], 2, { numeric: true }), down(L(lang, '列の合計', 'Column sums')), line('111'), down(), line('111', { ci: 2, numeric: true })),
      ),
      down(),
      table([[0, '1121100000'], [1, '0000111100'], [2, '0000000111']], { numeric: true }),
      down(L(lang, '列ごとの最大値（2 があれば黒、全部 0 なら白）', 'Column maximum (2 → black, all 0 → white)')),
      line('  2       ', { label: '3 2 1' }),
      line('  N       ', { label: '3 2 1' }),
    ),
  }),

  numBlack1: lang => ({
    cap: L(lang, '数値で表した追加回答（黒マスが増え、当てはまる数字が1つ）。計算の中身は下の数式のとおり',
      'The update in numbers (a black cell is added, one clue applies). The computation is shown in the formulas below'),
    body: stack(
      line('  2       ', { label: L(lang, '前回', 'Before') }),
      line(' 2        ', { label: L(lang, '追加', 'Added'), red: [1] }),
      table([[0, '1121100000'], [1, '0000111100'], [2, '0000000111']], { numeric: true }),
      down(),
      col(L(lang, '数字3：1〜5マス目', 'Clue 3: cells 1–5'),
        line('12211', { label: 'A', ci: 0, numeric: true }),
        down(),
        pm([['11100', 'ok'], ['01110', 'ok'], ['00111', 'ng']], 0, { numeric: true }),
        down(L(lang, 'NG の行を 0 に（C′）', 'Zero the NG rows (C′)')),
        pm([['11100', 'ok'], ['01110', 'ok'], ['00111', 'ng']], 0, { numeric: true, zeroNg: true }),
        down(L(lang, '列の合計（PC′）', 'Column sums (PC′)')),
        line('12210', { label: 'PC′' }),
        down(L(lang, '有効パターン数＝2 と同じなら 2、0 なら 0、それ以外は 1', 'equal to the 2 valid patterns → 2, 0 → 0, otherwise 1')),
        line('12210', { ci: 0, numeric: true })),
      down(),
      table([[0, '1221000000'], [1, '0000111100'], [2, '0000000111']], { numeric: true }),
      down(),
      line(' 22       ', { label: L(lang, '新しい解', 'New') }),
    ),
  }),
};

// ─── 数式（MathML） ───────────────────────────────────────

const mi = s => `<mi>${s}</mi>`;
const mn = s => `<mn>${s}</mn>`;
const mo = s => `<mo>${s}</mo>`;
const mt = s => `<mtext>${escH(s)}</mtext>`;
const row = (...a) => `<mrow>${a.join('')}</mrow>`;
const sym = s => (s === '1' ? '<mn>&#x1D7CF;</mn>' : s === "C'" ? `<msup><mi>C</mi><mo>′</mo></msup>` : s === "B'" ? `<msup><mi>B</mi><mo>′</mo></msup>` : `<mi mathvariant="bold">${s}</mi>`);
const v = x => (typeof x === 'number' ? mn(x) : /^[A-Za-z]+$/.test(x) ? mi(x) : mt(x));
function mat(rows) {
  const body = rows.map(r => `<mtr>${r.map(x => `<mtd>${v(x)}</mtd>`).join('')}</mtr>`).join('');
  return row(mo('('), `<mtable>${body}</mtable>`, mo(')'));
}
const colv = a => mat(a.map(x => [x]));
const rowv = a => mat([a]);
const diag = a => mat(a.map((x, i) => a.map((_, j) => (i === j ? x : 0))));
const frac = (a, b) => `<mfrac>${a}${b}</mfrac>`;
const eq = (...a) => `<div class="af-eq"><math display="block">${row(...a)}</math></div>`;
const bits = s => [...s].map(Number);

const MATHS = {
  black1: lang => [
    eq(sym('A'), mo('='), colv([1, 2, 2, 1, 1]), mo(','), mo('&#x2003;'), sym('C'), mo('='), mat([bits('11100'), bits('01110'), bits('00111')])),
    eq(sym('C'), sym('A'), mo('='), mat([bits('11100'), bits('01110'), bits('00111')]), colv([1, 2, 2, 1, 1]), mo('='), colv([5, 5, 4]),
      mo('→'), colv(['OK', 'OK', 'NG'])),
    eq(sym('D'), mo('='), diag([1, 1, 0]), mo(','), mo('&#x2003;'), sym('D'), sym('C'), mo('='), mat([bits('11100'), bits('01110'), bits('00000')]), mo('='), sym("C'")),
    eq(sym('Q'), mo('='), colv([1, 1, 1, 1, 1]), mo(','), mo('&#x2003;'), sym("C'"), sym('Q'), mo('='), colv([3, 3, 0]), mo(','), mo('&#x2003;'),
      frac(row(mi('sum'), mo('('), sym("C'"), sym('Q'), mo(')')), mn(3)), mo('='), mn(2), mo('='), mt(L(lang, '有効パターン数', 'valid patterns'))),
    eq(sym('P'), mo('='), rowv([1, 1, 1]), mo(','), mo('&#x2003;'), sym('P'), sym("C'"), mo('='), rowv([1, 2, 2, 1, 0])),
  ].join(''),

  black2: lang => [
    eq(sym('A'), mo('='), colv([1, 2, 1]), mo(','), mo('&#x2003;'), sym('C'), mo('='), diag([1, 1, 1]), mo(','), mo('&#x2003;'),
      sym('C'), sym('A'), mo('='), colv([1, 2, 1]), mo('→'), colv(['NG', 'OK', 'NG'])),
    eq(sym("C'"), mo('='), sym('D'), sym('C'), mo('='), diag([0, 1, 0]), mo(','), mo('&#x2003;'), sym("C'"), sym('Q'), mo('='), colv([0, 1, 0]), mo(','), mo('&#x2003;'),
      sym('P'), sym("C'"), mo('='), rowv([0, 1, 0]), mo('→'), rowv([0, 2, 0])),
  ].join(''),

  okProof: lang => [
    eq(sym('A'), mo('='), sym('1'), mo('+'), sym('b'), mo('−'), sym('w')),
    eq(row(sym('C'), sym('A')), mo('='), mi('h'), sym('1'), mo('+'), sym('C'), sym('b'), mo('−'), sym('C'), sym('w'), mo('≤'), mi('h'), mo('+'), mo('|'), sym('b'), mo('|')),
  ].join(''),

  startEnd1: lang => [
    eq(sym("C'"), mo('='), mat([bits('00000'), bits('00000'), bits('00111')]), mo(','), mo('&#x2003;'),
      sym('B'), mo('='), diag([1, 2, 3]), mo(','), mo('&#x2003;'), sym("B'"), mo('='), diag([3, 2, 1])),
    eq(mt(L(lang, '終了', 'end')), mo('='), frac(row(mi('max'), mo('('), sym('B'), sym("C'"), sym('Q'), mo(')')), mn(3)), mo('='),
      frac(row(mi('max'), colv([0, 0, 9])), mn(3)), mo('='), mn(3)),
    eq(mt(L(lang, '開始', 'start')), mo('='), mn(3), mo('−'), frac(row(mi('max'), mo('('), sym("B'"), sym("C'"), sym('Q'), mo(')')), mn(3)), mo('+'), mn(1), mo('='),
      mn(3), mo('−'), frac(row(mi('max'), colv([0, 0, 3])), mn(3)), mo('+'), mn(1), mo('='), mn(3)),
  ].join(''),

  startEnd2: lang => [
    eq(sym("C'"), mo('='), mat([bits('000000000'), bits('011100000'), bits('001110000'), bits('000111000'), bits('000011100'), bits('000000000'), bits('000000000')]),
      mo(','), mo('&#x2003;'), sym("C'"), sym('Q'), mo('='), colv([0, 3, 3, 3, 3, 0, 0])),
    eq(mt(L(lang, '終了', 'end')), mo('='), frac(row(mi('max'), mo('('), sym('B'), sym("C'"), sym('Q'), mo(')')), mn(3)), mo('='),
      frac(row(mi('max'), colv([0, 6, 9, 12, 15, 0, 0])), mn(3)), mo('='), frac(mn(15), mn(3)), mo('='), mn(5)),
    eq(mt(L(lang, '開始', 'start')), mo('='), mn(7), mo('−'), frac(row(mi('max'), mo('('), sym("B'"), sym("C'"), sym('Q'), mo(')')), mn(3)), mo('+'), mn(1), mo('='),
      mn(7), mo('−'), frac(row(mi('max'), colv([0, 18, 15, 12, 9, 0, 0])), mn(3)), mo('+'), mn(1), mo('='), mn(7), mo('−'), mn(6), mo('+'), mn(1), mo('='), mn(2)),
  ].join(''),
};

/** 本文の <!--fig:…--> と <!--math:…--> を置き換える */
function expand(body, lang) {
  let no = 0;
  const figWord = lang === 'ja' ? '図' : 'Figure ';
  body = body.replace(/<!--fig:(\w+)-->/g, (all, name) => {
    if (!FIGS[name]) throw new Error('図がありません: ' + name);
    const f = FIGS[name](lang);
    no++;
    return `<figure class="af-fig" id="fig-${name}">\n<div class="af-scroll">${f.body}</div>\n<figcaption><strong>${figWord}${no}</strong>　${escH(f.cap)}</figcaption>\n</figure>`;
  });
  body = body.replace(/<!--math:(\w+)-->/g, (all, name) => {
    if (!MATHS[name]) throw new Error('数式がありません: ' + name);
    return `<div class="af-math">${MATHS[name](lang)}</div>`;
  });
  return body;
}

module.exports = { expand };

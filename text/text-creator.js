'use strict';

/**
 * text-creator.js — 「文字」タブ: 文字を並べてイラストロジックの問題を作る
 *
 *   - 盤面（横×縦マス）に「文字ボックス」を複数置ける
 *   - ボックスごとに 文字（改行可）・横書き/縦書き・フォント・大きさ（マス）・太字・
 *     文字の間隔・行の間隔・位置（ドラッグ/数値）・揃え を指定
 *   - 描画は 1マス = SS×SS ピクセルで描き、マスごとの塗りの割合がしきい値以上なら黒
 *   - 「マスを手直し」で1マスずつ反転（手直しは文字を変えても残る）
 *   - 解ける設定を探す（しきい値・線の太さを試す）、解の検証、解答タブへ・.txt・印刷
 *
 * 依存: ImageProcessor.generateHints, NonogramSolver, FileIO, PrintPuzzle, applyPuzzleData, I18n（任意）
 */
const TextCreator = (() => {

  const SS = 8;                       // 1マスあたりの描画ピクセル（塗りの割合を正確に測るため）
  const STORE_KEY = 'textCreator.v1';

  // パソコンに入っていれば使えるフォント [名前, 表示名]（入っているものだけ一覧に出す）
  const SYSTEM_FONTS = [
    ['Yu Gothic', '游ゴシック'],
    ['Yu Gothic UI', 'Yu Gothic UI'],
    ['Meiryo', 'メイリオ'],
    ['Meiryo UI', 'Meiryo UI'],
    ['MS Gothic', 'ＭＳ ゴシック'],
    ['MS PGothic', 'ＭＳ Ｐゴシック'],
    ['MS UI Gothic', 'MS UI Gothic'],
    ['BIZ UDGothic', 'BIZ UDゴシック'],
    ['BIZ UDPGothic', 'BIZ UDPゴシック'],
    ['Yu Mincho', '游明朝'],
    ['MS Mincho', 'ＭＳ 明朝'],
    ['MS PMincho', 'ＭＳ Ｐ明朝'],
    ['BIZ UDMincho Medium', 'BIZ UD明朝'],
    ['BIZ UDPMincho Medium', 'BIZ UDP明朝'],
    ['UD Digi Kyokasho N', 'UD デジタル 教科書体 N'],
    ['UD Digi Kyokasho NK', 'UD デジタル 教科書体 NK'],
    ['UD Digi Kyokasho NP', 'UD デジタル 教科書体 NP'],
    ['HGKyokashotai', 'HG教科書体'],
    ['HGPKyokashotai', 'HGP教科書体'],
    ['HGSKyokashotai', 'HGS教科書体'],
    ['HGGyoshotai', 'HG行書体'],
    ['HGPGyoshotai', 'HGP行書体'],
    ['HGSeikaishotaiPRO', 'HG正楷書体-PRO'],
    ['HGSoeiKakugothicUB', 'HG創英角ゴシックUB'],
    ['HGPSoeiKakugothicUB', 'HGP創英角ゴシックUB'],
    ['HGSoeiKakupoptai', 'HG創英角ポップ体'],
    ['HGPSoeiKakupoptai', 'HGP創英角ポップ体'],
    ['HGSoeiPresenceEB', 'HG創英プレゼンスEB'],
    ['HGMaruGothicMPRO', 'HG丸ゴシックM-PRO'],
    ['HGGothicE', 'HGゴシックE'],
    ['HGGothicM', 'HGゴシックM'],
    ['HGMinchoB', 'HG明朝B'],
    ['HGMinchoE', 'HG明朝E'],
    ['Hiragino Sans', 'ヒラギノ角ゴシック'],
    ['Hiragino Kaku Gothic ProN', 'ヒラギノ角ゴ ProN'],
    ['Hiragino Maru Gothic ProN', 'ヒラギノ丸ゴ ProN'],
    ['Hiragino Mincho ProN', 'ヒラギノ明朝 ProN'],
    ['YuKyokasho Yoko', '游教科書体 横用'],
    ['YuKyokasho', '游教科書体'],
    ['Klee', 'クレー'],
    ['Tsukushi A Round Gothic', '筑紫A丸ゴシック'],
    ['Tsukushi B Round Gothic', '筑紫B丸ゴシック'],
    ['Toppan Bunkyu Gothic', '凸版文久ゴシック'],
    ['Toppan Bunkyu Mincho', '凸版文久明朝'],
    ['Osaka', 'Osaka'],
    ['Arial', 'Arial'],
    ['Arial Black', 'Arial Black'],
    ['Arial Rounded MT Bold', 'Arial Rounded MT Bold'],
    ['Verdana', 'Verdana'],
    ['Tahoma', 'Tahoma'],
    ['Segoe UI', 'Segoe UI'],
    ['Calibri', 'Calibri'],
    ['Cambria', 'Cambria'],
    ['Candara', 'Candara'],
    ['Century Gothic', 'Century Gothic'],
    ['Franklin Gothic Medium', 'Franklin Gothic Medium'],
    ['Gill Sans MT', 'Gill Sans MT'],
    ['Trebuchet MS', 'Trebuchet MS'],
    ['Times New Roman', 'Times New Roman'],
    ['Georgia', 'Georgia'],
    ['Garamond', 'Garamond'],
    ['Book Antiqua', 'Book Antiqua'],
    ['Bodoni MT', 'Bodoni MT'],
    ['Rockwell', 'Rockwell'],
    ['Courier New', 'Courier New'],
    ['Consolas', 'Consolas'],
    ['Impact', 'Impact'],
    ['Haettenschweiler', 'Haettenschweiler'],
    ['Comic Sans MS', 'Comic Sans MS'],
    ['Segoe Print', 'Segoe Print'],
    ['Segoe Script', 'Segoe Script'],
    ['Ink Free', 'Ink Free'],
    ['Bauhaus 93', 'Bauhaus 93'],
    ['Broadway', 'Broadway'],
    ['Cooper Black', 'Cooper Black'],
    ['Jokerman', 'Jokerman'],
    ['Showcard Gothic', 'Showcard Gothic'],
    ['Stencil', 'Stencil'],
    ['Algerian', 'Algerian'],
    ['Snap ITC', 'Snap ITC'],
    ['Wide Latin', 'Wide Latin'],
    ['Elephant', 'Elephant'],
    ['Britannic Bold', 'Britannic Bold'],
    ['Old English Text MT', 'Old English Text MT'],
    ['Brush Script MT', 'Brush Script MT'],
    ['Lucida Handwriting', 'Lucida Handwriting'],
    ['Monotype Corsiva', 'Monotype Corsiva'],
    ['Papyrus', 'Papyrus'],
    ['OCR A Extended', 'OCR A Extended'],
    ['Helvetica', 'Helvetica'],
    ['Helvetica Neue', 'Helvetica Neue'],
    ['Futura', 'Futura'],
    ['Avenir', 'Avenir'],
    ['Optima', 'Optima'],
    ['Didot', 'Didot'],
    ['Menlo', 'Menlo'],
    ['Chalkboard', 'Chalkboard'],
    ['Marker Felt', 'Marker Felt'],
  ];
  // Google Fonts（選んだときだけ読み込む）。weights は Google Fonts に実在する太さだけを指定（ないと読み込みに失敗する）
  const WEB_FONTS = [
    { family: 'DotGothic16', label: 'DotGothic16（ドット風）', weights: '400' },
    { family: 'Noto Sans JP', label: 'Noto Sans JP（ゴシック）', weights: '400;700' },
    { family: 'Noto Serif JP', label: 'Noto Serif JP（明朝）', weights: '400;700' },
    { family: 'Zen Kaku Gothic New', label: 'Zen Kaku Gothic New（ゴシック）', weights: '400;700' },
    { family: 'BIZ UDPGothic', label: 'BIZ UDPGothic（UDゴシック）', weights: '400;700' },
    { family: 'Sawarabi Gothic', label: 'Sawarabi Gothic（ゴシック）', weights: '400' },
    { family: 'M PLUS 1p', label: 'M PLUS 1p（ゴシック）', weights: '400;700' },
    { family: 'Murecho', label: 'Murecho（ゴシック）', weights: '400;700' },
    { family: 'M PLUS Rounded 1c', label: 'M PLUS Rounded 1c（丸ゴシック）', weights: '400;700' },
    { family: 'Zen Maru Gothic', label: 'Zen Maru Gothic（丸ゴシック）', weights: '400;700' },
    { family: 'Kosugi Maru', label: 'Kosugi Maru（丸ゴシック）', weights: '400' },
    { family: 'Kiwi Maru', label: 'Kiwi Maru（丸ゴシック）', weights: '400' },
    { family: 'Shippori Mincho', label: 'Shippori Mincho（明朝）', weights: '400;700' },
    { family: 'Zen Old Mincho', label: 'Zen Old Mincho（明朝）', weights: '400;700' },
    { family: 'Sawarabi Mincho', label: 'Sawarabi Mincho（明朝）', weights: '400' },
    { family: 'BIZ UDPMincho', label: 'BIZ UDPMincho（UD明朝）', weights: '400' },
    { family: 'Kaisei Tokumin', label: 'Kaisei Tokumin（明朝・太）', weights: '400;700' },
    { family: 'Kaisei Decol', label: 'Kaisei Decol（明朝・装飾）', weights: '400;700' },
    { family: 'Shippori Antique', label: 'Shippori Antique（アンティーク）', weights: '400' },
    { family: 'Klee One', label: 'Klee One（教科書体風）', weights: '400;600' },
    { family: 'Yuji Syuku', label: 'Yuji Syuku（筆文字）', weights: '400' },
    { family: 'Yuji Boku', label: 'Yuji Boku（筆文字）', weights: '400' },
    { family: 'Yuji Mai', label: 'Yuji Mai（筆文字）', weights: '400' },
    { family: 'Zen Kurenaido', label: 'Zen Kurenaido（手書き風）', weights: '400' },
    { family: 'Yusei Magic', label: 'Yusei Magic（手書き風）', weights: '400' },
    { family: 'Yomogi', label: 'Yomogi（手書き風）', weights: '400' },
    { family: 'Hachi Maru Pop', label: 'Hachi Maru Pop（手書き・ポップ）', weights: '400' },
    { family: 'New Tegomin', label: 'New Tegomin（レトロ）', weights: '400' },
    { family: 'Dela Gothic One', label: 'Dela Gothic One（極太）', weights: '400' },
    { family: 'Mochiy Pop One', label: 'Mochiy Pop One（ポップ）', weights: '400' },
    { family: 'Mochiy Pop P One', label: 'Mochiy Pop P One（ポップ）', weights: '400' },
    { family: 'Potta One', label: 'Potta One（筆ポップ）', weights: '400' },
    { family: 'Reggae One', label: 'Reggae One（デザイン）', weights: '400' },
    { family: 'RocknRoll One', label: 'RocknRoll One（デザイン）', weights: '400' },
    { family: 'Rampart One', label: 'Rampart One（立体）', weights: '400' },
    { family: 'Train One', label: 'Train One（デザイン）', weights: '400' },
    { family: 'Stick', label: 'Stick（デザイン）', weights: '400' },
    { family: 'Darumadrop One', label: 'Darumadrop One（ポップ）', weights: '400' },
    { family: 'Cherry Bomb One', label: 'Cherry Bomb One（ポップ）', weights: '400' },
    { family: 'Slackside One', label: 'Slackside One（手書き風）', weights: '400' },
    { family: 'Press Start 2P', label: 'Press Start 2P（ドット英数字）', weights: '400' },
    { family: 'Silkscreen', label: 'Silkscreen（ドット英数字）', weights: '400;700' },
    { family: 'VT323', label: 'VT323（ドット英数字）', weights: '400' },
    { family: 'Roboto', label: 'Roboto（英数字）', weights: '400;700' },
    { family: 'Montserrat', label: 'Montserrat（英数字）', weights: '400;700' },
    { family: 'Oswald', label: 'Oswald（英数字・細長）', weights: '400;700' },
    { family: 'Bebas Neue', label: 'Bebas Neue（英数字・細長）', weights: '400' },
    { family: 'Anton', label: 'Anton（英数字・極太）', weights: '400' },
    { family: 'Bungee', label: 'Bungee（英数字・看板）', weights: '400' },
    { family: 'Black Ops One', label: 'Black Ops One（英数字・ステンシル）', weights: '400' },
    { family: 'Orbitron', label: 'Orbitron（英数字・未来）', weights: '400;700' },
    { family: 'Righteous', label: 'Righteous（英数字・レトロ）', weights: '400' },
    { family: 'Bangers', label: 'Bangers（英数字・コミック）', weights: '400' },
    { family: 'Lobster', label: 'Lobster（英字・筆記体）', weights: '400' },
    { family: 'Pacifico', label: 'Pacifico（英字・筆記体）', weights: '400' },
    { family: 'Permanent Marker', label: 'Permanent Marker（英字・マーカー）', weights: '400' },
    { family: 'Playfair Display', label: 'Playfair Display（英字・セリフ）', weights: '400;700' },
  ];
  const WEB_FAMILIES = new Set(WEB_FONTS.map(f => f.family));

  // 縦書きで90度回す文字 / 右上に寄せる小さな句読点
  const ROTATE_V = new Set('ー－—―‐-~〜～…‥=＝→←(){}[]（）「」『』【】〔〕［］｛｝＜＞<>《》〈〉:：'.split(''));
  const SHIFT_V  = new Set('、。，．,.'.split(''));

  let state = null;           // { cols, rows, coverage, thicken, boxes:[...], sel, name }
  let edits = new Map();      // "r,c" → 0/1（手直し）
  let grid = null;            // 最終の盤面（Uint8Array[]）
  let boxRects = [];          // ボックスの範囲（マス単位） {x,y,w,h}
  let unknownMask = null;     // 検証で未確定のマス
  let mode = 'move';          // 'move' | 'paint'
  let cs = 12;                // 表示の1マスのピクセル
  let el = {};
  let _renderSeq = 0;
  let _saveTimer = 0;
  const _fontLinks = new Set();
  let _availableSystem = [];

  const t = (key, fallback, params) => {
    if (typeof I18n === 'undefined') return fallback;
    const s = I18n.t(key, params);
    return s === key ? fallback : s;
  };

  // ─── 初期化 ──────────────────────────────────────────────

  function init() {
    const $ = id => document.getElementById(id);
    el = {
      tab: $('tab-text'), cols: $('tx-cols'), rows: $('tx-rows'),
      boxList: $('tx-box-list'), add: $('tx-add'),
      text: $('tx-text'), dirH: $('tx-dir-h'), dirV: $('tx-dir-v'), font: $('tx-font'),
      size: $('tx-size'), bold: $('tx-bold'), letter: $('tx-letter'), line: $('tx-line'),
      x: $('tx-x'), y: $('tx-y'), align: $('tx-align'), editSection: $('tx-edit-section'),
      coverage: $('tx-coverage'), coverageVal: $('tx-coverage-val'), thicken: $('tx-thicken'),
      modeMove: $('tx-mode-move'), modePaint: $('tx-mode-paint'), clearEdits: $('tx-clear-edits'),
      fit: $('tx-fit'), fitResult: $('tx-fit-result'),
      fontAll: $('tx-font-all'), fontName: $('tx-font-name'), fontUse: $('tx-font-use'), fontMsg: $('tx-font-msg'), autoValidate: $('tx-auto-validate'),
      info: $('tx-info'), wrap: $('tx-canvas-wrap'), canvas: $('tx-canvas'),
      search: $('tx-search'), searchResult: $('tx-search-result'),
      validate: $('tx-validate'), validateResult: $('tx-validate-result'),
      name: $('tx-name'), transfer: $('tx-transfer'), save: $('tx-save'), print: $('tx-print'),
    };
    if (!el.tab) return;

    _availableSystem = SYSTEM_FONTS.filter(([name]) => fontAvailable(name));
    _buildFontSelect();
    _load();
    _bind();
    _syncForm();
    requestRender();
  }

  function _defaultState() {
    const ja = (typeof I18n === 'undefined') || I18n.getLang() === 'ja';
    // 既定は極太の Web フォント（細い線のかなでも答えが1つに決まりやすい。実測で 8〜16マスすべて解けた）
    return {
      cols: 40, rows: 24, coverage: 0.5, thicken: false, autoValidate: true, sel: 0, name: ja ? '文字の問題' : 'text-nonogram',
      boxes: [newBox({ text: ja ? 'イラスト\nロジック' : 'NONO\nGRAM', font: 'Dela Gothic One', size: 9, bold: false, x: 2, y: 2, lineSpacing: 1 })],
    };
  }

  function newBox(over) {
    return Object.assign({
      text: '文字', vertical: false, font: 'sans-serif', size: 8, bold: true,
      letterSpacing: 0, lineSpacing: 1, x: 1, y: 1, align: 'start',
    }, over || {});
  }

  function _load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && s.state && Array.isArray(s.state.boxes)) {
          state = Object.assign(_defaultState(), s.state);
          edits = new Map(s.edits || []);
          return;
        }
      }
    } catch (e) { /* 既定値を使う */ }
    state = _defaultState();
  }

  function _save() {
    clearTimeout(_saveTimer);
    _saveTimer = setTimeout(() => {
      try { localStorage.setItem(STORE_KEY, JSON.stringify({ state, edits: [...edits] })); } catch (e) { /* 保存できなくても続ける */ }
    }, 300);
  }

  // ─── フォント ─────────────────────────────────────────────

  /** パソコンにフォントが入っているか（標準フォントと幅が変わるかで判定） */
  function fontAvailable(name) {
    const c = document.createElement('canvas').getContext('2d');
    const sample = 'mmmmmmmmmmlli1WQ漢字かなカナ';
    return ['monospace', 'serif', 'sans-serif'].some(base => {
      c.font = `72px ${base}`;
      const w0 = c.measureText(sample).width;
      c.font = `72px "${name}", ${base}`;
      return Math.abs(c.measureText(sample).width - w0) > 0.5;
    });
  }

  const LOCAL_KEY = 'textCreator.localFonts';
  function _extraFonts() {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]'); } catch (e) { return []; }
  }
  function _saveExtraFonts(list) {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify([...new Set(list)].sort())); } catch (e) { /* なし */ }
  }

  function _buildFontSelect() {
    const sel = el.font;
    const keep = sel.value;
    sel.innerHTML = '';
    const opt = (value, label) => { const o = document.createElement('option'); o.value = value; o.textContent = label; return o; };
    const g1 = document.createElement('optgroup');
    g1.label = t('text.fontSystem', 'パソコンのフォント');
    g1.append(opt('sans-serif', 'ゴシック（標準 / sans-serif）'), opt('serif', '明朝（標準 / serif）'), opt('monospace', '等幅（標準 / monospace）'));
    _availableSystem.forEach(([name, label]) => g1.appendChild(opt(name, label === name ? name : `${label}（${name}）`)));
    const g2 = document.createElement('optgroup');
    g2.label = t('text.fontWeb', 'Webフォント（Google Fonts）');
    const jaUi = (typeof I18n === 'undefined') || I18n.getLang() === 'ja';
    WEB_FONTS.forEach(f => g2.appendChild(opt(f.family, jaUi ? f.label : f.family)));
    sel.append(g1, g2);
    const known = new Set(['sans-serif', 'serif', 'monospace', ..._availableSystem.map(x => x[0]), ...WEB_FAMILIES]);
    const extra = _extraFonts().filter(f => !known.has(f));
    if (extra.length) {
      const g3 = document.createElement('optgroup');
      g3.label = t('text.fontAllGroup', 'パソコンのフォント（すべて）');
      extra.forEach(f => g3.appendChild(opt(f, f)));
      sel.appendChild(g3);
    }
    if (keep) sel.value = keep;
  }

  function _fontMsg(text, kind) {
    el.fontMsg.textContent = text;
    el.fontMsg.className = 'ps-result ' + (kind || '');
  }

  /** パソコンに入っているフォントをすべて一覧に出す（Chrome / Edge。利用者の許可が必要） */
  async function showAllFonts() {
    if (typeof window.queryLocalFonts !== 'function') {
      _fontMsg(t('text.fontAllNotSupported', 'このブラウザでは使えません。下の欄にフォント名を入力してください'), 'warn');
      return;
    }
    try {
      const fonts = await window.queryLocalFonts();
      const families = [...new Set(fonts.map(f => f.family))];
      _saveExtraFonts(_extraFonts().concat(families));
      _buildFontSelect();
      _syncForm();
      _fontMsg(t('text.fontAllAdded', '{{n}} 個のフォントを一覧に追加しました', { n: families.length }).replace('{{n}}', families.length), 'ok');
    } catch (e) {
      _fontMsg(t('text.fontAllDenied', 'フォントの一覧を読み込めませんでした（許可されなかった可能性があります）'), 'warn');
    }
  }

  /** フォント名を入力して使う（江戸勘亭流など、入れてあるフォントを名前で指定） */
  function useFontByName() {
    const name = el.fontName.value.trim().replace(/^["']|["']$/g, '');
    if (!name) return;
    const found = fontAvailable(name) || WEB_FAMILIES.has(name);
    _saveExtraFonts(_extraFonts().concat([name]));
    _buildFontSelect();
    const b = state.boxes[state.sel];
    if (b) { b.font = name; _syncForm(); requestRender(); }
    _fontMsg(found
      ? t('text.fontAdded', '「{{name}}」を使います', { name }).replace('{{name}}', name)
      : t('text.fontNotFound', 'このパソコンでは「{{name}}」が見つかりません（入っていない可能性があります。代わりの文字で表示されます）', { name }).replace('{{name}}', name),
      found ? 'ok' : 'warn');
  }

  /** Google Fonts を必要なときだけ読み込み、使う文字の分まで読み込みを待つ */
  async function ensureFont(box) {
    if (!WEB_FAMILIES.has(box.font)) return;
    if (!_fontLinks.has(box.font)) {
      const f = WEB_FONTS.find(x => x.family === box.font);
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(f.family).replace(/%20/g, '+')}:wght@${f.weights}&display=swap`;
      document.head.appendChild(link);
      _fontLinks.add(box.font);
      await new Promise(r => { link.onload = r; link.onerror = r; setTimeout(r, 4000); });
    }
    try {
      await document.fonts.load(`${box.bold ? 'bold ' : ''}40px "${box.font}"`, box.text || 'A');
    } catch (e) { /* 読み込めなければ代わりのフォントで描く */ }
  }

  function fontCss(box, px) {
    const fam = ['sans-serif', 'serif', 'monospace'].includes(box.font) ? box.font : `"${box.font}", sans-serif`;
    return `${box.bold ? 'bold ' : ''}${px}px ${fam}`;
  }

  // ─── 文字の配置と描画 ──────────────────────────────────────

  /** ボックスの文字の位置を計算する（描画用ピクセル）。rect はマス単位 */
  function layoutBox(ctx, box) {
    const size = Math.max(1, box.size) * SS;
    const ls = box.letterSpacing * SS;
    const pitch = (Math.max(1, box.size) + box.lineSpacing) * SS;   // 行（縦書きは列）の送り
    const lines = String(box.text || '').split('\n');
    const x0 = box.x * SS, y0 = box.y * SS;
    ctx.font = fontCss(box, size);
    const glyphs = [];
    let w = 0, h = 0;

    if (!box.vertical) {
      const widths = lines.map(line => {
        const ws = [...line].map(ch => ctx.measureText(ch).width);
        return { ws, total: ws.reduce((a, b) => a + b, 0) + Math.max(0, ws.length - 1) * ls };
      });
      w = Math.max(size, ...widths.map(x => x.total));
      h = Math.max(1, lines.length) * pitch - box.lineSpacing * SS;
      lines.forEach((line, i) => {
        const lw = widths[i].total;
        let x = x0 + (box.align === 'center' ? (w - lw) / 2 : box.align === 'end' ? w - lw : 0);
        const cy = y0 + i * pitch + size / 2;
        [...line].forEach((ch, j) => {
          const cw = widths[i].ws[j];
          glyphs.push({ ch, cx: x + cw / 2, cy, rotate: false, dx: 0, dy: 0 });
          x += cw + ls;
        });
      });
    } else {
      const cols = Math.max(1, lines.length);
      const step = size + ls;                                         // 縦方向の1文字の送り
      const lens = lines.map(l => [...l].length);
      h = Math.max(size, ...lens.map(n => n * step - (n ? ls : 0)));
      w = cols * pitch - box.lineSpacing * SS;
      lines.forEach((line, i) => {
        const cx = x0 + (cols - 1 - i) * pitch + size / 2;            // 右の列から左へ
        const lh = lens[i] * step - (lens[i] ? ls : 0);
        let y = y0 + (box.align === 'center' ? (h - lh) / 2 : box.align === 'end' ? h - lh : 0);
        [...line].forEach(ch => {
          glyphs.push({
            ch, cx, cy: y + size / 2,
            rotate: ROTATE_V.has(ch),
            dx: SHIFT_V.has(ch) ? size * 0.32 : 0, dy: SHIFT_V.has(ch) ? -size * 0.32 : 0,
          });
          y += step;
        });
      });
    }
    return { glyphs, size, rect: { x: box.x, y: box.y, w: w / SS, h: h / SS } };
  }

  function drawBox(ctx, box, lay) {
    ctx.font = fontCss(box, lay.size);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#000';
    for (const g of lay.glyphs) {
      if (g.rotate) {
        ctx.save();
        ctx.translate(g.cx, g.cy);
        ctx.rotate(Math.PI / 2);
        ctx.fillText(g.ch, 0, 0);
        ctx.restore();
      } else {
        ctx.fillText(g.ch, g.cx + g.dx, g.cy + g.dy);
      }
    }
  }

  /** 文字を描いて、マスごとの塗りの割合（0〜1）を返す */
  function coverageMap() {
    const W = state.cols, H = state.rows;
    const cv = document.createElement('canvas');
    cv.width = W * SS; cv.height = H * SS;
    const ctx = cv.getContext('2d');
    boxRects = state.boxes.map(box => {
      const lay = layoutBox(ctx, box);
      drawBox(ctx, box, lay);
      return lay.rect;
    });
    const data = ctx.getImageData(0, 0, cv.width, cv.height).data;
    const cov = new Float32Array(W * H);
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      let sum = 0;
      for (let y = 0; y < SS; y++) {
        let i = (((r * SS + y) * cv.width) + c * SS) * 4 + 3;
        for (let x = 0; x < SS; x++, i += 4) sum += data[i];
      }
      cov[r * W + c] = sum / (SS * SS * 255);
    }
    return cov;
  }

  /** 塗りの割合 → 盤面（しきい値・太くする・手直しを反映） */
  function gridFrom(cov, coverage, thicken) {
    const W = state.cols, H = state.rows;
    // 細い線を残す: しきい値に届かなくても、線を横切る方向で最も濃いマス（尾根）で 25% 以上塗られていれば黒にする
    //（小さい文字の「二」の横線などが消えないように）
    const RIDGE_MIN = 0.25;
    const at = (r, c) => (r < 0 || c < 0 || r >= H || c >= W) ? 0 : cov[r * W + c];
    let g = [];
    for (let r = 0; r < H; r++) {
      const row = new Uint8Array(W);
      for (let c = 0; c < W; c++) {
        const v = cov[r * W + c];
        if (v >= coverage) { row[c] = 1; continue; }
        if (v < RIDGE_MIN) continue;
        const ridgeV = v > at(r - 1, c) && v > at(r + 1, c);   // 横線の中心
        const ridgeH = v > at(r, c - 1) && v > at(r, c + 1);   // 縦線の中心
        row[c] = (ridgeV || ridgeH) ? 1 : 0;
      }
      g.push(row);
    }
    if (thicken) {
      const out = g.map(row => Uint8Array.from(row));
      for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
        if (!g[r][c]) continue;
        if (r + 1 < H) out[r + 1][c] = 1;           // 右と下に1マス太らせる
        if (c + 1 < W) out[r][c + 1] = 1;
      }
      g = out;
    }
    for (const [key, v] of edits) {
      const [r, c] = key.split(',').map(Number);
      if (r < H && c < W) g[r][c] = v;
    }
    return g;
  }

  let _cov = null;

  function requestRender() {
    const seq = ++_renderSeq;
    Promise.all(state.boxes.map(ensureFont)).then(() => {
      if (seq !== _renderSeq) return;
      _cov = coverageMap();
      grid = gridFrom(_cov, state.coverage, state.thicken);
      unknownMask = null;
      el.validateResult.textContent = '';
      el.validateResult.className = '';
      draw();
      _save();
      scheduleValidate();
    });
  }

  // ─── 解の検証を自動で行う（オンのとき、変更のたびに少し待ってから） ───
  let _validateTimer = 0;
  function scheduleValidate() {
    clearTimeout(_validateTimer);
    if (!state.autoValidate || !grid) return;
    el.validateResult.className = 'validate-running';
    el.validateResult.textContent = t('text.validating', '検証中…');
    // 連続した入力やドラッグの途中では動かさず、止まってから検証する
    _validateTimer = setTimeout(validate, 400);
  }

  // ─── 表示 ─────────────────────────────────────────────────

  function fitCellSize() {
    const w = el.wrap.clientWidth - 16, h = el.wrap.clientHeight - 16;
    if (w < 20 || h < 20) return;
    cs = Math.max(3, Math.min(30, Math.floor(Math.min(w / state.cols, h / state.rows))));
  }

  function draw() {
    if (!grid) return;
    fitCellSize();
    const W = state.cols, H = state.rows;
    const cv = el.canvas;
    cv.width = W * cs + 1; cv.height = H * cs + 1;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, cv.width, cv.height);
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      if (grid[r][c]) { ctx.fillStyle = '#1a1a1a'; ctx.fillRect(c * cs, r * cs, cs, cs); }
      if (unknownMask && unknownMask[r][c]) { ctx.fillStyle = 'rgba(255,102,0,.55)'; ctx.fillRect(c * cs, r * cs, cs, cs); }
      if (edits.has(r + ',' + c)) {                // 手直ししたマスに小さな印
        ctx.fillStyle = grid[r][c] ? '#60a5fa' : '#2563eb';
        ctx.fillRect(c * cs + cs * 0.35, r * cs + cs * 0.35, Math.max(2, cs * 0.3), Math.max(2, cs * 0.3));
      }
    }
    // マス目の線（5マスごとに濃く）
    for (let c = 0; c <= W; c++) {
      ctx.strokeStyle = c % 5 === 0 ? 'rgba(0,0,0,.45)' : 'rgba(0,0,0,.12)';
      ctx.beginPath(); ctx.moveTo(c * cs + 0.5, 0); ctx.lineTo(c * cs + 0.5, H * cs); ctx.stroke();
    }
    for (let r = 0; r <= H; r++) {
      ctx.strokeStyle = r % 5 === 0 ? 'rgba(0,0,0,.45)' : 'rgba(0,0,0,.12)';
      ctx.beginPath(); ctx.moveTo(0, r * cs + 0.5); ctx.lineTo(W * cs, r * cs + 0.5); ctx.stroke();
    }
    // 文字ボックスの枠
    if (mode === 'move') {
      boxRects.forEach((b, i) => {
        ctx.setLineDash(i === state.sel ? [] : [4, 3]);
        ctx.strokeStyle = i === state.sel ? '#2563eb' : 'rgba(37,99,235,.6)';
        ctx.lineWidth = i === state.sel ? 2 : 1;
        ctx.strokeRect(b.x * cs, b.y * cs, b.w * cs, b.h * cs);
        ctx.fillStyle = 'rgba(37,99,235,.85)';
        ctx.font = '11px sans-serif';
        ctx.textBaseline = 'bottom';
        ctx.fillText(String(i + 1), b.x * cs + 2, b.y * cs - 1 > 10 ? b.y * cs - 1 : b.y * cs + 12);
      });
      ctx.setLineDash([]);
      ctx.lineWidth = 1;
    }
    const black = grid.reduce((a, row) => a + row.reduce((x, y) => x + y, 0), 0);
    el.info.textContent = `${W} × ${H}　・　${Math.round(black / (W * H) * 100)}%`;
  }

  // ─── 操作 ─────────────────────────────────────────────────

  function cellAt(e) {
    const r = el.canvas.getBoundingClientRect();
    const sx = el.canvas.width / r.width, sy = el.canvas.height / r.height;
    return { cx: (e.clientX - r.left) * sx / cs, cy: (e.clientY - r.top) * sy / cs };
  }

  function _bindCanvas() {
    let drag = null;
    el.canvas.addEventListener('pointerdown', e => {
      const { cx, cy } = cellAt(e);
      if (mode === 'move') {
        // 選択中を優先し、なければ上に描いたボックスから探す
        const order = [state.sel, ...boxRects.map((_, i) => i).reverse().filter(i => i !== state.sel)];
        const hit = order.find(i => {
          const b = boxRects[i];
          return b && cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h;
        });
        if (hit === undefined) return;
        state.sel = hit;
        const box = state.boxes[hit];
        drag = { dx: cx - box.x, dy: cy - box.y };
        _syncForm();
        draw();
      } else {
        const r = Math.floor(cy), c = Math.floor(cx);
        if (r < 0 || c < 0 || r >= state.rows || c >= state.cols) return;
        drag = { value: grid[r][c] ? 0 : 1 };
        paintCell(r, c, drag.value);
      }
      try { el.canvas.setPointerCapture(e.pointerId); } catch (err) { /* なし */ }
      e.preventDefault();
    });
    el.canvas.addEventListener('pointermove', e => {
      if (!drag) return;
      const { cx, cy } = cellAt(e);
      if (mode === 'move') {
        const box = state.boxes[state.sel];
        const nx = Math.round(cx - drag.dx), ny = Math.round(cy - drag.dy);
        if (nx !== box.x || ny !== box.y) {
          box.x = nx; box.y = ny;
          el.x.value = nx; el.y.value = ny;
          requestRender();
        }
      } else {
        paintCell(Math.floor(cy), Math.floor(cx), drag.value);
      }
    });
    const end = () => { drag = null; };
    el.canvas.addEventListener('pointerup', end);
    el.canvas.addEventListener('pointercancel', end);
  }

  function paintCell(r, c, v) {
    if (r < 0 || c < 0 || r >= state.rows || c >= state.cols) return;
    if (grid[r][c] === v) return;
    edits.set(r + ',' + c, v);
    grid[r][c] = v;
    unknownMask = null;
    draw();
    _save();
    scheduleValidate();
  }

  function setMode(m) {
    mode = m;
    el.canvas.style.cursor = m === 'move' ? 'move' : 'crosshair';
    draw();
  }

  function _bind() {
    const num = (input, min, max, fallback) => {
      const v = parseInt(input.value, 10);
      return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
    };
    el.cols.addEventListener('change', () => { state.cols = num(el.cols, 5, 300, 40); el.cols.value = state.cols; requestRender(); });
    el.rows.addEventListener('change', () => { state.rows = num(el.rows, 5, 300, 24); el.rows.value = state.rows; requestRender(); });

    el.add.addEventListener('click', () => {
      const prev = state.boxes[state.sel];
      state.boxes.push(newBox({
        text: t('text.newText', '文字'), font: prev ? prev.font : 'sans-serif', size: prev ? prev.size : 8,
        bold: prev ? prev.bold : true, x: 1, y: Math.min(state.rows - 2, 1 + state.boxes.length * 3),
      }));
      state.sel = state.boxes.length - 1;
      _syncForm();
      requestRender();
      el.text.focus();
      el.text.select();
    });

    const upd = (fn) => () => { const b = state.boxes[state.sel]; if (!b) return; fn(b); _renderBoxList(); requestRender(); };
    el.text.addEventListener('input', upd(b => { b.text = el.text.value; }));
    el.dirH.addEventListener('change', upd(b => { b.vertical = false; }));
    el.dirV.addEventListener('change', upd(b => { b.vertical = true; }));
    el.font.addEventListener('change', upd(b => { b.font = el.font.value; }));
    el.size.addEventListener('input', upd(b => { b.size = num(el.size, 2, 300, 8); }));
    el.bold.addEventListener('change', upd(b => { b.bold = el.bold.checked; }));
    el.letter.addEventListener('input', upd(b => { b.letterSpacing = num(el.letter, -10, 50, 0); }));
    el.line.addEventListener('input', upd(b => { b.lineSpacing = num(el.line, -10, 100, 1); }));
    el.x.addEventListener('input', upd(b => { b.x = num(el.x, -300, 300, 0); }));
    el.y.addEventListener('input', upd(b => { b.y = num(el.y, -300, 300, 0); }));
    el.align.addEventListener('change', upd(b => { b.align = el.align.value; }));

    el.coverage.addEventListener('input', () => {
      state.coverage = parseInt(el.coverage.value, 10) / 100;
      el.coverageVal.textContent = el.coverage.value + '%';
      requestRender();
    });
    el.thicken.addEventListener('change', () => { state.thicken = el.thicken.checked; requestRender(); });

    el.modeMove.addEventListener('change', () => setMode('move'));
    el.modePaint.addEventListener('change', () => setMode('paint'));
    el.clearEdits.addEventListener('click', () => { edits.clear(); requestRender(); });

    el.fit.addEventListener('click', fitToText);
    el.fontAll.addEventListener('click', showAllFonts);
    el.fontUse.addEventListener('click', useFontByName);
    el.fontName.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); useFontByName(); } });
    el.search.addEventListener('click', searchSolvable);
    el.validate.addEventListener('click', validate);
    el.autoValidate.addEventListener('change', () => {
      state.autoValidate = el.autoValidate.checked;
      _save();
      if (state.autoValidate) scheduleValidate();     // オンにしたらすぐ確かめる（オフは今まで通り手動）
      else clearTimeout(_validateTimer);
    });
    el.name.addEventListener('input', () => { state.name = el.name.value; _save(); });
    el.transfer.addEventListener('click', transfer);
    el.save.addEventListener('click', saveTxt);
    el.print.addEventListener('click', () => {
      const { rowHints, colHints } = ImageProcessor.generateHints(grid);
      PrintPuzzle.open(rowHints, colHints, (el.name.value || 'text-nonogram').trim());
    });

    _bindCanvas();
    window.addEventListener('resize', () => { if (el.tab.classList.contains('active')) draw(); });
    window.addEventListener('layoutresize', e => {
      const tab = e.detail && e.detail.tab;
      if ((!tab || tab === 'text') && el.tab.classList.contains('active')) requestAnimationFrame(draw);
    });
    document.addEventListener('langchange', () => { _buildFontSelect(); _syncForm(); });
  }

  function _renderBoxList() {
    el.boxList.innerHTML = '';
    state.boxes.forEach((b, i) => {
      const row = document.createElement('div');
      row.className = 'tx-box-item' + (i === state.sel ? ' selected' : '');
      const label = document.createElement('button');
      label.type = 'button';
      label.className = 'tx-box-label';
      label.textContent = `${i + 1}: ${(b.text || '').replace(/\n/g, ' ').slice(0, 14) || '（空）'}${b.vertical ? ' ↕' : ''}`;
      label.addEventListener('click', () => { state.sel = i; _syncForm(); draw(); });
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'tx-box-del';
      del.textContent = '✕';
      del.title = t('text.delete', '削除');
      del.addEventListener('click', () => {
        state.boxes.splice(i, 1);
        state.sel = Math.max(0, Math.min(state.sel, state.boxes.length - 1));
        _syncForm();
        requestRender();
      });
      row.append(label, del);
      el.boxList.appendChild(row);
    });
  }

  function _syncForm() {
    el.cols.value = state.cols;
    el.rows.value = state.rows;
    el.coverage.value = Math.round(state.coverage * 100);
    el.coverageVal.textContent = Math.round(state.coverage * 100) + '%';
    el.thicken.checked = !!state.thicken;
    if (state.autoValidate === undefined) state.autoValidate = true;
    el.autoValidate.checked = !!state.autoValidate;
    el.name.value = state.name || '';
    _renderBoxList();
    const b = state.boxes[state.sel];
    el.editSection.classList.toggle('tx-disabled', !b);
    if (!b) return;
    el.text.value = b.text;
    el.dirH.checked = !b.vertical;
    el.dirV.checked = !!b.vertical;
    if (![...el.font.options].some(o => o.value === b.font)) {
      const o = document.createElement('option'); o.value = b.font; o.textContent = b.font; el.font.appendChild(o);
    }
    el.font.value = b.font;
    el.size.value = b.size;
    el.bold.checked = !!b.bold;
    el.letter.value = b.letterSpacing;
    el.line.value = b.lineSpacing;
    el.x.value = b.x;
    el.y.value = b.y;
    el.align.value = b.align || 'start';
  }

  // ─── 解ける設定を探す・検証・出力 ───────────────────────────

  function solve(g) {
    const { rowHints, colHints } = ImageProcessor.generateHints(g);
    const s = new NonogramSolver(rowHints, colHints);
    const r = s.solve();
    return { rate: r.solveRate, solved: !!r.solved && !r.contradiction, out: r.grid };
  }

  async function searchSolvable() {
    if (!_cov) return;
    el.search.disabled = true;
    el.searchResult.className = 'ps-result';
    el.searchResult.textContent = t('text.searching', '探しています…');
    await new Promise(r => setTimeout(r, 30));
    const tick = () => new Promise(res => setTimeout(res, 0));

    const W = state.cols;
    const unknowns = res => {
      const u = [];
      res.out.forEach((row, r) => row.forEach((v, c) => { if (v === -1) u.push([r, c]); }));
      return u;
    };

    /** 目立たないマス（塗りの割合がしきい値に近い＝文字の縁）を1つずつ反転し、未確定が減るものだけ採用 */
    async function repair(coverage, thicken) {
      const g = gridFrom(_cov, coverage, thicken);
      let cur = solve(g), unk = unknowns(cur);
      const flips = [];
      while (unk.length && flips.length < 120) {
        const tries = unk
          .filter(([r, c]) => !edits.has(r + ',' + c))
          .map(([r, c]) => ({ r, c, cost: Math.abs(_cov[r * W + c] - coverage) }))
          .sort((a, b) => a.cost - b.cost).slice(0, 16);
        let ok = false;
        for (const k of tries) {
          g[k.r][k.c] ^= 1;
          const res = solve(g), u = unknowns(res);
          if (u.length < unk.length) { flips.push([k.r, k.c, g[k.r][k.c]]); cur = res; unk = u; ok = true; break; }
          g[k.r][k.c] ^= 1;
        }
        if (!ok) break;
        await tick();
      }
      return { coverage, thicken, flips, solved: unk.length === 0 && cur.solved, rate: cur.rate };
    }

    // ① 文字の形を保てる範囲（しきい値 40〜60%、線の太さは今のまま）で、最も解けるものを選ぶ
    const cands = [];
    for (const coverage of [0.5, 0.45, 0.55, 0.4, 0.6]) {
      cands.push({ coverage, ...solve(gridFrom(_cov, coverage, state.thicken)) });
      await tick();
    }
    cands.sort((a, b) => (b.solved - a.solved) || (b.rate - a.rate) || (Math.abs(a.coverage - 0.5) - Math.abs(b.coverage - 0.5)));
    let result = { coverage: cands[0].coverage, thicken: state.thicken, flips: [], solved: cands[0].solved, rate: cands[0].rate };

    // ② 残ったら、文字の縁のマスを少しだけ調整して仕上げる
    if (!result.solved) result = await repair(result.coverage, state.thicken);

    // ③ それでも解けなければ、線を1マス太くして同じことを試す（かなのような細い文字向け）
    let thickened = false;
    if (!result.solved && !state.thicken) {
      const thick = await repair(result.coverage, true);
      if (thick.solved) { result = thick; thickened = true; }
    }

    state.coverage = result.coverage;
    state.thicken = result.thicken;
    result.flips.forEach(([r, c, v]) => edits.set(r + ',' + c, v));
    _syncForm();
    requestRender();

    const solved = result.solved, rate = result.rate, flips = result.flips.length;
    el.searchResult.className = 'ps-result ' + (solved ? 'ok' : 'warn');
    el.searchResult.innerHTML = (solved
      ? t('text.searchOk', '✅ 答えが1つに決まる設定にしました')
      : t('text.searchNg', '⚠ 完全に解ける設定は見つかりませんでした。最も解ける設定にしました'))
      + `<span class="ps-sub">${t('text.coverage', 'しきい値（塗りの割合）')} ${Math.round(state.coverage * 100)}%`
      + (thickened ? `・${t('text.thicken', '線を1マス太くする')}` : '')
      + (flips ? `・${t('text.flips', '文字の縁のマスを {{n}} 個調整', { n: flips }).replace('{{n}}', flips)}` : '')
      + `・${Math.floor(rate * 1000) / 10}%</span>`
      + (solved ? '' : `<span class="ps-sub">${t('text.searchTip', '文字を大きくする・太字にする・文字の間隔を広げると解けやすくなります')}</span>`);
    el.search.disabled = false;
  }

  function validate() {
    clearTimeout(_validateTimer);
    if (!grid) return;
    const r = solve(grid);
    unknownMask = r.solved ? null : r.out.map(row => Array.from(row).map(v => (v === -1 ? 1 : 0)));
    el.validateResult.textContent = r.solved
      ? '✅ ' + t('text.unique', '唯一解あり')
      : `⚠ ${t('text.partial', '部分解のみ')} ${Math.floor(r.rate * 1000) / 10}%（${t('text.orange', 'オレンジ色のマスが未確定')}）`;
    el.validateResult.className = r.solved ? 'validate-ok' : 'validate-warn';
    draw();
  }

  function transfer() {
    if (!grid) return;
    const { rowHints, colHints } = ImageProcessor.generateHints(grid);
    const name = (el.name.value || 'text-nonogram').trim();
    if (typeof applyPuzzleData === 'function') {
      applyPuzzleData(state.rows, state.cols, rowHints, colHints, name,
        `「${name}」を読み込みました (${state.rows}×${state.cols})`, 'success');
    }
  }

  function saveTxt() {
    if (!grid) return;
    const { rowHints, colHints } = ImageProcessor.generateHints(grid);
    const name = (el.name.value || 'text-nonogram').trim();
    FileIO.downloadTextFile(FileIO.generateTextFile(state.rows, state.cols, rowHints, colHints), name + '.txt');
  }

  /**
   * 盤面を「文字が全部入る大きさ」にする（はみ出し・余白の両方を調整し、周りに1マスの余白）。
   * はみ出した分も測れるよう、文字の周りに余裕をもたせた大きなキャンバスに描いて、実際に黒になるマスの範囲を求める
   */
  async function fitToText() {
    if (!state.boxes.length) return;
    await Promise.all(state.boxes.map(ensureFont));
    const tmp = document.createElement('canvas').getContext('2d');
    const lays = state.boxes.map(b => layoutBox(tmp, b));
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    lays.forEach((l, i) => {
      const m = state.boxes[i].size;                      // フォントによっては文字が枠からはみ出すので余裕をとる
      x0 = Math.min(x0, Math.floor(l.rect.x) - m); y0 = Math.min(y0, Math.floor(l.rect.y) - m);
      x1 = Math.max(x1, Math.ceil(l.rect.x + l.rect.w) + m); y1 = Math.max(y1, Math.ceil(l.rect.y + l.rect.h) + m);
    });
    const W = x1 - x0, H = y1 - y0;
    if (W * H * SS * SS > 60e6) { el.fitResult.textContent = '⚠ 文字が大きすぎて測れません'; return; }
    const cv = document.createElement('canvas');
    cv.width = W * SS; cv.height = H * SS;
    const ctx = cv.getContext('2d');
    ctx.translate(-x0 * SS, -y0 * SS);
    state.boxes.forEach((b, i) => drawBox(ctx, b, lays[i]));
    const data = ctx.getImageData(0, 0, cv.width, cv.height).data;

    // 黒になりうるマス（細い線を残す条件の下限 25% と、しきい値の低い方以上）の範囲
    const minCov = Math.min(0.25, state.coverage);
    let c0 = Infinity, r0 = Infinity, c1 = -Infinity, r1 = -Infinity;
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      let sum = 0;
      for (let y = 0; y < SS; y++) {
        let i = (((r * SS + y) * cv.width) + c * SS) * 4 + 3;
        for (let x = 0; x < SS; x++, i += 4) sum += data[i];
      }
      if (sum / (SS * SS * 255) >= minCov) { c0 = Math.min(c0, c); c1 = Math.max(c1, c); r0 = Math.min(r0, r); r1 = Math.max(r1, r); }
    }
    if (c0 === Infinity) { el.fitResult.textContent = '⚠ 文字がありません'; return; }

    const margin = 1, extra = state.thicken ? 1 : 0;      // 線を太くする場合は右・下に1マス広がる
    const ox = x0 + c0 - margin, oy = y0 + r0 - margin;   // 新しい盤面の左上（今の盤面のマス座標）
    let cols = (c1 - c0 + 1) + margin * 2 + extra;
    let rows = (r1 - r0 + 1) + margin * 2 + extra;
    const before = `${state.cols}×${state.rows}`;
    const over = cols > 300 || rows > 300;
    cols = Math.max(5, Math.min(300, cols));
    rows = Math.max(5, Math.min(300, rows));

    // 文字ボックスと手直しを、同じだけずらす
    state.boxes.forEach(b => { b.x -= ox; b.y -= oy; });
    const moved = new Map();
    for (const [key, v] of edits) {
      const [r, c] = key.split(',').map(Number);
      const nr = r - oy, nc = c - ox;
      if (nr >= 0 && nc >= 0 && nr < rows && nc < cols) moved.set(nr + ',' + nc, v);
    }
    edits = moved;
    state.cols = cols; state.rows = rows;
    _syncForm();
    requestRender();
    el.fitResult.textContent = (over ? '⚠ ' : '✔ ')
      + t('text.fitDone', '盤面を {{from}} → {{to}} にしました', { from: before, to: `${cols}×${rows}` })
          .replace('{{from}}', before).replace('{{to}}', `${cols}×${rows}`)
      + (over ? t('text.fitOver', '（上限 300 マスを超えるため、一部が入りきりません）') : '');
  }

  /** 検証用: 指定の設定で描いて解ける割合を返す（画面は変えない） */
  async function _measure(st, coverage, thicken) {
    const saved = state, savedEdits = edits;
    state = Object.assign({}, state, st);
    edits = new Map();
    try {
      await Promise.all(state.boxes.map(ensureFont));
      const cov = coverageMap();
      const g = gridFrom(cov, coverage, thicken);
      const black = g.reduce((a, row) => a + row.reduce((x, y) => x + y, 0), 0);
      return { ...solve(g), black: black / (state.cols * state.rows) };
    } finally { state = saved; edits = savedEdits; }
  }

  return { init, _test: { measure: _measure, getState: () => state, getGrid: () => grid } };
})();

// 言語の初期化（index.html の DOMContentLoaded）が終わってから始める（既定の文字を表示言語に合わせるため）
document.addEventListener('DOMContentLoaded', () => setTimeout(() => TextCreator.init(), 0));

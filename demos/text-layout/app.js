const W = 900;
const H = 1200;
const FONT = '"Huiwen Mincho", "SimSun", serif';
const canvas = document.querySelector('#poster');
const titleInput = document.querySelector('#title-text');
const titleColor = document.querySelector('#title-color');
const titleSize = document.querySelector('#title-size');
const titleSizeValue = document.querySelector('#title-size-value');
const signatureInput = document.querySelector('#signature');
const list = document.querySelector('#subtitle-list');
const addButton = document.querySelector('#add-subtitle');
const downloadButton = document.querySelector('#download');
const status = document.querySelector('#status');
const styleButtons = [...document.querySelectorAll('.style-button')];

let style = 'stair';
let generation = 1;
let activeSubtitle = null;
let nextId = 3;
let canExport = true;
let subtitles = [
  { id: 1, text: '把小小的期待，留在今天。', color: '#f4f1e9', size: 42, splitOnComma: false },
  { id: 2, text: '等风来的时候，我们就出发。', color: '#f4f1e9', size: 40, splitOnComma: false }
];

function random(seed) {
  let n = seed | 0;
  return () => { n = (Math.imul(n, 1664525) + 1013904223) | 0; return (n >>> 0) / 4294967296; };
}
function clamp(n, low, high) { return Math.max(low, Math.min(high, n)); }
function setFont(ctx, size, weight = 400) { ctx.font = `${weight} ${size}px ${FONT}`; }
function overlaps(a, b, gap = 16) {
  return a.x < b.x + b.w + gap && a.x + a.w + gap > b.x && a.y < b.y + b.h + gap && a.y + a.h + gap > b.y;
}
function titleGroups() {
  const raw = titleInput.value.trim();
  if (!raw) return [];
  const manual = raw.split(/[\n/｜]+/).map(s => s.trim()).filter(Boolean);
  if (manual.length > 1) return manual.slice(0, 8);
  const chars = Array.from(raw.replace(/\s+/g, ''));
  if (chars.length <= 3) return [raw];
  const groups = [];
  const sizes = [1, 2, 2, 3];
  for (let i = 0, j = 0; i < chars.length; j++) {
    const count = sizes[j % sizes.length];
    groups.push(chars.slice(i, i + count).join(''));
    i += count;
  }
  return groups.slice(0, 8);
}
function titleBox(x, baseline, width, size, angle) {
  const corners = [[0, -size], [width, -size], [width, size * .2], [0, size * .2]];
  const c = Math.cos(angle), s = Math.sin(angle);
  const points = corners.map(([px, py]) => ({ x: x + px * c - py * s, y: baseline + px * s + py * c }));
  const x0 = clamp(Math.min(...points.map(p => p.x)) - 10, 0, W);
  const y0 = clamp(Math.min(...points.map(p => p.y)) - 10, 0, H);
  const x1 = clamp(Math.max(...points.map(p => p.x)) + 10, 0, W);
  const y1 = clamp(Math.max(...points.map(p => p.y)) + 10, 0, H);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
function drawTitle(ctx, groups, rnd, boxes) {
  const base = Number(titleSize.value);
  const color = titleColor.value;
  if (style === 'horizontal' || style === 'vertical') {
    const value = titleInput.value.replace(/[\s/｜]+/g, '');
    const chars = Array.from(value);
    if (!chars.length) return;
    ctx.fillStyle = color;
    ctx.textBaseline = 'alphabetic';
    if (style === 'horizontal') {
      let size = base;
      let lines;
      do {
        setFont(ctx, size, 700);
        lines = wrapText(ctx, value, 800, false);
        if (lines.length <= 3 || size <= 32) break;
        size -= 2;
      } while (true);
      const lineStep = size * 1.2;
      lines.forEach((line, index) => {
        const width = ctx.measureText(line).width;
        const x = (W - width) / 2;
        const y = 130 + size + index * lineStep;
        ctx.fillText(line, x, y);
        boxes.push(titleBox(x, y, width, size, 0));
      });
    } else {
      let size = base;
      let rows, columns;
      while (size > 32) {
        rows = Math.max(1, Math.floor(900 / (size * 1.12)));
        columns = Math.ceil(chars.length / rows);
        if (columns * size * 1.25 <= 650) break;
        size -= 2;
      }
      rows = Math.max(1, Math.floor(900 / (size * 1.12)));
      columns = Math.ceil(chars.length / rows);
      setFont(ctx, size, 700);
      const rowStep = size * 1.12;
      const columnStep = size * 1.25;
      const firstX = 160 + (columns - 1) * columnStep;
      ctx.textAlign = 'center';
      chars.forEach((char, index) => {
        const column = Math.floor(index / rows);
        const row = index % rows;
        const x = firstX - column * columnStep;
        const y = 110 + size + row * rowStep;
        ctx.fillText(char, x, y);
        boxes.push(titleBox(x - size / 2, y, size, size, 0));
      });
      ctx.textAlign = 'left';
    }
    return;
  }
  const count = groups.length;
  for (let i = 0; i < count; i++) {
    let x, y, size, rotation;
    if (style === 'stair') {
      const step = Math.min(175, 640 / Math.max(1, count - 1));
      x = 64 + i * 51 + (rnd() - .5) * 34;
      y = 190 + i * step + (rnd() - .5) * 22;
      size = base * (i % 3 === 0 ? 1.04 : .91);
      rotation = (rnd() - .5) * .18;
    } else if (style === 'crop') {
      x = i === 0 ? -46 : 70 + (i % 2) * 46 + (rnd() - .5) * 20;
      y = i === 0 ? 318 : 390 + (i - 1) * Math.min(155, 570 / Math.max(1, count - 2));
      size = i === 0 ? base * 2.1 : base * (i % 2 ? 1.04 : .91);
      rotation = i === 0 ? -.07 : (rnd() - .5) * .1;
    } else {
      x = 75 + (i % 2) * 48 + (rnd() - .5) * 22;
      y = 225 + i * Math.min(base * .78, 600 / Math.max(1, count - 1));
      size = base * (i % 2 ? 1.15 : 1.02);
      rotation = (rnd() - .5) * .055;
    }
    size = clamp(size, 55, 310);
    setFont(ctx, size, 700);
    const measured = ctx.measureText(groups[i]).width;
    if (style !== 'crop' || i !== 0) size *= Math.min(1, (W - Math.max(0, x) - 55) / measured);
    setFont(ctx, size, 700);
    const width = ctx.measureText(groups[i]).width;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.fillStyle = color;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(groups[i], 0, 0);
    ctx.restore();
    boxes.push(titleBox(x, y, width, size, rotation));
  }
}
function wrapText(ctx, value, maxWidth, splitOnComma) {
  const lines = [];
  for (const paragraph of value.split('\n')) {
    if (!paragraph) { lines.push(''); continue; }
    const segments = [];
    if (splitOnComma) {
      let segment = '';
      for (const char of Array.from(paragraph)) {
        segment += char;
        if (char === '，' || char === ',') { segments.push(segment); segment = ''; }
      }
      if (segment) segments.push(segment);
    } else segments.push(paragraph);
    for (const segment of segments) {
      const wrapped = [];
      let line = '';
      for (const char of Array.from(segment)) {
        if (line && ctx.measureText(line + char).width > maxWidth) { wrapped.push(line); line = char; }
        else line += char;
      }
      if (line) wrapped.push(line);
      if (wrapped.length > 1 && Array.from(wrapped.at(-1)).length <= 2) {
        const previous = Array.from(wrapped.at(-2));
        if (previous.length > 4) {
          const moved = previous.splice(-2).join('');
          if (ctx.measureText(moved + wrapped.at(-1)).width <= maxWidth) {
            wrapped[wrapped.length - 2] = previous.join('');
            wrapped[wrapped.length - 1] = moved + wrapped.at(-1);
          }
        }
      }
      lines.push(...wrapped);
    }
  }
  return lines;
}
function findPlace(width, height, boxes, rnd, side) {
  const margin = 42;
  const maxX = W - width - margin;
  const maxY = H - height - 88;
  if (maxX < margin || maxY < 55) return null;
  const sideSpan = (maxX - margin) * .42;
  const candidates = [];
  for (let i = 0; i < 400; i++) {
    const x = side === 'left'
      ? margin + rnd() * sideSpan
      : maxX - rnd() * sideSpan;
    const y = 55 + rnd() * (maxY - 55);
    const rect = { x, y, w: width, h: height };
    if (boxes.some(box => overlaps(rect, box, 16))) continue;
    const nearestY = boxes.length
      ? Math.min(...boxes.map(box => Math.abs(y + height / 2 - box.y - box.h / 2)))
      : 300;
    const spacing = Math.min(1, nearestY / 260);
    candidates.push({ rect, score: spacing * .35 + rnd() * .65 });
  }
  if (!candidates.length) return null;
  candidates.sort((a, b) => b.score - a.score);
  return candidates[Math.floor(rnd() * Math.min(5, candidates.length))].rect;
}
function drawPoster(target, showFocus = false) {
  const ctx = target.getContext('2d');
  ctx.setTransform(target.width / W, 0, 0, target.height / H, 0, 0);
  ctx.fillStyle = '#060606';
  ctx.fillRect(0, 0, W, H);
  const groups = titleGroups();
  if (!groups.length) return { ok: false, message: '请输入主句。' };
  const rnd = random(generation * 7919 + groups.join('').length * 173 + style.length * 37);
  const boxes = [];
  drawTitle(ctx, groups, rnd, boxes);

  const signature = signatureInput.value.trim();
  if (signature) {
    setFont(ctx, 25);
    ctx.fillStyle = '#b9b5ad';
    ctx.textAlign = 'right';
    ctx.fillText(`— ${signature}`, 845, 1150);
    ctx.textAlign = 'left';
    boxes.push({ x: 410, y: 1102, w: 450, h: 68 });
  }

  let unplaced = 0;
  const visibleSubtitles = subtitles.filter(item => item.text.trim());
  for (const [index, item] of visibleSubtitles.entries()) {
    const value = item.text.trim();
    const size = item.size;
    setFont(ctx, size);
    const lines = wrapText(ctx, value, 800, item.splitOnComma);
    const leading = size * 1.42;
    const width = Math.min(808, Math.max(...lines.map(line => ctx.measureText(line).width), size) + 8);
    const height = lines.length * leading + 6;
    const side = index % 2 === 0 ? 'right' : 'left';
    const rect = findPlace(width, height, boxes, rnd, side);
    if (!rect) { unplaced++; continue; }
    boxes.push(rect);
    ctx.fillStyle = item.color;
    ctx.textBaseline = 'top';
    lines.forEach((line, index) => ctx.fillText(line, rect.x, rect.y + index * leading));
    ctx.textBaseline = 'alphabetic';
    if (showFocus && activeSubtitle === item.id) {
      ctx.save();
      ctx.strokeStyle = '#d8c58d';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 6]);
      ctx.strokeRect(rect.x - 7, rect.y - 7, rect.w + 14, rect.h + 14);
      ctx.restore();
    }
  }
  return unplaced ? { ok: false, message: `有 ${unplaced} 句副句放不下。请缩小字号、缩短文字，或重新构成。` } : { ok: true, message: '' };
}
function render() {
  const result = drawPoster(canvas, true);
  canExport = result.ok;
  downloadButton.disabled = !canExport;
  status.textContent = result.message;
}
function buildSubtitleCards(focusId) {
  list.replaceChildren();
  for (const item of subtitles) {
    const card = document.createElement('div');
    card.className = 'subtitle-card';
    const field = document.createElement('textarea');
    field.rows = 2;
    field.maxLength = 100;
    field.placeholder = '输入副句';
    field.setAttribute('aria-label', '副句内容');
    field.value = item.text;
    field.addEventListener('input', () => { item.text = field.value; render(); });
    field.addEventListener('focus', () => { activeSubtitle = item.id; render(); });
    card.appendChild(field);

    const splitLabel = document.createElement('label');
    splitLabel.className = 'comma-toggle';
    const split = document.createElement('input');
    split.type = 'checkbox';
    split.checked = item.splitOnComma;
    split.setAttribute('aria-label', '按逗号换行');
    split.addEventListener('change', () => { item.splitOnComma = split.checked; render(); });
    splitLabel.append(split, document.createTextNode('按逗号换行'));
    card.appendChild(splitLabel);

    const tools = document.createElement('div');
    tools.className = 'subtitle-tools';
    const colorLabel = document.createElement('label');
    colorLabel.className = 'color-field';
    colorLabel.textContent = '颜色';
    const color = document.createElement('input');
    color.type = 'color'; color.value = item.color;
    color.setAttribute('aria-label', '副句颜色');
    color.addEventListener('input', () => { item.color = color.value; render(); });
    colorLabel.appendChild(color);
    tools.appendChild(colorLabel);

    const sizeLabel = document.createElement('label');
    sizeLabel.className = 'size-field';
    sizeLabel.textContent = '大小';
    const size = document.createElement('input');
    size.type = 'range'; size.min = '26'; size.max = '72'; size.value = String(item.size);
    size.setAttribute('aria-label', '副句大小');
    const output = document.createElement('output');
    output.textContent = String(item.size);
    size.addEventListener('input', () => { item.size = Number(size.value); output.textContent = size.value; render(); });
    sizeLabel.append(size, output);
    tools.appendChild(sizeLabel);

    const remove = document.createElement('button');
    remove.type = 'button'; remove.className = 'remove-subtitle';
    remove.textContent = '×'; remove.setAttribute('aria-label', '删除这句副句');
    remove.addEventListener('click', () => {
      subtitles = subtitles.filter(entry => entry.id !== item.id);
      if (activeSubtitle === item.id) activeSubtitle = null;
      buildSubtitleCards(); render();
    });
    tools.appendChild(remove);
    card.appendChild(tools);
    card.addEventListener('focusin', () => { activeSubtitle = item.id; render(); });
    card.addEventListener('focusout', event => {
      if (!card.contains(event.relatedTarget)) { activeSubtitle = null; render(); }
    });
    list.appendChild(card);
    if (focusId === item.id) field.focus();
  }
  addButton.disabled = subtitles.length >= 6;
}

addButton.addEventListener('click', () => {
  if (subtitles.length >= 6) return;
  const item = { id: nextId++, text: '', color: '#f4f1e9', size: 40, splitOnComma: false };
  subtitles.push(item);
  buildSubtitleCards(item.id);
  render();
});
styleButtons.forEach(button => button.addEventListener('click', () => {
  style = button.dataset.style;
  styleButtons.forEach(other => {
    const selected = other === button;
    other.classList.toggle('is-active', selected);
    other.setAttribute('aria-pressed', String(selected));
  });
  render();
}));
titleInput.addEventListener('input', render);
titleColor.addEventListener('input', render);
titleSize.addEventListener('input', () => { titleSizeValue.textContent = titleSize.value; render(); });
signatureInput.addEventListener('input', render);
document.querySelector('#regenerate').addEventListener('click', () => { generation++; render(); });
downloadButton.addEventListener('click', () => {
  const output = document.createElement('canvas');
  output.width = W * 2; output.height = H * 2;
  const result = drawPoster(output, false);
  if (!result.ok) { status.textContent = result.message; return; }
  output.toBlob(blob => {
    if (!blob) { status.textContent = '导出失败，请再试一次。'; return; }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = `散字诗句-${String(generation).padStart(3, '0')}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'image/png');
});

buildSubtitleCards();
render();
document.fonts.load('40px "Huiwen Mincho"').then(render).catch(() => {
  status.textContent = '汇文明朝字体加载失败，请检查 assets 文件夹。';
  downloadButton.disabled = true;
});

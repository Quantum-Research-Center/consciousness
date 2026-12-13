(() => {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const element = (tag, text, className) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  };

  const page = document.documentElement;
  const canvas = $('#graph');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const detail = $('#detail');
  const branch = $('#branch');
  const depth = $('#depth');
  const search = $('#map-search');
  const contents = $('#contents');

  // The HTML directory is the source for both the diagram and the reader.
  const root = {
    id: 'research', label: 'Consciousness and quantum mechanics', depth: 0, children: [],
    description: 'What makes an experience conscious? Explore how researchers measure awareness, model thought and test proposed quantum mechanisms in the brain.'
  };
  const index = new Map([[root.id, root]]);
  function addChildren(parent, container) {
    for (const item of container.querySelectorAll(':scope > details, :scope > article')) {
      const node = {
        id: item.id, parent, children: [], depth: parent.depth + 1,
        label: item.firstElementChild.textContent,
        description: item.querySelector('p').textContent,
        question: item.querySelector(':scope > .question')?.textContent,
        status: item.querySelector(':scope > .status')?.textContent,
        color: item.dataset.color ?? parent.color
      };
      node.field = parent.field || node;
      // Keep topic fragments for the interactive view. Otherwise the browser
      // opens the matching disclosure and jumps past the map after page load.
      item.id = 'entry-' + node.id;
      parent.children.push(node);
      index.set(node.id, node);
      addChildren(node, item);
      const link = topicLink(node);
      link.textContent = 'Show on map';
      link.className = 'show-on-map';
      item.querySelector(':scope > p:last-of-type').after(link);
    }
  }
  addChildren(root, $('#directory'));
  const nodes = [...index.values()];
  const fields = root.children;
  const shortNames = ['Experience', 'Neuroscience', 'States', 'Methods',
    'Foundations', 'Cognition', 'Brain physics', 'Philosophy'];
  const count = level => nodes.filter(n => n.depth === level).length;
  $('#map-count').textContent = count(1) + ' fields · ' + count(2) + ' areas · ' + count(3) + ' topics';
  const readings = [...document.querySelectorAll('#readings a')];
  const relatedReading = {
    consciousness: 1, neuroscience: 1, states: 1, methods: 1,
    quantum: 0, cognition: 2, 'brain-quantum': 0, philosophy: 0
  };
  const threads = [...document.querySelectorAll('#threads article')];

  function topicLink(node) {
    const link = element('a', node.label);
    link.href = '#' + node.id;
    if (node.depth === 1) {
      link.className = 'swatch';
      link.dataset.color = node.color;
    }
    return link;
  }

  let selected = root;
  let visible = [];
  let matches = new Set();
  const legend = $('#legend');
  for (const field of fields) {
    branch.add(new Option(field.label, field.id));
    const button = element('button', field.label, 'swatch');
    button.dataset.color = field.color;
    button.addEventListener('click', () => {
      branch.value = branch.value === field.id ? '' : field.id;
      changeField();
    });
    legend.append(button);
  }

  function showDetail(node) {
    const add = (tag, text, cls) => detail.appendChild(element(tag, text, cls));
    detail.replaceChildren();
    if (node === root) delete detail.dataset.color;
    else detail.dataset.color = node.color;
    add('div', ['Start exploring', 'Research field', 'Research area', 'Research topic'][node.depth], 'kicker');
    add('h3', node.label);
    add('p', node.description);
    if (node.question) {
      add('h4', 'Research question');
      add('p', node.question);
      add('h4', 'Evidence and status');
      add('p', node.status);
    }
    if (node.parent) {
      const path = [];
      for (let p = node.parent; p; p = p.parent) path.unshift(p.label);
      add('p', path.join(' / '), 'crumb');
      add('h4', 'Parent topic');
      detail.append(topicLink(node.parent));
    }
    if (node.children.length) {
      add('h4', ['Research fields', 'Research areas', 'Topics'][node.depth] + ' · ' + node.children.length);
      add('div', '', 'links').append(...node.children.map(topicLink));
    } else {
      const related = new Set();
      for (const thread of threads) {
        const ids = [...thread.querySelectorAll('a')].map(link => link.hash.slice(1));
        if (ids.includes(node.id)) ids.forEach(id => related.add(index.get(id)));
      }
      node.parent.children.forEach(n => related.add(n));
      related.delete(node);
      if (related.size) {
        add('h4', 'Related topics');
        add('div', '', 'links').append(...[...related].map(topicLink));
      }
      add('h4', 'Further reading');
      const source = node.id === 'orch-or' ? 3 : relatedReading[node.field.id] ?? 0;
      detail.append(readings[source].cloneNode(true));
    }
    detail.scrollTop = 0;
  }

  function select(node, writeHash = true) {
    selected = node;
    showDetail(node);
    if (writeHash && location.hash !== '#' + node.id) history.pushState(null, '', '#' + node.id);
    draw();
  }

  function normalize(value) {
    return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[–—-]/g, ' ');
  }
  function searchTopics() {
    const output = $('#map-results');
    const status = $('#map-status');
    const scope = branch.value;
    const query = normalize(search.value.trim());
    output.replaceChildren();
    if (!query) {
      status.textContent = visible.length + ' nodes in view';
      return [];
    }
    const terms = query.split(/\s+/);
    const found = nodes.filter(n => {
      if (scope && n.field?.id !== scope) return false;
      const text = normalize([n.label, n.description, n.question, n.status].join(' '));
      return terms.every(term => text.includes(term));
    });
    found.sort((a,b) => Number(normalize(b.label).includes(query)) - Number(normalize(a.label).includes(query)));
    output.append(...found.map(topicLink));
    status.textContent = found.length ? found.length + (found.length === 1 ? ' result' : ' results') : 'No results. Try a broader term.';
    return found;
  }

  function mapSearch() {
    matches = new Set(searchTopics());
    draw();
  }
  search.addEventListener('input', mapSearch);
  search.addEventListener('keydown', e => {
    if (e.key === 'Enter') $('#map-results a')?.click();
  });

  function filter() {
    visible = nodes.filter(n => n.depth <= Number(depth.value) &&
      (!branch.value || n === root || n.field.id === branch.value));
    [...legend.children].forEach((button, i) =>
      button.setAttribute('aria-pressed', String(branch.value === fields[i].id)));
    hover = null;
    fit();
    mapSearch();
  }
  function changeField() {
    search.value = '';
    filter();
    select(index.get(branch.value) || root);
  }
  branch.addEventListener('change', changeField);
  depth.addEventListener('change', () => {
    filter();
    let node = selected;
    while (!visible.includes(node)) node = node.parent;
    select(node);
  });
  $('#reset').addEventListener('click', () => {
    branch.value = '';
    depth.value = '3';
    changeField();
  });

  // A radial overview keeps the same eight sectors when changing detail.
  // In a single field, spread the areas vertically so their topics have room.
  let width = 0, height = 0, zoom = 1, panX = 0, panY = 0;
  let hover = null, labels = [];
  const radius = [9, 7, 5, 3.5];
  const tau = Math.PI * 2;
  function layout() {
    const rx = width / 2 - 20, ry = height / 2 - 20;
    root.x = root.y = 0;
    const focus = index.get(branch.value);
    if (focus) {
      const level = Number(depth.value);
      root.x = -rx * .88;
      focus.x = level === 1 ? rx * .75 : -rx * .4;
      focus.y = 0;
      focus.children.forEach((area, i) => {
        area.x = rx * (level === 2 ? .8 : .2);
        area.y = ((i + .5) / focus.children.length * 2 - 1) * ry;
        area.children.forEach((topic, j) => {
          topic.x = rx * .94;
          topic.y = area.y + ((j + .5) / area.children.length * 2 - 1) * ry / focus.children.length;
        });
      });
      return;
    }
    const factor = [0,1.8,1.24,1][Number(depth.value)];
    function polar(node, angle, distance) {
      node.x = Math.cos(angle) * rx * distance * factor;
      node.y = Math.sin(angle) * ry * distance * factor;
    }
    fields.forEach((field, i) => {
      const angle = tau * (i / fields.length - .25);
      const sector = tau / fields.length;
      polar(field, angle, .49);
      field.children.forEach((area, j) => {
        const span = sector / field.children.length;
        const center = angle + (j - (field.children.length - 1) / 2) * span;
        polar(area, center, .74);
        area.children.forEach((topic, k) => {
          const offset = ((k + .5) / area.children.length - .5) * span;
          polar(topic, center + offset, k % 2 ? .94 : 1);
        });
      });
    });
  }

  function fit() {
    zoom = 1;
    panX = panY = 0;
    layout();
    draw();
  }
  function scaleBy(factor, x = width / 2, y = height / 2) {
    const next = Math.max(.5, Math.min(8, zoom * factor));
    panX = x - width / 2 - (x - width / 2 - panX) * next / zoom;
    panY = y - height / 2 - (y - height / 2 - panY) * next / zoom;
    zoom = next;
    draw();
  }

  function reveal(node, writeHash = true) {
    if (branch.value !== node.field?.id) branch.value = '';
    depth.value = String(Math.max(Number(depth.value), node.depth));
    search.value = '';
    filter();
    if (node.depth > 1) {
      zoom = node.depth === 3 ? 3 : 2;
      panX = -node.x * zoom;
      panY = -node.y * zoom;
    }
    select(node, writeHash);
    const target = detail.getBoundingClientRect().top >= canvas.getBoundingClientRect().bottom ? detail : canvas;
    target.scrollIntoView({block: target === canvas ? 'center' : 'start'});
    target.focus({preventScroll: true});
  }

  function draw() {
    if (!width || !height) return;
    const palette = getComputedStyle(page);
    const token = name => palette.getPropertyValue('--' + name).trim();
    const ink = token('ink'), paper = token('paper');
    const colors = fields.map(f => token('c' + f.color));
    const color = n => colors[n.color] || ink;
    const active = n => n === selected || n === hover || matches.has(n);
    ctx.clearRect(0, 0, width, height);
    for (const n of visible) {
      n.px = width / 2 + panX + n.x * zoom;
      n.py = height / 2 + panY + n.y * zoom;
      if (!n.parent) continue;
      const emphasis = active(n) || active(n.parent);
      ctx.globalAlpha = emphasis ? .85 : .42;
      ctx.lineWidth = emphasis ? 1.7 : 1.1;
      ctx.strokeStyle = color(n);
      ctx.beginPath();
      ctx.moveTo(n.parent.px, n.parent.py);
      ctx.lineTo(n.px, n.py);
      ctx.stroke();
    }
    const points = visible.filter(n => n.px >= 0 && n.py >= 0 && n.px <= width && n.py <= height);
    for (const n of points) {
      ctx.globalAlpha = search.value.trim() && !active(n) ? .35 : 1;
      ctx.fillStyle = ctx.strokeStyle = color(n);
      ctx.beginPath();
      ctx.arc(n.px, n.py, radius[n.depth], 0, tau);
      ctx.fill();
      if (active(n)) {
        ctx.beginPath();
        ctx.arc(n.px, n.py, radius[n.depth] + 4, 0, tau);
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    // Labels stay at reading size while the graph zooms. Prioritise the
    // selection, then try alternate placements before hiding a crowded label.
    labels = [];
    const priority = n => n === hover ? -4 : n === selected ? -3 : matches.has(n) ? -2 : n.depth;
    const occupied = points.map(n => ({
      x: n.px - radius[n.depth], y: n.py - radius[n.depth],
      w: 2 * radius[n.depth], h: 2 * radius[n.depth]
    }));
    for (const n of points.sort((a,b) => priority(a) - priority(b))) {
      if (n.depth > 1 && !branch.value && !active(n) && n.parent !== selected &&
          zoom < (n.depth === 2 ? 1.45 : 2.45)) continue;
      const size = (width < 430 ? 13 : 14) + (document.body.classList.contains('large') ? 2 : 0);
      ctx.font = (n.depth < 2 || active(n) ? '600 ' : '') + size + 'px system-ui';
      const maxWidth = width < 430 ? 108 : 145;
      const compact = width < 460 && zoom <= 1.35 && !branch.value;
      let title = n === root ? 'Consciousness' : n.label;
      if (compact && n.depth === 1) title = shortNames[n.color];
      const lines = [''];
      for (const word of title.split(' ')) {
        const line = lines.at(-1);
        const next = line ? line + ' ' + word : word;
        if (line && ctx.measureText(next).width > maxWidth) lines.push(word);
        else lines[lines.length - 1] = next;
      }
      const w = Math.ceil(Math.max(...lines.map(s => ctx.measureText(s).width))) + 6;
      const h = lines.length * (size + 3) + 2;
      const gap = radius[n.depth] + 6;
      const above = [n.px - w / 2, n.py - h - gap];
      const below = [n.px - w / 2, n.py + gap];
      const left = [n.px - w - gap, n.py - h / 2];
      const right = [n.px + gap, n.py - h / 2];
      const vertical = n.py < height / 2 ? [below,above] : [above,below];
      const horizontal = n.px < width / 2 ? [right,left] : [left,right];
      const positions = n === root ? [below,above,left,right] : [...vertical,...horizontal];
      if (compact && n.depth === 1) {
        // Move diagonal labels away from the centre on a phone.
        const direction = Math.sign(n.x);
        if (n.color % 2) positions.unshift([n.px - w / 2 + direction * w * .25, vertical[0][1]]);
        if (n.color % 4 === 0) positions.unshift(vertical[1]);
      }
      for (let [x,y] of positions) {
        x = Math.max(2, Math.min(x, width - w - 2));
        y = Math.max(2, Math.min(y, height - h - 2));
        const overlap = box => x < box.x + box.w && x + w > box.x && y < box.y + box.h && y + h > box.y;
        if (labels.some(overlap) || (!active(n) && !(compact && n.depth === 1) && occupied.some(overlap))) continue;
        if (x < n.px && x + w > n.px && y < n.py && y + h > n.py) continue;
        labels.push({x,y,w,h,node:n});
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 4;
        ctx.strokeStyle = paper;
        ctx.fillStyle = n.depth === 0 || active(n) ? ink : color(n);
        lines.forEach((line,i) => {
          const cy = y + 1 + (i + .5) * (size + 3);
          ctx.strokeText(line, x + w / 2, cy);
          ctx.fillText(line, x + w / 2, cy);
        });
        break;
      }
    }
  }

  function hit({x,y}) {
    let nearest = null, distance = 12;
    for (const n of visible) {
      const d = Math.hypot(n.px - x, n.py - y);
      if (d < distance) { nearest = n; distance = d; }
    }
    return nearest || labels.find(b => x >= b.x && x <= b.x+b.w && y >= b.y && y <= b.y+b.h)?.node;
  }
  const pointers = new Map();
  let start = null;
  function position(event) {
    const rect = canvas.getBoundingClientRect();
    return {x: event.clientX - rect.left, y: event.clientY - rect.top};
  }
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    const p = position(e);
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,p);
    start = pointers.size === 1 ? {...p, node: hit(p)} : null;
  });
  canvas.addEventListener('pointermove', e => {
    const p = position(e);
    const prev = pointers.get(e.pointerId);
    if (!prev) {
      const next = hit(p);
      if (hover !== next) {
        hover = next;
        canvas.style.cursor = next ? 'pointer' : '';
        draw();
      }
      return;
    }
    if (start && Math.hypot(start.x - p.x, start.y - p.y) <= 4) return;
    start = hover = null;
    pointers.set(e.pointerId,p);
    const other = [...pointers.values()].find(point => point !== p);
    if (other) {
      const distance = point => Math.hypot(other.x - point.x, other.y - point.y);
      scaleBy(distance(p) / Math.max(1,distance(prev)), other.x, other.y);
    } else {
      panX += p.x - prev.x;
      panY += p.y - prev.y;
      draw();
    }
  });
  canvas.addEventListener('pointerup', e => {
    pointers.delete(e.pointerId);
    if (start?.node) {
      select(start.node);
      if (detail.getBoundingClientRect().top >= canvas.getBoundingClientRect().bottom) {
        detail.scrollIntoView({block: 'nearest'});
      }
    }
    start = null;
  });
  canvas.addEventListener('pointercancel', e => { pointers.delete(e.pointerId); start = null; });
  canvas.addEventListener('pointerleave', () => { hover = null; canvas.style.cursor = ''; draw(); });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const p = position(e);
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
    scaleBy(Math.exp(-delta * .002),p.x,p.y);
  }, {passive: false});
  $('#zoom-in').onclick = () => scaleBy(1.35);
  $('#zoom-out').onclick = () => scaleBy(1 / 1.35);
  $('#fit').onclick = fit;
  canvas.addEventListener('keydown', e => {
    switch (e.key) {
      case '+': case '=': scaleBy(1.35); break;
      case '-': scaleBy(1 / 1.35); break;
      case 'Home': fit(); break;
      case 'ArrowUp': panY += 45; break;
      case 'ArrowDown': panY -= 45; break;
      case 'ArrowLeft': panX += 45; break;
      case 'ArrowRight': panX -= 45; break;
      default: return;
    }
    e.preventDefault();
    draw();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && contents.open) {
      contents.open = false;
      contents.querySelector('summary').focus();
    } else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.matches('input,select')) {
      e.preventDefault();
      search.focus();
    }
  });
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');
    if (link || !contents.contains(e.target)) contents.open = false;
    if (!link || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
    const node = index.get(link.hash.slice(1));
    if (node) {
      e.preventDefault();
      reveal(node);
    } else if (link.hash === '#directory') {
      $('#directory').open = true;
    }
  });
  function visitHash() {
    const node = index.get(location.hash.slice(1));
    if (node) reveal(node, false);
    else if (location.hash === '#directory') $('#directory').open = true;
    else if (!location.hash) {
      branch.value = '';
      search.value = '';
      filter();
      select(root, false);
    }
  }
  window.addEventListener('hashchange', visitHash);

  function theme(dark) {
    page.dataset.theme = dark ? 'dark' : 'light';
    $('#theme').textContent = dark ? 'Light mode' : 'Dark mode';
    draw();
  }
  let saved;
  try { saved = localStorage.getItem('qrc-theme'); } catch {}
  theme(saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  $('#theme').onclick = () => {
    theme(page.dataset.theme !== 'dark');
    try { localStorage.setItem('qrc-theme', page.dataset.theme); } catch {}
  };
  $('#font').onclick = e => {
    const large = document.body.classList.toggle('large');
    e.currentTarget.setAttribute('aria-pressed', String(large));
    e.currentTarget.setAttribute('aria-label', large ? 'Restore reading text size' : 'Increase reading text size');
    draw();
  };
  let closed = [];
  window.addEventListener('beforeprint', () => {
    closed = [...document.querySelectorAll('#atlas details:not([open])')];
    closed.forEach(d => d.open = true);
  });
  window.addEventListener('afterprint', () => closed.forEach(d => d.open = false));
  $('#print').onclick = () => window.print();

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ratio = Math.min(devicePixelRatio || 1, 3);
    panX *= rect.width / (width || rect.width);
    panY *= rect.height / (height || rect.height);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    layout();
    draw();
  }

  page.classList.add('js');
  resize();
  filter();
  select(root, false);
  visitHash();
  new ResizeObserver(resize).observe(canvas);
})();

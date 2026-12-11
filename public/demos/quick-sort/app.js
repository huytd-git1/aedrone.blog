(function () {
  'use strict';

  const engine = window.QuickSortEngine;
  if (!engine) {
    throw new Error('QuickSortEngine chưa được nạp.');
  }

  const STATE_META = {
    outside: { tag: 'Ngoài đoạn', icon: '·' },
    unexamined: { tag: 'Chưa xét', icon: '○' },
    le_pivot: { tag: '<= pivot', icon: '≤' },
    gt_pivot: { tag: '> pivot', icon: '>' },
    comparing: { tag: 'Đang xét', icon: '?' },
    pivot: { tag: 'Pivot', icon: 'P' },
    swapping: { tag: 'Đổi chỗ', icon: '⇄' },
    fixed: { tag: 'Cố định', icon: '✓' }
  };

  const els = {
    quickExamples: document.getElementById('quick-examples'),
    arrayInput: document.getElementById('array-input'),
    inputError: document.getElementById('input-error'),
    statusBadge: document.getElementById('status-badge'),
    metricLow: document.getElementById('metric-low'),
    metricHigh: document.getElementById('metric-high'),
    metricI: document.getElementById('metric-i'),
    metricJ: document.getElementById('metric-j'),
    metricPivot: document.getElementById('metric-pivot'),
    metricP: document.getElementById('metric-p'),
    metricDepth: document.getElementById('metric-depth'),
    metricPartitions: document.getElementById('metric-partitions'),
    metricComparisons: document.getElementById('metric-comparisons'),
    metricSwaps: document.getElementById('metric-swaps'),
    pivotHolderBox: document.getElementById('pivot-holder-box'),
    pivotHolderValue: document.getElementById('pivot-holder-value'),
    arrayScroll: document.getElementById('array-scroll'),
    stageGrid: document.getElementById('stage-grid'),
    ptrLow: document.getElementById('ptr-low'),
    ptrHigh: document.getElementById('ptr-high'),
    ptrI: document.getElementById('ptr-i'),
    ptrIPill: document.getElementById('ptr-i-pill'),
    ptrISub: document.getElementById('ptr-i-sub'),
    ptrJ: document.getElementById('ptr-j'),
    ptrPivot: document.getElementById('ptr-pivot'),
    tilesLayer: document.getElementById('tiles-layer'),
    indicesLayer: document.getElementById('indices-layer'),
    rangeBracket: document.getElementById('range-bracket'),
    emptyArrayBox: document.getElementById('empty-array-box'),
    regionsStrip: document.getElementById('regions-strip'),
    regionsNote: document.getElementById('regions-note'),
    regLeInfo: document.getElementById('reg-le-info'),
    regGtInfo: document.getElementById('reg-gt-info'),
    regUnInfo: document.getElementById('reg-un-info'),
    regPvInfo: document.getElementById('reg-pv-info'),
    btnZoomOut: document.getElementById('btn-zoom-out'),
    btnZoomIn: document.getElementById('btn-zoom-in'),
    btnZoomReset: document.getElementById('btn-zoom-reset'),
    zoomReadout: document.getElementById('zoom-readout'),
    treeZoomWrapper: document.getElementById('tree-zoom-wrapper'),
    treeStage: document.getElementById('tree-stage'),
    treeEdges: document.getElementById('tree-edges'),
    treeNodes: document.getElementById('tree-nodes'),
    callStackList: document.getElementById('call-stack-list'),
    btnRun: document.getElementById('btn-run'),
    btnPause: document.getElementById('btn-pause'),
    btnStep: document.getElementById('btn-step'),
    btnReset: document.getElementById('btn-reset'),
    speedSlider: document.getElementById('speed-slider'),
    speedReadout: document.getElementById('speed-readout'),
    stepCounter: document.getElementById('step-counter'),
    comparisonBox: document.getElementById('comparison-box'),
    comparisonText: document.getElementById('comparison-text'),
    stepExplanation: document.getElementById('step-explanation'),
    resultBanner: document.getElementById('result-banner'),
    resultHeadline: document.getElementById('result-headline'),
    resultDetail: document.getElementById('result-detail'),
    pythonCodeList: document.getElementById('python-code-list')
  };

  const timeline0 = engine.buildQuickSortTimeline(engine.DEFAULT_DATA.arr);

  const state = {
    arr: engine.DEFAULT_DATA.arr.slice(),
    rootId: timeline0.rootId,
    nodes: timeline0.nodes,
    steps: timeline0.steps,
    treeLayout: null,
    currentStep: 0,
    isPlaying: false,
    isValidInput: true,
    activeExampleId: null,
    timerId: null,
    runToken: 0,
    speed: 1,
    zoom: 1,
    builtSignature: ''
  };

  function getDelayMs() {
    return Math.round(900 / state.speed);
  }

  function updateSpeedReadout() {
    const seconds = (getDelayMs() / 1000).toFixed(2).replace(/\.?0+$/, '');
    const speedLabel = state.speed.toFixed(2).replace(/\.00$/, '.0').replace(/(\.\d)0$/, '$1');
    els.speedReadout.textContent = `${speedLabel}× (${seconds} giây/bước)`;
  }

  function cancelActiveRun() {
    if (state.timerId !== null) {
      window.clearTimeout(state.timerId);
      state.timerId = null;
    }
    state.runToken += 1;
    state.isPlaying = false;
  }

  function getTrackMetrics(items) {
    const isNarrow = typeof window !== 'undefined' && window.innerWidth < 640;
    let maxLen = 1;
    for (const item of items) {
      if (item.label.length > maxLen) maxLen = item.label.length;
    }
    const baseW = isNarrow ? 54 : 66;
    const cellW = Math.max(baseW, maxLen * (isNarrow ? 10 : 12) + 24);
    const cellH = isNarrow ? 54 : 64;
    const gapW = isNarrow ? 8 : 12;
    const pitch = cellW + gapW;
    const leftGutter = 98;
    const rightGutter = 14;
    const n = items.length;
    const contentWidth = n > 0 ? n * cellW + (n - 1) * gapW : 0;
    const totalWidth = n > 0 ? leftGutter + contentWidth + rightGutter : 0;
    return { cellW, cellH, gapW, pitch, leftGutter, contentWidth, totalWidth };
  }

  function createValueHtml(item) {
    return item.suffix ? `${item.value}<sub class="dup-sub">${item.suffix}</sub>` : String(item.value);
  }

  function renderCodeListSkeleton() {
    els.pythonCodeList.innerHTML = '';
    for (const item of engine.PYTHON_CODE_LINES) {
      const li = document.createElement('li');
      li.className = item.text === '' ? 'code-line is-blank' : 'code-line';
      li.dataset.line = String(item.line);

      const numSpan = document.createElement('span');
      numSpan.className = 'code-line-num';
      numSpan.textContent = String(item.line);

      const markerSpan = document.createElement('span');
      markerSpan.className = 'code-marker';
      markerSpan.textContent = '▶';
      markerSpan.setAttribute('aria-hidden', 'true');

      const codeSpan = document.createElement('span');
      codeSpan.textContent = item.text;

      li.append(numSpan, markerSpan, codeSpan);
      els.pythonCodeList.appendChild(li);
    }
  }

  function renderQuickExamples() {
    els.quickExamples.innerHTML = '';
    for (const example of engine.QUICK_EXAMPLES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'example-chip';
      btn.textContent = example.label;
      btn.dataset.exampleId = example.id;
      btn.addEventListener('click', () => {
        cancelActiveRun();
        state.activeExampleId = example.id;
        const arrToUse = example.isRandom ? engine.generateRandomArray(6) : example.arr;
        els.arrayInput.value = arrToUse.length === 0 ? '[]' : arrToUse.join(', ');
        applyInputsAndReset({ keepExampleId: example.id });
      });
      els.quickExamples.appendChild(btn);
    }
  }

  function syncQuickExampleHighlight() {
    const buttons = els.quickExamples.querySelectorAll('.example-chip');
    for (const btn of buttons) {
      const ex = engine.QUICK_EXAMPLES.find((item) => item.id === btn.dataset.exampleId);
      let isMatch = false;
      if (state.isValidInput && ex) {
        isMatch = ex.isRandom
          ? state.activeExampleId === 'random'
          : ex.arr.length === state.arr.length && ex.arr.every((v, idx) => v === state.arr[idx]);
      }
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    }
  }

  function ensureStageStructure(step) {
    const n = step.items.length;
    if (n === 0) {
      els.stageGrid.hidden = true;
      els.emptyArrayBox.hidden = false;
      state.builtSignature = 'empty';
      return;
    }
    els.stageGrid.hidden = false;
    els.emptyArrayBox.hidden = true;

    const sig = state.steps[0].items.map((x) => `${x.uid}:${x.label}`).join('|');
    if (state.builtSignature === sig) return;
    state.builtSignature = sig;

    els.tilesLayer.innerHTML = '';
    els.indicesLayer.innerHTML = '';

    state.steps[0].items.forEach((item, idx) => {
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.dataset.uid = item.uid;
      tile.setAttribute('role', 'listitem');

      const box = document.createElement('div');
      box.className = 'tile-box state-unexamined';

      const pBadge = document.createElement('span');
      pBadge.className = 'tile-p-badge';
      pBadge.textContent = 'P';
      pBadge.setAttribute('aria-hidden', 'true');

      const iconSpan = document.createElement('span');
      iconSpan.className = 'tile-icon';

      const valWrap = document.createElement('div');
      valWrap.className = 'tile-value-wrap';
      valWrap.innerHTML = `<span class="tile-value">${createValueHtml(item)}</span>`;

      box.append(pBadge, iconSpan, valWrap);
      tile.appendChild(box);
      els.tilesLayer.appendChild(tile);

      const slot = document.createElement('div');
      slot.className = 'index-slot';
      slot.dataset.slot = String(idx);

      const idxLabel = document.createElement('span');
      idxLabel.className = 'cell-index';
      idxLabel.textContent = String(idx);

      const tag = document.createElement('span');
      tag.className = 'slot-state-tag';

      slot.append(idxLabel, tag);
      els.indicesLayer.appendChild(slot);
    });
  }

  function renderStage(step) {
    ensureStageStructure(step);
    const n = step.items.length;
    if (n === 0) return;

    const { cellW, cellH, pitch, leftGutter, totalWidth } = getTrackMetrics(step.items);
    els.stageGrid.style.width = `${totalWidth}px`;
    els.tilesLayer.style.height = `${cellH + 14}px`;

    step.items.forEach((item, slotIdx) => {
      const tile = els.tilesLayer.querySelector(`.tile[data-uid="${item.uid}"]`);
      if (!tile) return;

      const meta = STATE_META[item.state];
      const box = tile.querySelector('.tile-box');
      const iconSpan = tile.querySelector('.tile-icon');

      tile.style.width = `${cellW}px`;
      tile.style.height = `${cellH}px`;
      tile.style.transform = `translate3d(${leftGutter + slotIdx * pitch}px, 0, 0)`;

      tile.classList.remove('swap-front', 'swap-back');
      if (step.phase === 'swap_ij' || step.phase === 'place_pivot') {
        if (item.state === 'swapping' || item.state === 'fixed') tile.classList.add('swap-front');
      }

      box.className = `tile-box state-${item.state}${item.isPivotCell ? ' is-pivot-cell' : ''}`;
      iconSpan.textContent = meta.icon;

      const tagText = item.isPivotCell && item.state === 'swapping' ? 'Pivot ↔' : meta.tag;
      tile.setAttribute('aria-label', `Chỉ số ${slotIdx}, giá trị ${item.label}, trạng thái ${tagText}`);

      const slot = els.indicesLayer.querySelector(`.index-slot[data-slot="${slotIdx}"]`);
      if (slot) {
        slot.style.left = `${leftGutter + slotIdx * pitch}px`;
        slot.style.width = `${cellW}px`;
        const tag = slot.querySelector('.slot-state-tag');
        tag.textContent = tagText;
      }
    });

    // Position 5 pointers with collision stacking
    const groups = new Map();

    function addPointer(key, el, bucketKey, x) {
      if (!groups.has(bucketKey)) groups.set(bucketKey, { x, items: [] });
      groups.get(bucketKey).items.push({ key, el });
    }

    const activeBounds = step.low !== null && step.high !== null && step.low <= step.high;
    if (activeBounds) {
      addPointer('low', els.ptrLow, `idx-${step.low}`, leftGutter + step.low * pitch + cellW / 2);
      addPointer('high', els.ptrHigh, `idx-${step.high}`, leftGutter + step.high * pitch + cellW / 2);
    } else {
      els.ptrLow.classList.add('hidden');
      els.ptrHigh.classList.add('hidden');
    }

    if (step.pivotPos !== null) {
      addPointer('pivot', els.ptrPivot, `idx-${step.pivotPos}`, leftGutter + step.pivotPos * pitch + cellW / 2);
    } else {
      els.ptrPivot.classList.add('hidden');
    }

    if (step.j !== null) {
      addPointer('j', els.ptrJ, `idx-${step.j}`, leftGutter + step.j * pitch + cellW / 2);
    } else {
      els.ptrJ.classList.add('hidden');
    }

    if (step.i !== null && step.low !== null) {
      const isEmptyRegion = step.i < step.low;
      els.ptrISub.hidden = !isEmptyRegion;
      els.ptrIPill.textContent = isEmptyRegion ? `i = ${step.i}` : 'i';
      if (step.i < 0) {
        addPointer('i', els.ptrI, 'left-gutter', leftGutter - 48);
      } else {
        addPointer('i', els.ptrI, `idx-${step.i}`, leftGutter + step.i * pitch + cellW / 2);
      }
    } else {
      els.ptrI.classList.add('hidden');
      els.ptrISub.hidden = true;
    }

    for (const group of groups.values()) {
      const count = group.items.length;
      group.items.forEach((p, idx) => {
        const slotFromBottom = count - 1 - idx;
        const yOffset = -slotFromBottom * 26;
        p.el.classList.remove('hidden');
        p.el.classList.toggle('hide-arrow', slotFromBottom > 0);
        p.el.style.transform = `translate3d(${group.x}px, ${yOffset}px, 0)`;
      });
    }

    // Active range bracket [low, high]
    if (activeBounds) {
      const bLeft = leftGutter + step.low * pitch;
      const bWidth = (step.high - step.low) * pitch + cellW;
      els.rangeBracket.classList.remove('hidden');
      els.rangeBracket.style.left = `${bLeft}px`;
      els.rangeBracket.style.width = `${bWidth}px`;
    } else {
      els.rangeBracket.classList.add('hidden');
    }

    // Regions strip
    if (step.regions) {
      els.regionsStrip.hidden = false;
      els.regionsNote.hidden = false;
      const { le, gt, unexamined, pivotIndex, pivotLabel } = step.regions;
      els.regLeInfo.textContent = le.count === 0 ? `[${le.start}, ${le.end}] · Rỗng` : `[${le.start}, ${le.end}] · ${le.count} phần tử`;
      els.regGtInfo.textContent = gt.count === 0 ? 'Rỗng (0 phần tử)' : `[${gt.start}, ${gt.end}] · ${gt.count} phần tử`;
      els.regUnInfo.textContent = unexamined.count === 0 ? 'Rỗng (0 phần tử)' : `[${unexamined.start}, ${unexamined.end}] · ${unexamined.count} phần tử`;
      els.regPvInfo.textContent = `arr[${pivotIndex}] = ${pivotLabel}`;
    } else {
      els.regionsStrip.hidden = true;
      els.regionsNote.hidden = true;
    }

    if (els.arrayScroll.scrollWidth > els.arrayScroll.clientWidth + 2) {
      const focusIdx = step.j !== null ? step.j : step.pivotPos !== null ? step.pivotPos : step.low;
      if (focusIdx !== null && focusIdx >= 0) {
        const focusX = leftGutter + focusIdx * pitch + cellW / 2;
        els.arrayScroll.scrollTo({
          left: Math.max(0, focusX - els.arrayScroll.clientWidth / 2),
          behavior: 'smooth'
        });
      }
    }
  }

  function computeTreeLayout(rootId, nodes) {
    let maxLabelLen = 1;
    for (const node of nodes.values()) {
      for (const item of node.initialItems) {
        if (item.label.length > maxLabelLen) maxLabelLen = item.label.length;
      }
    }

    const chipW = Math.max(24, maxLabelLen * 8 + 12);
    const chipGap = 3;
    const siblingGap = 16;
    const levelGap = 86;
    const boxH = 52;
    const padX = 16;
    const padY = 14;

    const widths = new Map();
    const boxWidths = new Map();

    function measure(id) {
      const node = nodes.get(id);
      const count = node.initialItems.length;
      const boxW =
        count === 0 ? 78 : Math.max(66, count * chipW + (count - 1) * chipGap + 16);
      boxWidths.set(id, boxW);
      if (!node.leftId && !node.rightId) {
        const subW = Math.max(boxW, 74);
        widths.set(id, subW);
        return subW;
      }
      const lw = measure(node.leftId);
      const rw = measure(node.rightId);
      const subW = Math.max(boxW, lw + siblingGap + rw);
      widths.set(id, subW);
      return subW;
    }

    const totalContentW = measure(rootId);
    const positions = new Map();
    let maxDepth = 0;

    function place(id, leftX) {
      const node = nodes.get(id);
      if (node.depth > maxDepth) maxDepth = node.depth;
      const boxW = boxWidths.get(id);
      const subW = widths.get(id);
      const y = padY + node.depth * levelGap;

      if (!node.leftId && !node.rightId) {
        const cx = leftX + subW / 2;
        positions.set(id, { cx, x: cx - boxW / 2, y, w: boxW, h: boxH });
        return;
      }

      const lw = widths.get(node.leftId);
      const rw = widths.get(node.rightId);
      const childrenLeft = leftX + (subW - (lw + siblingGap + rw)) / 2;
      place(node.leftId, childrenLeft);
      place(node.rightId, childrenLeft + lw + siblingGap);

      const cx = (positions.get(node.leftId).cx + positions.get(node.rightId).cx) / 2;
      positions.set(id, { cx, x: cx - boxW / 2, y, w: boxW, h: boxH });
    }

    place(rootId, padX);

    return {
      width: Math.max(260, totalContentW + padX * 2),
      height: padY * 2 + maxDepth * levelGap + boxH + 6,
      positions,
      chipW
    };
  }

  function applyTreeZoom() {
    if (!state.treeLayout) return;
    const { width, height } = state.treeLayout;
    els.treeZoomWrapper.style.width = `${Math.round(width * state.zoom)}px`;
    els.treeZoomWrapper.style.height = `${Math.round(height * state.zoom)}px`;
    els.treeStage.style.width = `${width}px`;
    els.treeStage.style.height = `${height}px`;
    els.treeStage.style.transform = `scale(${state.zoom})`;
    els.zoomReadout.textContent = `${Math.round(state.zoom * 100)}%`;
  }

  function renderTree(step) {
    if (!state.treeLayout) {
      state.treeLayout = computeTreeLayout(state.rootId, state.nodes);
    }
    const { width, height, positions, chipW } = state.treeLayout;
    applyTreeZoom();

    els.treeEdges.setAttribute('viewBox', `0 0 ${width} ${height}`);
    els.treeEdges.setAttribute('width', String(width));
    els.treeEdges.setAttribute('height', String(height));

    const edgePaths = [];
    for (const node of state.nodes.values()) {
      const pSnap = step.treeSnapshot[node.id];
      if (!pSnap || !pSnap.visible) continue;
      const pPos = positions.get(node.id);
      for (const childId of [node.leftId, node.rightId]) {
        if (!childId) continue;
        const cSnap = step.treeSnapshot[childId];
        if (!cSnap || !cSnap.visible) continue;
        const cPos = positions.get(childId);

        let stroke = '#cbd5e1';
        let strokeW = '2';
        let dash = '';
        if (cSnap.state === 'done') {
          stroke = '#22c55e';
          strokeW = '2.5';
        } else if (cSnap.state === 'active' || cSnap.state === 'waiting') {
          stroke = '#3b82f6';
          strokeW = '2.5';
        } else {
          dash = 'stroke-dasharray="4 3"';
        }

        const x1 = pPos.cx;
        const y1 = pPos.y + pPos.h;
        const x2 = cPos.cx;
        const y2 = cPos.y;
        const midY = (y1 + y2) / 2;
        edgePaths.push(
          `<path d="M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}" fill="none" stroke="${stroke}" stroke-width="${strokeW}" ${dash} />`
        );
      }
    }
    els.treeEdges.innerHTML = edgePaths.join('');

    els.treeNodes.innerHTML = '';
    for (const node of state.nodes.values()) {
      const snap = step.treeSnapshot[node.id];
      if (!snap || !snap.visible) continue;
      const pos = positions.get(node.id);
      const displayItems = snap.items;

      const el = document.createElement('div');
      el.className = `tree-node state-${snap.state}`;
      el.style.left = `${pos.x}px`;
      el.style.top = `${pos.y}px`;
      el.style.width = `${pos.w}px`;
      el.style.minHeight = `${pos.h}px`;

      const meta = document.createElement('div');
      meta.className = 'node-meta';
      const rangeStr = node.low <= node.high ? `[${node.low}, ${node.high}]` : `[${node.low}, ${node.high}] rỗng`;
      if (snap.pivotIndex !== null) {
        meta.textContent = `${rangeStr} · p=${snap.pivotIndex}`;
      } else {
        meta.textContent = `${rangeStr}`;
      }

      const chips = document.createElement('div');
      chips.className = 'node-chips';
      if (displayItems.length === 0) {
        const chip = document.createElement('span');
        chip.className = 'node-chip';
        chip.textContent = '[]';
        chips.appendChild(chip);
      } else {
        for (const item of displayItems) {
          const chip = document.createElement('span');
          chip.className = 'node-chip';
          chip.style.minWidth = `${chipW}px`;
          chip.innerHTML = createValueHtml(item);
          chips.appendChild(chip);
        }
      }

      el.append(meta, chips);
      els.treeNodes.appendChild(el);
    }
  }

  function renderCallStack(step) {
    if (step.callStack.length === 0) {
      els.callStackList.innerHTML =
        '<div class="stack-empty">Ngăn xếp lời gọi đang trống.</div>';
      return;
    }

    els.callStackList.innerHTML = '';
    for (let idx = step.callStack.length - 1; idx >= 0; idx -= 1) {
      const frame = step.callStack[idx];
      const isTop = idx === step.callStack.length - 1;
      const card = document.createElement('div');
      card.className = `stack-frame ${isTop ? 'is-active' : 'is-waiting'}`;

      const top = document.createElement('div');
      top.className = 'stack-frame-top';

      const depthTag = document.createElement('span');
      depthTag.className = 'stack-depth-tag';
      depthTag.textContent = `Độ sâu ${frame.depth} · [${frame.low}, ${frame.high}]`;

      const statusBadge = document.createElement('span');
      statusBadge.className = 'stack-status-badge';
      statusBadge.textContent = frame.statusLabel;

      top.append(depthTag, statusBadge);

      const code = document.createElement('div');
      code.className = 'stack-code';
      code.textContent = frame.label;

      card.append(top, code);
      els.callStackList.appendChild(card);
    }
  }

  function render() {
    const step = state.steps[state.currentStep];
    const isFinished = state.currentStep >= state.steps.length - 1;

    els.statusBadge.textContent = step.statusLabel;
    els.statusBadge.className = 'status-pill';
    if (step.phase === 'done' || step.phase === 'place_pivot' || step.phase === 'base_case') {
      els.statusBadge.classList.add('status-done');
    } else if (step.phase === 'swap_ij' || step.phase === 'prepare_pivot_swap') {
      els.statusBadge.classList.add('status-swapping');
    } else if (step.phase === 'choose_pivot' || step.phase === 'inc_i') {
      els.statusBadge.classList.add('status-pivot');
    } else if (step.phase === 'compare') {
      els.statusBadge.classList.add('status-comparing');
    } else {
      els.statusBadge.classList.add('status-idle');
    }

    els.metricLow.textContent = step.low === null ? '—' : String(step.low);
    els.metricHigh.textContent = step.high === null ? '—' : String(step.high);
    if (step.i === null) {
      els.metricI.textContent = '—';
    } else {
      els.metricI.textContent = step.low !== null && step.i < step.low ? `${step.i} (rỗng)` : String(step.i);
    }
    els.metricJ.textContent = step.j === null ? '—' : String(step.j);
    els.metricPivot.textContent = step.pivotItem ? step.pivotItem.label : '—';
    els.metricP.textContent = step.p === null ? '—' : String(step.p);
    els.metricDepth.textContent = step.depth === null ? '—' : String(step.depth);
    els.metricPartitions.textContent = String(step.partitions);
    els.metricComparisons.textContent = String(step.comparisons);
    els.metricSwaps.textContent = String(step.swaps);

    if (step.pivotItem) {
      els.pivotHolderBox.classList.remove('is-empty');
      els.pivotHolderValue.innerHTML = createValueHtml(step.pivotItem);
    } else {
      els.pivotHolderBox.classList.add('is-empty');
      els.pivotHolderValue.textContent = '—';
    }

    renderStage(step);
    renderTree(step);
    renderCallStack(step);

    els.btnRun.disabled = !state.isValidInput || state.isPlaying || isFinished;
    els.btnPause.disabled = !state.isValidInput || !state.isPlaying;
    els.btnStep.disabled = !state.isValidInput || state.isPlaying || isFinished;
    els.btnReset.disabled = !state.isValidInput;

    els.stepCounter.textContent = `Bước ${state.currentStep} / ${state.steps.length - 1}`;

    if (step.comparisonText) {
      els.comparisonBox.hidden = false;
      els.comparisonBox.className = 'comparison-box';
      els.comparisonBox.classList.add(`is-${step.comparisonOutcome}`);
      els.comparisonText.textContent = step.comparisonText;
    } else {
      els.comparisonBox.hidden = true;
      els.comparisonText.textContent = '';
    }

    els.stepExplanation.textContent = step.explanation;

    if (step.resultSummary) {
      els.resultBanner.hidden = false;
      els.resultHeadline.textContent = step.resultSummary.headline;
      els.resultDetail.textContent = step.resultSummary.detail;
    } else {
      els.resultBanner.hidden = true;
    }

    const activeSet = new Set(step.activeLines);
    const lines = els.pythonCodeList.querySelectorAll('.code-line');
    let firstActiveEl = null;
    lines.forEach((li) => {
      const lineNum = Number(li.dataset.line);
      const isActive = activeSet.has(lineNum);
      if (isActive && !firstActiveEl) firstActiveEl = li;
      li.classList.toggle('is-active', isActive);
      li.classList.toggle('is-pivot-line', isActive && (step.phase === 'choose_pivot' || step.phase === 'inc_i'));
      li.classList.toggle('is-compare-line', isActive && step.phase === 'compare');
      li.classList.toggle('is-swap-line', isActive && (step.phase === 'swap_ij' || step.phase === 'prepare_pivot_swap'));
      li.classList.toggle('is-fixed-line', isActive && (step.phase === 'place_pivot' || step.phase === 'done'));
    });

    if (firstActiveEl && els.pythonCodeList.scrollHeight > els.pythonCodeList.clientHeight) {
      const top = firstActiveEl.offsetTop - els.pythonCodeList.clientHeight / 2 + 14;
      els.pythonCodeList.scrollTop = Math.max(0, top);
    }

    syncQuickExampleHighlight();
  }

  function scheduleNextStep(token) {
    if (!state.isPlaying || token !== state.runToken) return;
    if (state.currentStep >= state.steps.length - 1) {
      state.isPlaying = false;
      state.timerId = null;
      render();
      return;
    }
    state.timerId = window.setTimeout(() => {
      if (!state.isPlaying || token !== state.runToken) return;
      if (state.currentStep < state.steps.length - 1) {
        state.currentStep += 1;
      }
      if (state.currentStep >= state.steps.length - 1) {
        state.isPlaying = false;
        state.timerId = null;
      }
      render();
      if (state.isPlaying && token === state.runToken) {
        scheduleNextStep(token);
      }
    }, getDelayMs());
  }

  function startRun() {
    if (!state.isValidInput || state.isPlaying || state.currentStep >= state.steps.length - 1) return;
    state.isPlaying = true;
    const token = state.runToken;
    render();
    scheduleNextStep(token);
  }

  function pauseRun() {
    cancelActiveRun();
    render();
  }

  function stepOnce() {
    if (!state.isValidInput || state.isPlaying) return;
    if (state.currentStep < state.steps.length - 1) {
      state.currentStep += 1;
      render();
    }
  }

  function resetSimulation() {
    cancelActiveRun();
    if (state.isValidInput) {
      const tl = engine.buildQuickSortTimeline(state.arr);
      state.rootId = tl.rootId;
      state.nodes = tl.nodes;
      state.steps = tl.steps;
      state.treeLayout = null;
    }
    state.currentStep = 0;
    state.builtSignature = '';
    render();
  }

  function applyInputsAndReset(opts = {}) {
    cancelActiveRun();
    if (!opts.keepExampleId) {
      state.activeExampleId = null;
    }

    const listResult = engine.parseIntegerList(els.arrayInput.value);
    els.arrayInput.classList.toggle('is-invalid', !listResult.ok);

    if (!listResult.ok) {
      state.isValidInput = false;
      els.inputError.textContent = listResult.error;
      els.inputError.hidden = false;
      state.currentStep = 0;
      render();
      return;
    }

    els.inputError.hidden = true;
    els.inputError.textContent = '';
    state.isValidInput = true;
    state.arr = listResult.value;

    const tl = engine.buildQuickSortTimeline(state.arr);
    state.rootId = tl.rootId;
    state.nodes = tl.nodes;
    state.steps = tl.steps;
    state.treeLayout = null;
    state.currentStep = 0;
    state.builtSignature = '';
    render();
  }

  function init() {
    renderCodeListSkeleton();
    renderQuickExamples();
    updateSpeedReadout();

    els.arrayInput.addEventListener('input', () => applyInputsAndReset());
    els.btnRun.addEventListener('click', startRun);
    els.btnPause.addEventListener('click', pauseRun);
    els.btnStep.addEventListener('click', stepOnce);
    els.btnReset.addEventListener('click', resetSimulation);

    els.speedSlider.addEventListener('input', () => {
      state.speed = Number(els.speedSlider.value);
      updateSpeedReadout();
    });

    els.btnZoomOut.addEventListener('click', () => {
      state.zoom = Math.max(0.6, Number((state.zoom - 0.1).toFixed(2)));
      applyTreeZoom();
    });
    els.btnZoomIn.addEventListener('click', () => {
      state.zoom = Math.min(1.4, Number((state.zoom + 0.1).toFixed(2)));
      applyTreeZoom();
    });
    els.btnZoomReset.addEventListener('click', () => {
      state.zoom = 1;
      applyTreeZoom();
    });

    window.addEventListener('resize', () => {
      renderStage(state.steps[state.currentStep]);
    });

    render();
  }

  init();
})();

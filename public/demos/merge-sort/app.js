(function () {
  'use strict';

  const engine = window.MergeSortEngine;
  if (!engine) {
    throw new Error('MergeSortEngine chưa được nạp.');
  }

  const els = {
    quickExamples: document.getElementById('quick-examples'),
    arrayInput: document.getElementById('array-input'),
    inputError: document.getElementById('input-error'),
    statusBadge: document.getElementById('status-badge'),
    finalSortedChip: document.getElementById('final-sorted-chip'),
    initialArrayRow: document.getElementById('initial-array-row'),
    metricStage: document.getElementById('metric-stage'),
    metricSublist: document.getElementById('metric-sublist'),
    metricDepth: document.getElementById('metric-depth'),
    metricIJ: document.getElementById('metric-ij'),
    metricComparisons: document.getElementById('metric-comparisons'),
    metricAppends: document.getElementById('metric-appends'),
    btnZoomOut: document.getElementById('btn-zoom-out'),
    btnZoomIn: document.getElementById('btn-zoom-in'),
    btnZoomReset: document.getElementById('btn-zoom-reset'),
    zoomReadout: document.getElementById('zoom-readout'),
    treeScroll: document.getElementById('tree-scroll'),
    treeZoomWrapper: document.getElementById('tree-zoom-wrapper'),
    treeStage: document.getElementById('tree-stage'),
    treeEdges: document.getElementById('tree-edges'),
    treeNodes: document.getElementById('tree-nodes'),
    callStackList: document.getElementById('call-stack-list'),
    mergePlaceholder: document.getElementById('merge-placeholder'),
    mergeWorkspace: document.getElementById('merge-workspace'),
    leftExhaustedBadge: document.getElementById('left-exhausted-badge'),
    rightExhaustedBadge: document.getElementById('right-exhausted-badge'),
    leftTrack: document.getElementById('left-track'),
    rightTrack: document.getElementById('right-track'),
    ptrI: document.getElementById('ptr-i'),
    ptrILabel: document.getElementById('ptr-i-label'),
    ptrJ: document.getElementById('ptr-j'),
    ptrJLabel: document.getElementById('ptr-j-label'),
    leftRow: document.getElementById('left-row'),
    rightRow: document.getElementById('right-row'),
    resultRow: document.getElementById('result-row'),
    resultLenBadge: document.getElementById('result-len-badge'),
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

  const timeline0 = engine.buildMergeSortTimeline(engine.DEFAULT_DATA.arr);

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
    zoom: 1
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
        const arrToUse = example.isRandom ? engine.generateRandomArray(7) : example.arr;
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
        if (ex.isRandom) {
          isMatch = state.activeExampleId === 'random';
        } else {
          isMatch =
            ex.arr.length === state.arr.length &&
            ex.arr.every((v, idx) => v === state.arr[idx]);
        }
      }
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    }
  }

  function createValueHtml(item) {
    return item.suffix ? `${item.value}<sub class="dup-sub">${item.suffix}</sub>` : String(item.value);
  }

  function renderInitialArray(step) {
    const rootNode = state.nodes.get(state.rootId);
    const items = rootNode.initialItems;
    const isFinal = step.phase === 'done';

    if (items.length === 0) {
      els.initialArrayRow.innerHTML = '<div class="empty-inline">[ ] — Danh sách rỗng (0 phần tử)</div>';
      els.finalSortedChip.hidden = true;
      return;
    }

    els.initialArrayRow.innerHTML = '';
    items.forEach((item, idx) => {
      const cell = document.createElement('div');
      cell.className = 'init-cell';
      cell.setAttribute('role', 'listitem');

      const box = document.createElement('div');
      box.className = 'init-box';
      box.innerHTML = createValueHtml(item);

      const idxLabel = document.createElement('span');
      idxLabel.className = 'init-idx';
      idxLabel.textContent = String(idx);

      cell.append(box, idxLabel);
      els.initialArrayRow.appendChild(cell);
    });

    if (isFinal) {
      const finalItems = step.treeSnapshot[state.rootId].sortedItems || [];
      els.finalSortedChip.textContent = `Kết quả: [${finalItems.map((x) => x.label).join(', ')}]`;
      els.finalSortedChip.hidden = false;
    } else {
      els.finalSortedChip.hidden = true;
    }
  }

  function computeTreeLayout(rootId, nodes) {
    let maxLabelLen = 1;
    for (const node of nodes.values()) {
      for (const item of node.initialItems) {
        if (item.label.length > maxLabelLen) maxLabelLen = item.label.length;
      }
    }

    const chipW = Math.max(28, maxLabelLen * 8 + 14);
    const chipGap = 4;
    const siblingGap = 18;
    const levelGap = 88;
    const boxH = 52;
    const padX = 16;
    const padY = 14;

    const widths = new Map();
    const boxWidths = new Map();

    function measure(id) {
      const node = nodes.get(id);
      const count = node.initialItems.length;
      const boxW =
        count === 0 ? 78 : Math.max(58, count * chipW + (count - 1) * chipGap + 16);
      boxWidths.set(id, boxW);
      if (!node.leftId && !node.rightId) {
        const subW = Math.max(boxW, 64);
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
      const childrenTotal = lw + siblingGap + rw;
      const childrenLeft = leftX + (subW - childrenTotal) / 2;
      place(node.leftId, childrenLeft);
      place(node.rightId, childrenLeft + lw + siblingGap);

      const lPos = positions.get(node.leftId);
      const rPos = positions.get(node.rightId);
      const cx = (lPos.cx + rPos.cx) / 2;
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

    // Edges
    els.treeEdges.setAttribute('viewBox', `0 0 ${width} ${height}`);
    els.treeEdges.setAttribute('width', String(width));
    els.treeEdges.setAttribute('height', String(height));

    const edgePaths = [];
    for (const node of state.nodes.values()) {
      const pPos = positions.get(node.id);
      for (const childId of [node.leftId, node.rightId]) {
        if (!childId) continue;
        const cPos = positions.get(childId);
        const childSnap = step.treeSnapshot[childId];
        let stroke = '#cbd5e1';
        let strokeW = '2';
        let dash = '';
        if (childSnap.state === 'sorted' || childSnap.state === 'final') {
          stroke = '#22c55e';
          strokeW = '2.5';
        } else if (childSnap.state === 'active' || childSnap.state === 'waiting') {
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

    // Nodes
    els.treeNodes.innerHTML = '';
    for (const node of state.nodes.values()) {
      const pos = positions.get(node.id);
      const snap = step.treeSnapshot[node.id];
      const displayItems = snap.sortedItems || node.initialItems;

      const el = document.createElement('div');
      el.className = `tree-node state-${snap.state}`;
      el.style.left = `${pos.x}px`;
      el.style.top = `${pos.y}px`;
      el.style.width = `${pos.w}px`;
      el.style.minHeight = `${pos.h}px`;

      const meta = document.createElement('div');
      meta.className = 'node-meta';
      if (snap.state === 'final') {
        meta.textContent = `Độ sâu ${node.depth} · Kết quả cuối`;
      } else if (snap.state === 'sorted') {
        meta.textContent = `Độ sâu ${node.depth} · ✓ Đã sắp xếp`;
      } else if (node.mid !== null && (snap.state === 'active' || snap.state === 'waiting')) {
        meta.textContent = `Độ sâu ${node.depth} · mid=${node.mid}`;
      } else {
        meta.textContent = `Độ sâu ${node.depth}`;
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
    // Render top of stack first
    for (let idx = step.callStack.length - 1; idx >= 0; idx -= 1) {
      const frame = step.callStack[idx];
      const isTop = idx === step.callStack.length - 1;
      const card = document.createElement('div');
      card.className = `stack-frame ${isTop ? 'is-active' : 'is-waiting'}`;

      const top = document.createElement('div');
      top.className = 'stack-frame-top';

      const depthTag = document.createElement('span');
      depthTag.className = 'stack-depth-tag';
      depthTag.textContent = `Độ sâu ${frame.depth}`;

      const statusBadge = document.createElement('span');
      statusBadge.className = 'stack-status-badge';
      statusBadge.textContent = isTop ? frame.waitingFor || 'Đang thực thi' : `Chờ (${frame.waitingFor})`;

      top.append(depthTag, statusBadge);

      const code = document.createElement('div');
      code.className = 'stack-code';
      code.textContent = frame.label;

      card.append(top, code);
      els.callStackList.appendChild(card);
    }
  }

  function renderMergeSourceRow(rowEl, items, pointerIdx, exhaustedBadge, ptrEl, ptrLabelEl, ptrName, ws, side) {
    const isExhausted = pointerIdx >= items.length;
    exhaustedBadge.hidden = !isExhausted;

    rowEl.innerHTML = '';
    items.forEach((item, idx) => {
      const cell = document.createElement('div');
      cell.className = 'm-cell';
      cell.setAttribute('role', 'listitem');
      cell.dataset.idx = String(idx);

      const box = document.createElement('div');
      box.className = 'm-box';

      const isSelected = ws.selectedSide === side && ws.selectedIdx === idx;
      const isComparing =
        ws.comparePair &&
        ((side === 'left' && ws.comparePair.leftIdx === idx) ||
          (side === 'right' && ws.comparePair.rightIdx === idx));

      if (isSelected) {
        box.classList.add('is-selected');
      } else if (isComparing) {
        box.classList.add('is-comparing');
      } else if (idx < pointerIdx) {
        box.classList.add('is-taken');
      }

      box.innerHTML = createValueHtml(item);

      const idxLabel = document.createElement('span');
      idxLabel.className = 'm-idx';
      idxLabel.textContent = String(idx);

      cell.append(box, idxLabel);
      rowEl.appendChild(cell);
    });

    // Position pointer cleanly using fixed pitch (46px min + 8px gap = ~54px, or actual cell rect)
    const cells = rowEl.querySelectorAll('.m-cell');
    let leftX = 31;
    if (isExhausted) {
      if (cells.length > 0) {
        const lastCell = cells[cells.length - 1];
        const trackRect = rowEl.parentElement.getBoundingClientRect();
        const lastRect = lastCell.getBoundingClientRect();
        if (lastRect.width > 0 && trackRect.width > 0) {
          leftX = lastRect.right - trackRect.left + 26;
        } else {
          leftX = cells.length * 54 + 24;
        }
      }
      ptrEl.classList.add('is-exhausted');
      ptrLabelEl.textContent = `${ptrName} = ${pointerIdx} (Hết)`;
    } else {
      const targetCell = cells[pointerIdx];
      if (targetCell) {
        const trackRect = rowEl.parentElement.getBoundingClientRect();
        const cellRect = targetCell.getBoundingClientRect();
        if (cellRect.width > 0 && trackRect.width > 0) {
          leftX = cellRect.left - trackRect.left + cellRect.width / 2;
        } else {
          leftX = 8 + pointerIdx * 54 + 23;
        }
      }
      ptrEl.classList.remove('is-exhausted');
      ptrLabelEl.textContent = `${ptrName} = ${pointerIdx}`;
    }
    ptrEl.style.left = `${leftX}px`;
  }

  function renderMergeWorkspace(step) {
    const ws = step.mergeWorkspace;
    if (!ws) {
      els.mergePlaceholder.hidden = false;
      els.mergeWorkspace.hidden = true;
      return;
    }

    els.mergePlaceholder.hidden = true;
    els.mergeWorkspace.hidden = false;

    renderMergeSourceRow(
      els.leftRow,
      ws.left,
      ws.i,
      els.leftExhaustedBadge,
      els.ptrI,
      els.ptrILabel,
      'i',
      ws,
      'left'
    );
    renderMergeSourceRow(
      els.rightRow,
      ws.right,
      ws.j,
      els.rightExhaustedBadge,
      els.ptrJ,
      els.ptrJLabel,
      'j',
      ws,
      'right'
    );

    els.resultLenBadge.textContent = `${ws.result.length} phần tử`;
    els.resultRow.innerHTML = '';
    if (ws.result.length === 0) {
      els.resultRow.innerHTML = '<div class="result-empty">result = [] (chưa có phần tử nào)</div>';
    } else {
      ws.result.forEach((item, idx) => {
        const cell = document.createElement('div');
        cell.className = 'm-cell';
        cell.setAttribute('role', 'listitem');

        const box = document.createElement('div');
        box.className = 'm-box';
        if (ws.finished) {
          box.classList.add('is-result-final');
        } else if (ws.justAppended && idx === ws.result.length - 1) {
          box.classList.add('is-selected');
        }
        box.innerHTML = createValueHtml(item);

        const idxLabel = document.createElement('span');
        idxLabel.className = 'm-idx';
        idxLabel.textContent = String(idx);

        cell.append(box, idxLabel);
        els.resultRow.appendChild(cell);
      });
    }
  }

  function render() {
    const step = state.steps[state.currentStep];
    const isFinished = state.currentStep >= state.steps.length - 1;

    els.statusBadge.textContent = step.statusLabel;
    els.statusBadge.className = 'status-pill';
    if (step.phase === 'done' || step.phase === 'merge_return' || step.phase === 'base_case') {
      els.statusBadge.classList.add('status-return');
    } else if (step.phase === 'merge_append' || step.phase === 'merge_append_rest') {
      els.statusBadge.classList.add('status-append');
    } else if (step.phase === 'merge_compare' || step.phase === 'merge_init') {
      els.statusBadge.classList.add('status-merge');
    } else if (step.phase === 'split' || step.phase === 'enter_right') {
      els.statusBadge.classList.add('status-split');
    } else {
      els.statusBadge.classList.add('status-idle');
    }

    renderInitialArray(step);

    // 6 Metrics
    els.metricStage.textContent = step.stageLabel;
    els.metricSublist.textContent = step.sublistLabel || '—';
    els.metricDepth.textContent = step.phase === 'idle' ? '0' : String(step.depth);

    if (step.mergeWorkspace) {
      const ws = step.mergeWorkspace;
      const iLabel = ws.i >= ws.left.length ? 'Hết' : String(ws.i);
      const jLabel = ws.j >= ws.right.length ? 'Hết' : String(ws.j);
      els.metricIJ.textContent = `${iLabel} / ${jLabel}`;
    } else {
      els.metricIJ.textContent = '—';
    }

    els.metricComparisons.textContent = String(step.comparisons);
    els.metricAppends.textContent = String(step.appends);

    renderTree(step);
    renderCallStack(step);
    renderMergeWorkspace(step);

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

    // Highlight active Python lines & keep first active line visible inside code container
    const activeSet = new Set(step.activeLines);
    const lines = els.pythonCodeList.querySelectorAll('.code-line');
    let firstActiveEl = null;
    lines.forEach((li) => {
      const lineNum = Number(li.dataset.line);
      const isActive = activeSet.has(lineNum);
      if (isActive && !firstActiveEl) firstActiveEl = li;
      li.classList.toggle('is-active', isActive);
      li.classList.toggle('is-compare-line', isActive && step.phase === 'merge_compare');
      li.classList.toggle(
        'is-append-line',
        isActive && (step.phase === 'merge_append' || step.phase === 'merge_append_rest')
      );
      li.classList.toggle(
        'is-return-line',
        isActive && (step.phase === 'base_case' || step.phase === 'merge_return' || step.phase === 'done')
      );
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
      const tl = engine.buildMergeSortTimeline(state.arr);
      state.rootId = tl.rootId;
      state.nodes = tl.nodes;
      state.steps = tl.steps;
      state.treeLayout = null;
    }
    state.currentStep = 0;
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

    const tl = engine.buildMergeSortTimeline(state.arr);
    state.rootId = tl.rootId;
    state.nodes = tl.nodes;
    state.steps = tl.steps;
    state.treeLayout = null;
    state.currentStep = 0;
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
      const step = state.steps[state.currentStep];
      if (step.mergeWorkspace) renderMergeWorkspace(step);
    });

    render();
  }

  init();
})();

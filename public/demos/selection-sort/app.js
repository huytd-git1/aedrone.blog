(function () {
  'use strict';

  const engine = window.SelectionSortEngine;
  if (!engine) {
    throw new Error('SelectionSortEngine chưa được nạp.');
  }

  const STATE_META = {
    unsorted: {
      tag: 'Chưa xếp',
      icon: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><circle cx="8" cy="8" r="3.5" fill="currentColor"/></svg>'
    },
    comparing: {
      tag: 'Kiểm tra',
      icon: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><circle cx="7" cy="7" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 10l3.5 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
    },
    min: {
      tag: 'min_idx',
      icon: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><path d="M8 2.5l1.6 3.3 3.7.5-2.7 2.6.6 3.7L8 10.8l-3.2 1.8.6-3.7L2.7 6.3l3.7-.5L8 2.5z" fill="currentColor"/></svg>'
    },
    swapping: {
      tag: 'Hoán đổi',
      icon: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><path d="M3 5.5h10M10.5 3L13 5.5 10.5 8M13 10.5H3M5.5 8L3 10.5 5.5 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    },
    sorted: {
      tag: 'Hoàn tất',
      icon: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><path d="M3.5 8.5l3 3 6-6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    }
  };

  const els = {
    quickExamples: document.getElementById('quick-examples'),
    arrayInput: document.getElementById('array-input'),
    inputError: document.getElementById('input-error'),
    statusBadge: document.getElementById('status-badge'),
    metricPass: document.getElementById('metric-pass'),
    metricI: document.getElementById('metric-i'),
    metricJ: document.getElementById('metric-j'),
    metricMinIdx: document.getElementById('metric-minidx'),
    metricArrJ: document.getElementById('metric-arrj'),
    metricArrMin: document.getElementById('metric-arrmin'),
    metricComparisons: document.getElementById('metric-comparisons'),
    metricSwaps: document.getElementById('metric-swaps'),
    arrayScroll: document.getElementById('array-scroll'),
    stageGrid: document.getElementById('stage-grid'),
    ptrI: document.getElementById('ptr-i'),
    ptrMin: document.getElementById('ptr-min'),
    ptrJ: document.getElementById('ptr-j'),
    tilesLayer: document.getElementById('tiles-layer'),
    indicesLayer: document.getElementById('indices-layer'),
    regionSorted: document.getElementById('region-sorted'),
    regionUnsorted: document.getElementById('region-unsorted'),
    emptyArrayBox: document.getElementById('empty-array-box'),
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
    pythonCodeList: document.getElementById('python-code-list'),
    formulaComparisonsDetail: document.getElementById('formula-comparisons-detail'),
    formulaSwapsDetail: document.getElementById('formula-swaps-detail')
  };

  const state = {
    arr: engine.DEFAULT_DATA.arr.slice(),
    steps: engine.buildSelectionSortTimeline(engine.DEFAULT_DATA.arr),
    currentStep: 0,
    isPlaying: false,
    isValidInput: true,
    activeExampleId: null,
    timerId: null,
    runToken: 0,
    speed: 1,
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
    const baseW = isNarrow ? 54 : 68;
    const cellW = Math.max(baseW, maxLen * (isNarrow ? 10 : 12) + 26);
    const cellH = isNarrow ? 54 : 66;
    const gapW = isNarrow ? 8 : 12;
    const pitch = cellW + gapW;
    const n = items.length;
    const trackWidth = n > 0 ? n * cellW + (n - 1) * gapW : 0;
    return { cellW, cellH, gapW, pitch, trackWidth };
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
      box.className = 'tile-box state-unsorted';

      const iBadge = document.createElement('span');
      iBadge.className = 'tile-i-badge';
      iBadge.textContent = 'i';
      iBadge.setAttribute('aria-hidden', 'true');

      const iconSpan = document.createElement('span');
      iconSpan.className = 'tile-icon';

      const valWrap = document.createElement('div');
      valWrap.className = 'tile-value-wrap';

      const valSpan = document.createElement('span');
      valSpan.className = 'tile-value';
      valSpan.textContent = String(item.value);
      valWrap.appendChild(valSpan);

      if (item.suffix) {
        const sub = document.createElement('sub');
        sub.className = 'tile-dup-sub';
        sub.textContent = item.suffix;
        valWrap.appendChild(sub);
      }

      box.append(iBadge, iconSpan, valWrap);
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

    const { cellW, cellH, gapW, pitch, trackWidth } = getTrackMetrics(step.items);
    els.stageGrid.style.width = `${trackWidth}px`;
    els.tilesLayer.style.height = `${cellH + 14}px`;

    // Position persistent tiles by current slot index
    step.items.forEach((item, slotIdx) => {
      const tile = els.tilesLayer.querySelector(`.tile[data-uid="${item.uid}"]`);
      if (!tile) return;

      const meta = STATE_META[item.state];
      const box = tile.querySelector('.tile-box');
      const iconSpan = tile.querySelector('.tile-icon');

      tile.style.width = `${cellW}px`;
      tile.style.height = `${cellH}px`;
      tile.style.transform = `translate3d(${slotIdx * pitch}px, 0, 0)`;

      tile.classList.remove('swap-front', 'swap-back');
      if (step.phase === 'swap') {
        if (slotIdx === step.minIdx) tile.classList.add('swap-front');
        else if (slotIdx === step.i) tile.classList.add('swap-back');
      }

      box.className = `tile-box state-${item.state}${item.isTargetI ? ' is-target-i' : ''}`;
      iconSpan.innerHTML = meta.icon;

      const labelTag = item.isTargetI && item.state === 'min'
        ? 'Vị trí i · min'
        : item.isTargetI && item.state === 'unsorted'
          ? 'Vị trí i'
          : meta.tag;

      tile.setAttribute('aria-label', `Chỉ số ${slotIdx}, giá trị ${item.label}, trạng thái ${labelTag}`);

      const slot = els.indicesLayer.querySelector(`.index-slot[data-slot="${slotIdx}"]`);
      if (slot) {
        slot.style.left = `${slotIdx * pitch}px`;
        slot.style.width = `${cellW}px`;
        const tag = slot.querySelector('.slot-state-tag');
        tag.textContent = labelTag;
      }
    });

    // Position 3 pointers (i, min_idx, j) with vertical stacking on collisions
    const pointerList = [
      { key: 'i', el: els.ptrI, pos: step.i },
      { key: 'min', el: els.ptrMin, pos: step.minIdx },
      { key: 'j', el: els.ptrJ, pos: step.j }
    ];

    const groups = new Map();
    for (const p of pointerList) {
      if (p.pos === null) {
        p.el.classList.add('hidden');
        continue;
      }
      if (!groups.has(p.pos)) groups.set(p.pos, []);
      groups.get(p.pos).push(p);
    }

    for (const [pos, group] of groups.entries()) {
      const centerX = pos * pitch + cellW / 2;
      const count = group.length;
      group.forEach((p, idx) => {
        const slotFromBottom = count - 1 - idx;
        const yOffset = -slotFromBottom * 26;
        p.el.classList.remove('hidden');
        p.el.classList.toggle('hide-arrow', slotFromBottom > 0);
        p.el.style.transform = `translate3d(${centerX}px, ${yOffset}px, 0)`;
      });
    }

    if (els.arrayScroll.scrollWidth > els.arrayScroll.clientWidth + 2) {
      const focusIdx = step.j !== null ? step.j : step.minIdx !== null ? step.minIdx : step.i;
      if (focusIdx !== null) {
        const focusX = focusIdx * pitch + cellW / 2;
        els.arrayScroll.scrollTo({
          left: Math.max(0, focusX - els.arrayScroll.clientWidth / 2),
          behavior: 'smooth'
        });
      }
    }

    // Region bar: [0 .. sortedCount - 1] sorted vs [sortedCount .. n - 1] unsorted
    const sortedCount = step.sortedCount;
    if (sortedCount <= 0) {
      els.regionSorted.style.opacity = '0';
      els.regionSorted.style.width = '0px';
      els.regionUnsorted.style.opacity = '1';
      els.regionUnsorted.style.left = '0px';
      els.regionUnsorted.style.width = `${trackWidth}px`;
      els.regionUnsorted.textContent = 'Phần chưa sắp xếp';
    } else if (sortedCount >= n) {
      els.regionSorted.style.opacity = '1';
      els.regionSorted.style.left = '0px';
      els.regionSorted.style.width = `${trackWidth}px`;
      els.regionSorted.textContent = 'Đã sắp xếp tăng dần';
      els.regionUnsorted.style.opacity = '0';
      els.regionUnsorted.style.width = '0px';
    } else {
      const sortedW = sortedCount * pitch - gapW;
      const unsortedLeft = sortedCount * pitch;
      const unsortedW = (n - sortedCount) * pitch - gapW;

      els.regionSorted.style.opacity = '1';
      els.regionSorted.style.left = '0px';
      els.regionSorted.style.width = `${sortedW}px`;
      els.regionSorted.textContent = sortedW < 95 ? 'Đã xếp' : 'Phần đầu đã sắp xếp';

      els.regionUnsorted.style.opacity = '1';
      els.regionUnsorted.style.left = `${unsortedLeft}px`;
      els.regionUnsorted.style.width = `${unsortedW}px`;
      els.regionUnsorted.textContent = unsortedW < 105 ? 'Chưa xếp' : 'Phần chưa sắp xếp';
    }
  }

  function updateFormulaCards() {
    const n = state.arr.length;
    const totalCmp = n >= 2 ? (n * (n - 1)) / 2 : 0;
    const maxSwaps = Math.max(0, n - 1);
    els.formulaComparisonsDetail.innerHTML =
      `Với <code>n = ${n}</code>, tổng số phép so sánh luôn bằng <code>${n}(${n} - 1)/2 = ${totalCmp}</code>.`;
    els.formulaSwapsDetail.innerHTML =
      `Mỗi lượt hoán đổi tối đa 1 lần, nên với <code>n = ${n}</code> có tối đa <code>${maxSwaps}</code> lần hoán đổi.`;
  }

  function render() {
    const step = state.steps[state.currentStep];
    const isFinished = state.currentStep >= state.steps.length - 1;

    els.statusBadge.textContent = step.statusLabel;
    els.statusBadge.className = 'status-pill';
    if (step.phase === 'done' || step.phase === 'pass_end') {
      els.statusBadge.classList.add('status-done');
    } else if (step.phase === 'prepare_swap' || step.phase === 'swap') {
      els.statusBadge.classList.add('status-swapping');
    } else if (step.phase === 'update_min' || step.phase === 'pass_start') {
      els.statusBadge.classList.add('status-min');
    } else if (step.phase === 'compare') {
      els.statusBadge.classList.add('status-comparing');
    } else {
      els.statusBadge.classList.add('status-idle');
    }

    els.metricPass.textContent = step.passNum === null ? '—' : String(step.passNum);
    els.metricI.textContent = step.i === null ? '—' : String(step.i);
    els.metricJ.textContent = step.j === null ? '—' : String(step.j);
    els.metricMinIdx.textContent = step.minIdx === null ? '—' : String(step.minIdx);
    els.metricArrJ.textContent = step.arrJLabel === null ? '—' : step.arrJLabel;
    els.metricArrMin.textContent = step.arrMinLabel === null ? '—' : step.arrMinLabel;
    els.metricComparisons.textContent = String(step.comparisons);
    els.metricSwaps.textContent = String(step.swaps);

    renderStage(step);

    els.btnRun.disabled = !state.isValidInput || state.isPlaying || isFinished;
    els.btnPause.disabled = !state.isValidInput || !state.isPlaying;
    els.btnStep.disabled = !state.isValidInput || state.isPlaying || isFinished;
    els.btnReset.disabled = !state.isValidInput;

    els.stepCounter.textContent = `Bước ${state.currentStep} / ${state.steps.length - 1}`;

    if (step.comparisonText) {
      els.comparisonBox.hidden = false;
      els.comparisonBox.className = 'comparison-box';
      els.comparisonBox.classList.add(`is-${step.comparisonResult}`);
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
    lines.forEach((li) => {
      const lineNum = Number(li.dataset.line);
      const isActive = activeSet.has(lineNum);
      li.classList.toggle('is-active', isActive);
      li.classList.toggle('is-min-line', isActive && (step.phase === 'update_min' || step.phase === 'pass_start'));
      li.classList.toggle('is-swap-line', isActive && (step.phase === 'prepare_swap' || step.phase === 'swap'));
      li.classList.toggle('is-done-line', isActive && step.phase === 'done');
    });

    syncQuickExampleHighlight();
    updateFormulaCards();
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
      state.steps = engine.buildSelectionSortTimeline(state.arr);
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
    state.steps = engine.buildSelectionSortTimeline(state.arr);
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

    window.addEventListener('resize', () => {
      renderStage(state.steps[state.currentStep]);
    });

    render();
  }

  init();
})();

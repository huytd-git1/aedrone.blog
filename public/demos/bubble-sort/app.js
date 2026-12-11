(function () {
  'use strict';

  const engine = window.BubbleSortEngine;
  if (!engine) {
    throw new Error('BubbleSortEngine chưa được nạp.');
  }

  const STATE_META = {
    unsorted: {
      tag: 'Chờ',
      icon: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><circle cx="8" cy="8" r="3.5" fill="currentColor"/></svg>'
    },
    comparing: {
      tag: 'So sánh',
      icon: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><circle cx="7" cy="7" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 10l3.5 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
    },
    swapping: {
      tag: 'Hoán đổi',
      icon: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><path d="M3 5.5h10M10.5 3L13 5.5 10.5 8M13 10.5H3M5.5 8L3 10.5 5.5 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    },
    sorted: {
      tag: 'Đúng vị trí',
      icon: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><path d="M3.5 8.5l3 3 6-6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    }
  };

  const els = {
    quickExamples: document.getElementById('quick-examples'),
    arrayInput: document.getElementById('array-input'),
    inputError: document.getElementById('input-error'),
    statusBadge: document.getElementById('status-badge'),
    metricPass: document.getElementById('metric-pass'),
    metricIndices: document.getElementById('metric-indices'),
    metricPair: document.getElementById('metric-pair'),
    metricSwapped: document.getElementById('metric-swapped'),
    metricComparisons: document.getElementById('metric-comparisons'),
    metricSwaps: document.getElementById('metric-swaps'),
    arrayScroll: document.getElementById('array-scroll'),
    stageGrid: document.getElementById('stage-grid'),
    ptrJ: document.getElementById('ptr-j'),
    ptrJ1: document.getElementById('ptr-j1'),
    tilesLayer: document.getElementById('tiles-layer'),
    indicesLayer: document.getElementById('indices-layer'),
    regionBar: document.getElementById('region-bar'),
    regionUnsorted: document.getElementById('region-unsorted'),
    regionSorted: document.getElementById('region-sorted'),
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
    pythonCodeList: document.getElementById('python-code-list')
  };

  const state = {
    arr: engine.DEFAULT_DATA.arr.slice(),
    steps: engine.buildBubbleSortTimeline(engine.DEFAULT_DATA.arr),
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
    const cellW = Math.max(baseW, maxLen * (isNarrow ? 10 : 12) + 24);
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
    if (state.builtSignature === sig) {
      return;
    }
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

      box.append(iconSpan, valWrap);
      tile.appendChild(box);
      els.tilesLayer.appendChild(tile);

      // Stationary index + state tag slot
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

    const metrics = getTrackMetrics(step.items);
    const { cellW, cellH, gapW, pitch, trackWidth } = metrics;

    els.stageGrid.style.width = `${trackWidth}px`;
    els.tilesLayer.style.height = `${cellH + 14}px`;

    // Position persistent tiles by their current slot index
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
        if (slotIdx === step.j + 1) tile.classList.add('swap-front');
        else if (slotIdx === step.j) tile.classList.add('swap-back');
      }

      box.className = `tile-box state-${item.state}`;
      iconSpan.innerHTML = meta.icon;
      tile.setAttribute('aria-label', `Chỉ số ${slotIdx}, giá trị ${item.label}, trạng thái ${meta.tag}`);

      // Update stationary slot below
      const slot = els.indicesLayer.querySelector(`.index-slot[data-slot="${slotIdx}"]`);
      if (slot) {
        slot.style.left = `${slotIdx * pitch}px`;
        slot.style.width = `${cellW}px`;
        const tag = slot.querySelector('.slot-state-tag');
        tag.className = `slot-state-tag tag-${item.state}`;
        tag.textContent = meta.tag;
      }
    });

    // Position pointers j and j + 1
    if (step.j === null) {
      els.ptrJ.classList.add('hidden');
      els.ptrJ1.classList.add('hidden');
      els.ptrJ.classList.remove('is-swapping');
      els.ptrJ1.classList.remove('is-swapping');
    } else {
      const xJ = step.j * pitch + cellW / 2;
      const xJ1 = (step.j + 1) * pitch + cellW / 2;
      const isSwapping = step.phase === 'swap';

      els.ptrJ.classList.remove('hidden');
      els.ptrJ1.classList.remove('hidden');
      els.ptrJ.classList.toggle('is-swapping', isSwapping);
      els.ptrJ1.classList.toggle('is-swapping', isSwapping);
      els.ptrJ.style.transform = `translate3d(${xJ}px, 0, 0)`;
      els.ptrJ1.style.transform = `translate3d(${xJ1}px, 0, 0)`;

      if (els.arrayScroll.scrollWidth > els.arrayScroll.clientWidth + 2) {
        const pairCenterX = (xJ + xJ1) / 2;
        els.arrayScroll.scrollTo({
          left: Math.max(0, pairCenterX - els.arrayScroll.clientWidth / 2),
          behavior: 'smooth'
        });
      }
    }

    // Region divider bar: unsorted [0..sortedFrom-1] vs sorted [sortedFrom..n-1]
    const sortedFrom = step.sortedFrom;
    if (sortedFrom <= 0) {
      els.regionUnsorted.style.opacity = '0';
      els.regionUnsorted.style.width = '0px';
      els.regionSorted.style.opacity = '1';
      els.regionSorted.style.left = '0px';
      els.regionSorted.style.width = `${trackWidth}px`;
      els.regionSorted.textContent = 'Đã sắp xếp tăng dần';
    } else if (sortedFrom >= n) {
      els.regionUnsorted.style.opacity = '1';
      els.regionUnsorted.style.left = '0px';
      els.regionUnsorted.style.width = `${trackWidth}px`;
      els.regionUnsorted.textContent = 'Phần chưa sắp xếp';
      els.regionSorted.style.opacity = '0';
      els.regionSorted.style.width = '0px';
    } else {
      const unsortedW = sortedFrom * pitch - gapW;
      const sortedLeft = sortedFrom * pitch;
      const sortedW = (n - sortedFrom) * pitch - gapW;
      els.regionUnsorted.style.opacity = '1';
      els.regionUnsorted.style.left = '0px';
      els.regionUnsorted.style.width = `${unsortedW}px`;
      els.regionUnsorted.textContent = unsortedW < 110 ? 'Chưa xếp' : 'Phần chưa sắp xếp';

      els.regionSorted.style.opacity = '1';
      els.regionSorted.style.left = `${sortedLeft}px`;
      els.regionSorted.style.width = `${sortedW}px`;
      els.regionSorted.textContent = sortedW < 95 ? 'Đúng vị trí' : 'Đã đúng vị trí';
    }
  }

  function render() {
    const step = state.steps[state.currentStep];
    const isFinished = state.currentStep >= state.steps.length - 1;

    // Status pill
    els.statusBadge.textContent = step.statusLabel;
    els.statusBadge.className = 'status-pill';
    if (step.phase === 'done' || step.phase === 'early_exit') {
      els.statusBadge.classList.add('status-done');
    } else if (step.phase === 'swap') {
      els.statusBadge.classList.add('status-swapping');
    } else if (step.phase === 'compare') {
      els.statusBadge.classList.add('status-comparing');
    } else if (step.phase === 'idle') {
      els.statusBadge.classList.add('status-idle');
    } else {
      els.statusBadge.classList.add('status-pass');
    }

    // 6 Metrics
    els.metricPass.textContent = step.passNum === null ? '—' : String(step.passNum);
    els.metricIndices.textContent = step.j === null ? '—' : `${step.j} và ${step.j + 1}`;
    els.metricPair.textContent = step.pairValues === null ? '—' : `${step.pairValues[0]} và ${step.pairValues[1]}`;

    els.metricSwapped.className = 'metric-value tabular-nums';
    if (step.swapped === null) {
      els.metricSwapped.textContent = '—';
    } else if (step.swapped) {
      els.metricSwapped.textContent = 'True';
      els.metricSwapped.classList.add('swapped-true');
    } else {
      els.metricSwapped.textContent = 'False';
      els.metricSwapped.classList.add('swapped-false');
    }

    els.metricComparisons.textContent = String(step.comparisons);
    els.metricSwaps.textContent = String(step.swaps);

    // Stage
    renderStage(step);

    // Controls
    els.btnRun.disabled = !state.isValidInput || state.isPlaying || isFinished;
    els.btnPause.disabled = !state.isValidInput || !state.isPlaying;
    els.btnStep.disabled = !state.isValidInput || state.isPlaying || isFinished;
    els.btnReset.disabled = !state.isValidInput;

    // Explanations
    els.stepCounter.textContent = `Bước ${state.currentStep} / ${state.steps.length - 1}`;

    if (step.comparisonText) {
      els.comparisonBox.hidden = false;
      els.comparisonBox.className = 'comparison-box';
      els.comparisonBox.classList.add(step.comparisonResult === 'swap' ? 'is-swap' : 'is-keep');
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

    // Code lines
    const activeSet = new Set(step.activeLines);
    const lines = els.pythonCodeList.querySelectorAll('.code-line');
    lines.forEach((li) => {
      const lineNum = Number(li.dataset.line);
      const isActive = activeSet.has(lineNum);
      li.classList.toggle('is-active', isActive);
      li.classList.toggle('is-swap-line', isActive && step.phase === 'swap');
      li.classList.toggle('is-done-line', isActive && (step.phase === 'done' || step.phase === 'early_exit'));
    });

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
      state.steps = engine.buildBubbleSortTimeline(state.arr);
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
    state.steps = engine.buildBubbleSortTimeline(state.arr);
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

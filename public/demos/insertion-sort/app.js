(function () {
  'use strict';

  const engine = window.InsertionSortEngine;
  if (!engine) {
    throw new Error('InsertionSortEngine chưa được nạp.');
  }

  const STATE_META = {
    unprocessed: {
      tag: 'Chưa xử lý',
      icon: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><circle cx="8" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'
    },
    sorted_prefix: {
      tag: 'Đã sắp xếp',
      icon: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><circle cx="8" cy="8" r="3.5" fill="currentColor"/></svg>'
    },
    key_inserted: {
      tag: 'Vừa chèn',
      icon: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><path d="M8 3v10M4 9l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    },
    comparing: {
      tag: 'So sánh',
      icon: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><circle cx="7" cy="7" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 10l3.5 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
    },
    shifting: {
      tag: 'Dịch phải',
      icon: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><path d="M3 8h10M9.5 4.5L13 8l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    },
    sorted_all: {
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
    metricIJ: document.getElementById('metric-ij'),
    metricKey: document.getElementById('metric-key'),
    metricArrJ: document.getElementById('metric-arrj'),
    metricInsertPos: document.getElementById('metric-insertpos'),
    metricComparisons: document.getElementById('metric-comparisons'),
    metricShifts: document.getElementById('metric-shifts'),
    metricInserts: document.getElementById('metric-inserts'),
    keyHolderBox: document.getElementById('key-holder-box'),
    keyHolderValue: document.getElementById('key-holder-value'),
    arrayScroll: document.getElementById('array-scroll'),
    stageGrid: document.getElementById('stage-grid'),
    ptrJ: document.getElementById('ptr-j'),
    ptrJPill: document.getElementById('ptr-j-pill'),
    ptrJSub: document.getElementById('ptr-j-sub'),
    ptrI: document.getElementById('ptr-i'),
    tilesLayer: document.getElementById('tiles-layer'),
    holeSlot: document.getElementById('hole-slot'),
    holePosTag: document.getElementById('hole-pos-tag'),
    indicesLayer: document.getElementById('indices-layer'),
    regionSorted: document.getElementById('region-sorted'),
    regionUnprocessed: document.getElementById('region-unprocessed'),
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
    steps: engine.buildInsertionSortTimeline(engine.DEFAULT_DATA.arr),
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
    return Math.round(950 / state.speed);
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

  function getTrackMetrics(slots) {
    const isNarrow = typeof window !== 'undefined' && window.innerWidth < 640;
    let maxLen = 1;
    for (const item of slots) {
      if (item && item.label.length > maxLen) maxLen = item.label.length;
    }
    const baseW = isNarrow ? 54 : 68;
    const cellW = Math.max(baseW, maxLen * (isNarrow ? 10 : 12) + 24);
    const cellH = isNarrow ? 54 : 66;
    const gapW = isNarrow ? 8 : 12;
    const pitch = cellW + gapW;
    const leftGutter = 92;
    const rightGutter = 12;
    const n = slots.length;
    const contentWidth = n > 0 ? n * cellW + (n - 1) * gapW : 0;
    const totalWidth = n > 0 ? leftGutter + contentWidth + rightGutter : 0;
    return { cellW, cellH, gapW, pitch, leftGutter, contentWidth, totalWidth };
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
    const n = step.slots.length;
    if (n === 0) {
      els.stageGrid.hidden = true;
      els.emptyArrayBox.hidden = false;
      state.builtSignature = 'empty';
      return;
    }

    els.stageGrid.hidden = false;
    els.emptyArrayBox.hidden = true;

    const sig = state.steps[0].slots.map((x) => `${x.uid}:${x.label}`).join('|');
    if (state.builtSignature === sig) {
      return;
    }
    state.builtSignature = sig;

    const existingTiles = els.tilesLayer.querySelectorAll('.tile');
    existingTiles.forEach((t) => t.remove());
    els.indicesLayer.innerHTML = '';

    state.steps[0].slots.forEach((item, idx) => {
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.dataset.uid = item.uid;
      tile.setAttribute('role', 'listitem');

      const box = document.createElement('div');
      box.className = 'tile-box state-unprocessed';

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
    const n = step.slots.length;
    if (n === 0) return;

    const { cellW, cellH, gapW, pitch, leftGutter, contentWidth, totalWidth } = getTrackMetrics(
      state.steps[0].slots
    );

    els.stageGrid.style.width = `${totalWidth}px`;
    els.tilesLayer.style.height = `${cellH + 14}px`;

    // Hole slot backdrop
    if (step.holeIndex === null) {
      els.holeSlot.classList.add('hidden');
    } else {
      els.holeSlot.classList.remove('hidden');
      els.holeSlot.style.left = `${leftGutter + step.holeIndex * pitch}px`;
      els.holeSlot.style.width = `${cellW}px`;
      els.holeSlot.style.height = `${cellH}px`;
      els.holePosTag.textContent = `j+1=${step.holeIndex}`;
    }

    // Position present tiles at their slots
    const presentUids = new Set();
    step.slots.forEach((item, slotIdx) => {
      if (!item) {
        const slot = els.indicesLayer.querySelector(`.index-slot[data-slot="${slotIdx}"]`);
        if (slot) {
          slot.style.left = `${leftGutter + slotIdx * pitch}px`;
          slot.style.width = `${cellW}px`;
          const tag = slot.querySelector('.slot-state-tag');
          tag.textContent = 'Chờ chèn';
          tag.style.color = '#7e22ce';
          tag.style.fontWeight = '700';
        }
        return;
      }

      presentUids.add(item.uid);
      const tile = els.tilesLayer.querySelector(`.tile[data-uid="${item.uid}"]`);
      if (!tile) return;

      const meta = STATE_META[item.state];
      const box = tile.querySelector('.tile-box');
      const iconSpan = tile.querySelector('.tile-icon');

      tile.style.width = `${cellW}px`;
      tile.style.height = `${cellH}px`;
      tile.style.transform = `translate3d(${leftGutter + slotIdx * pitch}px, 0, 0)`;
      tile.classList.remove('is-lifted');
      tile.classList.toggle('is-shifting', item.state === 'shifting');

      box.className = `tile-box state-${item.state}`;
      iconSpan.innerHTML = meta.icon;
      tile.setAttribute('aria-label', `Chỉ số ${slotIdx}, giá trị ${item.label}, trạng thái ${meta.tag}`);

      const slot = els.indicesLayer.querySelector(`.index-slot[data-slot="${slotIdx}"]`);
      if (slot) {
        slot.style.left = `${leftGutter + slotIdx * pitch}px`;
        slot.style.width = `${cellW}px`;
        const tag = slot.querySelector('.slot-state-tag');
        tag.textContent = meta.tag;
        tag.style.color = '';
        tag.style.fontWeight = '';
      }
    });

    // Lift key tile upward out of array row when it's held in key box
    if (step.keyItem) {
      const liftedTile = els.tilesLayer.querySelector(`.tile[data-uid="${step.keyItem.uid}"]`);
      if (liftedTile) {
        const xHole = leftGutter + (step.holeIndex !== null ? step.holeIndex : step.i) * pitch;
        liftedTile.style.width = `${cellW}px`;
        liftedTile.style.height = `${cellH}px`;
        liftedTile.style.transform = `translate3d(${xHole}px, -28px, 0) scale(0.85)`;
        liftedTile.classList.add('is-lifted');
      }
    }

    // Pointers i & j
    if (step.i === null) {
      els.ptrI.classList.add('hidden');
    } else {
      const xI = leftGutter + step.i * pitch + cellW / 2;
      els.ptrI.classList.remove('hidden');
      els.ptrI.style.transform = `translate3d(${xI}px, 0, 0)`;
    }

    if (step.j === null) {
      els.ptrJ.classList.add('hidden');
      els.ptrJ.classList.remove('is-boundary');
      els.ptrJSub.classList.add('hidden');
    } else {
      const isBoundary = step.j < 0;
      const xJ = isBoundary
        ? leftGutter - 46
        : leftGutter + step.j * pitch + cellW / 2;
      els.ptrJ.classList.remove('hidden');
      els.ptrJ.classList.toggle('is-boundary', isBoundary);
      els.ptrJSub.classList.toggle('hidden', !isBoundary);
      els.ptrJPill.textContent = isBoundary ? 'j = -1' : 'j';
      els.ptrJ.style.transform = `translate3d(${xJ}px, 0, 0)`;

      if (els.arrayScroll.scrollWidth > els.arrayScroll.clientWidth + 2) {
        const focusX = isBoundary ? xJ + 40 : xJ;
        els.arrayScroll.scrollTo({
          left: Math.max(0, focusX - els.arrayScroll.clientWidth / 2),
          behavior: 'smooth'
        });
      }
    }

    // Prefix vs Unprocessed region bar
    const sortedCount = Math.min(n, step.sortedEnd + 1);
    const isAllDone = step.phase === 'done';

    if (isAllDone || sortedCount >= n) {
      els.regionSorted.style.opacity = '1';
      els.regionSorted.style.left = `${leftGutter}px`;
      els.regionSorted.style.width = `${contentWidth}px`;
      els.regionSorted.classList.add('is-all-done');
      els.regionSorted.textContent = 'Đã sắp xếp tăng dần';
      els.regionUnprocessed.style.opacity = '0';
      els.regionUnprocessed.style.width = '0px';
    } else {
      const sortedW = sortedCount * pitch - gapW;
      const unpLeft = leftGutter + sortedCount * pitch;
      const unpW = (n - sortedCount) * pitch - gapW;

      els.regionSorted.classList.remove('is-all-done');
      els.regionSorted.style.opacity = '1';
      els.regionSorted.style.left = `${leftGutter}px`;
      els.regionSorted.style.width = `${sortedW}px`;
      els.regionSorted.textContent = sortedW < 105 ? 'Đã xếp' : 'Phần đầu đã sắp xếp';

      els.regionUnprocessed.style.opacity = '1';
      els.regionUnprocessed.style.left = `${unpLeft}px`;
      els.regionUnprocessed.style.width = `${unpW}px`;
      els.regionUnprocessed.textContent = unpW < 95 ? 'Chưa xử lý' : 'Phần chưa xử lý';
    }
  }

  function render() {
    const step = state.steps[state.currentStep];
    const isFinished = state.currentStep >= state.steps.length - 1;

    // Status pill
    els.statusBadge.textContent = step.statusLabel;
    els.statusBadge.className = 'status-pill';
    if (step.phase === 'done') {
      els.statusBadge.classList.add('status-done');
    } else if (step.phase === 'shift') {
      els.statusBadge.classList.add('status-shifting');
    } else if (step.phase === 'compare') {
      els.statusBadge.classList.add('status-comparing');
    } else if (step.phase === 'pick_key' || step.phase === 'insert' || step.phase === 'j_boundary') {
      els.statusBadge.classList.add('status-key');
    } else {
      els.statusBadge.classList.add('status-idle');
    }

    // 8 Metrics
    els.metricPass.textContent = step.passNum === null ? '—' : String(step.passNum);
    els.metricIJ.textContent = step.i === null ? '—' : `${step.i} / ${step.j}`;
    els.metricKey.textContent = step.keyItem ? step.keyItem.label : '—';
    els.metricArrJ.textContent = step.arrJLabel === null ? '—' : step.arrJLabel;
    els.metricInsertPos.textContent = step.insertPos === null ? '—' : String(step.insertPos);
    els.metricComparisons.textContent = String(step.comparisons);
    els.metricShifts.textContent = String(step.shifts);
    els.metricInserts.textContent = String(step.inserts);

    // Key holding box
    if (step.keyItem) {
      els.keyHolderBox.classList.remove('is-empty');
      els.keyHolderValue.innerHTML = step.keyItem.suffix
        ? `${step.keyItem.value}<sub class="tile-dup-sub">${step.keyItem.suffix}</sub>`
        : String(step.keyItem.value);
    } else {
      els.keyHolderBox.classList.add('is-empty');
      els.keyHolderValue.textContent = '—';
    }

    // Stage
    renderStage(step);

    // Controls
    els.btnRun.disabled = !state.isValidInput || state.isPlaying || isFinished;
    els.btnPause.disabled = !state.isValidInput || !state.isPlaying;
    els.btnStep.disabled = !state.isValidInput || state.isPlaying || isFinished;
    els.btnReset.disabled = !state.isValidInput;

    // Explanation & comparison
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

    // Python code highlighting
    const activeSet = new Set(step.activeLines);
    const lines = els.pythonCodeList.querySelectorAll('.code-line');
    lines.forEach((li) => {
      const lineNum = Number(li.dataset.line);
      const isActive = activeSet.has(lineNum);
      li.classList.toggle('is-active', isActive);
      li.classList.toggle('is-shift-line', isActive && step.phase === 'shift');
      li.classList.toggle('is-key-line', isActive && (step.phase === 'pick_key' || step.phase === 'insert'));
      li.classList.toggle('is-done-line', isActive && step.phase === 'done');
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
      state.steps = engine.buildInsertionSortTimeline(state.arr);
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
    state.steps = engine.buildInsertionSortTimeline(state.arr);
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

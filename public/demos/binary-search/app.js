(function () {
  'use strict';

  const engine = window.BinarySearchEngine;
  if (!engine) {
    throw new Error('BinarySearchEngine chưa được nạp.');
  }

  const CELL_META = {
    in_range: {
      tag: 'Trong vùng',
      icon: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><circle cx="8" cy="8" r="3.5" fill="currentColor"/></svg>'
    },
    mid: {
      tag: 'Đang xét',
      icon: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><circle cx="7" cy="7" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 10l3.5 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
    },
    eliminated: {
      tag: 'Đã loại',
      icon: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
    },
    found: {
      tag: 'Tìm thấy',
      icon: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><path d="M3.5 8.5l3 3 6-6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    }
  };

  const els = {
    quickExamples: document.getElementById('quick-examples'),
    arrayInput: document.getElementById('array-input'),
    targetInput: document.getElementById('target-input'),
    btnSort: document.getElementById('btn-sort'),
    inputError: document.getElementById('input-error'),
    sortNotice: document.getElementById('sort-notice'),
    statusBadge: document.getElementById('status-badge'),
    metricLeft: document.getElementById('metric-left'),
    metricMid: document.getElementById('metric-mid'),
    metricRight: document.getElementById('metric-right'),
    metricArrMid: document.getElementById('metric-arrmid'),
    metricTarget: document.getElementById('metric-target'),
    metricIterations: document.getElementById('metric-iterations'),
    metricRemaining: document.getElementById('metric-remaining'),
    formulaPill: document.getElementById('formula-pill'),
    arrayScroll: document.getElementById('array-scroll'),
    arrayTrack: document.getElementById('array-track'),
    ptrLeft: document.getElementById('ptr-left'),
    ptrMid: document.getElementById('ptr-mid'),
    ptrRight: document.getElementById('ptr-right'),
    arrayRow: document.getElementById('array-row'),
    rangeBracket: document.getElementById('range-bracket'),
    rangeCaption: document.getElementById('range-caption'),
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
    target: engine.DEFAULT_DATA.target,
    wasSortedManually: false,
    steps: engine.buildBinarySearchTimeline(engine.DEFAULT_DATA.arr, engine.DEFAULT_DATA.target),
    currentStep: 0,
    isPlaying: false,
    canSimulate: true,
    hasValidIntegerSyntax: true,
    timerId: null,
    runToken: 0,
    speed: 1
  };

  function getDelayMs() {
    return Math.round(1000 / state.speed);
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
        state.wasSortedManually = false;
        els.sortNotice.hidden = true;
        els.arrayInput.value = example.arr.length === 0 ? '[]' : example.arr.join(', ');
        els.targetInput.value = String(example.target);
        applyInputsAndReset();
      });
      els.quickExamples.appendChild(btn);
    }
  }

  function syncQuickExampleHighlight() {
    const buttons = els.quickExamples.querySelectorAll('.example-chip');
    for (const btn of buttons) {
      const ex = engine.QUICK_EXAMPLES.find((item) => item.id === btn.dataset.exampleId);
      const isMatch =
        Boolean(ex) &&
        state.canSimulate &&
        ex.target === state.target &&
        ex.arr.length === state.arr.length &&
        ex.arr.every((v, idx) => v === state.arr[idx]);
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    }
  }

  function renderArrayBoxes(step) {
    if (state.arr.length === 0) {
      els.arrayRow.innerHTML =
        '<div class="empty-array-box">[ ] — Danh sách rỗng (0 phần tử)</div>';
      return;
    }

    const existingItems = els.arrayRow.querySelectorAll('.array-item');
    if (existingItems.length !== state.arr.length) {
      els.arrayRow.innerHTML = '';
      state.arr.forEach((val, idx) => {
        const item = document.createElement('div');
        item.className = 'array-item';
        item.setAttribute('role', 'listitem');
        item.dataset.index = String(idx);

        const box = document.createElement('div');
        box.className = 'cell-box state-in_range';

        const iconSpan = document.createElement('span');
        iconSpan.className = 'cell-icon';

        const valSpan = document.createElement('span');
        valSpan.className = 'cell-value';
        valSpan.textContent = String(val);

        box.append(iconSpan, valSpan);

        const meta = document.createElement('div');
        meta.className = 'cell-meta';

        const indexLabel = document.createElement('span');
        indexLabel.className = 'cell-index';
        indexLabel.textContent = String(idx);

        const stateTag = document.createElement('span');
        stateTag.className = 'cell-state-tag';

        meta.append(indexLabel, stateTag);
        item.append(box, meta);
        els.arrayRow.appendChild(item);
      });
    }

    const items = els.arrayRow.querySelectorAll('.array-item');
    items.forEach((item, idx) => {
      const cellState = step.cellStates[idx] || 'in_range';
      const meta = CELL_META[cellState];
      const box = item.querySelector('.cell-box');
      const iconSpan = item.querySelector('.cell-icon');
      const valSpan = item.querySelector('.cell-value');
      const stateTag = item.querySelector('.cell-state-tag');

      valSpan.textContent = String(state.arr[idx]);
      box.className = `cell-box state-${cellState}`;
      iconSpan.innerHTML = meta.icon;
      stateTag.className = `cell-state-tag tag-${cellState}`;
      stateTag.textContent = meta.tag;
      item.setAttribute(
        'aria-label',
        `Chỉ số ${idx}, giá trị ${state.arr[idx]}, trạng thái ${meta.tag}`
      );
    });
  }

  function getCellCenterX(index, trackRect) {
    const n = state.arr.length;
    if (n === 0) return null;
    if (index < 0) {
      const firstBox = els.arrayRow.querySelector('.array-item[data-index="0"] .cell-box');
      if (!firstBox) return null;
      return firstBox.getBoundingClientRect().left - trackRect.left - 30;
    }
    if (index >= n) {
      const lastBox = els.arrayRow.querySelector(`.array-item[data-index="${n - 1}"] .cell-box`);
      if (!lastBox) return null;
      return lastBox.getBoundingClientRect().right - trackRect.left + 30;
    }
    const itemBox = els.arrayRow.querySelector(`.array-item[data-index="${index}"] .cell-box`);
    if (!itemBox) return null;
    const rect = itemBox.getBoundingClientRect();
    return rect.left - trackRect.left + rect.width / 2;
  }

  function positionPointersAndRange(step) {
    const n = state.arr.length;
    const pointerConfigs = [
      { key: 'left', el: els.ptrLeft, pos: step.left },
      { key: 'mid', el: els.ptrMid, pos: step.mid },
      { key: 'right', el: els.ptrRight, pos: step.right }
    ];

    if (n === 0) {
      for (const p of pointerConfigs) {
        p.el.classList.add('hidden');
      }
      els.rangeBracket.classList.add('hidden');
      els.rangeCaption.textContent = 'Danh sách rỗng (0 phần tử)';
      els.rangeCaption.className = 'range-caption is-empty';
      return;
    }

    const trackRect = els.arrayTrack.getBoundingClientRect();

    // Group active pointers by index so colliding labels stack cleanly vertically
    const groups = new Map();
    for (const p of pointerConfigs) {
      if (p.pos === null) {
        p.el.classList.add('hidden');
        continue;
      }
      if (!groups.has(p.pos)) groups.set(p.pos, []);
      groups.get(p.pos).push(p);
    }

    for (const [pos, group] of groups.entries()) {
      const centerX = getCellCenterX(pos, trackRect);
      if (centerX === null) continue;

      // Stack order: bottom item is slot 0 (right/mid/left bottom-up)
      const count = group.length;
      group.forEach((p, idx) => {
        const slotFromBottom = count - 1 - idx;
        const yOffset = -slotFromBottom * 26;
        const pillEl = p.el.querySelector('.ptr-pill');

        if (p.key === 'left') {
          pillEl.textContent = pos >= n ? `left=${pos}` : 'left';
        } else if (p.key === 'right') {
          pillEl.textContent = pos < 0 ? `right=${pos}` : 'right';
        } else {
          pillEl.textContent = 'mid';
        }

        p.el.classList.remove('hidden');
        p.el.classList.toggle('hide-arrow', slotFromBottom > 0);
        if (p.key === 'mid') {
          p.el.classList.toggle('is-found', step.phase === 'found');
        }
        p.el.style.transform = `translate3d(${centerX}px, ${yOffset}px, 0)`;
      });
    }

    // Highlight [left, right] search range bracket
    if (step.left === null || step.right === null) {
      const firstBox = els.arrayRow.querySelector('.array-item[data-index="0"] .cell-box');
      const lastBox = els.arrayRow.querySelector(`.array-item[data-index="${n - 1}"] .cell-box`);
      if (firstBox && lastBox) {
        const leftX = firstBox.getBoundingClientRect().left - trackRect.left;
        const rightX = lastBox.getBoundingClientRect().right - trackRect.left;
        els.rangeBracket.classList.remove('hidden');
        els.rangeBracket.style.left = `${leftX}px`;
        els.rangeBracket.style.width = `${Math.max(24, rightX - leftX)}px`;
      }
      els.rangeCaption.textContent = `Phạm vi sẵn sàng: [0, ${n - 1}] (${n} phần tử)`;
      els.rangeCaption.className = 'range-caption';
    } else if (step.left <= step.right) {
      const leftBox = els.arrayRow.querySelector(`.array-item[data-index="${step.left}"] .cell-box`);
      const rightBox = els.arrayRow.querySelector(`.array-item[data-index="${step.right}"] .cell-box`);
      if (leftBox && rightBox) {
        const leftX = leftBox.getBoundingClientRect().left - trackRect.left;
        const rightX = rightBox.getBoundingClientRect().right - trackRect.left;
        els.rangeBracket.classList.remove('hidden');
        els.rangeBracket.style.left = `${leftX}px`;
        els.rangeBracket.style.width = `${Math.max(24, rightX - leftX)}px`;
      }
      const count = Math.max(0, step.right - step.left + 1);
      els.rangeCaption.textContent = `Khoảng tìm kiếm hiện tại: [${step.left}, ${step.right}] (${count} phần tử)`;
      els.rangeCaption.className = 'range-caption';
    } else {
      els.rangeBracket.classList.add('hidden');
      els.rangeCaption.textContent = `Khoảng tìm kiếm rỗng (left = ${step.left} > right = ${step.right}) — 0 phần tử`;
      els.rangeCaption.className = 'range-caption is-empty';
    }

    // Auto-scroll horizontally on narrow mobile screens to keep active region centered
    if (els.arrayScroll.scrollWidth > els.arrayScroll.clientWidth + 2) {
      let focusX = null;
      if (step.mid !== null) {
        focusX = getCellCenterX(step.mid, trackRect);
      } else if (step.left !== null && step.right !== null && step.left <= step.right) {
        const lx = getCellCenterX(step.left, trackRect);
        const rx = getCellCenterX(step.right, trackRect);
        if (lx !== null && rx !== null) focusX = (lx + rx) / 2;
      }
      if (focusX !== null) {
        els.arrayScroll.scrollTo({
          left: Math.max(0, focusX - els.arrayScroll.clientWidth / 2),
          behavior: 'smooth'
        });
      }
    }
  }

  function render() {
    const step = state.steps[state.currentStep];
    const isFinished = state.currentStep >= state.steps.length - 1;

    els.statusBadge.textContent = step.statusLabel;
    els.statusBadge.className = 'status-pill';
    if (step.phase === 'found') {
      els.statusBadge.classList.add('status-found');
    } else if (step.phase === 'not_found' || step.phase === 'while_exit') {
      els.statusBadge.classList.add('status-not-found');
    } else if (step.phase === 'idle') {
      els.statusBadge.classList.add('status-idle');
    } else if (step.phase === 'calc_mid' || step.phase === 'compare') {
      els.statusBadge.classList.add('status-mid');
    } else {
      els.statusBadge.classList.add('status-running');
    }

    els.metricLeft.textContent = step.left === null ? '—' : String(step.left);
    els.metricMid.textContent = step.mid === null ? '—' : String(step.mid);
    els.metricRight.textContent = step.right === null ? '—' : String(step.right);
    els.metricArrMid.textContent = step.arrMid === null ? '—' : String(step.arrMid);
    els.metricTarget.textContent = state.canSimulate ? String(state.target) : '—';
    els.metricIterations.textContent = String(step.iterations);
    els.metricRemaining.textContent = String(step.remaining);

    if (step.formulaText) {
      els.formulaPill.textContent = step.formulaText;
      els.formulaPill.className = 'formula-pill';
      if (step.phase === 'calc_mid' || step.phase === 'compare') {
        els.formulaPill.classList.add('is-mid');
      } else if (step.phase === 'found') {
        els.formulaPill.classList.add('is-found');
      }
    } else {
      els.formulaPill.textContent = 'Phép tính và cập nhật biên sẽ hiển thị tại đây';
      els.formulaPill.className = 'formula-pill is-empty';
    }

    renderArrayBoxes(step);
    positionPointersAndRange(step);

    els.btnRun.disabled = !state.canSimulate || state.isPlaying || isFinished;
    els.btnPause.disabled = !state.canSimulate || !state.isPlaying;
    els.btnStep.disabled = !state.canSimulate || state.isPlaying || isFinished;
    els.btnReset.disabled = !state.canSimulate;
    els.btnSort.disabled = !state.hasValidIntegerSyntax;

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
      els.resultBanner.className = 'result-banner';
      els.resultBanner.classList.add(step.resultSummary.found ? 'is-found' : 'is-not-found');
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
      li.classList.toggle('is-found-line', isActive && step.phase === 'found');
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
    if (!state.canSimulate || state.isPlaying || state.currentStep >= state.steps.length - 1) return;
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
    if (!state.canSimulate || state.isPlaying) return;
    if (state.currentStep < state.steps.length - 1) {
      state.currentStep += 1;
      render();
    }
  }

  function resetSimulation() {
    cancelActiveRun();
    if (state.canSimulate) {
      state.steps = engine.buildBinarySearchTimeline(state.arr, state.target, {
        wasSortedManually: state.wasSortedManually
      });
    }
    state.currentStep = 0;
    render();
  }

  function handleSortAscending() {
    cancelActiveRun();
    const listResult = engine.parseIntegerList(els.arrayInput.value);
    if (!listResult.ok) {
      return;
    }
    const sorted = engine.sortAscending(listResult.value);
    state.wasSortedManually = true;
    els.arrayInput.value = sorted.length === 0 ? '[]' : sorted.join(', ');
    applyInputsAndReset({ preserveSortNotice: true });

    if (state.canSimulate) {
      els.sortNotice.textContent =
        sorted.length === 0
          ? 'Danh sách đang rỗng nên không cần sắp xếp.'
          : `Đã sắp xếp tăng dần thành [${sorted.join(', ')}]. Lưu ý: kết quả trả về (nếu tìm thấy) là chỉ số trong danh sách sau khi đã sắp xếp này.`;
      els.sortNotice.hidden = false;
    }
  }

  function applyInputsAndReset(opts = {}) {
    cancelActiveRun();
    if (!opts.preserveSortNotice) {
      state.wasSortedManually = false;
      els.sortNotice.hidden = true;
      els.sortNotice.textContent = '';
    }

    const listResult = engine.parseIntegerList(els.arrayInput.value);
    const targetResult = engine.parseTargetInteger(els.targetInput.value);

    state.hasValidIntegerSyntax = listResult.ok;

    if (!listResult.ok || !targetResult.ok) {
      state.canSimulate = false;
      els.arrayInput.classList.toggle('is-invalid', !listResult.ok);
      els.targetInput.classList.toggle('is-invalid', !targetResult.ok);
      els.btnSort.classList.remove('needs-attention');

      const errors = [];
      if (!listResult.ok) errors.push(listResult.error);
      if (!targetResult.ok) errors.push(targetResult.error);
      els.inputError.textContent = errors.join(' ');
      els.inputError.hidden = false;
      state.currentStep = 0;
      render();
      return;
    }

    const sortedCheck = engine.checkSortedAscending(listResult.value);
    if (!sortedCheck.sorted) {
      state.canSimulate = false;
      els.arrayInput.classList.add('is-invalid');
      els.targetInput.classList.remove('is-invalid');
      els.btnSort.classList.add('needs-attention');
      els.inputError.textContent = sortedCheck.error;
      els.inputError.hidden = false;
      state.arr = listResult.value;
      state.target = targetResult.value;
      state.steps = engine.buildBinarySearchTimeline(state.arr, state.target);
      state.currentStep = 0;
      render();
      return;
    }

    els.arrayInput.classList.remove('is-invalid');
    els.targetInput.classList.remove('is-invalid');
    els.btnSort.classList.remove('needs-attention');
    els.inputError.hidden = true;
    els.inputError.textContent = '';

    state.canSimulate = true;
    state.arr = listResult.value;
    state.target = targetResult.value;
    state.steps = engine.buildBinarySearchTimeline(state.arr, state.target, {
      wasSortedManually: state.wasSortedManually
    });
    state.currentStep = 0;
    render();
  }

  function init() {
    renderCodeListSkeleton();
    renderQuickExamples();
    updateSpeedReadout();

    els.arrayInput.addEventListener('input', () => applyInputsAndReset());
    els.targetInput.addEventListener('input', () => applyInputsAndReset({ preserveSortNotice: state.wasSortedManually }));
    els.btnSort.addEventListener('click', handleSortAscending);

    els.btnRun.addEventListener('click', startRun);
    els.btnPause.addEventListener('click', pauseRun);
    els.btnStep.addEventListener('click', stepOnce);
    els.btnReset.addEventListener('click', resetSimulation);

    els.speedSlider.addEventListener('input', () => {
      state.speed = Number(els.speedSlider.value);
      updateSpeedReadout();
    });

    window.addEventListener('resize', () => {
      positionPointersAndRange(state.steps[state.currentStep]);
    });

    render();
  }

  init();
})();

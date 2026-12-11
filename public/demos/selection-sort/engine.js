(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SelectionSortEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MAX_ELEMENTS = 20;

  const DEFAULT_DATA = {
    arr: [64, 25, 12, 22, 11]
  };

  const QUICK_EXAMPLES = [
    { id: 'random', label: 'Ngẫu nhiên', isRandom: true },
    { id: 'sorted', label: 'Đã tăng dần', arr: [1, 2, 3, 4, 5] },
    { id: 'descending', label: 'Giảm dần', arr: [9, 7, 5, 3, 1] },
    { id: 'duplicates', label: 'Phần tử trùng nhau', arr: [4, 4, 2] },
    { id: 'single', label: 'Một phần tử', arr: [7] },
    { id: 'empty', label: 'Danh sách rỗng', arr: [] }
  ];

  const PYTHON_CODE_LINES = [
    { line: 1, text: 'def selection_sort(arr):' },
    { line: 2, text: '    n = len(arr)' },
    { line: 3, text: '' },
    { line: 4, text: '    for i in range(n - 1):' },
    { line: 5, text: '        min_idx = i' },
    { line: 6, text: '' },
    { line: 7, text: '        for j in range(i + 1, n):' },
    { line: 8, text: '            if arr[j] < arr[min_idx]:' },
    { line: 9, text: '                min_idx = j' },
    { line: 10, text: '' },
    { line: 11, text: '        if min_idx != i:' },
    { line: 12, text: '            arr[i], arr[min_idx] = arr[min_idx], arr[i]' },
    { line: 13, text: '' },
    { line: 14, text: '    return arr' }
  ];

  function normalizeZero(n) {
    return n === 0 ? 0 : n;
  }

  function parseIntegerList(raw) {
    const trimmed = String(raw ?? '').trim();
    const inner =
      trimmed.startsWith('[') && trimmed.endsWith(']')
        ? trimmed.slice(1, -1).trim()
        : trimmed;

    if (inner === '') {
      return { ok: true, value: [] };
    }

    const commaParts = inner.split(',');
    const tokens = [];
    for (const part of commaParts) {
      const sub = part.trim();
      if (sub === '') {
        return {
          ok: false,
          error: 'Vui lòng không để dấu phẩy dư hoặc hai dấu phẩy liên tiếp (ví dụ hợp lệ: 64, 25, 12, 22, 11).'
        };
      }
      for (const piece of sub.split(/\s+/)) {
        tokens.push(piece);
      }
    }

    if (tokens.length > MAX_ELEMENTS) {
      return {
        ok: false,
        error: `Vui lòng nhập tối đa ${MAX_ELEMENTS} phần tử để hiển thị rõ ràng trên màn hình.`
      };
    }

    const result = [];
    for (const token of tokens) {
      if (!/^-?\d+$/.test(token)) {
        return {
          ok: false,
          error: `Phần tử “${token}” không phải là số nguyên hợp lệ.`
        };
      }
      const num = Number(token);
      if (!Number.isSafeInteger(num)) {
        return {
          ok: false,
          error: `Giá trị “${token}” vượt quá giới hạn số nguyên an toàn.`
        };
      }
      result.push(normalizeZero(num));
    }

    return { ok: true, value: result };
  }

  function generateRandomArray(length = 6, rng = Math.random) {
    const arr = [];
    for (let k = 0; k < length; k += 1) {
      const val = Math.floor(rng() * 41) - 5;
      arr.push(normalizeZero(val));
    }
    const alreadySorted = arr.every((v, idx) => idx === 0 || arr[idx - 1] <= v);
    if (alreadySorted && arr.length >= 2) {
      const tmp = arr[0];
      arr[0] = arr[arr.length - 1];
      arr[arr.length - 1] = tmp;
      if (arr[0] === arr[arr.length - 1]) {
        arr[0] += 4;
      }
    }
    return arr;
  }

  function createTaggedItems(arr) {
    const counts = new Map();
    for (const val of arr) {
      counts.set(val, (counts.get(val) || 0) + 1);
    }
    const seen = new Map();
    return arr.map((val, idx) => {
      const total = counts.get(val);
      let suffix = '';
      if (total > 1) {
        const ord = seen.get(val) || 0;
        suffix = String.fromCharCode(97 + ord);
        seen.set(val, ord + 1);
      }
      return {
        uid: `item-${idx}`,
        value: val,
        suffix,
        label: suffix ? `${val}${suffix}` : String(val)
      };
    });
  }

  function cloneItemsWithStates(items, opts = {}) {
    const {
      sortedCount = 0,
      targetI = null,
      comparingJ = null,
      minIdx = null,
      swapPair = null
    } = opts;

    return items.map((item, idx) => {
      let state = idx < sortedCount ? 'sorted' : 'unsorted';
      if (swapPair && (idx === swapPair[0] || idx === swapPair[1])) {
        state = 'swapping';
      } else if (comparingJ === idx) {
        state = 'comparing';
      } else if (minIdx === idx) {
        state = 'min';
      }
      return {
        uid: item.uid,
        value: item.value,
        suffix: item.suffix,
        label: item.label,
        state,
        isTargetI: targetI === idx && idx >= sortedCount
      };
    });
  }

  function formatValuesList(items) {
    return `[${items.map((item) => item.value).join(', ')}]`;
  }

  function formatItemNote(item) {
    return item.suffix ? `${item.value} (${item.label})` : `${item.value}`;
  }

  function buildSelectionSortTimeline(inputArr) {
    const arr = Array.isArray(inputArr) ? inputArr.slice() : [];
    const n = arr.length;
    const items = createTaggedItems(arr);
    const steps = [];

    steps.push({
      stepIndex: 0,
      phase: 'idle',
      activeLines: [1],
      passNum: null,
      i: null,
      j: null,
      minIdx: null,
      arrJLabel: null,
      arrMinLabel: null,
      sortedCount: 0,
      comparisons: 0,
      swaps: 0,
      items: cloneItemsWithStates(items, { sortedCount: 0 }),
      comparisonText: null,
      comparisonResult: null,
      statusLabel: 'Chưa chạy',
      explanation:
        n === 0
          ? 'Danh sách hiện đang rỗng []. Nhấn “Chạy” hoặc “Bước tiếp theo” để xem hàm selection_sort([]) xử lý như thế nào.'
          : n === 1
            ? `Danh sách chỉ có 1 phần tử [${items[0].label}]. Nhấn “Chạy” hoặc “Bước tiếp theo” để bắt đầu.`
            : `Sẵn sàng sắp xếp danh sách ${formatValuesList(items)} (${n} phần tử) theo thứ tự tăng dần. Nhấn “Chạy” hoặc “Bước tiếp theo” để bắt đầu từ vị trí i = 0.`,
      resultSummary: null
    });

    if (n <= 1) {
      steps.push({
        stepIndex: 1,
        phase: 'done',
        activeLines: [14],
        passNum: null,
        i: null,
        j: null,
        minIdx: null,
        arrJLabel: null,
        arrMinLabel: null,
        sortedCount: n,
        comparisons: 0,
        swaps: 0,
        items: cloneItemsWithStates(items, { sortedCount: n }),
        comparisonText: null,
        comparisonResult: null,
        statusLabel: 'Đã hoàn tất',
        explanation:
          n === 0
            ? 'Danh sách rỗng (n = 0) nên vòng lặp for i in range(-1) không chạy. Kết thúc ngay với 0 lần so sánh và 0 lần hoán đổi.'
            : `Danh sách chỉ có 1 phần tử [${items[0].label}] nên vòng lặp for i in range(0) không chạy. Phần tử duy nhất đã đúng vị trí; số lần so sánh và hoán đổi đều bằng 0.`,
        resultSummary: {
          headline: 'Hoàn tất sắp xếp!',
          detail:
            n === 0
              ? 'Danh sách rỗng trả về [] ngay lập tức với số lần so sánh và hoán đổi đều bằng 0.'
              : `Danh sách một phần tử [${items[0].value}] mặc định đã tăng dần, trả về ngay với 0 lần so sánh và 0 lần hoán đổi.`
        }
      });
      return steps;
    }

    let comparisons = 0;
    let swaps = 0;

    for (let i = 0; i < n - 1; i += 1) {
      const passNum = i + 1;
      let minIdx = i;

      steps.push({
        stepIndex: steps.length,
        phase: 'pass_start',
        activeLines: [4, 5],
        passNum,
        i,
        j: null,
        minIdx,
        arrJLabel: null,
        arrMinLabel: items[minIdx].label,
        sortedCount: i,
        comparisons,
        swaps,
        items: cloneItemsWithStates(items, { sortedCount: i, targetI: i, minIdx }),
        comparisonText: null,
        comparisonResult: null,
        statusLabel: `Lượt ${passNum}: chọn i = ${i}`,
        explanation: `Lượt ${passNum}: i = ${i}. Tạm chọn ${items[i].label} là giá trị nhỏ nhất, min_idx = ${i}.`,
        resultSummary: null
      });

      for (let j = i + 1; j < n; j += 1) {
        const jItem = items[j];
        const minItem = items[minIdx];
        comparisons += 1;
        const isSmaller = jItem.value < minItem.value;
        const cmpText = `arr[${j}] = ${jItem.value} < arr[${minIdx}] = ${minItem.value} → ${isSmaller ? 'Đúng' : 'Sai'}`;

        steps.push({
          stepIndex: steps.length,
          phase: 'compare',
          activeLines: [7, 8],
          passNum,
          i,
          j,
          minIdx,
          arrJLabel: jItem.label,
          arrMinLabel: minItem.label,
          sortedCount: i,
          comparisons,
          swaps,
          items: cloneItemsWithStates(items, {
            sortedCount: i,
            targetI: i,
            comparingJ: j,
            minIdx
          }),
          comparisonText: cmpText,
          comparisonResult: isSmaller ? 'smaller' : 'keep',
          statusLabel: `Lượt ${passNum}: xét j = ${j}`,
          explanation: isSmaller
            ? `arr[${j}] = ${formatItemNote(jItem)} < arr[${minIdx}] = ${formatItemNote(minItem)} → Đúng → Chuẩn bị cập nhật min_idx = ${j}.`
            : `arr[${j}] = ${formatItemNote(jItem)} < arr[${minIdx}] = ${formatItemNote(minItem)} → Sai → Giữ min_idx = ${minIdx}.`,
          resultSummary: null
        });

        if (isSmaller) {
          minIdx = j;
          steps.push({
            stepIndex: steps.length,
            phase: 'update_min',
            activeLines: [9],
            passNum,
            i,
            j,
            minIdx,
            arrJLabel: items[j].label,
            arrMinLabel: items[minIdx].label,
            sortedCount: i,
            comparisons,
            swaps,
            items: cloneItemsWithStates(items, {
              sortedCount: i,
              targetI: i,
              minIdx
            }),
            comparisonText: `Cập nhật min_idx = ${minIdx} (${items[minIdx].label})`,
            comparisonResult: 'min_updated',
            statusLabel: `Cập nhật min_idx = ${minIdx}`,
            explanation: `Cập nhật min_idx = ${minIdx} (vì ${items[minIdx].value} nhỏ hơn giá trị nhỏ nhất trước đó). Chỉ di chuyển con trỏ min_idx, chưa di chuyển phần tử.`,
            resultSummary: null
          });
        }
      }

      if (minIdx !== i) {
        const itemAtI = items[i];
        const itemAtMin = items[minIdx];

        steps.push({
          stepIndex: steps.length,
          phase: 'prepare_swap',
          activeLines: [11],
          passNum,
          i,
          j: null,
          minIdx,
          arrJLabel: null,
          arrMinLabel: itemAtMin.label,
          sortedCount: i,
          comparisons,
          swaps,
          items: cloneItemsWithStates(items, {
            sortedCount: i,
            targetI: i,
            minIdx,
            swapPair: [i, minIdx]
          }),
          comparisonText: `min_idx != i (${minIdx} != ${i}) → Đúng → Chuẩn bị hoán đổi`,
          comparisonResult: 'swap',
          statusLabel: `Chuẩn bị hoán đổi [${i}] ↔ [${minIdx}]`,
          explanation: `Đã xét hết phần chưa sắp xếp. Vì min_idx = ${minIdx} khác i = ${i}, chuẩn bị hoán đổi ${itemAtI.label} tại chỉ số ${i} với ${itemAtMin.label} tại chỉ số ${minIdx}.`,
          resultSummary: null
        });

        items[i] = itemAtMin;
        items[minIdx] = itemAtI;
        swaps += 1;

        steps.push({
          stepIndex: steps.length,
          phase: 'swap',
          activeLines: [12],
          passNum,
          i,
          j: null,
          minIdx,
          arrJLabel: null,
          arrMinLabel: items[minIdx].label,
          sortedCount: i,
          comparisons,
          swaps,
          items: cloneItemsWithStates(items, {
            sortedCount: i,
            targetI: i,
            minIdx,
            swapPair: [i, minIdx]
          }),
          comparisonText: `Hoán đổi arr[${i}] và arr[${minIdx}] → ${formatValuesList(items)}`,
          comparisonResult: 'swap',
          statusLabel: `Hoán đổi [${i}] ↔ [${minIdx}]`,
          explanation: `Hoán đổi ${itemAtI.label} tại chỉ số ${i} với ${itemAtMin.label} tại chỉ số ${minIdx}. Danh sách hiện tại: ${formatValuesList(items)}.`,
          resultSummary: null
        });
      } else {
        steps.push({
          stepIndex: steps.length,
          phase: 'no_swap',
          activeLines: [11],
          passNum,
          i,
          j: null,
          minIdx,
          arrJLabel: null,
          arrMinLabel: items[minIdx].label,
          sortedCount: i,
          comparisons,
          swaps,
          items: cloneItemsWithStates(items, {
            sortedCount: i,
            targetI: i,
            minIdx
          }),
          comparisonText: `min_idx != i (${minIdx} != ${i}) → Sai → Không hoán đổi`,
          comparisonResult: 'keep',
          statusLabel: `Không cần hoán đổi tại [${i}]`,
          explanation: `Đã xét hết phần chưa sắp xếp. Phần tử tại vị trí i (${items[i].label}) đã là nhỏ nhất trong phần còn lại, không cần hoán đổi.`,
          resultSummary: null
        });
      }

      steps.push({
        stepIndex: steps.length,
        phase: 'pass_end',
        activeLines: [4],
        passNum,
        i,
        j: null,
        minIdx: null,
        arrJLabel: null,
        arrMinLabel: null,
        sortedCount: i + 1,
        comparisons,
        swaps,
        items: cloneItemsWithStates(items, { sortedCount: i + 1 }),
        comparisonText: null,
        comparisonResult: null,
        statusLabel: `Vị trí ${i} đã hoàn tất`,
        explanation: `Danh sách hiện tại: ${formatValuesList(items)}. Vị trí ${i} (${items[i].label}) đã hoàn tất; đoạn [0, ${i}] đã được sắp xếp.`,
        resultSummary: null
      });
    }

    const hadInstabilitySwap = (() => {
      const byVal = new Map();
      for (const item of items) {
        if (!item.suffix) continue;
        if (!byVal.has(item.value)) byVal.set(item.value, []);
        byVal.get(item.value).push(item.suffix);
      }
      for (const suffixes of byVal.values()) {
        for (let k = 1; k < suffixes.length; k += 1) {
          if (suffixes[k - 1] > suffixes[k]) return true;
        }
      }
      return false;
    })();

    const stabilityNote = hadInstabilitySwap
      ? ` Lưu ý tính không ổn định: thứ tự của phần tử trùng nhau đã thay đổi (${items.map((x) => x.label).join(', ')}).`
      : '';

    steps.push({
      stepIndex: steps.length,
      phase: 'done',
      activeLines: [14],
      passNum: null,
      i: null,
      j: null,
      minIdx: null,
      arrJLabel: null,
      arrMinLabel: null,
      sortedCount: n,
      comparisons,
      swaps,
      items: cloneItemsWithStates(items, { sortedCount: n }),
      comparisonText: null,
      comparisonResult: null,
      statusLabel: 'Hoàn tất sắp xếp',
      explanation: `Sau ${n - 1} lượt, phần tử cuối cùng tại chỉ số ${n - 1} (${items[n - 1].label}) cũng đã đúng vị trí. Thực thi return arr → ${formatValuesList(items)}.`,
      resultSummary: {
        headline: 'Hoàn tất sắp xếp!',
        detail: `Sau ${n - 1} lượt chọn giá trị nhỏ nhất đưa về đầu phần chưa sắp xếp, danh sách đã tăng dần: ${formatValuesList(items)} với ${comparisons} lần so sánh (n(n-1)/2) và ${swaps} lần hoán đổi.${stabilityNote}`
      }
    });

    return steps;
  }

  return {
    MAX_ELEMENTS,
    DEFAULT_DATA,
    QUICK_EXAMPLES,
    PYTHON_CODE_LINES,
    parseIntegerList,
    generateRandomArray,
    createTaggedItems,
    buildSelectionSortTimeline
  };
});

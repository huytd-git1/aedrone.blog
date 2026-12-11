(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BubbleSortEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MAX_ELEMENTS = 20;

  const DEFAULT_DATA = {
    arr: [5, 1, 4, 2, 8]
  };

  const QUICK_EXAMPLES = [
    { id: 'random', label: 'Ngẫu nhiên', isRandom: true },
    { id: 'sorted', label: 'Đã tăng dần', arr: [1, 2, 4, 5, 8] },
    { id: 'descending', label: 'Giảm dần', arr: [9, 7, 5, 3, 1] },
    { id: 'duplicates', label: 'Phần tử trùng nhau', arr: [4, 2, 4, 1, 2] },
    { id: 'single', label: 'Một phần tử', arr: [7] },
    { id: 'empty', label: 'Danh sách rỗng', arr: [] }
  ];

  const PYTHON_CODE_LINES = [
    { line: 1, text: 'def bubble_sort(arr):' },
    { line: 2, text: '    n = len(arr)' },
    { line: 3, text: '' },
    { line: 4, text: '    for i in range(n - 1):' },
    { line: 5, text: '        swapped = False' },
    { line: 6, text: '' },
    { line: 7, text: '        for j in range(n - 1 - i):' },
    { line: 8, text: '            if arr[j] > arr[j + 1]:' },
    { line: 9, text: '                arr[j], arr[j + 1] = arr[j + 1], arr[j]' },
    { line: 10, text: '                swapped = True' },
    { line: 11, text: '' },
    { line: 12, text: '        if not swapped:' },
    { line: 13, text: '            break' },
    { line: 14, text: '' },
    { line: 15, text: '    return arr' }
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
          error: 'Vui lòng không để dấu phẩy dư hoặc hai dấu phẩy liên tiếp (ví dụ hợp lệ: 5, 1, 4, 2, 8).'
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
      const val = Math.floor(rng() * 31) - 5; // [-5 .. 25]
      arr.push(normalizeZero(val));
    }
    const alreadySorted = arr.every((v, idx) => idx === 0 || arr[idx - 1] <= v);
    if (alreadySorted && arr.length >= 2) {
      const tmp = arr[0];
      arr[0] = arr[arr.length - 1];
      arr[arr.length - 1] = tmp;
      if (arr[0] === arr[arr.length - 1]) {
        arr[0] += 3;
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

  function cloneItemsWithStates(items, sortedFrom, activePair, pairState) {
    const n = items.length;
    return items.map((item, idx) => {
      let state = 'unsorted';
      if (idx >= sortedFrom) {
        state = 'sorted';
      } else if (activePair && (idx === activePair[0] || idx === activePair[1])) {
        state = pairState;
      }
      return {
        uid: item.uid,
        value: item.value,
        suffix: item.suffix,
        label: item.label,
        state
      };
    });
  }

  function formatValuesList(items) {
    return `[${items.map((item) => item.value).join(', ')}]`;
  }

  function formatItemNote(item) {
    return item.suffix ? `${item.value} (${item.label})` : `${item.value}`;
  }

  function buildBubbleSortTimeline(inputArr) {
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
      pairValues: null,
      swapped: null,
      comparisons: 0,
      swaps: 0,
      sortedFrom: n,
      items: cloneItemsWithStates(items, n, null, null),
      comparisonText: null,
      comparisonResult: null,
      statusLabel: 'Chưa chạy',
      explanation:
        n === 0
          ? 'Danh sách hiện đang rỗng []. Nhấn “Chạy” hoặc “Bước tiếp theo” để xem hàm bubble_sort([]) xử lý như thế nào.'
          : `Sẵn sàng sắp xếp danh sách ${formatValuesList(items)} (${n} phần tử) theo thứ tự tăng dần. Nhấn “Chạy” hoặc “Bước tiếp theo” để bắt đầu.`,
      resultSummary: null
    });

    if (n <= 1) {
      const doneItems = cloneItemsWithStates(items, 0, null, null);
      steps.push({
        stepIndex: 1,
        phase: 'done',
        activeLines: [15],
        passNum: null,
        i: null,
        j: null,
        pairValues: null,
        swapped: null,
        comparisons: 0,
        swaps: 0,
        sortedFrom: 0,
        items: doneItems,
        comparisonText: null,
        comparisonResult: null,
        statusLabel: 'Đã hoàn tất',
        explanation:
          n === 0
            ? 'Danh sách rỗng (n = 0) nên vòng lặp for i in range(-1) không chạy. Kết thúc ngay với 0 lần so sánh và 0 lần hoán đổi.'
            : `Danh sách chỉ có 1 phần tử (${items[0].label}) nên mặc định đã tăng dần. Vòng lặp for i in range(0) không chạy, số lần so sánh và hoán đổi đều bằng 0.`,
        resultSummary: {
          earlyExit: false,
          headline: 'Hoàn tất sắp xếp!',
          detail:
            n === 0
              ? 'Danh sách rỗng không có phần tử nào cần so sánh hay hoán đổi, trả về [] ngay lập tức (0 lần so sánh, 0 lần hoán đổi).'
              : `Danh sách chỉ có một phần tử [${items[0].value}] đã tự động có thứ tự tăng dần, nên trả về ngay với 0 lần so sánh và 0 lần hoán đổi.`
        }
      });
      return steps;
    }

    let comparisons = 0;
    let swaps = 0;
    let sortedFrom = n;

    for (let i = 0; i < n - 1; i += 1) {
      const passNum = i + 1;
      let swapped = false;

      steps.push({
        stepIndex: steps.length,
        phase: 'pass_start',
        activeLines: [4, 5],
        passNum,
        i,
        j: null,
        pairValues: null,
        swapped: false,
        comparisons,
        swaps,
        sortedFrom,
        items: cloneItemsWithStates(items, sortedFrom, null, null),
        comparisonText: null,
        comparisonResult: null,
        statusLabel: `Bắt đầu Lượt ${passNum}`,
        explanation: `Lượt ${passNum} (i = ${i}): đặt swapped = False. Duyệt j từ 0 đến ${n - 2 - i} trong phần chưa sắp xếp (${sortedFrom} phần tử đầu).`,
        resultSummary: null
      });

      for (let j = 0; j < n - 1 - i; j += 1) {
        const leftItem = items[j];
        const rightItem = items[j + 1];
        comparisons += 1;
        const shouldSwap = leftItem.value > rightItem.value;
        const isEqual = leftItem.value === rightItem.value;
        const cmpText = `${leftItem.value} > ${rightItem.value} → ${shouldSwap ? 'Đúng' : 'Sai'}`;

        steps.push({
          stepIndex: steps.length,
          phase: 'compare',
          activeLines: [7, 8],
          passNum,
          i,
          j,
          pairValues: [leftItem.label, rightItem.label],
          swapped,
          comparisons,
          swaps,
          sortedFrom,
          items: cloneItemsWithStates(items, sortedFrom, [j, j + 1], 'comparing'),
          comparisonText: `arr[${j}] > arr[${j + 1}] → ${cmpText}`,
          comparisonResult: shouldSwap ? 'swap' : 'keep',
          statusLabel: `Lượt ${passNum}: so sánh [${j}] và [${j + 1}]`,
          explanation: shouldSwap
            ? `Lượt ${passNum}: so sánh arr[${j}] = ${formatItemNote(leftItem)} và arr[${j + 1}] = ${formatItemNote(rightItem)}. ${leftItem.value} > ${rightItem.value} → Đúng → Chuẩn bị hoán đổi hai phần tử.`
            : isEqual
              ? `Lượt ${passNum}: so sánh arr[${j}] = ${formatItemNote(leftItem)} và arr[${j + 1}] = ${formatItemNote(rightItem)}. ${leftItem.value} > ${rightItem.value} → Sai (hai giá trị bằng nhau nên không hoán đổi, giữ nguyên thứ tự tương đối).`
              : `Lượt ${passNum}: so sánh arr[${j}] = ${formatItemNote(leftItem)} và arr[${j + 1}] = ${formatItemNote(rightItem)}. ${leftItem.value} > ${rightItem.value} → Sai → Giữ nguyên và chuyển sang cặp tiếp theo.`,
          resultSummary: null
        });

        if (shouldSwap) {
          items[j] = rightItem;
          items[j + 1] = leftItem;
          swaps += 1;
          swapped = true;

          steps.push({
            stepIndex: steps.length,
            phase: 'swap',
            activeLines: [9, 10],
            passNum,
            i,
            j,
            pairValues: [items[j].label, items[j + 1].label],
            swapped: true,
            comparisons,
            swaps,
            sortedFrom,
            items: cloneItemsWithStates(items, sortedFrom, [j, j + 1], 'swapping'),
            comparisonText: `${leftItem.value} > ${rightItem.value} → Đúng → Hoán đổi`,
            comparisonResult: 'swap',
            statusLabel: `Hoán đổi [${j}] ↔ [${j + 1}]`,
            explanation: `Hoán đổi arr[${j}] và arr[${j + 1}], đồng thời đặt swapped = True. Danh sách hiện tại: ${formatValuesList(items)}.`,
            resultSummary: null
          });
        }
      }

      if (!swapped) {
        sortedFrom = 0;
        steps.push({
          stepIndex: steps.length,
          phase: 'early_exit',
          activeLines: [12, 13],
          passNum,
          i,
          j: null,
          pairValues: null,
          swapped: false,
          comparisons,
          swaps,
          sortedFrom: 0,
          items: cloneItemsWithStates(items, 0, null, null),
          comparisonText: null,
          comparisonResult: null,
          statusLabel: 'Dừng sớm – đã tăng dần',
          explanation: 'Lượt này không có hoán đổi (swapped == False), danh sách đã tăng dần! Thực thi lệnh break để dừng sớm và đánh dấu toàn bộ danh sách đã được sắp xếp.',
          resultSummary: null
        });

        steps.push({
          stepIndex: steps.length,
          phase: 'done',
          activeLines: [15],
          passNum: null,
          i: null,
          j: null,
          pairValues: null,
          swapped: false,
          comparisons,
          swaps,
          sortedFrom: 0,
          items: cloneItemsWithStates(items, 0, null, null),
          comparisonText: null,
          comparisonResult: null,
          statusLabel: 'Hoàn tất (dừng sớm)',
          explanation: `Thực thi return arr → Danh sách đã sắp xếp: ${formatValuesList(items)}.`,
          resultSummary: {
            earlyExit: true,
            headline: 'Hoàn tất sắp xếp (dừng sớm)!',
            detail: `Lượt ${passNum} không xảy ra hoán đổi nào (swapped = False), chứng tỏ toàn bộ danh sách đã đúng thứ tự tăng dần ${formatValuesList(items)}. Thuật toán dừng sớm với tổng cộng ${comparisons} lần so sánh và ${swaps} lần hoán đổi.`
          }
        });
        return steps;
      }

      const newlyFixedIndex = n - 1 - i;
      sortedFrom = newlyFixedIndex;
      const newlyFixedItem = items[newlyFixedIndex];

      steps.push({
        stepIndex: steps.length,
        phase: 'pass_end',
        activeLines: [12],
        passNum,
        i,
        j: null,
        pairValues: null,
        swapped: true,
        comparisons,
        swaps,
        sortedFrom,
        items: cloneItemsWithStates(items, sortedFrom, null, null),
        comparisonText: null,
        comparisonResult: null,
        statusLabel: `${newlyFixedItem.label} đúng vị trí [${newlyFixedIndex}]`,
        explanation: `${newlyFixedItem.label} đã ở đúng vị trí tại chỉ số ${newlyFixedIndex}. Phần tử lớn nhất trong phần chưa sắp xếp đã được đưa về cuối phần đó. Kiểm tra if not swapped → Sai (swapped = True).`,
        resultSummary: null
      });
    }

    sortedFrom = 0;
    steps.push({
      stepIndex: steps.length,
      phase: 'done',
      activeLines: [15],
      passNum: null,
      i: null,
      j: null,
      pairValues: null,
      swapped: null,
      comparisons,
      swaps,
      sortedFrom: 0,
      items: cloneItemsWithStates(items, 0, null, null),
      comparisonText: null,
      comparisonResult: null,
      statusLabel: 'Hoàn tất sắp xếp',
      explanation: `Phần tử còn lại tại chỉ số 0 (${items[0].label}) cũng đã ở đúng vị trí. Thực thi return arr → ${formatValuesList(items)}.`,
      resultSummary: {
        earlyExit: false,
        headline: 'Hoàn tất sắp xếp!',
        detail: `Đã hoàn tất tất cả ${n - 1} lượt duyệt, đưa toàn bộ các phần tử về đúng thứ tự tăng dần ${formatValuesList(items)} sau ${comparisons} lần so sánh và ${swaps} lần hoán đổi.`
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
    buildBubbleSortTimeline
  };
});

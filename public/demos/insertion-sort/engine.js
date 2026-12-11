(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.InsertionSortEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MAX_ELEMENTS = 20;

  const DEFAULT_DATA = {
    arr: [5, 2, 4, 6, 1, 3]
  };

  const QUICK_EXAMPLES = [
    { id: 'random', label: 'Ngẫu nhiên', isRandom: true },
    { id: 'sorted', label: 'Đã tăng dần', arr: [1, 2, 3, 4, 5, 6] },
    { id: 'descending', label: 'Giảm dần', arr: [6, 5, 4, 3, 2, 1] },
    { id: 'duplicates', label: 'Phần tử trùng nhau', arr: [4, 4, 2, 5, 2] },
    { id: 'single', label: 'Một phần tử', arr: [7] },
    { id: 'empty', label: 'Danh sách rỗng', arr: [] }
  ];

  const PYTHON_CODE_LINES = [
    { line: 1, text: 'def insertion_sort(arr):' },
    { line: 2, text: '    for i in range(1, len(arr)):' },
    { line: 3, text: '        key = arr[i]' },
    { line: 4, text: '        j = i - 1' },
    { line: 5, text: '' },
    { line: 6, text: '        while j >= 0 and arr[j] > key:' },
    { line: 7, text: '            arr[j + 1] = arr[j]' },
    { line: 8, text: '            j -= 1' },
    { line: 9, text: '' },
    { line: 10, text: '        arr[j + 1] = key' },
    { line: 11, text: '' },
    { line: 12, text: '    return arr' }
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
          error: 'Vui lòng không để dấu phẩy dư hoặc hai dấu phẩy liên tiếp (ví dụ hợp lệ: 5, 2, 4, 6, 1, 3).'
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
      const val = Math.floor(rng() * 31) - 5;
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

  function cloneSlotItems(slots, opts = {}) {
    const {
      sortedEnd = -1,
      comparingIdx = null,
      shiftingIdx = null,
      insertedIdx = null,
      allDone = false
    } = opts;

    return slots.map((item, idx) => {
      if (item === null) {
        return null;
      }
      let state = idx <= sortedEnd ? 'sorted_prefix' : 'unprocessed';
      if (allDone) {
        state = 'sorted_all';
      } else if (comparingIdx === idx) {
        state = 'comparing';
      } else if (shiftingIdx === idx) {
        state = 'shifting';
      } else if (insertedIdx === idx) {
        state = 'key_inserted';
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

  function formatValuesFromSlots(slots, fallbackItem) {
    return `[${slots
      .map((item) => (item ? item.value : fallbackItem ? fallbackItem.value : '?'))
      .join(', ')}]`;
  }

  function formatItemNote(item) {
    return item.suffix ? `${item.value} (${item.label})` : `${item.value}`;
  }

  function buildInsertionSortTimeline(inputArr) {
    const arr = Array.isArray(inputArr) ? inputArr.slice() : [];
    const n = arr.length;
    const baseItems = createTaggedItems(arr);
    const slots = baseItems.slice();
    const steps = [];

    steps.push({
      stepIndex: 0,
      phase: 'idle',
      activeLines: [1],
      passNum: null,
      i: null,
      j: null,
      keyItem: null,
      arrJLabel: null,
      holeIndex: null,
      insertPos: null,
      sortedEnd: n > 0 ? 0 : -1,
      comparisons: 0,
      shifts: 0,
      inserts: 0,
      slots: cloneSlotItems(slots, { sortedEnd: n > 0 ? 0 : -1 }),
      comparisonText: null,
      comparisonOutcome: null,
      statusLabel: 'Chưa chạy',
      explanation:
        n === 0
          ? 'Danh sách hiện đang rỗng []. Nhấn “Chạy” hoặc “Bước tiếp theo” để xem hàm insertion_sort([]) xử lý như thế nào.'
          : n === 1
            ? `Danh sách chỉ có 1 phần tử [${baseItems[0].label}]. Nhấn “Chạy” hoặc “Bước tiếp theo” để bắt đầu.`
            : `Sẵn sàng sắp xếp danh sách [${arr.join(', ')}]. Ban đầu phần đầu gồm 1 phần tử [${baseItems[0].label}] (chỉ số 0) được xem là đã sắp xếp.`,
      resultSummary: null
    });

    if (n <= 1) {
      steps.push({
        stepIndex: 1,
        phase: 'done',
        activeLines: [12],
        passNum: null,
        i: null,
        j: null,
        keyItem: null,
        arrJLabel: null,
        holeIndex: null,
        insertPos: null,
        sortedEnd: n - 1,
        comparisons: 0,
        shifts: 0,
        inserts: 0,
        slots: cloneSlotItems(slots, { allDone: true }),
        comparisonText: null,
        comparisonOutcome: null,
        statusLabel: 'Đã hoàn tất',
        explanation:
          n === 0
            ? 'Danh sách rỗng (len(arr) = 0) nên range(1, 0) rỗng. Kết thúc ngay với 0 lần so sánh, 0 lần dịch chuyển và 0 lần chèn.'
            : `Danh sách chỉ có 1 phần tử [${baseItems[0].label}] nên range(1, 1) rỗng. Kết thúc ngay với 0 lần so sánh, 0 lần dịch chuyển và 0 lần chèn.`,
        resultSummary: {
          headline: 'Hoàn tất sắp xếp!',
          detail:
            n === 0
              ? 'Danh sách rỗng trả về [] ngay lập tức với số lần so sánh và dịch chuyển đều bằng 0.'
              : `Danh sách một phần tử [${baseItems[0].value}] mặc định đã tăng dần, trả về ngay với số lần so sánh và dịch chuyển đều bằng 0.`
        }
      });
      return steps;
    }

    let comparisons = 0;
    let shifts = 0;
    let inserts = 0;

    for (let i = 1; i < n; i += 1) {
      const keyItem = slots[i];
      slots[i] = null;
      let j = i - 1;
      const prefixPreview = slots
        .slice(0, i)
        .map((x) => x.label)
        .join(', ');

      steps.push({
        stepIndex: steps.length,
        phase: 'pick_key',
        activeLines: [2, 3, 4],
        passNum: i,
        i,
        j,
        keyItem: { ...keyItem, state: 'key' },
        arrJLabel: slots[j].label,
        holeIndex: i,
        insertPos: j + 1,
        sortedEnd: i - 1,
        comparisons,
        shifts,
        inserts,
        slots: cloneSlotItems(slots, { sortedEnd: i - 1 }),
        comparisonText: null,
        comparisonOutcome: null,
        statusLabel: `Lượt ${i}: lấy key = ${keyItem.label}`,
        explanation: `Lượt ${i}: i = ${i}, lấy key = ${keyItem.label}, đặt j = ${j}; phần đầu [${prefixPreview}] đã sắp xếp. Ô trống logic tại chỉ số ${i} minh họa vị trí chờ điền.`,
        resultSummary: null
      });

      let shiftedInPass = 0;

      while (true) {
        if (j < 0) {
          steps.push({
            stepIndex: steps.length,
            phase: 'j_boundary',
            activeLines: [6],
            passNum: i,
            i,
            j: -1,
            keyItem: { ...keyItem, state: 'key' },
            arrJLabel: null,
            holeIndex: 0,
            insertPos: 0,
            sortedEnd: i - 1,
            comparisons,
            shifts,
            inserts,
            slots: cloneSlotItems(slots, { sortedEnd: i - 1 }),
            comparisonText: 'j >= 0 → -1 >= 0 → Sai (không đọc arr[-1])',
            comparisonOutcome: 'stop',
            statusLabel: 'Đã đến đầu danh sách (j = -1)',
            explanation: `Giảm j xuống -1. Đã đến đầu danh sách: điều kiện j >= 0 sai nên dừng vòng lặp while mà không truy cập arr[-1], chuẩn bị chèn key = ${keyItem.label} vào vị trí j + 1 = 0.`,
            resultSummary: null
          });
          break;
        }

        const currentLeft = slots[j];
        comparisons += 1;
        const shouldShift = currentLeft.value > keyItem.value;
        const isEqual = currentLeft.value === keyItem.value;
        const cmpText = `arr[${j}] > key → ${currentLeft.value} > ${keyItem.value} → ${shouldShift ? 'Đúng' : 'Sai'}`;

        steps.push({
          stepIndex: steps.length,
          phase: 'compare',
          activeLines: [6],
          passNum: i,
          i,
          j,
          keyItem: { ...keyItem, state: 'key' },
          arrJLabel: currentLeft.label,
          holeIndex: j + 1,
          insertPos: j + 1,
          sortedEnd: i - 1,
          comparisons,
          shifts,
          inserts,
          slots: cloneSlotItems(slots, { sortedEnd: i - 1, comparingIdx: j }),
          comparisonText: cmpText,
          comparisonOutcome: shouldShift ? 'shift' : 'stop',
          statusLabel: `So sánh arr[${j}] với key`,
          explanation: shouldShift
            ? `j = ${j}: so sánh arr[${j}] = ${formatItemNote(currentLeft)} với key = ${formatItemNote(keyItem)}. ${currentLeft.value} > ${keyItem.value} → Đúng → Chuẩn bị dịch ${currentLeft.label} từ vị trí ${j} sang vị trí ${j + 1}.`
            : isEqual
              ? `j = ${j}: so sánh arr[${j}] = ${formatItemNote(currentLeft)} với key = ${formatItemNote(keyItem)}. ${currentLeft.value} > ${keyItem.value} → Sai (hai giá trị bằng nhau nên không dịch, giữ nguyên ${currentLeft.label} trước ${keyItem.label}).`
              : shiftedInPass === 0
                ? `j = ${j}: so sánh arr[${j}] = ${formatItemNote(currentLeft)} với key = ${formatItemNote(keyItem)}. ${currentLeft.value} > ${keyItem.value} → Sai (${currentLeft.value} <= ${keyItem.value}). Key đã đúng vị trí nên không cần dịch phần tử nào!`
                : `j = ${j}: so sánh arr[${j}] = ${formatItemNote(currentLeft)} với key = ${formatItemNote(keyItem)}. ${currentLeft.value} > ${keyItem.value} → Sai (${currentLeft.value} <= ${keyItem.value}). Dừng dịch chuyển để chèn key vào sau arr[${j}].`,
          resultSummary: null
        });

        if (!shouldShift) {
          break;
        }

        // Shift element at j -> j + 1, then decrement j
        slots[j + 1] = currentLeft;
        slots[j] = null;
        shifts += 1;
        shiftedInPass += 1;
        const shiftedFrom = j;
        const shiftedTo = j + 1;
        j -= 1;

        steps.push({
          stepIndex: steps.length,
          phase: 'shift',
          activeLines: [7, 8],
          passNum: i,
          i,
          j,
          keyItem: { ...keyItem, state: 'key' },
          arrJLabel: j >= 0 ? slots[j].label : null,
          holeIndex: shiftedFrom,
          insertPos: j + 1,
          sortedEnd: i - 1,
          comparisons,
          shifts,
          inserts,
          slots: cloneSlotItems(slots, { sortedEnd: i - 1, shiftingIdx: shiftedTo }),
          comparisonText: `${currentLeft.value} > ${keyItem.value} → Dịch ${currentLeft.label} từ ${shiftedFrom} sang ${shiftedTo}`,
          comparisonOutcome: 'shift',
          statusLabel: `Dịch ${currentLeft.label} sang phải`,
          explanation:
            j < 0
              ? `Dịch ${currentLeft.label} từ vị trí ${shiftedFrom} sang vị trí ${shiftedTo} (arr[${shiftedTo}] = arr[${shiftedFrom}]) và giảm j xuống -1. Ô trống logic dịch sang chỉ số ${shiftedFrom}.`
              : `Dịch ${currentLeft.label} từ vị trí ${shiftedFrom} sang vị trí ${shiftedTo} (arr[${shiftedTo}] = arr[${shiftedFrom}]) và giảm j xuống ${j}. Ô trống logic dịch sang trái tới chỉ số ${shiftedFrom}.`,
          resultSummary: null
        });
      }

      const insertIdx = j + 1;
      slots[insertIdx] = keyItem;
      inserts += 1;

      steps.push({
        stepIndex: steps.length,
        phase: 'insert',
        activeLines: [10],
        passNum: i,
        i,
        j,
        keyItem: null,
        arrJLabel: j >= 0 ? slots[j].label : null,
        holeIndex: null,
        insertPos: insertIdx,
        sortedEnd: i,
        comparisons,
        shifts,
        inserts,
        slots: cloneSlotItems(slots, { sortedEnd: i, insertedIdx: insertIdx }),
        comparisonText: `arr[${insertIdx}] = ${keyItem.value}`,
        comparisonOutcome: 'insert',
        statusLabel: `Chèn key = ${keyItem.label} vào [${insertIdx}]`,
        explanation:
          shiftedInPass === 0
            ? `Chèn key = ${keyItem.label} lại vào vị trí j + 1 = ${insertIdx} (không có phần tử nào phải dịch). Danh sách hiện tại: ${formatValuesFromSlots(slots)}. Đoạn [0, ${i}] đã sắp xếp.`
            : `Chèn key = ${keyItem.label} vào vị trí j + 1 = ${insertIdx}. Danh sách hiện tại: ${formatValuesFromSlots(slots)}. Đoạn [0, ${i}] đã sắp xếp.`,
        resultSummary: null
      });
    }

    steps.push({
      stepIndex: steps.length,
      phase: 'done',
      activeLines: [12],
      passNum: null,
      i: null,
      j: null,
      keyItem: null,
      arrJLabel: null,
      holeIndex: null,
      insertPos: null,
      sortedEnd: n - 1,
      comparisons,
      shifts,
      inserts,
      slots: cloneSlotItems(slots, { allDone: true }),
      comparisonText: null,
      comparisonOutcome: null,
      statusLabel: 'Hoàn tất sắp xếp',
      explanation: `Toàn bộ danh sách đã được chèn đúng vị trí. Thực thi return arr → ${formatValuesFromSlots(slots)}.`,
      resultSummary: {
        headline: 'Hoàn tất sắp xếp!',
        detail: `Đã hoàn thành ${n - 1} lượt chèn để đưa danh sách về thứ tự tăng dần ${formatValuesFromSlots(slots)} với ${comparisons} lần so sánh giá trị, ${shifts} lần dịch chuyển sang phải và ${inserts} lần chèn.`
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
    buildInsertionSortTimeline
  };
});

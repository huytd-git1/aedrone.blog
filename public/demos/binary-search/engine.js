(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BinarySearchEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MAX_ELEMENTS = 20;

  const DEFAULT_DATA = {
    arr: [2, 5, 8, 12, 16, 23, 38, 56, 72, 91],
    target: 23
  };

  const QUICK_EXAMPLES = [
    {
      id: 'found',
      label: 'Tìm thấy',
      arr: [2, 5, 8, 12, 16, 23, 38, 56, 72, 91],
      target: 23
    },
    {
      id: 'not_found',
      label: 'Không tìm thấy',
      arr: [2, 5, 8, 12, 16, 23, 38, 56, 72, 91],
      target: 20
    },
    {
      id: 'single',
      label: 'Một phần tử',
      arr: [15],
      target: 15
    },
    {
      id: 'duplicates',
      label: 'Phần tử trùng nhau',
      arr: [2, 5, 8, 8, 8, 12, 16, 23],
      target: 8
    },
    {
      id: 'empty',
      label: 'Danh sách rỗng',
      arr: [],
      target: 23
    }
  ];

  const PYTHON_CODE_LINES = [
    { line: 1, text: 'def binary_search(arr, target):' },
    { line: 2, text: '    left = 0' },
    { line: 3, text: '    right = len(arr) - 1' },
    { line: 4, text: '' },
    { line: 5, text: '    while left <= right:' },
    { line: 6, text: '        mid = (left + right) // 2' },
    { line: 7, text: '' },
    { line: 8, text: '        if arr[mid] == target:' },
    { line: 9, text: '            return mid' },
    { line: 10, text: '        elif arr[mid] < target:' },
    { line: 11, text: '            left = mid + 1' },
    { line: 12, text: '        else:' },
    { line: 13, text: '            right = mid - 1' },
    { line: 14, text: '' },
    { line: 15, text: '    return -1' }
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
          error: 'Vui lòng không để dấu phẩy dư hoặc hai dấu phẩy liên tiếp (ví dụ hợp lệ: 2, 5, 8, 12).'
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

  function parseTargetInteger(raw) {
    const trimmed = String(raw ?? '').trim();
    if (trimmed === '') {
      return {
        ok: false,
        error: 'Vui lòng nhập giá trị cần tìm (một số nguyên).'
      };
    }
    if (!/^-?\d+$/.test(trimmed)) {
      return {
        ok: false,
        error: `Giá trị cần tìm “${trimmed}” không phải là số nguyên hợp lệ.`
      };
    }
    const num = Number(trimmed);
    if (!Number.isSafeInteger(num)) {
      return {
        ok: false,
        error: 'Giá trị cần tìm vượt quá giới hạn số nguyên an toàn.'
      };
    }
    return { ok: true, value: normalizeZero(num) };
  }

  function checkSortedAscending(arr) {
    for (let idx = 0; idx < arr.length - 1; idx += 1) {
      if (arr[idx] > arr[idx + 1]) {
        return {
          sorted: false,
          violationIndex: idx,
          error: `Danh sách chưa được sắp xếp tăng dần (arr[${idx}] = ${arr[idx]} > arr[${idx + 1}] = ${arr[idx + 1]}). Binary Search yêu cầu danh sách đã sắp xếp — hãy chỉnh lại hoặc nhấn nút “Sắp xếp tăng dần” trước khi chạy.`
        };
      }
    }
    return { sorted: true, violationIndex: -1, error: null };
  }

  function sortAscending(arr) {
    return arr.slice().sort((a, b) => a - b);
  }

  function createCellStates(length, left, right, mid, midState) {
    const states = new Array(length);
    for (let idx = 0; idx < length; idx += 1) {
      if (mid !== null && idx === mid && midState) {
        states[idx] = midState;
      } else if (left !== null && right !== null && idx >= left && idx <= right) {
        states[idx] = 'in_range';
      } else if (left === null && right === null) {
        states[idx] = 'in_range';
      } else {
        states[idx] = 'eliminated';
      }
    }
    return states;
  }

  function buildBinarySearchTimeline(inputArr, target, options = {}) {
    const arr = Array.isArray(inputArr) ? inputArr.slice() : [];
    const n = arr.length;
    const sortedNote = options.wasSortedManually
      ? ' (Đây là chỉ số trong danh sách sau khi đã sắp xếp tăng dần.)'
      : '';
    const steps = [];

    steps.push({
      stepIndex: 0,
      phase: 'idle',
      activeLines: [1],
      left: null,
      mid: null,
      right: null,
      arrMid: null,
      target,
      iterations: 0,
      remaining: n,
      cellStates: createCellStates(n, null, null, null, null),
      formulaText: null,
      comparisonText: null,
      comparisonOutcome: null,
      statusLabel: 'Chưa chạy',
      explanation:
        n === 0
          ? `Danh sách hiện đang rỗng []. Nhấn “Chạy” hoặc “Bước tiếp theo” để xem hàm binary_search([], ${target}) xử lý như thế nào.`
          : `Sẵn sàng tìm ${target} trong danh sách đã sắp xếp gồm ${n} phần tử. Nhấn “Chạy” hoặc “Bước tiếp theo” để bắt đầu.`,
      resultSummary: null
    });

    if (n === 0) {
      steps.push({
        stepIndex: 1,
        phase: 'not_found',
        activeLines: [15],
        left: 0,
        mid: null,
        right: -1,
        arrMid: null,
        target,
        iterations: 0,
        remaining: 0,
        cellStates: [],
        formulaText: 'left = 0, right = -1 → 0 <= -1 (Sai)',
        comparisonText: null,
        comparisonOutcome: null,
        statusLabel: 'Khoảng tìm kiếm rỗng – không tìm thấy – trả về -1',
        explanation:
          'Danh sách rỗng (len(arr) = 0) nên hàm khởi tạo left = 0 và right = -1. Điều kiện while left <= right (0 <= -1) sai ngay từ đầu, số vòng lặp bằng 0 và hàm trả về -1 ngay.',
        resultSummary: {
          found: false,
          index: -1,
          headline: 'Khoảng tìm kiếm rỗng – không tìm thấy – trả về -1',
          detail:
            'Danh sách rỗng có độ dài bằng 0 nên left = 0, right = -1. Điều kiện while left <= right không thỏa mãn, vòng lặp không chạy lần nào (số vòng lặp = 0) và hàm trả về -1 ngay lập tức.'
        }
      });
      return steps;
    }

    let left = 0;
    let right = n - 1;
    let iterations = 0;

    steps.push({
      stepIndex: steps.length,
      phase: 'init',
      activeLines: [2, 3],
      left,
      mid: null,
      right,
      arrMid: null,
      target,
      iterations,
      remaining: Math.max(0, right - left + 1),
      cellStates: createCellStates(n, left, right, null, null),
      formulaText: `left = ${left}, right = ${right}`,
      comparisonText: null,
      comparisonOutcome: null,
      statusLabel: `Khởi tạo [${left}, ${right}]`,
      explanation: `Khởi tạo left = 0 và right = len(arr) - 1 = ${right}. Khoảng tìm kiếm ban đầu là [${left}, ${right}] gồm ${n} phần tử.`,
      resultSummary: null
    });

    while (left <= right) {
      const remainingBefore = Math.max(0, right - left + 1);
      iterations += 1;

      steps.push({
        stepIndex: steps.length,
        phase: 'while_check',
        activeLines: [5],
        left,
        mid: null,
        right,
        arrMid: null,
        target,
        iterations,
        remaining: remainingBefore,
        cellStates: createCellStates(n, left, right, null, null),
        formulaText: `Kiểm tra: ${left} <= ${right} → Đúng`,
        comparisonText: null,
        comparisonOutcome: null,
        statusLabel: `Vòng lặp ${iterations}: xét [${left}, ${right}]`,
        explanation: `Vòng lặp thứ ${iterations}: kiểm tra điều kiện while left <= right → ${left} <= ${right} → Đúng. Tiếp tục tìm kiếm trong ${remainingBefore} phần tử từ chỉ số ${left} đến ${right}.`,
        resultSummary: null
      });

      const mid = Math.floor((left + right) / 2);
      const midValue = arr[mid];
      const midFormula = `mid = (${left} + ${right}) // 2 = ${mid}`;

      steps.push({
        stepIndex: steps.length,
        phase: 'calc_mid',
        activeLines: [6],
        left,
        mid,
        right,
        arrMid: midValue,
        target,
        iterations,
        remaining: remainingBefore,
        cellStates: createCellStates(n, left, right, mid, null),
        formulaText: midFormula,
        comparisonText: null,
        comparisonOutcome: null,
        statusLabel: `Tính mid = ${mid}`,
        explanation: `Tính phần tử giữa: ${midFormula} (phép chia lấy phần nguyên // trong Python). Giá trị tại giữa là arr[${mid}] = ${midValue}.`,
        resultSummary: null
      });

      if (midValue === target) {
        const cmpText = `arr[${mid}] = ${midValue} == ${target} (Đúng)`;
        steps.push({
          stepIndex: steps.length,
          phase: 'compare',
          activeLines: [8],
          left,
          mid,
          right,
          arrMid: midValue,
          target,
          iterations,
          remaining: remainingBefore,
          cellStates: createCellStates(n, left, right, mid, 'mid'),
          formulaText: midFormula,
          comparisonText: cmpText,
          comparisonOutcome: 'equal',
          statusLabel: `Khớp tại mid = ${mid}`,
          explanation: `Làm nổi bật arr[${mid}] = ${midValue} và so sánh với target = ${target}: ${cmpText}. Đã tìm thấy phần tử cần tìm ở vị trí giữa!`,
          resultSummary: null
        });

        const matchingIndices = [];
        for (let idx = 0; idx < n; idx += 1) {
          if (arr[idx] === target) matchingIndices.push(idx);
        }
        const hasDuplicates = matchingIndices.length > 1;
        const duplicateDetail = hasDuplicates
          ? ` Lưu ý về phần tử trùng nhau: giá trị ${target} xuất hiện tại các chỉ số [${matchingIndices.join(', ')}]. Binary Search trả về chỉ số ở giữa khớp đầu tiên gặp được (${mid}) — kết quả không nhất thiết là lần xuất hiện đầu tiên.`
          : '';

        const headline = `Tìm thấy ${target} tại chỉ số ${mid}`;
        steps.push({
          stepIndex: steps.length,
          phase: 'found',
          activeLines: [9],
          left,
          mid,
          right,
          arrMid: midValue,
          target,
          iterations,
          remaining: remainingBefore,
          cellStates: createCellStates(n, left, right, mid, 'found'),
          formulaText: `return ${mid}`,
          comparisonText: cmpText,
          comparisonOutcome: 'equal',
          statusLabel: headline,
          explanation: `Thực thi return ${mid} → ${headline}.${sortedNote}`,
          resultSummary: {
            found: true,
            index: mid,
            headline,
            detail: `Sau ${iterations} vòng lặp chia đôi phạm vi tìm kiếm, phần tử giữa arr[${mid}] = ${midValue} bằng đúng target = ${target}, nên hàm trả về chỉ số ${mid} và dừng ngay.${duplicateDetail}${sortedNote}`
          }
        });
        return steps;
      }

      if (midValue < target) {
        const cmpText = `arr[${mid}] = ${midValue} < ${target}`;
        steps.push({
          stepIndex: steps.length,
          phase: 'compare',
          activeLines: [10],
          left,
          mid,
          right,
          arrMid: midValue,
          target,
          iterations,
          remaining: remainingBefore,
          cellStates: createCellStates(n, left, right, mid, 'mid'),
          formulaText: midFormula,
          comparisonText: cmpText,
          comparisonOutcome: 'less',
          statusLabel: `arr[${mid}] < ${target}`,
          explanation: `Làm nổi bật arr[${mid}] = ${midValue}: arr[${mid}] == ${target} (Sai), kiểm tra elif arr[${mid}] < ${target} → ${midValue} < ${target} (Đúng). Vì danh sách đã sắp xếp tăng dần nên toàn bộ phần tử bên trái (từ ${left} đến ${mid}) đều nhỏ hơn ${target}.`,
          resultSummary: null
        });

        const prevLeft = left;
        const newLeft = mid + 1;
        const newRemaining = Math.max(0, right - newLeft + 1);
        left = newLeft;

        steps.push({
          stepIndex: steps.length,
          phase: 'update_bound',
          activeLines: [11],
          left,
          mid: null,
          right,
          arrMid: null,
          target,
          iterations,
          remaining: newRemaining,
          cellStates: createCellStates(n, left, right, null, null),
          formulaText: `Cập nhật: left = ${mid} + 1 = ${newLeft}`,
          comparisonText: null,
          comparisonOutcome: null,
          statusLabel: newRemaining > 0 ? `Thu hẹp còn [${left}, ${right}]` : 'Khoảng tìm kiếm rỗng',
          explanation:
            `Các phần tử từ chỉ số ${prevLeft} đến ${mid} đều nhỏ hơn ${target} (do danh sách đã sắp xếp tăng dần). Loại phần này và cập nhật left = ${newLeft}.` +
            (newRemaining > 0
              ? ` Khoảng tìm kiếm mới là [${left}, ${right}] (còn ${newRemaining} phần tử).`
              : ` Lúc này left = ${left} > right = ${right}, khoảng tìm kiếm còn 0 phần tử.`),
          resultSummary: null
        });
      } else {
        const cmpText = `arr[${mid}] = ${midValue} > ${target}`;
        steps.push({
          stepIndex: steps.length,
          phase: 'compare',
          activeLines: [12],
          left,
          mid,
          right,
          arrMid: midValue,
          target,
          iterations,
          remaining: remainingBefore,
          cellStates: createCellStates(n, left, right, mid, 'mid'),
          formulaText: midFormula,
          comparisonText: cmpText,
          comparisonOutcome: 'greater',
          statusLabel: `arr[${mid}] > ${target}`,
          explanation: `Làm nổi bật arr[${mid}] = ${midValue}: không bằng và không nhỏ hơn ${target}, nên rẽ vào nhánh else vì ${midValue} > ${target}. Do danh sách đã sắp xếp tăng dần, toàn bộ phần tử từ ${mid} đến ${right} đều lớn hơn ${target}.`,
          resultSummary: null
        });

        const prevRight = right;
        const newRight = mid - 1;
        const newRemaining = Math.max(0, newRight - left + 1);
        right = newRight;

        steps.push({
          stepIndex: steps.length,
          phase: 'update_bound',
          activeLines: [13],
          left,
          mid: null,
          right,
          arrMid: null,
          target,
          iterations,
          remaining: newRemaining,
          cellStates: createCellStates(n, left, right, null, null),
          formulaText: `Cập nhật: right = ${mid} - 1 = ${newRight}`,
          comparisonText: null,
          comparisonOutcome: null,
          statusLabel: newRemaining > 0 ? `Thu hẹp còn [${left}, ${right}]` : 'Khoảng tìm kiếm rỗng',
          explanation:
            `Các phần tử từ chỉ số ${mid} đến ${prevRight} đều lớn hơn ${target} (do danh sách đã sắp xếp tăng dần). Loại phần này và cập nhật right = ${newRight}.` +
            (newRemaining > 0
              ? ` Khoảng tìm kiếm mới là [${left}, ${right}] (còn ${newRemaining} phần tử).`
              : ` Lúc này left = ${left} > right = ${right}, khoảng tìm kiếm còn 0 phần tử.`),
          resultSummary: null
        });
      }
    }

    steps.push({
      stepIndex: steps.length,
      phase: 'while_exit',
      activeLines: [5],
      left,
      mid: null,
      right,
      arrMid: null,
      target,
      iterations,
      remaining: 0,
      cellStates: createCellStates(n, left, right, null, null),
      formulaText: `Kiểm tra: ${left} <= ${right} → Sai`,
      comparisonText: null,
      comparisonOutcome: null,
      statusLabel: 'Thoát vòng lặp (left > right)',
      explanation: `Kiểm tra điều kiện while left <= right → ${left} <= ${right} → Sai. Vì left > right nên khoảng tìm kiếm đã rỗng và vòng lặp kết thúc.`,
      resultSummary: null
    });

    const notFoundHeadline = 'Khoảng tìm kiếm rỗng – không tìm thấy – trả về -1';
    steps.push({
      stepIndex: steps.length,
      phase: 'not_found',
      activeLines: [15],
      left,
      mid: null,
      right,
      arrMid: null,
      target,
      iterations,
      remaining: 0,
      cellStates: createCellStates(n, left, right, null, null),
      formulaText: 'return -1',
      comparisonText: null,
      comparisonOutcome: null,
      statusLabel: notFoundHeadline,
      explanation: `Thực thi return -1 → ${notFoundHeadline}.`,
      resultSummary: {
        found: false,
        index: -1,
        headline: notFoundHeadline,
        detail: `Sau ${iterations} vòng lặp loại bỏ khoảng một nửa phạm vi tìm kiếm mỗi lần, hai biên đã vượt qua nhau (left = ${left} > right = ${right}, số phần tử còn lại = 0). Không tìm thấy ${target} trong danh sách nên hàm trả về -1.${sortedNote}`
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
    parseTargetInteger,
    checkSortedAscending,
    sortAscending,
    buildBinarySearchTimeline
  };
});

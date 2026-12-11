(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.QuickSortEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MAX_ELEMENTS = 14;

  const DEFAULT_DATA = {
    arr: [10, 7, 8, 9, 1, 5]
  };

  const QUICK_EXAMPLES = [
    { id: 'random', label: 'Ngẫu nhiên', isRandom: true },
    { id: 'sorted', label: 'Đã tăng dần', arr: [1, 5, 7, 8, 9, 10] },
    { id: 'descending', label: 'Giảm dần', arr: [10, 9, 8, 7, 5, 1] },
    { id: 'all_equal', label: 'Tất cả bằng nhau', arr: [5, 5, 5, 5, 5] },
    { id: 'duplicates', label: 'Phần tử trùng nhau', arr: [4, 4, 2] },
    { id: 'single', label: 'Một phần tử', arr: [7] },
    { id: 'empty', label: 'Danh sách rỗng', arr: [] }
  ];

  const PYTHON_CODE_LINES = [
    { line: 1, text: 'def partition(arr, low, high):' },
    { line: 2, text: '    pivot = arr[high]' },
    { line: 3, text: '    i = low - 1' },
    { line: 4, text: '' },
    { line: 5, text: '    for j in range(low, high):' },
    { line: 6, text: '        if arr[j] <= pivot:' },
    { line: 7, text: '            i += 1' },
    { line: 8, text: '            arr[i], arr[j] = arr[j], arr[i]' },
    { line: 9, text: '' },
    { line: 10, text: '    arr[i + 1], arr[high] = arr[high], arr[i + 1]' },
    { line: 11, text: '    return i + 1' },
    { line: 12, text: '' },
    { line: 13, text: 'def quick_sort(arr, low, high):' },
    { line: 14, text: '    if low < high:' },
    { line: 15, text: '        p = partition(arr, low, high)' },
    { line: 16, text: '        quick_sort(arr, low, p - 1)' },
    { line: 17, text: '        quick_sort(arr, p + 1, high)' },
    { line: 18, text: '' },
    { line: 19, text: '# Cách gọi:' },
    { line: 20, text: 'quick_sort(arr, 0, len(arr) - 1)' }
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
          error: 'Vui lòng không để dấu phẩy dư hoặc hai dấu phẩy liên tiếp (ví dụ hợp lệ: 10, 7, 8, 9, 1, 5).'
        };
      }
      for (const piece of sub.split(/\s+/)) {
        tokens.push(piece);
      }
    }

    if (tokens.length > MAX_ELEMENTS) {
      return {
        ok: false,
        error: `Vui lòng nhập tối đa ${MAX_ELEMENTS} phần tử để cây đệ quy hiển thị rõ ràng trên màn hình.`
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

  function formatValues(items) {
    return `[${items.map((x) => x.value).join(', ')}]`;
  }

  function formatItemNote(item) {
    return item.suffix ? `${item.value} (${item.label})` : `${item.value}`;
  }

  function cloneItemsWithStates(items, fixedPivots, ctx = {}) {
    const {
      low = null,
      high = null,
      i = null,
      j = null,
      pivotPos = null,
      comparingJ = null,
      swapPair = null,
      partitioning = false,
      allDone = false
    } = ctx;

    return items.map((item, idx) => {
      let state = 'outside';
      if (allDone || fixedPivots.has(idx)) {
        state = 'fixed';
      } else if (low !== null && high !== null && idx >= low && idx <= high) {
        if (swapPair && (idx === swapPair[0] || idx === swapPair[1])) {
          state = 'swapping';
        } else if (pivotPos !== null && idx === pivotPos) {
          state = 'pivot';
        } else if (comparingJ !== null && idx === comparingJ) {
          state = 'comparing';
        } else if (partitioning && i !== null && idx >= low && idx <= i) {
          state = 'le_pivot';
        } else if (partitioning && i !== null && j !== null && idx > i && idx < j) {
          state = 'gt_pivot';
        } else {
          state = 'unexamined';
        }
      }

      return {
        uid: item.uid,
        value: item.value,
        suffix: item.suffix,
        label: item.label,
        state,
        isPivotCell: pivotPos === idx && !allDone && !fixedPivots.has(idx)
      };
    });
  }

  function buildRegionsMeta(low, high, i, j, pivotItem, showRegions) {
    if (!showRegions || low === null || high === null || low >= high) {
      return null;
    }
    const leEnd = i;
    const leCount = Math.max(0, leEnd - low + 1);

    const gtStart = i + 1;
    const gtEnd = j !== null ? j - 1 : high - 1;
    const gtCount = j !== null ? Math.max(0, gtEnd - gtStart + 1) : 0;

    const unStart = j !== null ? j : low;
    const unEnd = high - 1;
    const unCount = j !== null ? Math.max(0, unEnd - unStart + 1) : high - low;

    return {
      le: { start: low, end: leEnd, count: leCount },
      gt: { start: gtStart, end: gtEnd, count: gtCount },
      unexamined: { start: unStart, end: unEnd, count: unCount },
      pivotIndex: high,
      pivotLabel: pivotItem ? pivotItem.label : '—'
    };
  }

  function buildQuickSortTimeline(inputArr) {
    const arr = Array.isArray(inputArr) ? inputArr.slice() : [];
    const n = arr.length;
    const items = createTaggedItems(arr);
    const fixedPivots = new Set();

    const treeNodes = new Map();
    let nextNodeSeq = 0;

    function createTreeNode(low, high, depth, parentId, role) {
      const id = `qnode-${nextNodeSeq}`;
      nextNodeSeq += 1;
      const sliceItems = low <= high ? items.slice(low, high + 1) : [];
      const node = {
        id,
        parentId,
        role, // 'root' | 'left' | 'right'
        low,
        high,
        depth,
        initialItems: sliceItems,
        finalItems: null,
        pivotIndex: null,
        pivotLabel: null,
        leftId: null,
        rightId: null
      };
      treeNodes.set(id, node);
      return node;
    }

    const nodeRuntime = new Map(); // id -> { visible, state, itemsSnapshot, pivotIndex, pivotLabel }
    const callStack = [];
    const steps = [];

    let partitions = 0;
    let comparisons = 0;
    let swaps = 0;

    function snapshotTree() {
      const snap = {};
      for (const [id, rt] of nodeRuntime.entries()) {
        snap[id] = {
          visible: rt.visible,
          state: rt.state,
          items: rt.itemsSnapshot ? rt.itemsSnapshot.slice() : [],
          pivotIndex: rt.pivotIndex,
          pivotLabel: rt.pivotLabel
        };
      }
      return snap;
    }

    function snapshotStack() {
      return callStack.map((f) => ({ ...f }));
    }

    function pushStep(payload) {
      steps.push({
        stepIndex: steps.length,
        phase: payload.phase,
        activeLines: payload.activeLines,
        low: payload.low ?? null,
        high: payload.high ?? null,
        i: payload.i ?? null,
        j: payload.j ?? null,
        pivotItem: payload.pivotItem ?? null,
        pivotPos: payload.pivotPos ?? null,
        p: payload.p ?? null,
        depth: payload.depth ?? null,
        partitions,
        comparisons,
        swaps,
        items: cloneItemsWithStates(items, fixedPivots, payload.ctx),
        regions: payload.regions ?? null,
        treeSnapshot: snapshotTree(),
        callStack: snapshotStack(),
        comparisonText: payload.comparisonText || null,
        comparisonOutcome: payload.comparisonOutcome || null,
        statusLabel: payload.statusLabel,
        explanation: payload.explanation,
        resultSummary: payload.resultSummary || null
      });
    }

    const rootNode = createTreeNode(0, n - 1, 0, null, 'root');
    nodeRuntime.set(rootNode.id, {
      visible: true,
      state: 'unvisited',
      itemsSnapshot: rootNode.initialItems.slice(),
      pivotIndex: null,
      pivotLabel: null
    });

    pushStep({
      phase: 'idle',
      activeLines: [20],
      low: null,
      high: null,
      depth: 0,
      ctx: { low: 0, high: n - 1 },
      statusLabel: 'Chưa chạy',
      explanation:
        n === 0
          ? 'Danh sách hiện đang rỗng []. Nhấn “Chạy” hoặc “Bước tiếp theo” để xem quick_sort(arr, 0, -1) xử lý như thế nào.'
          : n === 1
            ? `Danh sách chỉ có 1 phần tử [${items[0].label}]. Nhấn “Chạy” hoặc “Bước tiếp theo” để xem trường hợp cơ sở.`
            : `Sẵn sàng sắp xếp danh sách ${formatValues(items)} bằng Quick Sort (phân hoạch Lomuto, chọn phần tử cuối làm pivot). Nhấn “Chạy” hoặc “Bước tiếp theo” để bắt đầu.`
    });

    function runQuickSort(node) {
      const { id, low, high, depth } = node;
      const rt = nodeRuntime.get(id);
      rt.visible = true;
      rt.itemsSnapshot = low <= high ? items.slice(low, high + 1) : [];

      const frame = {
        id: `call-${id}`,
        nodeId: id,
        low,
        high,
        depth,
        label: `quick_sort(arr, ${low}, ${high})`,
        statusLabel: 'Đang phân hoạch'
      };
      callStack.push(frame);

      if (low >= high) {
        if (low === high && low >= 0 && low < n) {
          fixedPivots.add(low);
          rt.itemsSnapshot = [items[low]];
        } else {
          rt.itemsSnapshot = [];
        }
        rt.state = 'done';
        frame.statusLabel = 'Hoàn tất';

        pushStep({
          phase: 'base_case',
          activeLines: [13, 14],
          low,
          high,
          depth,
          ctx: { low, high },
          statusLabel: low === high ? `Đoạn 1 phần tử [${low}]` : `Đoạn rỗng [${low}, ${high}]`,
          explanation:
            low === high
              ? `Đoạn một phần tử tại chỉ số ${low} (${items[low].label}): điều kiện low < high (${low} < ${high}) sai nên trả về ngay, không phân hoạch.`
              : `Đoạn rỗng (low = ${low}, high = ${high}): điều kiện ${low} < ${high} sai nên trả về ngay, không truy cập phần tử.`
        });

        callStack.pop();
        return;
      }

      rt.state = 'active';
      frame.statusLabel = 'Đang phân hoạch';

      pushStep({
        phase: 'call_enter',
        activeLines: [14, 15],
        low,
        high,
        depth,
        ctx: { low, high },
        statusLabel: `Xử lý đoạn [${low}, ${high}]`,
        explanation: `Gọi quick_sort(arr, ${low}, ${high}): vì ${low} < ${high} đúng, gọi partition(arr, ${low}, ${high}).`
      });

      // Partition Lomuto
      partitions += 1;
      const pivotItem = items[high];
      let i = low - 1;

      pushStep({
        phase: 'choose_pivot',
        activeLines: [1, 2, 3],
        low,
        high,
        i,
        pivotItem,
        pivotPos: high,
        depth,
        ctx: { low, high, i, pivotPos: high, partitioning: true },
        regions: buildRegionsMeta(low, high, i, low, pivotItem, true),
        statusLabel: `Chọn pivot = ${pivotItem.label}`,
        explanation: `Đang xử lý đoạn [${low}, ${high}]. Chọn pivot = arr[${high}] = ${pivotItem.label}. Khởi tạo i = ${i}` + (i < low ? ' (vùng <= pivot đang rỗng).' : '.')
      });

      for (let j = low; j < high; j += 1) {
        const jItem = items[j];
        comparisons += 1;
        const isLE = jItem.value <= pivotItem.value;
        const cmpText = `arr[${j}] <= pivot → ${jItem.value} <= ${pivotItem.value} → ${isLE ? 'Đúng' : 'Sai'}`;

        pushStep({
          phase: 'compare',
          activeLines: [5, 6],
          low,
          high,
          i,
          j,
          pivotItem,
          pivotPos: high,
          depth,
          ctx: { low, high, i, j, pivotPos: high, comparingJ: j, partitioning: true },
          regions: buildRegionsMeta(low, high, i, j, pivotItem, true),
          comparisonText: cmpText,
          comparisonOutcome: isLE ? 'le' : 'gt',
          statusLabel: `Xét j = ${j}`,
          explanation: isLE
            ? `j = ${j}: ${jItem.value} <= ${pivotItem.value} → Đúng → Chuẩn bị tăng i và đưa ${formatItemNote(jItem)} vào vùng <= pivot.`
            : `j = ${j}: ${jItem.value} <= ${pivotItem.value} → Sai → Giữ nguyên i (${jItem.value} thuộc vùng > pivot).`
        });

        if (isLE) {
          i += 1;
          const sameIndex = i === j;

          pushStep({
            phase: 'inc_i',
            activeLines: [7],
            low,
            high,
            i,
            j,
            pivotItem,
            pivotPos: high,
            depth,
            ctx: {
              low,
              high,
              i,
              j,
              pivotPos: high,
              comparingJ: sameIndex ? j : null,
              swapPair: sameIndex ? null : [i, j],
              partitioning: true
            },
            regions: buildRegionsMeta(low, high, i, j + 1, pivotItem, true),
            comparisonText: sameIndex
              ? `Tăng i lên ${i} (i == j)`
              : `Tăng i lên ${i} → Chuẩn bị đổi chỗ arr[${i}] và arr[${j}]`,
            comparisonOutcome: sameIndex ? 'same' : 'swap',
            statusLabel: `Tăng i lên ${i}`,
            explanation: sameIndex
              ? `Tăng i lên ${i}. Vì i == j (${i}), phần tử ${jItem.label} đã ở đúng vùng <= pivot.`
              : `Tăng i lên ${i}. Chuẩn bị hoán đổi arr[${i}] = ${items[i].label} với arr[${j}] = ${items[j].label}.`
          });

          if (!sameIndex) {
            const leftVal = items[i];
            const rightVal = items[j];
            items[i] = rightVal;
            items[j] = leftVal;
            swaps += 1;

            pushStep({
              phase: 'swap_ij',
              activeLines: [8],
              low,
              high,
              i,
              j,
              pivotItem,
              pivotPos: high,
              depth,
              ctx: {
                low,
                high,
                i,
                j,
                pivotPos: high,
                swapPair: [i, j],
                partitioning: true
              },
              regions: buildRegionsMeta(low, high, i, j + 1, pivotItem, true),
              comparisonText: `Hoán đổi arr[${i}] với arr[${j}] → ${formatValues(items)}`,
              comparisonOutcome: 'swap',
              statusLabel: `Hoán đổi [${i}] ↔ [${j}]`,
              explanation: `Hoán đổi arr[${i}] = ${leftVal.label} với arr[${j}] = ${rightVal.label}. Danh sách hiện tại: ${formatValues(items)}.`
            });
          } else {
            pushStep({
              phase: 'swap_same',
              activeLines: [8],
              low,
              high,
              i,
              j,
              pivotItem,
              pivotPos: high,
              depth,
              ctx: {
                low,
                high,
                i,
                j,
                pivotPos: high,
                partitioning: true
              },
              regions: buildRegionsMeta(low, high, i, j + 1, pivotItem, true),
              comparisonText: `arr[${i}], arr[${j}] cùng vị trí ${i} → Không đổi chỗ`,
              comparisonOutcome: 'same',
              statusLabel: `Giữ nguyên tại [${i}]`,
              explanation: `Phần tử đã ở đúng vùng, không cần đổi chỗ (gán cùng một vị trí ${i} nên không tăng số lần đổi chỗ).`
            });
          }
        }
      }

      const p = i + 1;
      const pivotSameSpot = p === high;

      if (!pivotSameSpot) {
        const targetAtP = items[p];
        pushStep({
          phase: 'prepare_pivot_swap',
          activeLines: [10],
          low,
          high,
          i,
          pivotItem,
          pivotPos: high,
          p: null,
          depth,
          ctx: {
            low,
            high,
            i,
            j: high,
            pivotPos: high,
            swapPair: [p, high],
            partitioning: true
          },
          regions: buildRegionsMeta(low, high, i, high, pivotItem, true),
          comparisonText: `Kết thúc duyệt → Chuẩn bị hoán đổi pivot ${pivotItem.label} với arr[${p}] = ${targetAtP.label}`,
          comparisonOutcome: 'swap',
          statusLabel: `Đưa pivot về p = ${p}`,
          explanation: `Kết thúc duyệt. Chuẩn bị hoán đổi pivot ${pivotItem.label} (tại chỉ số ${high}) với arr[${p}] = ${targetAtP.label} để đưa pivot về vị trí p = ${p}.`
        });

        items[p] = pivotItem;
        items[high] = targetAtP;
        swaps += 1;
      }

      fixedPivots.add(p);
      rt.itemsSnapshot = items.slice(low, high + 1);
      rt.pivotIndex = p;
      rt.pivotLabel = pivotItem.label;
      rt.state = 'waiting';

      // Create left & right tree nodes now that p is known
      const leftChild = createTreeNode(low, p - 1, depth + 1, id, 'left');
      const rightChild = createTreeNode(p + 1, high, depth + 1, id, 'right');
      node.leftId = leftChild.id;
      node.rightId = rightChild.id;
      nodeRuntime.set(leftChild.id, {
        visible: true,
        state: 'unvisited',
        itemsSnapshot: leftChild.initialItems.slice(),
        pivotIndex: null,
        pivotLabel: null
      });
      nodeRuntime.set(rightChild.id, {
        visible: true,
        state: 'unvisited',
        itemsSnapshot: rightChild.initialItems.slice(),
        pivotIndex: null,
        pivotLabel: null
      });

      pushStep({
        phase: 'place_pivot',
        activeLines: [10, 11],
        low,
        high,
        i,
        pivotItem,
        pivotPos: p,
        p,
        depth,
        ctx: { low, high, i, pivotPos: p },
        comparisonText: `Pivot ${pivotItem.label} cố định tại p = ${p}`,
        comparisonOutcome: 'fixed',
        statusLabel: `Pivot cố định tại p = ${p}`,
        explanation: pivotSameSpot
          ? `Kết thúc duyệt. Vì i + 1 == high (${p}), pivot ${pivotItem.label} đã ở sẵn vị trí cuối cùng p = ${p} (không tăng số lần đổi chỗ). Hai đoạn con [${low}, ${p - 1}] và [${p + 1}, ${high}] sẽ được xử lý tiếp.`
          : `Danh sách sau phân hoạch: ${formatValues(items)}. Pivot ${pivotItem.label} đã ở đúng vị trí p = ${p}. Hai đoạn con vẫn cần được xử lý.`
      });

      // Recurse left [low, p - 1]
      frame.statusLabel = 'Chờ nhánh trái';
      pushStep({
        phase: 'enter_left',
        activeLines: [16],
        low,
        high,
        pivotItem,
        p,
        depth,
        ctx: { low, high },
        statusLabel: `Gọi nhánh trái [${low}, ${p - 1}]`,
        explanation: `Gọi đệ quy cho đoạn trái quick_sort(arr, ${low}, ${p - 1}) (không bao gồm pivot tại p = ${p}).`
      });
      runQuickSort(leftChild);

      // Recurse right [p + 1, high]
      frame.statusLabel = 'Chờ nhánh phải';
      rt.state = 'active';
      pushStep({
        phase: 'enter_right',
        activeLines: [17],
        low,
        high,
        pivotItem,
        p,
        depth,
        ctx: { low, high },
        statusLabel: `Gọi nhánh phải [${p + 1}, ${high}]`,
        explanation: `Đã hoàn tất đoạn trái [${low}, ${p - 1}]. Tiếp tục gọi đệ quy cho đoạn phải quick_sort(arr, ${p + 1}, ${high}).`
      });
      rt.state = 'waiting';
      runQuickSort(rightChild);

      rt.itemsSnapshot = items.slice(low, high + 1);
      rt.state = 'done';
      frame.statusLabel = 'Hoàn tất';
      callStack.pop();
    }

    runQuickSort(rootNode);

    const hadInstability = (() => {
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

    const stabilityNote = hadInstability
      ? ` Lưu ý tính không ổn định: thứ tự phần tử trùng nhau đã thay đổi (${items.map((x) => x.label).join(', ')}).`
      : '';

    pushStep({
      phase: 'done',
      activeLines: [20],
      low: null,
      high: null,
      depth: 0,
      ctx: { allDone: true },
      statusLabel: 'Hoàn tất sắp xếp',
      explanation: `Toàn bộ lời gọi đệ quy đã kết thúc. Danh sách đã sắp xếp tăng dần: ${formatValues(items)}.`,
      resultSummary: {
        headline: 'Hoàn tất sắp xếp!',
        detail:
          n <= 1
            ? `Danh sách ${formatValues(items)} có tối đa 1 phần tử nên trả về ngay với 0 lần phân hoạch, 0 lần so sánh và 0 lần đổi chỗ.`
            : `Đã sắp xếp tăng dần: ${formatValues(items)} sau ${partitions} lần phân hoạch, ${comparisons} lần so sánh giá trị với pivot và ${swaps} lần đổi chỗ giữa hai vị trí khác nhau.${stabilityNote}`
      }
    });

    return {
      rootId: rootNode.id,
      nodes: treeNodes,
      steps
    };
  }

  return {
    MAX_ELEMENTS,
    DEFAULT_DATA,
    QUICK_EXAMPLES,
    PYTHON_CODE_LINES,
    parseIntegerList,
    generateRandomArray,
    createTaggedItems,
    buildQuickSortTimeline
  };
});

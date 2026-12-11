(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MergeSortEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MAX_ELEMENTS = 16;

  const DEFAULT_DATA = {
    arr: [38, 27, 43, 3, 9, 82, 10]
  };

  const QUICK_EXAMPLES = [
    { id: 'random', label: 'Ngẫu nhiên', isRandom: true },
    { id: 'sorted', label: 'Đã tăng dần', arr: [3, 9, 10, 27, 38, 43, 82] },
    { id: 'descending', label: 'Giảm dần', arr: [82, 43, 38, 27, 10, 9, 3] },
    { id: 'duplicates', label: 'Phần tử trùng nhau', arr: [4, 2, 4, 1] },
    { id: 'single', label: 'Một phần tử', arr: [7] },
    { id: 'empty', label: 'Danh sách rỗng', arr: [] }
  ];

  const PYTHON_CODE_LINES = [
    { line: 1, text: 'def merge_sort(arr):' },
    { line: 2, text: '    if len(arr) <= 1:' },
    { line: 3, text: '        return arr[:]' },
    { line: 4, text: '' },
    { line: 5, text: '    mid = len(arr) // 2' },
    { line: 6, text: '    left = merge_sort(arr[:mid])' },
    { line: 7, text: '    right = merge_sort(arr[mid:])' },
    { line: 8, text: '' },
    { line: 9, text: '    return merge(left, right)' },
    { line: 10, text: '' },
    { line: 11, text: 'def merge(left, right):' },
    { line: 12, text: '    result = []' },
    { line: 13, text: '    i = 0' },
    { line: 14, text: '    j = 0' },
    { line: 15, text: '' },
    { line: 16, text: '    while i < len(left) and j < len(right):' },
    { line: 17, text: '        if left[i] <= right[j]:' },
    { line: 18, text: '            result.append(left[i])' },
    { line: 19, text: '            i += 1' },
    { line: 20, text: '        else:' },
    { line: 21, text: '            result.append(right[j])' },
    { line: 22, text: '            j += 1' },
    { line: 23, text: '' },
    { line: 24, text: '    while i < len(left):' },
    { line: 25, text: '        result.append(left[i])' },
    { line: 26, text: '        i += 1' },
    { line: 27, text: '' },
    { line: 28, text: '    while j < len(right):' },
    { line: 29, text: '        result.append(right[j])' },
    { line: 30, text: '        j += 1' },
    { line: 31, text: '' },
    { line: 32, text: '    return result' }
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
          error: 'Vui lòng không để dấu phẩy dư hoặc hai dấu phẩy liên tiếp (ví dụ hợp lệ: 38, 27, 43, 3, 9, 82, 10).'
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

  function generateRandomArray(length = 7, rng = Math.random) {
    const arr = [];
    for (let k = 0; k < length; k += 1) {
      const val = Math.floor(rng() * 51) - 5;
      arr.push(normalizeZero(val));
    }
    const alreadySorted = arr.every((v, idx) => idx === 0 || arr[idx - 1] <= v);
    if (alreadySorted && arr.length >= 2) {
      const tmp = arr[0];
      arr[0] = arr[arr.length - 1];
      arr[arr.length - 1] = tmp;
      if (arr[0] === arr[arr.length - 1]) {
        arr[0] += 5;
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

  function formatLabels(items) {
    return `[${items.map((x) => x.label).join(', ')}]`;
  }

  function formatItemNote(item) {
    return item.suffix ? `${item.value} (${item.label})` : `${item.value}`;
  }

  function buildTreeSkeleton(taggedItems) {
    const nodes = new Map();
    let nextId = 0;

    function createNode(items, depth, parentId) {
      const id = `node-${nextId}`;
      nextId += 1;
      const isLeaf = items.length <= 1;
      const mid = isLeaf ? null : Math.floor(items.length / 2);
      const node = {
        id,
        parentId,
        depth,
        initialItems: items.slice(),
        mid,
        leftId: null,
        rightId: null
      };
      nodes.set(id, node);
      if (!isLeaf) {
        node.leftId = createNode(items.slice(0, mid), depth + 1, id);
        node.rightId = createNode(items.slice(mid), depth + 1, id);
      }
      return id;
    }

    const rootId = createNode(taggedItems, 0, null);
    return { rootId, nodes };
  }

  function cloneTreeSnapshot(nodeStates, nodeSortedMap) {
    const snapshot = {};
    for (const [id, st] of nodeStates.entries()) {
      snapshot[id] = {
        state: st,
        sortedItems: nodeSortedMap.has(id) ? nodeSortedMap.get(id).slice() : null
      };
    }
    return snapshot;
  }

  function cloneStack(callStack) {
    return callStack.map((frame) => ({ ...frame }));
  }

  function cloneMergeWorkspace(ws) {
    if (!ws) return null;
    return {
      nodeId: ws.nodeId,
      depth: ws.depth,
      left: ws.left.slice(),
      right: ws.right.slice(),
      result: ws.result.slice(),
      i: ws.i,
      j: ws.j,
      comparePair: ws.comparePair ? { ...ws.comparePair } : null,
      selectedSide: ws.selectedSide || null,
      selectedIdx: ws.selectedIdx ?? null,
      justAppended: Boolean(ws.justAppended),
      finished: Boolean(ws.finished)
    };
  }

  function buildMergeSortTimeline(inputArr) {
    const arr = Array.isArray(inputArr) ? inputArr.slice() : [];
    const n = arr.length;
    const baseItems = createTaggedItems(arr);
    const { rootId, nodes } = buildTreeSkeleton(baseItems);

    const nodeStates = new Map();
    const nodeSortedMap = new Map();
    for (const id of nodes.keys()) {
      nodeStates.set(id, 'unvisited');
    }

    const callStack = [];
    const steps = [];
    let comparisons = 0;
    let appends = 0;

    function pushStep(payload) {
      steps.push({
        stepIndex: steps.length,
        phase: payload.phase,
        stageLabel: payload.stageLabel,
        activeLines: payload.activeLines,
        activeNodeId: payload.activeNodeId,
        sublistLabel: payload.sublistLabel,
        depth: payload.depth,
        mergeWorkspace: cloneMergeWorkspace(payload.mergeWorkspace),
        comparisons,
        appends,
        treeSnapshot: cloneTreeSnapshot(nodeStates, nodeSortedMap),
        callStack: cloneStack(callStack),
        comparisonText: payload.comparisonText || null,
        comparisonOutcome: payload.comparisonOutcome || null,
        statusLabel: payload.statusLabel,
        explanation: payload.explanation,
        resultSummary: payload.resultSummary || null
      });
    }

    pushStep({
      phase: 'idle',
      stageLabel: 'Chưa chạy',
      activeLines: [1],
      activeNodeId: null,
      sublistLabel: formatLabels(baseItems),
      depth: 0,
      mergeWorkspace: null,
      statusLabel: 'Chưa chạy',
      explanation:
        n === 0
          ? 'Danh sách hiện đang rỗng []. Nhấn “Chạy” hoặc “Bước tiếp theo” để xem hàm merge_sort([]) xử lý như thế nào.'
          : n === 1
            ? `Danh sách chỉ có 1 phần tử ${formatLabels(baseItems)}. Nhấn “Chạy” hoặc “Bước tiếp theo” để xem trường hợp cơ sở.`
            : `Sẵn sàng sắp xếp danh sách ${formatValues(baseItems)} (${n} phần tử) bằng Merge Sort. Nhấn “Chạy” hoặc “Bước tiếp theo” để bắt đầu ở nút gốc (độ sâu 0).`
    });

    function runNode(nodeId) {
      const node = nodes.get(nodeId);
      const items = node.initialItems;
      const depth = node.depth;
      const frame = {
        id: `call-${nodeId}`,
        nodeId,
        fn: 'merge_sort',
        label: `merge_sort(${formatValues(items)})`,
        depth,
        status: 'active',
        waitingFor: 'Đang thực thi'
      };
      callStack.push(frame);
      nodeStates.set(nodeId, 'active');

      if (items.length <= 1) {
        const sortedCopy = items.slice();
        nodeSortedMap.set(nodeId, sortedCopy);
        nodeStates.set(nodeId, depth === 0 ? 'final' : 'sorted');

        pushStep({
          phase: 'base_case',
          stageLabel: 'Trả về',
          activeLines: [2, 3],
          activeNodeId: nodeId,
          sublistLabel: formatLabels(items),
          depth,
          mergeWorkspace: null,
          statusLabel: `Trường hợp cơ sở (độ sâu ${depth})`,
          explanation: `Độ sâu ${depth}: Xét ${formatLabels(items)}. Danh sách có tối đa một phần tử nên đã có thứ tự — trả về ngay.`
        });

        callStack.pop();
        return sortedCopy;
      }

      const mid = node.mid;
      const leftNode = nodes.get(node.leftId);
      const rightNode = nodes.get(node.rightId);

      pushStep({
        phase: 'split',
        stageLabel: 'Chia',
        activeLines: [5, 6],
        activeNodeId: nodeId,
        sublistLabel: formatLabels(items),
        depth,
        mergeWorkspace: null,
        statusLabel: `Chia tại mid = ${mid}`,
        explanation: `Chia ${formatValues(items)} tại mid = ${mid}. Nửa trái: ${formatValues(leftNode.initialItems)}; nửa phải: ${formatValues(rightNode.initialItems)}. Xử lý nửa trái trước.`
      });

      frame.status = 'waiting';
      frame.waitingFor = 'Chờ nhánh trái';
      nodeStates.set(nodeId, 'waiting');
      const leftSorted = runNode(node.leftId);

      frame.status = 'active';
      frame.waitingFor = 'Chuẩn bị nhánh phải';
      nodeStates.set(nodeId, 'active');

      pushStep({
        phase: 'enter_right',
        stageLabel: 'Chia',
        activeLines: [7],
        activeNodeId: nodeId,
        sublistLabel: formatLabels(items),
        depth,
        mergeWorkspace: null,
        statusLabel: `Xử lý nửa phải (độ sâu ${depth})`,
        explanation: `Đã nhận kết quả nửa trái ${formatValues(leftSorted)}. Tiếp tục gọi đệ quy cho nửa phải ${formatValues(rightNode.initialItems)}.`
      });

      frame.status = 'waiting';
      frame.waitingFor = 'Chờ nhánh phải';
      nodeStates.set(nodeId, 'waiting');
      const rightSorted = runNode(node.rightId);

      // Now merge(leftSorted, rightSorted)
      frame.status = 'waiting';
      frame.waitingFor = 'Đang gọi merge(...)';
      nodeStates.set(nodeId, 'active');

      const mergeFrame = {
        id: `merge-${nodeId}`,
        nodeId,
        fn: 'merge',
        label: `merge(${formatValues(leftSorted)}, ${formatValues(rightSorted)})`,
        depth,
        status: 'active',
        waitingFor: 'Đang trộn'
      };
      callStack.push(mergeFrame);

      const result = [];
      let i = 0;
      let j = 0;

      pushStep({
        phase: 'merge_init',
        stageLabel: 'Trộn',
        activeLines: [9, 11, 12, 13, 14],
        activeNodeId: nodeId,
        sublistLabel: `${formatLabels(leftSorted)} + ${formatLabels(rightSorted)}`,
        depth,
        mergeWorkspace: {
          nodeId,
          depth,
          left: leftSorted,
          right: rightSorted,
          result,
          i,
          j
        },
        statusLabel: `Bắt đầu trộn (độ sâu ${depth})`,
        explanation: `Cả hai nhánh đều đã sắp xếp. Gọi merge(${formatValues(leftSorted)}, ${formatValues(rightSorted)}): khởi tạo result = [], i = 0, j = 0.`
      });

      while (i < leftSorted.length && j < rightSorted.length) {
        const lItem = leftSorted[i];
        const rItem = rightSorted[j];
        comparisons += 1;
        const takeLeft = lItem.value <= rItem.value;
        const isEqual = lItem.value === rItem.value;
        const cmpText = `left[${i}] <= right[${j}] → ${lItem.value} <= ${rItem.value} → ${takeLeft ? 'Đúng' : 'Sai'}`;

        pushStep({
          phase: 'merge_compare',
          stageLabel: 'Trộn',
          activeLines: [16, 17],
          activeNodeId: nodeId,
          sublistLabel: `${formatLabels(leftSorted)} + ${formatLabels(rightSorted)}`,
          depth,
          mergeWorkspace: {
            nodeId,
            depth,
            left: leftSorted,
            right: rightSorted,
            result,
            i,
            j,
            comparePair: { leftIdx: i, rightIdx: j }
          },
          comparisonText: cmpText,
          comparisonOutcome: takeLeft ? 'left' : 'right',
          statusLabel: `So sánh ${lItem.value} <= ${rItem.value}`,
          explanation: isEqual
            ? `So sánh ${lItem.value} (${lItem.label}) <= ${rItem.value} (${rItem.label}) → Đúng. Hai giá trị bằng nhau nên ưu tiên chọn phần tử bên trái (${lItem.label}) trước để giữ tính ổn định.`
            : takeLeft
              ? `So sánh ${lItem.value} <= ${rItem.value} → Đúng → Chuẩn bị thêm ${lItem.label} từ left vào result.`
              : `So sánh ${lItem.value} <= ${rItem.value} → Sai → Chuẩn bị thêm ${rItem.label} từ right vào result.`
        });

        if (takeLeft) {
          const pickedIdx = i;
          result.push(lItem);
          appends += 1;
          i += 1;

          pushStep({
            phase: 'merge_append',
            stageLabel: 'Trộn',
            activeLines: [18, 19],
            activeNodeId: nodeId,
            sublistLabel: `${formatLabels(leftSorted)} + ${formatLabels(rightSorted)}`,
            depth,
            mergeWorkspace: {
              nodeId,
              depth,
              left: leftSorted,
              right: rightSorted,
              result,
              i,
              j,
              selectedSide: 'left',
              selectedIdx: pickedIdx,
              justAppended: true
            },
            comparisonText: `${lItem.value} <= ${rItem.value} → Đúng → Thêm ${lItem.label}`,
            comparisonOutcome: 'append',
            statusLabel: `Thêm ${lItem.label} vào result`,
            explanation:
              `Thêm ${formatItemNote(lItem)} (left[${pickedIdx}]) vào result và tăng i lên ${i}.` +
              (i >= leftSorted.length ? ' Danh sách bên trái đã hết phần tử.' : '')
          });
        } else {
          const pickedIdx = j;
          result.push(rItem);
          appends += 1;
          j += 1;

          pushStep({
            phase: 'merge_append',
            stageLabel: 'Trộn',
            activeLines: [21, 22],
            activeNodeId: nodeId,
            sublistLabel: `${formatLabels(leftSorted)} + ${formatLabels(rightSorted)}`,
            depth,
            mergeWorkspace: {
              nodeId,
              depth,
              left: leftSorted,
              right: rightSorted,
              result,
              i,
              j,
              selectedSide: 'right',
              selectedIdx: pickedIdx,
              justAppended: true
            },
            comparisonText: `${lItem.value} <= ${rItem.value} → Sai → Thêm ${rItem.label}`,
            comparisonOutcome: 'append',
            statusLabel: `Thêm ${rItem.label} vào result`,
            explanation:
              `Thêm ${formatItemNote(rItem)} (right[${pickedIdx}]) vào result và tăng j lên ${j}.` +
              (j >= rightSorted.length ? ' Danh sách bên phải đã hết phần tử.' : '')
          });
        }
      }

      while (i < leftSorted.length) {
        const pickedIdx = i;
        const lItem = leftSorted[i];
        result.push(lItem);
        appends += 1;
        i += 1;

        pushStep({
          phase: 'merge_append_rest',
          stageLabel: 'Trộn',
          activeLines: [24, 25, 26],
          activeNodeId: nodeId,
          sublistLabel: `${formatLabels(leftSorted)} + ${formatLabels(rightSorted)}`,
          depth,
          mergeWorkspace: {
            nodeId,
            depth,
            left: leftSorted,
            right: rightSorted,
            result,
            i,
            j,
            selectedSide: 'left',
            selectedIdx: pickedIdx,
            justAppended: true
          },
          comparisonText: `Bên phải đã hết → Sao chép phần còn lại: ${lItem.label}`,
          comparisonOutcome: 'append',
          statusLabel: `Thêm phần còn lại: ${lItem.label}`,
          explanation: `Danh sách bên phải đã hết phần tử. Thêm phần tử còn lại từ bên trái: ${lItem.label} vào result mà không cần so sánh giá trị thêm (i = ${i}).`
        });
      }

      while (j < rightSorted.length) {
        const pickedIdx = j;
        const rItem = rightSorted[j];
        result.push(rItem);
        appends += 1;
        j += 1;

        pushStep({
          phase: 'merge_append_rest',
          stageLabel: 'Trộn',
          activeLines: [28, 29, 30],
          activeNodeId: nodeId,
          sublistLabel: `${formatLabels(leftSorted)} + ${formatLabels(rightSorted)}`,
          depth,
          mergeWorkspace: {
            nodeId,
            depth,
            left: leftSorted,
            right: rightSorted,
            result,
            i,
            j,
            selectedSide: 'right',
            selectedIdx: pickedIdx,
            justAppended: true
          },
          comparisonText: `Bên trái đã hết → Sao chép phần còn lại: ${rItem.label}`,
          comparisonOutcome: 'append',
          statusLabel: `Thêm phần còn lại: ${rItem.label}`,
          explanation: `Danh sách bên trái đã hết phần tử. Thêm phần tử còn lại từ bên phải: ${rItem.label} vào result mà không cần so sánh giá trị thêm (j = ${j}).`
        });
      }

      const sortedCopy = result.slice();
      nodeSortedMap.set(nodeId, sortedCopy);
      nodeStates.set(nodeId, depth === 0 ? 'final' : 'sorted');

      pushStep({
        phase: 'merge_return',
        stageLabel: 'Trả về',
        activeLines: [32, 9],
        activeNodeId: nodeId,
        sublistLabel: formatLabels(sortedCopy),
        depth,
        mergeWorkspace: {
          nodeId,
          depth,
          left: leftSorted,
          right: rightSorted,
          result: sortedCopy,
          i,
          j,
          finished: true
        },
        comparisonText: `Kết quả trộn: ${formatValues(sortedCopy)}`,
        comparisonOutcome: 'done',
        statusLabel: `Trả về ${formatValues(sortedCopy)}`,
        explanation:
          depth === 0
            ? `Kết quả trộn tại nút gốc: ${formatValues(sortedCopy)}. Toàn bộ danh sách đã được sắp xếp!`
            : `Kết quả trộn: ${formatValues(sortedCopy)}. Trả danh sách có thứ tự này về nút cha ở độ sâu ${depth - 1}.`
      });

      callStack.pop(); // pop merge
      callStack.pop(); // pop merge_sort
      return sortedCopy;
    }

    const finalSorted = runNode(rootId);

    pushStep({
      phase: 'done',
      stageLabel: 'Trả về',
      activeLines: [n <= 1 ? 3 : 9],
      activeNodeId: rootId,
      sublistLabel: formatLabels(finalSorted),
      depth: 0,
      mergeWorkspace: null,
      statusLabel: 'Hoàn tất sắp xếp',
      explanation: `Merge Sort đã hoàn tất. Kết quả cuối cùng: ${formatValues(finalSorted)}.`,
      resultSummary: {
        headline: 'Hoàn tất sắp xếp!',
        detail:
          n <= 1
            ? `Danh sách ${formatValues(finalSorted)} có tối đa 1 phần tử nên trả về ngay với 0 lần so sánh và 0 lần thêm vào result.`
            : `Đã chia nhỏ và trộn tuần tự từ các danh sách con để thu được kết quả tăng dần: ${formatValues(finalSorted)} sau ${comparisons} lần so sánh left[i] <= right[j] và ${appends} lần thêm phần tử vào result.`
      }
    });

    return {
      rootId,
      nodes,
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
    buildTreeSkeleton,
    buildMergeSortTimeline
  };
});

/**
 * 考研线性代数 · 三层织网 × 题眼反查 × 题型多解融合工作台
 * 纯原生零构建引擎，兼容 file:// 本地双击与 HTTP 服务
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'kaoyan_la_workbench_v1';
  const VALID_STATUSES = ['unfamiliar', 'fuzzy', 'mastered'];
  const STATUS_META = {
    unfamiliar: { label: '🔴 未熟', short: '未熟', dot: '🔴' },
    fuzzy: { label: '🟡 模糊', short: '模糊', dot: '🟡' },
    mastered: { label: '🟢 已通', short: '已通', dot: '🟢' },
  };

  const MODULE_COLORS = {
    det_mat: { accent: '#2563eb', name: '行列式与矩阵', short: '行列矩阵' },
    vec_eq: { accent: '#0f766e', name: '向量与方程组', short: '向量方程' },
    sim: { accent: '#7c3aed', name: '矩阵相似', short: '相似' },
    quad: { accent: '#b45309', name: '二次型', short: '二次型' },
  };

  // L2 一屏逻辑网格坐标（4~5行紧凑排布，第2列为主干枢纽，跨章重点清晰可见）
  const L2_LAYOUT = {
    det_mat: {
      cols: 4,
      rows: 5,
      positions: {
        m1_inversion_perm: [0, 0],
        m1_det_core: [0, 1],
        m1_det_special: [0, 2],
        m1_det_calc: [0, 3],
        m1_mat_ops: [1, 0],
        m1_transpose_sym: [1, 1],
        m1_orthogonal: [1, 2],
        m1_det_abstract: [1, 3],
        m1_mat_power: [2, 0],
        m1_inv_adj_core: [2, 1],
        m1_inv_methods: [2, 2],
        m1_rank_one: [2, 3],
        m1_elem_mat: [3, 0],
        m1_mul_insight: [3, 1],
        m1_block_mat: [3, 2],
        m1_rank_core: [4, 1],
        m1_rank_ineq: [4, 2],
      },
    },
    vec_eq: {
      cols: 4,
      rows: 4,
      positions: {
        m2_vec_inner: [0, 0],
        m2_lin_dep_core: [0, 1],
        m2_lin_dep_theorems: [0, 2],
        m2_max_indep: [0, 3],
        m2_schmidt_orth: [1, 0],
        m2_vec_space: [1, 1],
        m2_vec_equiv: [1, 2],
        m2_sub_equiv_eq: [1, 3],
        m2_eq_geometry: [2, 0],
        m2_eq_judge_core: [2, 1],
        m2_eq_solve: [2, 2],
        m2_equiv_eq_theorems: [2, 3],
        m2_eq_struct_core: [3, 1],
        m2_common_sol: [3, 2],
      },
    },
    sim: {
      cols: 3,
      rows: 4,
      positions: {
        m3_rank_one_eig: [0, 0],
        m3_eig_core: [0, 1],
        m3_orth_mat_eig: [0, 2],
        m3_sim_commute: [1, 0],
        m3_diag_core: [1, 1],
        m3_real_sym_prop: [1, 2],
        m3_inv_matrix_recover: [2, 0],
        m3_sim_core: [2, 1],
        m3_real_sym_calc: [2, 2],
        m3_sim_nondiag: [3, 0],
        m3_spectral_decomp: [3, 2],
      },
    },
    quad: {
      cols: 3,
      rows: 4,
      positions: {
        m4_quad_shell: [0, 0],
        m4_quad_core: [0, 1],
        m4_rayleigh_extrema: [0, 2],
        m4_sum_of_squares: [1, 0],
        m4_congruence_inertia: [1, 1],
        m4_quad_surface: [1, 2],
        m4_quad_zero_eq: [2, 0],
        m4_pos_def_core: [2, 1],
        m4_quad_transform: [2, 2],
        m4_equiv_sim_cong: [3, 1],
      },
    },
  };

  // =========================================================
  // 1. STATE & INDEXES
  // =========================================================
  let RAW_DATA = null;
  const idx = {
    moduleById: new Map(),
    nodeById: new Map(),
    nodesByModule: new Map(),
    problemById: new Map(),
    problemsByModule: new Map(),
    problemsByNodeId: new Map(), // nodeId -> Array<{ problem, matches: [{ solIdx, method_name, source }] }>
    triggerById: new Map(),
    intraEdgesByModule: new Map(),
    crossHubEdges: [],
    allHubEdges: [],
    crossInfoByNodeId: new Map(), // nodeId -> { total: number, byModule: Map<extModId, { extNodeIds: Set, edges: Edge[] }> }
    mainlineMetaById: new Map(), // mlId -> { allNodeIds: Set, trunkNodeIds: Set, allEdgeIds: Set, trunkEdgeIds: Set }
    mainlinesByNodeId: new Map(), // nodeId -> Array<{ mainline, role, stationIdx, branchIds }>
  };

  const state = {
    nodeStatus: {},
    problemStatus: {},
    theme: 'light',
    sidebarCollapsed: false,
    headerCollapsed: false,
    sidebarFilter: 'all', // 'all' | 'todo' | 'mastered'
    sidebarQuery: '',
    collapsedModules: {},
    activeView: 'network', // 'network' | 'triggers' | 'roadmap' | 'lab'
    labTab: 'v1',
    networkLevel: 'L1', // 'L1' | 'L2'
    kwL1Scope: 'hub', // 'hub' | 'all'
    kwL2HubsOnly: false,
    kwL2ShowAllLines: false,
    kwL2CrossPreviewId: null,
    kwRelFilter: 'all', // 'all' | 'iff' | 'implies' | 'cross'
    kwShowAllLabels: false,
    kwDrawerOpen: false,
    kwWheelMode: 'zoom', // 'zoom' | 'pan'
    kwDrawerMode: 'mainline', // 'mainline' | 'local'
    kwMainlineId: 'full-rank-posdef',
    kwDrawerDetailMode: 'full', // 'full' | 'skeleton'
    kwDrawerFocus: null, // { kind: 'step'|'branch'|'node', key, nodeIds, edgeIds, label } | null
    kwDrawerHoverFocus: null,
    kwDrawerExpandedSteps: new Set(),
    kwLocalNodeId: null,
    kwSelectedNodeId: null,
    kwHover: null, // { type: 'node'|'edge', id }
    activeModule: 'det_mat',
    activeTriggerId: null,
    triggerSubTab: 'deep20', // 'deep20' | 'cues36'
    triggerSearchQuery: '',
    blindMode: false,
    revealedReflexKeys: new Set(),
    activeComboIndex: 0,
    activeProblemId: null,
    activeSolutionIdx: 0,
    stepsExpanded: false,
    l3HistoryStack: [],
    l3ExpandedIdeas: new Set(),
    l3ExpandedSteps: new Set(),
    searchResults: [],
    searchActiveIdx: 0,
    pulseTargetNodeId: null,
  };

  let resizeObserver = null;
  let kwCardObserver = null;
  let katexPollTimer = null;
  let kwDrawerSuppressHoverUntil = 0;
  let autosaveMode = 'local'; // 'file' | 'local'
  let autosaveTimer = null;
  let autosaveDirty = false;
  let localStorageUpdatedAt = null;

  const KW_PAN_GAIN = 1.85;

  // 无限画布运行时状态（按 L1/L2 视图缓存节点拖拽坐标与镜头）
  const kwRuntime = {
    viewKey: '',
    scale: 0.85,
    tx: 40,
    ty: 40,
    nodes: [], // [{ id, node, x, y, module }]
    edges: [], // [Edge]
    zones: [], // [{ module, title, stat, x, y, w, h }]
    nodeEls: new Map(),
    posOverrides: new Map(), // viewKey -> Map<nodeId, {x, y}>
    cameras: new Map(), // viewKey -> { scale, tx, ty }
    isPanning: false,
    panStart: { x: 0, y: 0 },
    panOrigin: { x: 0, y: 0, tx: 0, ty: 0 },
    spaceHeld: false,
    isMinimapDragging: false,
    minimapBounds: null,
    minimapRaf: 0,
    dragRaf: 0,
    transitionTimer: null,
    draggingItem: null,
    dragOffset: { x: 0, y: 0 },
    didDrag: false,
  };

  // =========================================================
  // 2. RICH TEXT & KATEX PIPELINE (ZERO SOURCE RESIDUE)
  // =========================================================
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeMathSegment(seg, forceInline) {
    // 修复极少数 JSON 控制字符（如 \x07lpha -> \alpha）及填空长下划线 \text{___}
    let out = seg
      .replace(/\x07/g, '\\a')
      .replace(/\x08/g, '\\b')
      .replace(/\\text\{_+\}/g, '\\underline{\\hspace{2.8em}}');

    if (forceInline && out.startsWith('$$') && out.endsWith('$$')) {
      const inner = out.slice(2, -2).trim();
      out = '$\\displaystyle ' + inner + '$';
    }
    // 仅转义 HTML 敏感字符，绝对保留换行与 LaTeX 符号，避免破坏 $$ 多行矩阵
    return out.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function formatPlainSegment(seg, inline) {
    let s = escapeHtml(seg);
    // 连续下划线填空符美化
    s = s.replace(/_{3,}/g, '<span class="blank-line"></span>');
    // Markdown 加粗
    s = s.replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>');
    // 轻量未包裹 $ 的上下标（如 edge.condition / 少量标题中的 P_1 P_2^{-1}）
    s = s.replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>');
    s = s.replace(/([A-Za-z0-9)\]|*])\^(-?\d+|[A-Za-z*]+)/g, '$1<sup>$2</sup>');
    s = s.replace(/_\{([^}]+)\}/g, '<sub>$1</sub>');
    s = s.replace(/([A-Za-z\u0370-\u03FF])_([A-Za-z0-9]+)(?!_)/g, '$1<sub>$2</sub>');
    if (!inline) {
      s = s.replace(/\r?\n/g, '<br>');
    }
    return s;
  }

  function formatRichText(raw, options) {
    if (raw === null || raw === undefined) return '';
    const inline = Boolean(options && options.inline);
    const str = String(raw);
    const mathRe = /(\$\$[\s\S]*?\$\$|\$[^\$]+?\$)/g;
    let last = 0;
    let html = '';
    let match;
    while ((match = mathRe.exec(str)) !== null) {
      if (match.index > last) {
        html += formatPlainSegment(str.slice(last, match.index), inline);
      }
      html += sanitizeMathSegment(match[0], inline);
      last = match.index + match[0].length;
    }
    if (last < str.length) {
      html += formatPlainSegment(str.slice(last), inline);
    }
    return html;
  }

  function renderMath(container) {
    const target = container || document.body;
    if (!target) return;
    if (typeof window.renderMathInElement === 'function') {
      try {
        window.renderMathInElement(target, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false },
            { left: '\\(', right: '\\)', display: false },
            { left: '\\[', right: '\\]', display: true },
          ],
          throwOnError: false,
          strict: false,
        });
      } catch (e) {
        // 容错，绝不阻断交互
      }
    } else {
      scheduleKatexFallbackRender();
    }
  }

  function scheduleKatexFallbackRender() {
    if (katexPollTimer) return;
    let attempts = 0;
    katexPollTimer = setInterval(() => {
      attempts += 1;
      if (typeof window.renderMathInElement === 'function') {
        clearInterval(katexPollTimer);
        katexPollTimer = null;
        renderMath(document.body);
        requestAnimationFrame(redrawActiveNetworkSVGs);
      } else if (attempts > 60) {
        clearInterval(katexPollTimer);
        katexPollTimer = null;
      }
    }, 150);
  }

  // =========================================================
  // 3. DATA LOADING, INDEXING & PERSISTENCE
  // =========================================================
  async function loadWorkbenchData() {
    try {
      const resp = await fetch('./linear_algebra_data.json', { cache: 'no-store' });
      if (resp && resp.ok) {
        return await resp.json();
      }
    } catch (_) {
      // file:// 下 fetch 被浏览器安全策略拦截时无感降级
    }
    if (window.LINEAR_ALGEBRA_DATA) {
      return window.LINEAR_ALGEBRA_DATA;
    }
    throw new Error('未找到知识库数据（linear_algebra_data.json 与 data.js 均不可用）');
  }

  function buildIndexes(data) {
    RAW_DATA = data;
    data.modules.forEach((m) => {
      idx.moduleById.set(m.id, m);
      idx.nodesByModule.set(m.id, []);
      idx.problemsByModule.set(m.id, []);
      idx.intraEdgesByModule.set(m.id, []);
    });

    data.nodes.forEach((n) => {
      idx.nodeById.set(n.id, n);
      idx.problemsByNodeId.set(n.id, []);
      idx.crossInfoByNodeId.set(n.id, { total: 0, byModule: new Map() });
      const list = idx.nodesByModule.get(n.module);
      if (list) list.push(n);
    });

    data.problems.forEach((p) => {
      idx.problemById.set(p.id, p);
      const list = idx.problemsByModule.get(p.module);
      if (list) list.push(p);

      const perNodeMatches = new Map();
      (p.solutions || []).forEach((sol, sIdx) => {
        (sol.linked_nodes || []).forEach((nid) => {
          if (!perNodeMatches.has(nid)) perNodeMatches.set(nid, []);
          perNodeMatches.get(nid).push({
            solIdx: sIdx,
            method_name: sol.method_name,
            source: sol.source,
          });
        });
      });

      perNodeMatches.forEach((matches, nid) => {
        const arr = idx.problemsByNodeId.get(nid);
        if (arr) arr.push({ problem: p, matches });
      });
    });

    data.triggers.forEach((t) => idx.triggerById.set(t.id, t));

    data.edges.forEach((e) => {
      const nf = idx.nodeById.get(e.from);
      const nt = idx.nodeById.get(e.to);
      if (!nf || !nt) return;

      if (nf.module === nt.module) {
        idx.intraEdgesByModule.get(nf.module).push(e);
      } else {
        recordNodeCrossEdge(nf.id, nt, e);
        recordNodeCrossEdge(nt.id, nf, e);
      }

      if (nf.tier === 'hub' && nt.tier === 'hub') {
        idx.allHubEdges.push(e);
        if (nf.module !== nt.module) {
          idx.crossHubEdges.push(e);
        }
      }
    });

    buildMainlineIndexes();
  }

  function buildMainlineIndexes() {
    idx.mainlineMetaById.clear();
    idx.mainlinesByNodeId.clear();
    const recordNodeRef = (nid, ml, role, stationIdx, branchId) => {
      if (!idx.nodeById.has(nid)) return;
      if (!idx.mainlinesByNodeId.has(nid)) idx.mainlinesByNodeId.set(nid, []);
      const list = idx.mainlinesByNodeId.get(nid);
      let entry = list.find((item) => item.mainline.id === ml.id);
      if (!entry) {
        entry = { mainline: ml, role, stationIdx: null, branchIds: [] };
        list.push(entry);
      }
      if (role === 'trunk') {
        entry.role = 'trunk';
        entry.stationIdx = stationIdx;
      } else if (branchId && !entry.branchIds.includes(branchId)) {
        entry.branchIds.push(branchId);
      }
    };

    mainlines.forEach((ml) => {
      const trunkNodeIds = new Set();
      const allNodeIds = new Set();
      const trunkEdgeIds = new Set();
      const allEdgeIds = new Set();

      (ml.trunk || []).forEach((st, sIdx) => {
        trunkNodeIds.add(st.nodeId);
        allNodeIds.add(st.nodeId);
        recordNodeRef(st.nodeId, ml, 'trunk', sIdx, null);
        if (st.next && Array.isArray(st.next.edgeIds)) {
          st.next.edgeIds.forEach((eid) => {
            trunkEdgeIds.add(eid);
            allEdgeIds.add(eid);
          });
        }
      });

      (ml.branches || []).forEach((br) => {
        (br.nodeIds || []).forEach((nid) => {
          allNodeIds.add(nid);
          recordNodeRef(nid, ml, 'branch', null, br.id);
        });
        (br.edgeIds || []).forEach((eid) => {
          allEdgeIds.add(eid);
        });
      });

      idx.mainlineMetaById.set(ml.id, { trunkNodeIds, allNodeIds, trunkEdgeIds, allEdgeIds });
    });
  }

  function recordNodeCrossEdge(localNodeId, extNode, edge) {
    const info = idx.crossInfoByNodeId.get(localNodeId);
    if (!info) return;
    info.total += 1;
    if (!info.byModule.has(extNode.module)) {
      info.byModule.set(extNode.module, { extNodeIds: new Set(), edges: [] });
    }
    const modBucket = info.byModule.get(extNode.module);
    modBucket.extNodeIds.add(extNode.id);
    modBucket.edges.push(edge);
  }

  function setAutosaveIndicator(mode, text, title) {
    const pill = document.getElementById('autosave-indicator');
    const labelEl = document.getElementById('autosave-text');
    if (!pill || !labelEl) return;
    pill.classList.remove('is-synced', 'is-saving', 'is-local', 'is-error');
    pill.classList.add(mode === 'synced' ? 'is-synced' : mode === 'saving' ? 'is-saving' : mode === 'error' ? 'is-error' : 'is-local');
    labelEl.textContent = text;
    if (title) pill.title = title;
  }

  function applyProgressObject(parsed) {
    if (!parsed || typeof parsed !== 'object') return;
    if (parsed.nodeStatus && typeof parsed.nodeStatus === 'object') {
      const nextNodes = {};
      Object.entries(parsed.nodeStatus).forEach(([k, v]) => {
        if (idx.nodeById.has(k) && VALID_STATUSES.includes(v) && v !== 'unfamiliar') {
          nextNodes[k] = v;
        }
      });
      state.nodeStatus = nextNodes;
    }
    if (parsed.problemStatus && typeof parsed.problemStatus === 'object') {
      const nextProbs = {};
      Object.entries(parsed.problemStatus).forEach(([k, v]) => {
        if (idx.problemById.has(k) && VALID_STATUSES.includes(v) && v !== 'unfamiliar') {
          nextProbs[k] = v;
        }
      });
      state.problemStatus = nextProbs;
    }
    if (parsed.theme === 'dark' || parsed.theme === 'light') {
      state.theme = parsed.theme;
    }
    if (typeof parsed.sidebarCollapsed === 'boolean') {
      state.sidebarCollapsed = parsed.sidebarCollapsed;
    }
    if (typeof parsed.headerCollapsed === 'boolean') {
      state.headerCollapsed = parsed.headerCollapsed;
    }
    if (typeof parsed.blindMode === 'boolean') {
      state.blindMode = parsed.blindMode;
    }
    if (parsed.activeModule && idx.moduleById.has(parsed.activeModule)) {
      state.activeModule = parsed.activeModule;
    }
    if (parsed.activeTriggerId && idx.triggerById.has(parsed.activeTriggerId)) {
      state.activeTriggerId = parsed.activeTriggerId;
    }
    if (parsed.activeProblemId && idx.problemById.has(parsed.activeProblemId)) {
      state.activeProblemId = parsed.activeProblemId;
    }
    if (typeof parsed.labTab === 'string' && /^v[1-7]$/.test(parsed.labTab)) {
      state.labTab = parsed.labTab;
    }
    if (parsed.triggerSubTab === 'deep20' || parsed.triggerSubTab === 'cues36') {
      state.triggerSubTab = parsed.triggerSubTab;
    }
    if (parsed.kwWheelMode === 'zoom' || parsed.kwWheelMode === 'pan') {
      state.kwWheelMode = parsed.kwWheelMode;
    }
  }

  function buildProgressPayload() {
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      theme: state.theme,
      sidebarCollapsed: state.sidebarCollapsed,
      headerCollapsed: state.headerCollapsed,
      blindMode: state.blindMode,
      activeModule: state.activeModule,
      activeTriggerId: state.activeTriggerId,
      activeProblemId: state.activeProblemId,
      labTab: state.labTab,
      triggerSubTab: state.triggerSubTab,
      kwWheelMode: state.kwWheelMode,
      nodeStatus: state.nodeStatus,
      problemStatus: state.problemStatus,
    };
  }

  function writeLocalCache(payload) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      localStorageUpdatedAt = payload.updatedAt || null;
    } catch (_) {
      // 隐私模式容错
    }
  }

  async function postProgressToServer(payload) {
    setAutosaveIndicator('saving', '保存中…', '正在自动写入本地 progress.json');
    try {
      const resp = await fetch('./api/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      autosaveDirty = false;
      const timeStr = new Date().toLocaleTimeString('zh-CN', { hour12: false });
      setAutosaveIndicator('synced', '✓ 已自动保存', `已自动保存至本地 progress.json（${timeStr}）`);
    } catch (_) {
      setAutosaveIndicator('error', '同步异常', '写入本地 progress.json 失败，已暂存浏览器缓存');
    }
  }

  function flushAutosaveBeacon() {
    if (autosaveMode !== 'file' || !autosaveDirty) return;
    if (autosaveTimer) {
      clearTimeout(autosaveTimer);
      autosaveTimer = null;
    }
    const payload = buildProgressPayload();
    writeLocalCache(payload);
    autosaveDirty = false;
    try {
      if (typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
        navigator.sendBeacon('./api/progress', blob);
      } else {
        fetch('./api/progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          keepalive: true,
        }).catch(() => {});
      }
    } catch (_) {}
  }

  function loadPersistedState() {
    localStorageUpdatedAt = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          applyProgressObject(parsed);
          localStorageUpdatedAt = parsed.updatedAt || null;
        }
      }
    } catch (_) {
      // 忽略损坏的本地缓存
    }

    if (!state.activeTriggerId && RAW_DATA.triggers.length) {
      state.activeTriggerId = RAW_DATA.triggers[0].id;
    }
    if (!state.activeProblemId && RAW_DATA.problems.length) {
      state.activeProblemId = RAW_DATA.problems[0].id;
    }
  }

  async function syncProgressOnInit() {
    const localMarked = Object.keys(state.nodeStatus).length + Object.keys(state.problemStatus).length;
    const localTs = Date.parse(localStorageUpdatedAt || '') || 0;

    if (document.documentElement.dataset.progressStorage !== 'browser' &&
        (location.protocol === 'http:' || location.protocol === 'https:')) {
      try {
        const resp = await fetch('./api/progress', { cache: 'no-store' });
        if (resp.ok) {
          const json = await resp.json();
          if (json && json.ok) {
            autosaveMode = 'file';
            const serverData = json.data;
            const serverMarked = serverData
              ? Object.keys(serverData.nodeStatus || {}).length + Object.keys(serverData.problemStatus || {}).length
              : 0;
            const serverTs = Date.parse((serverData && serverData.updatedAt) || '') || 0;

            if (serverData && ((localMarked === 0 && serverMarked > 0) || serverTs > localTs)) {
              applyProgressObject(serverData);
              writeLocalCache(serverData);
              setAutosaveIndicator('synced', '✓ 已自动保存', '已从本地 progress.json 自动恢复进度');
            } else if ((localMarked > 0 && serverMarked === 0) || localTs > serverTs) {
              const payload = buildProgressPayload();
              writeLocalCache(payload);
              await postProgressToServer(payload);
            } else {
              setAutosaveIndicator('synced', serverData ? '✓ 已自动保存' : '✓ 本地文件同步', '改动将自动写入本地 progress.json');
            }
            return;
          }
        }
      } catch (_) {
        // 静态服务不含 /api/progress 时回退本地模式
      }
    }

    autosaveMode = 'local';
    const fileData = window.LINEAR_ALGEBRA_SAVED_PROGRESS;
    if (fileData && typeof fileData === 'object') {
      const fileMarked = Object.keys(fileData.nodeStatus || {}).length + Object.keys(fileData.problemStatus || {}).length;
      const fileTs = Date.parse(fileData.updatedAt || '') || 0;
      if ((localMarked === 0 && fileMarked > 0) || fileTs > localTs) {
        applyProgressObject(fileData);
        writeLocalCache(fileData);
      }
    }
    setAutosaveIndicator(
      'local',
      '本地缓存',
      '当前以静态方式打开，进度保存在浏览器缓存；双击「打开工作台.command」可自动落盘 progress.json'
    );
  }

  function saveState() {
    const payload = buildProgressPayload();
    writeLocalCache(payload);
    if (autosaveMode === 'file') {
      autosaveDirty = true;
      if (autosaveTimer) clearTimeout(autosaveTimer);
      setAutosaveIndicator('saving', '保存中…', '正在自动写入本地 progress.json');
      autosaveTimer = setTimeout(() => {
        autosaveTimer = null;
        postProgressToServer(buildProgressPayload());
      }, 250);
    }
  }

  function getNodeStatus(nodeId) {
    return state.nodeStatus[nodeId] || 'unfamiliar';
  }

  function getProblemStatus(probId) {
    return state.problemStatus[probId] || 'unfamiliar';
  }

  function setNodeStatus(nodeId, status) {
    if (!VALID_STATUSES.includes(status) || !idx.nodeById.has(nodeId)) return;
    if (status === 'unfamiliar') {
      delete state.nodeStatus[nodeId];
    } else {
      state.nodeStatus[nodeId] = status;
    }
    saveState();
    syncProgressBars();
    if (state.activeView === 'network') renderNetworkView();
    if (state.activeView === 'roadmap') renderRoadmapView();
    if (state.l3HistoryStack.length) renderL3Modal(false);
  }

  function setProblemStatus(probId, status) {
    if (!VALID_STATUSES.includes(status) || !idx.problemById.has(probId)) return;
    if (status === 'unfamiliar') {
      delete state.problemStatus[probId];
    } else {
      state.problemStatus[probId] = status;
    }
    saveState();
    syncProgressBars();
    renderSidebar();
    if (state.activeView === 'network') renderNetworkView();
    if (state.activeView === 'triggers') renderTriggersView();
    if (state.activeView === 'roadmap') renderRoadmapView();
    if (state.l3HistoryStack.length) renderL3Modal(false);
  }

  function isFalseMastery(nodeId) {
    if (getNodeStatus(nodeId) !== 'mastered') return false;
    const linked = idx.problemsByNodeId.get(nodeId) || [];
    return linked.some((entry) => getProblemStatus(entry.problem.id) !== 'mastered');
  }

  // =========================================================
  // 4. TOPBAR, PROGRESS BARS, THEME & TOAST
  // =========================================================
  function showToast(message, kind) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3200);
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const icon = document.getElementById('theme-icon');
    if (icon) icon.textContent = state.theme === 'dark' ? '☀️' : '🌙';
  }

  function applySidebarState() {
    const sb = document.getElementById('sidebar');
    if (!sb) return;
    sb.classList.toggle('is-collapsed', state.sidebarCollapsed);
  }

  function applyHeaderState() {
    const shell = document.getElementById('app-shell');
    if (shell) shell.classList.toggle('is-header-collapsed', state.headerCollapsed);
    const toggleBtn = document.getElementById('btn-toggle-header');
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', String(!state.headerCollapsed));
    if (state.activeView === 'network') {
      requestAnimationFrame(() => renderKwMinimap());
    }
  }

  function syncProgressBars() {
    const nodes = RAW_DATA.nodes;
    const probs = RAW_DATA.problems;

    const nCounts = { mastered: 0, fuzzy: 0, unfamiliar: 0 };
    nodes.forEach((n) => {
      nCounts[getNodeStatus(n.id)] += 1;
    });

    const pCounts = { mastered: 0, fuzzy: 0, unfamiliar: 0 };
    probs.forEach((p) => {
      pCounts[getProblemStatus(p.id)] += 1;
    });

    const nTotal = nodes.length || 1;
    const pTotal = probs.length || 1;

    document.getElementById('progress-nodes-text').textContent = `${nCounts.mastered}/${nodes.length}`;
    document.getElementById('progress-nodes-wrap').title = `知识点：🟢已通 ${nCounts.mastered} · 🟡模糊 ${nCounts.fuzzy} · 🔴未熟 ${nCounts.unfamiliar}`;
    updateBarSegments('progress-nodes-bar', nCounts, nTotal);

    const pPct = Math.round((pCounts.mastered / pTotal) * 100);
    document.getElementById('progress-problems-text').textContent = `${pCounts.mastered}/${probs.length} (${pPct}%)`;
    document.getElementById('progress-problems-wrap').title = `例题：🟢已通 ${pCounts.mastered} · 🟡模糊 ${pCounts.fuzzy} · 🔴未熟 ${pCounts.unfamiliar}`;
    updateBarSegments('progress-problems-bar', pCounts, pTotal);

    // 同步左侧筛选胶囊徽标
    const todoCount = pCounts.unfamiliar + pCounts.fuzzy;
    document.getElementById('filter-count-all').textContent = probs.length;
    document.getElementById('filter-count-todo').textContent = todoCount;
    document.getElementById('filter-count-mastered').textContent = pCounts.mastered;
  }

  function updateBarSegments(barId, counts, total) {
    const bar = document.getElementById(barId);
    if (!bar) return;
    bar.querySelector('.seg-mastered').style.width = `${(counts.mastered / total) * 100}%`;
    bar.querySelector('.seg-fuzzy').style.width = `${(counts.fuzzy / total) * 100}%`;
    bar.querySelector('.seg-unfamiliar').style.width = `${(counts.unfamiliar / total) * 100}%`;
  }

  function syncNavAndBreadcrumbs() {
    document.querySelectorAll('.primary-tab').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.view === state.activeView);
    });
    document.getElementById('view-network').classList.toggle('hidden', state.activeView !== 'network');
    document.getElementById('view-triggers').classList.toggle('hidden', state.activeView !== 'triggers');
    document.getElementById('view-roadmap').classList.toggle('hidden', state.activeView !== 'roadmap');
    const labPane = document.getElementById('view-lab');
    if (labPane) labPane.classList.toggle('hidden', state.activeView !== 'lab');

    const mainStage = document.getElementById('main-stage');
    if (mainStage) {
      mainStage.classList.toggle('is-network-fit', state.activeView === 'network');
    }

    const crumbs = document.getElementById('network-breadcrumbs');
    const cL1 = document.getElementById('crumb-l1');
    const cSep = document.getElementById('crumb-sep');
    const cL2 = document.getElementById('crumb-l2');

    if (state.activeView !== 'network') {
      crumbs.classList.add('hidden');
    } else {
      crumbs.classList.remove('hidden');
      if (state.networkLevel === 'L1') {
        cL1.classList.add('is-current');
        cSep.classList.add('hidden');
        cL2.classList.add('hidden');
      } else {
        cL1.classList.remove('is-current');
        cSep.classList.remove('hidden');
        cL2.classList.remove('hidden');
        cL2.classList.add('is-current');
        const mod = idx.moduleById.get(state.activeModule);
        cL2.textContent = `L2 · ${mod ? mod.name : ''}`;
      }
    }
  }

  // =========================================================
  // 5. NAVIGATION & ROUTING HELPERS
  // =========================================================
  function switchView(viewName) {
    state.activeView = viewName;
    syncNavAndBreadcrumbs();
    if (viewName === 'network') {
      renderNetworkView();
    } else if (viewName === 'triggers') {
      renderTriggersView();
    } else if (viewName === 'roadmap') {
      renderRoadmapView();
    } else if (viewName === 'lab') {
      if (window.LA_LOGIC_LAB && typeof window.LA_LOGIC_LAB.render === 'function') {
        window.LA_LOGIC_LAB.render();
      }
    }
  }

  function openLabView(tabId, patch) {
    closeL3Modal();
    closeSearchModal();
    state.activeView = 'lab';
    if (tabId) state.labTab = tabId;
    syncNavAndBreadcrumbs();
    if (window.LA_LOGIC_LAB && typeof window.LA_LOGIC_LAB.openTab === 'function') {
      window.LA_LOGIC_LAB.openTab(tabId || state.labTab, patch);
    }
    saveState();
  }

  function enterL1() {
    state.activeView = 'network';
    state.networkLevel = 'L1';
    state.kwHover = null;
    state.kwSelectedNodeId = null;
    syncNavAndBreadcrumbs();
    renderNetworkView();
  }

  function enterL2(modId, pulseNodeId) {
    if (idx.moduleById.has(modId)) {
      state.activeModule = modId;
    }
    state.activeView = 'network';
    state.networkLevel = 'L2';
    state.kwDrawerOpen = false;
    state.kwDrawerFocus = null;
    state.kwDrawerHoverFocus = null;
    state.kwL2CrossPreviewId = null;
    if (state.kwRelFilter === 'cross') state.kwRelFilter = 'all';
    if (pulseNodeId && idx.nodeById.get(pulseNodeId)?.tier !== 'hub') state.kwL2HubsOnly = false;
    state.kwHover = null;
    state.kwSelectedNodeId = pulseNodeId || null;
    state.pulseTargetNodeId = pulseNodeId || null;
    saveState();
    syncNavAndBreadcrumbs();
    renderNetworkView();

    if (pulseNodeId) {
      requestAnimationFrame(() => {
        selectKwNode(pulseNodeId, true);
        const el = kwRuntime.nodeEls.get(pulseNodeId);
        if (el) {
          el.classList.remove('pulse-highlight');
          void el.offsetWidth;
          el.classList.add('pulse-highlight');
          setTimeout(() => {
            el.classList.remove('pulse-highlight');
            state.pulseTargetNodeId = null;
          }, 3200);
        }
      });
    }
  }

  function openProblemRoadmap(probId, solIdx) {
    if (!idx.problemById.has(probId)) return;
    const prevProb = state.activeProblemId;
    state.activeProblemId = probId;
    state.activeSolutionIdx = typeof solIdx === 'number' ? solIdx : 0;
    if (prevProb !== probId || typeof solIdx === 'number') {
      state.stepsExpanded = false;
    }
    saveState();
    closeL3Modal();
    closeSearchModal();
    switchView('roadmap');
    renderSidebar();
    const stage = document.getElementById('main-stage');
    if (stage) stage.scrollTo({ top: 0, behavior: 'auto' });
    requestAnimationFrame(() => {
      const selected = document.querySelector(`.tree-problem-item[data-prob-id="${probId}"]`);
      if (selected) selected.scrollIntoView({ block: 'nearest' });
    });
  }

  function openTriggerView(trigId) {
    state.triggerSubTab = 'deep20';
    if (idx.triggerById.has(trigId)) {
      state.activeTriggerId = trigId;
      state.activeComboIndex = state.blindMode ? -1 : 0;
      state.revealedReflexKeys.clear();
      saveState();
    }
    closeL3Modal();
    closeSearchModal();
    switchView('triggers');
  }

  function openQuickCuesView(query, filter) {
    closeL3Modal();
    closeSearchModal();
    state.activeView = 'triggers';
    state.triggerSubTab = 'cues36';
    syncNavAndBreadcrumbs();
    if (window.LA_LOGIC_LAB && typeof window.LA_LOGIC_LAB.setQuickCuesState === 'function') {
      window.LA_LOGIC_LAB.setQuickCuesState({
        v8Query: typeof query === 'string' ? query : '',
        v8Filter: filter || 'all',
      });
    }
    renderTriggersView();
    const stage = document.getElementById('main-stage');
    if (stage) stage.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openL3Modal(nodeId, pushToStack) {
    if (!idx.nodeById.has(nodeId)) return;
    if (pushToStack && state.l3HistoryStack.length > 0) {
      const top = state.l3HistoryStack[state.l3HistoryStack.length - 1];
      if (top !== nodeId) {
        state.l3HistoryStack.push(nodeId);
      }
    } else {
      state.l3HistoryStack = [nodeId];
    }
    state.l3ExpandedIdeas.clear();
    state.l3ExpandedSteps.clear();
    renderL3Modal(true);
  }

  function popL3History() {
    if (state.l3HistoryStack.length <= 1) return;
    state.l3HistoryStack.pop();
    state.l3ExpandedIdeas.clear();
    state.l3ExpandedSteps.clear();
    renderL3Modal(true);
  }

  function closeL3Modal() {
    state.l3HistoryStack = [];
    document.getElementById('l3-modal-backdrop').classList.add('hidden');
  }

  // =========================================================
  // 6. SIDEBAR RENDERING
  // =========================================================
  function normalizeSourceQuery(q) {
    return q
      .toLowerCase()
      .replace(/例/g, '')
      .replace(/[\s\-_.·]/g, '');
  }

  function matchProblemQuickFilter(p, q) {
    if (!q) return true;
    const ql = q.toLowerCase().trim();
    const normQ = normalizeSourceQuery(ql);
    const normSrc = normalizeSourceQuery(p.source_index || '');
    if ((p.source_index || '').toLowerCase().includes(ql)) return true;
    if (normQ && normSrc.includes(normQ)) return true;
    if ((p.title || '').toLowerCase().includes(ql)) return true;
    if ((p.problem_type || '').toLowerCase().includes(ql)) return true;
    return false;
  }

  function renderSidebar() {
    const tree = document.getElementById('sidebar-tree');
    if (!tree) return;

    document.querySelectorAll('#sidebar-filter-pills .filter-pill').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.filter === state.sidebarFilter);
    });

    let html = '';
    RAW_DATA.modules.forEach((mod) => {
      const probs = idx.problemsByModule.get(mod.id) || [];
      const filtered = probs.filter((p) => {
        const st = getProblemStatus(p.id);
        if (state.sidebarFilter === 'todo' && st === 'mastered') return false;
        if (state.sidebarFilter === 'mastered' && st !== 'mastered') return false;
        return matchProblemQuickFilter(p, state.sidebarQuery);
      });

      const isCollapsed = Boolean(state.collapsedModules[mod.id]);
      const color = (MODULE_COLORS[mod.id] || {}).accent || '#3b5bdb';

      html += `
        <div class="tree-module-group ${isCollapsed ? 'is-collapsed' : ''}" data-module="${mod.id}">
          <div class="tree-module-header" data-toggle-mod="${mod.id}">
            <div class="tree-module-header-left">
              <span class="tree-caret">▼</span>
              <span class="tree-module-dot" style="background:${color}"></span>
              <span class="tree-module-name">${escapeHtml(mod.name)}</span>
              <span class="tree-module-count">${filtered.length}/${probs.length}</span>
            </div>
            <button type="button" class="tree-l2-btn" data-enter-l2="${mod.id}" title="进入本章二级精读网">
              L2 精读网 →
            </button>
          </div>
          <div class="tree-module-list">
            ${
              filtered.length === 0
                ? `<div style="padding:10px;font-size:11.5px;color:var(--ink-muted);text-align:center;">当前筛选下暂无例题</div>`
                : filtered
                    .map((p) => {
                      const st = getProblemStatus(p.id);
                      const active = state.activeView === 'roadmap' && state.activeProblemId === p.id;
                      const solLen = (p.solutions || []).length;
                      return `
                        <button type="button" class="tree-problem-item ${active ? 'is-selected' : ''}" data-prob-id="${p.id}">
                          <div class="tree-prob-top">
                            <div class="tree-prob-left">
                              <span class="status-dot ${st}" title="${STATUS_META[st].label}"></span>
                              <span class="source-badge">[${escapeHtml(p.source_index)}]</span>
                              <span class="tree-prob-type">${escapeHtml(p.problem_type)}</span>
                            </div>
                            <span class="sol-count-badge">${solLen}解</span>
                          </div>
                          <div class="tree-prob-title">${formatRichText(p.title, { inline: true })}</div>
                        </button>
                      `;
                    })
                    .join('')
            }
          </div>
        </div>
      `;
    });

    tree.innerHTML = html;
    renderMath(tree);
  }

  // =========================================================
  // 7. VIEW 1: INTERACTIVE KNOWLEDGE WEB
  // =========================================================
  function createSvgEl(tag, attrs) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs || {}).forEach(([k, v]) => el.setAttribute(k, String(v)));
    return el;
  }

  function getKwViewKey() {
    return state.networkLevel === 'L1'
      ? `L1_${state.kwL1Scope}`
      : `L2_${state.activeModule}${state.kwL2HubsOnly ? '_hub' : ''}`;
  }

  const mainlines = new Map((window.LINEAR_ALGEBRA_MAINLINES || []).map((ml) => [ml.id, ml]));
  const mainlineAliases = window.LINEAR_ALGEBRA_MAINLINE_ALIASES || {};

  function getActiveDrawerFocus() {
    if (!state.kwDrawerOpen) return null;
    return state.kwDrawerHoverFocus || state.kwDrawerFocus;
  }

  function getActiveMainlineContext() {
    const ml = mainlines.get(state.kwMainlineId) || (window.LINEAR_ALGEBRA_MAINLINES || [])[0];
    if (!ml) return null;
    return { ml, meta: idx.mainlineMetaById.get(ml.id) };
  }

  function openMainlineDrawer(mainlineId, options) {
    const opts = options || {};
    const targetMl = mainlines.get(mainlineId) || (window.LINEAR_ALGEBRA_MAINLINES || [])[0];
    if (!targetMl) return;

    state.activeView = 'network';
    state.kwDrawerOpen = true;
    state.kwDrawerMode = 'mainline';
    state.kwMainlineId = targetMl.id;
    state.kwDrawerHoverFocus = null;
    state.kwDrawerFocus = null;
    state.kwLocalNodeId = null;

    if (opts.branchId) {
      const br = (targetMl.branches || []).find((b) => b.id === opts.branchId);
      if (br) {
        state.kwDrawerFocus = {
          kind: 'branch',
          key: br.id,
          nodeIds: br.nodeIds || [],
          edgeIds: br.edgeIds || [],
          label: `${br.tag}：${br.title}`,
        };
      }
    } else if (opts.focusNodeId && idx.nodeById.has(opts.focusNodeId)) {
      const n = idx.nodeById.get(opts.focusNodeId);
      const relatedEdges = RAW_DATA.edges
        .filter((e) => (e.from === n.id || e.to === n.id) && idx.mainlineMetaById.get(targetMl.id)?.allEdgeIds.has(e.id))
        .map((e) => e.id);
      state.kwSelectedNodeId = n.id;
      state.kwDrawerFocus = {
        kind: 'node',
        key: n.id,
        nodeIds: [n.id],
        edgeIds: relatedEdges,
        label: `主线站点：${n.short_title}`,
      };
    }

    if (window.innerWidth < 1500 && !state.sidebarCollapsed) {
      state.sidebarCollapsed = true;
      applySidebarState();
      saveState();
    }

    const needRebuild =
      state.networkLevel !== 'L1' ||
      state.kwL1Scope !== 'all' ||
      state.kwRelFilter !== 'all' ||
      !document.getElementById('kw-mainline-drawer');

    if (needRebuild) {
      state.networkLevel = 'L1';
      state.kwL1Scope = 'all';
      state.kwRelFilter = 'all';
      syncNavAndBreadcrumbs();
      renderNetworkView();
    } else {
      syncNavAndBreadcrumbs();
      syncDrawerShellAndRender();
    }

    requestAnimationFrame(() => {
      const meta = idx.mainlineMetaById.get(targetMl.id);
      if (opts.focusNodeId && kwRuntime.nodeEls.has(opts.focusNodeId)) {
        flyToKwNode(opts.focusNodeId);
        const stEl = document.querySelector(`#kw-mainline-drawer [data-ml-node="${opts.focusNodeId}"]`);
        kwDrawerSuppressHoverUntil = Date.now() + 500;
        stEl?.scrollIntoView({ behavior: 'auto', block: 'center' });
      } else if (opts.branchId && state.kwDrawerFocus) {
        fitKwNodes(state.kwDrawerFocus.nodeIds, true);
        const brEl = document.querySelector(`#kw-mainline-drawer [data-ml-branch="${opts.branchId}"]`);
        kwDrawerSuppressHoverUntil = Date.now() + 500;
        brEl?.scrollIntoView({ behavior: 'auto', block: 'center' });
      } else if (meta) {
        fitKwNodes(Array.from(meta.allNodeIds), true);
      }
      renderKwMinimap();
    });
  }

  function openLocalNodeDrawer(nodeId) {
    if (!idx.nodeById.has(nodeId)) return;
    state.activeView = 'network';
    state.kwDrawerOpen = true;
    state.kwDrawerMode = 'local';
    state.kwLocalNodeId = nodeId;
    state.kwSelectedNodeId = nodeId;
    state.kwDrawerFocus = null;
    state.kwDrawerHoverFocus = null;

    if (window.innerWidth < 1500 && !state.sidebarCollapsed) {
      state.sidebarCollapsed = true;
      applySidebarState();
      saveState();
    }

    const needRebuild =
      state.networkLevel !== 'L1' ||
      state.kwL1Scope !== 'all' ||
      !document.getElementById('kw-mainline-drawer');

    if (needRebuild) {
      state.networkLevel = 'L1';
      state.kwL1Scope = 'all';
      state.kwRelFilter = 'all';
      syncNavAndBreadcrumbs();
      renderNetworkView();
    } else {
      syncNavAndBreadcrumbs();
      syncDrawerShellAndRender();
    }

    requestAnimationFrame(() => {
      const neighbors = [nodeId];
      RAW_DATA.edges.forEach((e) => {
        if (e.from === nodeId) neighbors.push(e.to);
        else if (e.to === nodeId) neighbors.push(e.from);
      });
      fitKwNodes(neighbors, true);
      renderKwMinimap();
    });
  }

  function closeMainlineDrawer() {
    state.kwDrawerOpen = false;
    state.kwDrawerFocus = null;
    state.kwDrawerHoverFocus = null;
    syncDrawerShellAndRender();
    requestAnimationFrame(() => renderKwMinimap());
  }

  function syncDrawerShellAndRender() {
    const split = document.getElementById('kw-workspace-split');
    const toggleBtn = document.getElementById('btn-toggle-mainline-drawer');
    const wideBtn = document.getElementById('btn-wide-canvas');
    if (split) split.classList.toggle('is-drawer-open', state.kwDrawerOpen);
    if (toggleBtn) toggleBtn.classList.toggle('is-active', state.kwDrawerOpen);
    if (wideBtn) wideBtn.textContent = state.sidebarCollapsed ? '◧ 题型树' : '⛶ 宽屏';
    renderMainlineDrawer();
    updateKwHighlight();
  }

  function renderMainlineDrawer() {
    const drawer = document.getElementById('kw-mainline-drawer');
    if (!drawer) return;
    if (!state.kwDrawerOpen) {
      drawer.innerHTML = '';
      return;
    }

    const list = window.LINEAR_ALGEBRA_MAINLINES || [];
    const localTargetId = state.kwLocalNodeId || state.kwSelectedNodeId;
    const localTargetNode = localTargetId ? idx.nodeById.get(localTargetId) : null;

    const tabsHtml = `
      <div class="kw-ml-tabs" role="tablist" aria-label="跨章主线切换">
        ${list
          .map(
            (ml) => `
              <button
                type="button"
                role="tab"
                aria-selected="${state.kwDrawerMode === 'mainline' && state.kwMainlineId === ml.id}"
                class="kw-ml-tab ${state.kwDrawerMode === 'mainline' && state.kwMainlineId === ml.id ? 'is-active' : ''}"
                data-ml-switch="${ml.id}"
              >${escapeHtml(ml.shortName)}</button>
            `
          )
          .join('')}
        <button
          type="button"
          role="tab"
          aria-selected="${state.kwDrawerMode === 'local'}"
          class="kw-ml-tab kw-ml-tab-local ${state.kwDrawerMode === 'local' ? 'is-active' : ''}"
          data-ml-local-tab="${localTargetNode ? localTargetNode.id : ''}"
          title="查看当前选中节点的上下游真实连线"
        >🔎 ${localTargetNode ? escapeHtml(localTargetNode.short_title) : '节点脉络'}</button>
      </div>
    `;

    const isFull = state.kwDrawerDetailMode === 'full';
    const toolsHtml = `
      <div class="kw-ml-tools">
        ${
          state.kwDrawerMode === 'mainline'
            ? `
              <div class="kw-filter-group">
                <button type="button" class="kw-filter-btn ${isFull ? 'is-active' : ''}" data-ml-density="full">详解</button>
                <button type="button" class="kw-filter-btn ${!isFull ? 'is-active' : ''}" data-ml-density="skeleton">骨架</button>
              </div>
              <button type="button" class="net-btn-sm" data-ml-fit-all="1">看整条主线</button>
            `
            : `<span class="kw-ml-local-hint">基于图谱真实边自动聚合</span>`
        }
        <button type="button" class="icon-btn kw-ml-close" data-ml-close="1" title="收起主线抽屉" aria-label="收起主线抽屉">✕</button>
      </div>
    `;

    let bodyHtml = '';
    if (state.kwDrawerMode === 'local') {
      bodyHtml = renderLocalNodeDrawerBody(localTargetNode);
    } else {
      const ctx = getActiveMainlineContext();
      if (ctx) bodyHtml = renderMainlineBody(ctx.ml, ctx.meta);
    }

    drawer.innerHTML = `
      <div class="kw-ml-head">
        ${tabsHtml}
        ${toolsHtml}
      </div>
      <div class="kw-ml-scroll" id="kw-ml-scroll">
        ${bodyHtml}
      </div>
    `;

    renderMath(drawer);
    syncDrawerFocusClasses();
  }

  function renderMainlineBody(ml, meta) {
    const isSkeleton = state.kwDrawerDetailMode === 'skeleton';
    const modChips = (ml.modules || [])
      .map((mid) => {
        const mod = idx.moduleById.get(mid);
        return mod ? `<span class="module-chip" data-module="${mid}">${escapeHtml(mod.name)}</span>` : '';
      })
      .join('');

    const overviewPills = (ml.trunk || [])
      .map((st, i) => {
        const node = idx.nodeById.get(st.nodeId);
        if (!node) return '';
        const nextStep = st.next;
        const sym = nextStep ? (nextStep.relation === 'iff' ? '⇔' : '⇒') : '';
        return `
          <button type="button" class="kw-ml-jump-pill" data-module="${node.module}" data-ml-jump-node="${node.id}">
            <span>${String(i + 1).padStart(2, '0')}</span> ${escapeHtml(node.short_title)}
          </button>
          ${sym ? `<span class="kw-ml-jump-arrow ${nextStep.relation === 'iff' ? 'is-iff' : 'is-imp'}">${sym}</span>` : ''}
        `;
      })
      .join('');

    const trunkHtml = (ml.trunk || [])
      .map((st, i) => {
        const node = idx.nodeById.get(st.nodeId);
        if (!node) return '';
        const mod = idx.moduleById.get(node.module);
        const status = getNodeStatus(node.id);
        const transfersHtml = (st.transfers || [])
          .map(
            (tr) => `
              <button type="button" class="kw-ml-transfer-pill" data-ml-transfer="${tr.mainlineId}" data-ml-branch="${tr.branchId || ''}" data-ml-target="${tr.targetNodeId || ''}">
                ⇄ ${escapeHtml(tr.label)}
              </button>
            `
          )
          .join('');

        const stationHtml = `
          <article class="kw-ml-station" data-module="${node.module}" data-ml-node="${node.id}">
            <div class="kw-ml-station-top">
              <div class="kw-ml-station-meta">
                <span class="kw-ml-step-num">${String(i + 1).padStart(2, '0')}</span>
                <span class="kw-ml-mod-tag">${escapeHtml(mod ? mod.name : '')}</span>
                ${st.roleTag ? `<span class="kw-ml-role-tag">${escapeHtml(st.roleTag)}</span>` : ''}
              </div>
              <div class="kw-ml-station-actions">
                <span class="status-dot ${status}" title="${STATUS_META[status].short}"></span>
                <button type="button" class="kw-ml-mini-btn" data-ml-fly="${node.id}" title="在左侧织网图定位">定位</button>
                <button type="button" class="kw-ml-mini-btn" data-ml-l3="${node.id}" title="打开 L3 精读卡片">精读 ↗</button>
              </div>
            </div>
            <div class="kw-ml-station-title">${escapeHtml(node.short_title)}</div>
            <div class="kw-ml-station-claim">${formatRichText(st.claim, { inline: true })}</div>
            <div class="kw-ml-station-formula">${formatRichText(st.formula, { inline: false })}</div>
            ${transfersHtml ? `<div class="kw-ml-transfers">${transfersHtml}</div>` : ''}
          </article>
        `;

        let connectorHtml = '';
        if (st.next && ml.trunk[i + 1]) {
          const nextNode = idx.nodeById.get(ml.trunk[i + 1].nodeId);
          const isIff = st.next.relation === 'iff';
          const stepKey = `${ml.id}__step_${i}`;
          const expanded = !isSkeleton || state.kwDrawerExpandedSteps.has(stepKey);
          connectorHtml = `
            <div
              class="kw-ml-connector ${isIff ? 'is-iff' : 'is-imp'} ${isSkeleton && !expanded ? 'is-collapsed' : ''}"
              data-ml-step="${i}"
              data-ml-step-key="${stepKey}"
              data-ml-from="${node.id}"
              data-ml-to="${nextNode ? nextNode.id : ''}"
            >
              <div class="kw-ml-conn-rail">
                <span class="kw-ml-conn-line"></span>
                <button type="button" class="kw-ml-conn-badge" data-ml-focus-step="${i}" title="点击高亮此步真实连线">
                  <span class="kw-ml-conn-sym">${isIff ? '⇔' : '⇒'}</span>
                  <span>${escapeHtml(st.next.label)}</span>
                </button>
                ${
                  isSkeleton
                    ? `<button type="button" class="kw-ml-conn-expand" data-ml-toggle-step="${stepKey}">${expanded ? '收起' : '展开依据'}</button>`
                    : ''
                }
              </div>
              ${
                expanded
                  ? `
                    <div class="kw-ml-conn-detail">
                      ${st.next.identity ? `<div class="kw-ml-identity">${formatRichText(st.next.identity, { inline: false })}</div>` : ''}
                      <p class="kw-ml-why">${formatRichText(st.next.why, { inline: false })}</p>
                      ${st.next.boundary ? `<div class="kw-ml-boundary"><strong>⚠ 边界与反推警示：</strong>${formatRichText(st.next.boundary, { inline: true })}</div>` : ''}
                    </div>
                  `
                  : st.next.boundary
                    ? `<div class="kw-ml-boundary is-compact"><strong>⚠</strong> ${formatRichText(st.next.boundary, { inline: true })}</div>`
                    : ''
              }
            </div>
          `;
        }

        return stationHtml + connectorHtml;
      })
      .join('');

    const branchesHtml = (ml.branches || [])
      .map((br) => {
        const anchorNode = idx.nodeById.get(br.anchorNodeId);
        const chainHtml = (br.chainSummary || [])
          .map((item) => {
            const n = idx.nodeById.get(item.nodeId);
            if (!n) return '';
            const arrowCls = item.arrowToNext === '⇔' ? 'is-iff' : 'is-imp';
            return `
              <button type="button" class="kw-ml-chain-chip" data-module="${n.module}" data-ml-fly="${n.id}">
                ${escapeHtml(n.short_title)}
              </button>
              ${item.arrowToNext ? `<span class="kw-ml-jump-arrow ${arrowCls}">${escapeHtml(item.arrowToNext)}</span>` : ''}
            `;
          })
          .join('');

        return `
          <article class="kw-ml-branch-card ${br.tone === 'warning' ? 'is-warning' : ''}" data-ml-branch="${br.id}">
            <div class="kw-ml-branch-head">
              <span class="kw-ml-branch-tag">${formatRichText(br.tag, { inline: true })}</span>
              ${anchorNode ? `<span class="kw-ml-branch-anchor">从「${escapeHtml(anchorNode.short_title)}」分叉</span>` : ''}
            </div>
            <h4 class="kw-ml-branch-title">${formatRichText(br.title, { inline: true })}</h4>
            <div class="kw-ml-branch-chain">${chainHtml}</div>
            ${
              !isSkeleton
                ? `
                  ${br.identity ? `<div class="kw-ml-identity">${formatRichText(br.identity, { inline: false })}</div>` : ''}
                  <p class="kw-ml-why">${formatRichText(br.why, { inline: false })}</p>
                `
                : ''
            }
            ${br.boundary ? `<div class="kw-ml-boundary"><strong>⚠ 边界与反例：</strong>${formatRichText(br.boundary, { inline: true })}</div>` : ''}
          </article>
        `;
      })
      .join('');

    const triggersHtml = (ml.triggerIds || [])
      .map((tid) => idx.triggerById.get(tid))
      .filter(Boolean)
      .map(
        (t) => `
          <button type="button" class="kw-ml-trigger-chip" data-ml-trigger="${t.id}">
            <span>🎯</span>
            <span>${formatRichText(t.label, { inline: true })}</span>
          </button>
        `
      )
      .join('');

    const problemsHtml = (ml.problemIds || [])
      .map((pid) => idx.problemById.get(pid))
      .filter(Boolean)
      .map((p) => {
        const pst = getProblemStatus(p.id);
        return `
          <button type="button" class="kw-ml-prob-chip" data-ml-prob="${p.id}">
            <span class="status-dot ${pst}"></span>
            <span class="kw-ml-prob-src">${escapeHtml(p.source_ref || p.id)}</span>
            <span class="kw-ml-prob-title">${formatRichText(p.title, { inline: true })}</span>
          </button>
        `;
      })
      .join('');

    return `
      <section class="kw-ml-hero">
        <div class="kw-ml-mod-row">${modChips}</div>
        <h3 class="kw-ml-title">${escapeHtml(ml.title)}</h3>
        <p class="kw-ml-subtitle">${formatRichText(ml.subtitle, { inline: true })}</p>
        <div class="kw-ml-question">${formatRichText(ml.question, { inline: false })}</div>
        <div class="kw-ml-jump-strip">${overviewPills}</div>
      </section>

      <section class="kw-ml-section">
        <div class="kw-ml-section-head">
          <h4>中央主干（一页看全链）</h4>
          <span>点击步骤或节点可与左图双向聚焦</span>
        </div>
        <div class="kw-ml-spine">${trunkHtml}</div>
      </section>

      <section class="kw-ml-section">
        <div class="kw-ml-section-head">
          <h4>条件分叉与边界警示（${(ml.branches || []).length}）</h4>
          <span>点击卡片在左图高亮对应子网</span>
        </div>
        <div class="kw-ml-branches">${branchesHtml}</div>
      </section>

      <section class="kw-ml-section">
        <div class="kw-ml-section-head">
          <h4>实战落地：题眼反查 × 一题多解</h4>
        </div>
        <div class="kw-ml-practice">
          <div class="kw-ml-practice-group">
            <div class="kw-ml-practice-label">关联题眼</div>
            <div class="kw-ml-practice-list">${triggersHtml}</div>
          </div>
          <div class="kw-ml-practice-group">
            <div class="kw-ml-practice-label">典型例题</div>
            <div class="kw-ml-practice-list">${problemsHtml}</div>
          </div>
        </div>
      </section>

      <footer class="kw-ml-footer-note">
        本主线覆盖 ${meta ? meta.allNodeIds.size : 0} 个核心节点与 ${meta ? meta.allEdgeIds.size : 0} 条真实连线；点击左侧画布任意节点可切至右上「节点脉络」查看 1 跳邻域。
      </footer>
    `;
  }

  function renderLocalNodeDrawerBody(node) {
    if (!node) {
      return `
        <div class="kw-ml-empty">
          <p>在左侧织网图上单击或悬停任意节点，即可在此实时查看它的上下游真实推导脉络与所属跨章主线。</p>
        </div>
      `;
    }

    const mod = idx.moduleById.get(node.module);
    const mlRefs = idx.mainlinesByNodeId.get(node.id) || [];
    const groups = {
      iff: [],
      in: [],
      out: [],
      cross: [],
    };

    RAW_DATA.edges.forEach((e) => {
      if (e.from !== node.id && e.to !== node.id) return;
      const incoming = e.to === node.id;
      const other = idx.nodeById.get(incoming ? e.from : e.to);
      if (!other) return;
      const entry = { edge: e, other, incoming };
      if (other.module !== node.module) groups.cross.push(entry);
      else if (e.type === 'iff') groups.iff.push(entry);
      else if (incoming) groups.in.push(entry);
      else groups.out.push(entry);
    });

    const renderGroup = (title, items) => {
      if (!items.length) return '';
      return `
        <div class="kw-ml-local-group">
          <h5>${escapeHtml(title)} (${items.length})</h5>
          <div class="kw-ml-local-list">
            ${items
              .map(({ edge, other, incoming }) => {
                const arrow = edge.type === 'iff' ? '⇔' : incoming ? '←' : '→';
                const otherMod = idx.moduleById.get(other.module);
                const math1Tag = other.sub_topic && other.sub_topic.includes('仅数一') ? ' · 仅数一' : '';
                return `
                  <button
                    type="button"
                    class="kw-ml-local-item"
                    data-module="${other.module}"
                    data-ml-local-pick="${other.id}"
                    data-ml-edge-id="${edge.id}"
                  >
                    <div class="kw-ml-local-item-top">
                      <span class="kw-ml-local-arrow">${arrow} ${escapeHtml(other.short_title)}</span>
                      <span class="kw-ml-mod-tag">${escapeHtml(otherMod ? otherMod.name : '')}${math1Tag}</span>
                    </div>
                    <div class="kw-ml-local-edge-label">${escapeHtml(edge.short_label)}</div>
                    <div class="kw-ml-local-edge-cond">${formatRichText(edge.condition, { inline: true })}</div>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      `;
    };

    const mainlinesHtml = mlRefs.length
      ? `<div class="kw-ml-transfers">
          ${mlRefs
            .map(
              (r) => `
                <button type="button" class="kw-ml-transfer-pill" data-ml-transfer="${r.mainline.id}" data-ml-target="${node.id}">
                  🧭 进入主线：${escapeHtml(r.mainline.shortName)}
                </button>
              `
            )
            .join('')}
        </div>`
      : '';

    return `
      <section class="kw-ml-hero" data-module="${node.module}">
        <div class="kw-ml-station-top">
          <span class="module-chip" data-module="${node.module}">${escapeHtml(mod ? mod.name : '')}</span>
          <button type="button" class="kw-ml-mini-btn" data-ml-l3="${node.id}">L3 精读 ↗</button>
        </div>
        <h3 class="kw-ml-title">${escapeHtml(node.short_title)}</h3>
        <div class="kw-ml-station-formula">${formatRichText(node.preview_formula || node.short_formula, { inline: false })}</div>
        <p class="kw-ml-subtitle">${formatRichText(node.essence, { inline: false })}</p>
        ${mainlinesHtml}
      </section>
      <section class="kw-ml-section">
        ${renderGroup('🔀 跨章关联', groups.cross)}
        ${renderGroup('⇄ 同章等价互通', groups.iff)}
        ${renderGroup('⬅ 同章前置来源', groups.in)}
        ${renderGroup('➡ 同章推导去向', groups.out)}
      </section>
    `;
  }

  function syncDrawerFocusClasses() {
    const drawer = document.getElementById('kw-mainline-drawer');
    if (!drawer || !state.kwDrawerOpen) return;
    const focus = getActiveDrawerFocus();
    const canvasHoverNode = state.kwHover?.type === 'node' ? state.kwHover.id : null;

    drawer.querySelectorAll('[data-ml-node]').forEach((el) => {
      const nid = el.dataset.mlNode;
      const isActive = Boolean(
        (focus && focus.nodeIds && focus.nodeIds.includes(nid)) ||
        (!focus && state.kwSelectedNodeId === nid)
      );
      el.classList.toggle('is-active', isActive);
      el.classList.toggle('is-canvas-hovered', canvasHoverNode === nid);
    });

    drawer.querySelectorAll('[data-ml-step]').forEach((el) => {
      const key = `step-${el.dataset.mlStep}`;
      el.classList.toggle('is-active', Boolean(focus && focus.kind === 'step' && focus.key === key));
    });

    drawer.querySelectorAll('[data-ml-branch]').forEach((el) => {
      const bid = el.dataset.mlBranch;
      el.classList.toggle('is-active', Boolean(focus && focus.kind === 'branch' && focus.key === bid));
    });
  }

  function buildKwGraphData() {
    const viewKey = getKwViewKey();
    const nodes = [];
    const zones = [];
    const nodeIdSet = new Set();
    const overview = state.networkLevel === 'L1';
    const hubsOnly = overview ? state.kwL1Scope === 'hub' : state.kwL2HubsOnly;

    function addZone(mod, members, cols, title, stat) {
      const zone = { module: mod.id, title, stat, cols, items: [], showEnterL2: overview };
      zones.push(zone);
      const layout = L2_LAYOUT[mod.id];
      let extraIndex = 0;
      members.forEach((node, i) => {
        let position;
        if (hubsOnly) {
          position = [Math.floor(i / cols), i % cols];
        } else {
          position = layout.positions[node.id];
          if (!position) {
            position = [layout.rows + Math.floor(extraIndex / cols), extraIndex % cols];
            extraIndex++;
          }
        }
        const item = { id: node.id, node, module: node.module, row: position[0], col: position[1], x: 0, y: 0 };
        nodes.push(item);
        zone.items.push(item);
        nodeIdSet.add(node.id);
      });
    }

    const modules = overview ? RAW_DATA.modules : [idx.moduleById.get(state.activeModule)];
    modules.forEach((mod) => {
      const all = idx.nodesByModule.get(mod.id) || [];
      const members = hubsOnly ? all.filter((n) => n.tier === 'hub') : all;
      const mastered = all.filter((n) => getNodeStatus(n.id) === 'mastered').length;
      addZone(mod, members, overview && hubsOnly ? 1 : L2_LAYOUT[mod.id].cols,
        overview ? mod.name : mod.name + ' · 本章精读网', `已通 ${mastered}/${all.length}`);
    });

    let totalEdges = 0;
    // 过滤两端都在当前画布上的边，并应用关系类型筛选
    const sourceEdges = overview ? RAW_DATA.edges : idx.intraEdgesByModule.get(state.activeModule);
    const edges = sourceEdges.filter((e) => {
      if (!nodeIdSet.has(e.from) || !nodeIdSet.has(e.to)) return false;
      totalEdges++;
      const nf = idx.nodeById.get(e.from);
      const nt = idx.nodeById.get(e.to);
      const isCross = nf && nt && nf.module !== nt.module;
      if (state.kwRelFilter === 'iff' && e.type !== 'iff') return false;
      if (state.kwRelFilter === 'implies' && e.type !== 'implies') return false;
      if (state.kwRelFilter === 'cross' && !isCross) return false;
      return true;
    });

    return { viewKey, nodes, edges, zones, totalEdges };
  }

  function getKwBannerDefaultText() {
    if (state.networkLevel === 'L2') {
      return '本章精读 · 悬停预览关联，点击卡片固定';
    }
    return state.kwWheelMode === 'pan'
      ? '双指/滚轮平动画布 · 捏合或 +/- 缩放 · 悬停看关联 · 单击精读'
      : '滚轮缩放 · 拖动/空格+拖平动画布 · 悬停看关联 · 单击精读';
  }

  function renderNetworkView() {
    const pane = document.getElementById('view-network');
    if (!pane) return;

    kwCardObserver?.disconnect();
    const isL2 = state.networkLevel === 'L2';
    const graph = buildKwGraphData();
    kwRuntime.viewKey = graph.viewKey;
    kwRuntime.nodes = graph.nodes;
    kwRuntime.edges = graph.edges;
    kwRuntime.zones = graph.zones;
    kwRuntime.nodeEls = new Map();

    const modTabsHtml = RAW_DATA.modules
      .map(
        (m) => `
          <button
            type="button"
            class="l2-mod-tab ${state.networkLevel === 'L2' && m.id === state.activeModule ? 'is-active' : ''}"
            data-module="${m.id}"
            data-switch-l2="${m.id}"
          >${escapeHtml((MODULE_COLORS[m.id] || {}).short || m.name)}</button>
        `
      )
      .join('');

    const leftToolbarHtml =
      state.networkLevel === 'L1'
        ? `
          <strong style="font-size:12.5px;">🕸️ L1 总织网</strong>
          <div class="kw-filter-group">
            <button type="button" class="kw-filter-btn ${state.kwL1Scope === 'hub' ? 'is-active' : ''}" data-kw-scope="hub">核心枢纽 (12)</button>
            <button type="button" class="kw-filter-btn ${state.kwL1Scope === 'all' ? 'is-active' : ''}" data-kw-scope="all">全书全景 (${RAW_DATA.nodes.length})</button>
          </div>
          <div class="l2-mod-tabs">${modTabsHtml}</div>
        `
        : `
          <button type="button" class="net-btn-sm" id="btn-back-l1">← L1 总网</button>
          <div class="l2-mod-tabs">${modTabsHtml}</div>
          <button type="button" class="net-btn-sm ${state.kwL2HubsOnly ? 'is-active' : ''}"
            id="btn-kw-l2-hubs" aria-pressed="${state.kwL2HubsOnly}">仅核心枢纽</button>
        `;

    pane.innerHTML = `
      <div class="net-bar">
        <div class="net-bar-left">
          ${leftToolbarHtml}
          <span class="kw-lod-badge" id="kw-lod-badge">标准视图 · 85%</span>
        </div>
        <div class="net-bar-right">
          <button type="button" class="net-btn-sm kw-mainline-toggle ${state.kwDrawerOpen ? 'is-active' : ''}" id="btn-toggle-mainline-drawer">
            🧭 跨章主线 (${mainlines.size})
          </button>
          <div class="kw-search-wrap">
            <input id="kw-search-input" class="kw-search-input" type="text" placeholder="搜知识点定位..." autocomplete="off" />
            <div id="kw-search-dropdown" class="kw-search-dropdown"></div>
          </div>
          <div class="kw-filter-group" id="kw-rel-filters">
            <button type="button" class="kw-filter-btn ${state.kwRelFilter === 'all' ? 'is-active' : ''}" data-kw-rel="all">全部 (${graph.totalEdges})</button>
            <button type="button" class="kw-filter-btn ${state.kwRelFilter === 'iff' ? 'is-active' : ''}" data-kw-rel="iff"><span class="kw-dot" style="background:#3b82f6"></span>等价 ⇔</button>
            <button type="button" class="kw-filter-btn ${state.kwRelFilter === 'implies' ? 'is-active' : ''}" data-kw-rel="implies"><span class="kw-dot" style="background:#f59e0b"></span>推导 ⇒</button>
            ${!isL2 ? `<button type="button" class="kw-filter-btn ${state.kwRelFilter === 'cross' ? 'is-active' : ''}" data-kw-rel="cross"><span class="kw-dot" style="background:#a855f7"></span>跨章</button>` : ''}
          </div>
          ${isL2 ? `<button type="button" class="net-btn-sm ${state.kwL2ShowAllLines ? 'is-active' : ''}"
            id="btn-kw-l2-lines" aria-pressed="${state.kwL2ShowAllLines}">常显全部连线</button>` : ''}
          <button type="button" class="net-btn-sm ${state.kwShowAllLabels ? 'is-active' : ''}" id="btn-kw-labels">
            ${state.kwShowAllLabels ? '隐藏关系词' : '显示关系词'}
          </button>
          <button type="button" class="net-btn-sm" id="btn-wide-canvas">
            ${state.sidebarCollapsed ? '◧ 题型树' : '⛶ 宽屏'}
          </button>
          <button type="button" class="net-btn-sm" id="btn-collapse-header-net" title="收起顶部两层栏，获得更大视野">
            ⌃ 收起顶栏
          </button>
        </div>
      </div>

      <div class="kw-workspace-split ${isL2 ? 'is-l2-focus' : ''} ${state.kwDrawerOpen ? 'is-drawer-open' : ''}" id="kw-workspace-split">
        <div class="kw-stage" id="kw-stage">
          <div class="kw-hover-banner" id="kw-hover-banner">
            ${getKwBannerDefaultText()}
          </div>

          <div class="kw-viewport" id="kw-viewport">
            <div class="kw-world" id="kw-world">
              <div class="kw-zones-layer" id="kw-zones-layer"></div>
              <svg class="kw-edges-svg" id="kw-edges-svg"></svg>
              <div class="kw-nodes-layer" id="kw-nodes-layer"></div>
              <div class="kw-labels-layer" id="kw-labels-layer"></div>
            </div>
          </div>

          <div class="kw-bottom-left">
            <div class="kw-minimap" id="kw-minimap">
              <svg id="kw-minimap-svg"></svg>
            </div>
            <div class="kw-controls-bar">
              <button type="button" class="net-btn-sm ${state.kwWheelMode === 'pan' ? 'active' : ''}" id="btn-kw-wheel-mode" title="切换滚轮/触控板默认行为：缩放 或 滑动画布">${state.kwWheelMode === 'pan' ? '🖐️ 滑动画布' : '🔍 滚轮缩放'}</button>
              <button type="button" class="net-btn-sm" id="btn-kw-zoom-out" title="缩小">−</button>
              <button type="button" class="net-btn-sm" id="btn-kw-fit" title="适应屏幕">适应屏幕</button>
              <button type="button" class="net-btn-sm" id="btn-kw-zoom-in" title="放大">+</button>
              <button type="button" class="net-btn-sm" id="btn-kw-reset" title="重置节点排布">重置</button>
            </div>
          </div>
        </div>

        ${isL2
          ? '<aside class="kw-l2-cross-panel" id="kw-l2-cross-panel" aria-label="按需跨章关联"></aside>'
          : '<aside class="kw-mainline-drawer" id="kw-mainline-drawer" aria-label="跨章主线逻辑抽屉"></aside>'}
      </div>
    `;

    state.kwHover = null;
    if (!kwRuntime.nodes.some((n) => n.id === state.kwSelectedNodeId)) state.kwSelectedNodeId = null;
    if (!kwRuntime.nodes.some((n) => n.id === state.kwL2CrossPreviewId)) state.kwL2CrossPreviewId = null;
    renderKwNodes();
    renderMath(document.getElementById('kw-nodes-layer'));
    layoutKwRows();
    drawKwEdges();
    if (state.kwDrawerOpen) renderMainlineDrawer();
    if (typeof ResizeObserver === 'function') {
      kwCardObserver = new ResizeObserver(() => {
        if (state.activeView !== 'network') return;
        if (kwRuntime.nodes.some((item) => kwRuntime.nodeEls.get(item.id).offsetHeight !== item.h)) {
          redrawActiveNetworkSVGs();
        }
      });
      kwRuntime.nodeEls.forEach((el) => kwCardObserver.observe(el));
    }
    const savedCam = kwRuntime.cameras.get(graph.viewKey);
    if (savedCam) {
      Object.assign(kwRuntime, savedCam);
      applyKwTransform(false);
    } else {
      fitKwScreen(false);
    }
  }

  // 在世界坐标中测量；缩放只改变镜头，拖动位置单独保留。
  function layoutKwRows() {
    const overrides = kwRuntime.posOverrides.get(kwRuntime.viewKey);
    for (const item of kwRuntime.nodes) {
      const el = kwRuntime.nodeEls.get(item.id);
      item.w = el.offsetWidth;
      item.h = el.offsetHeight;
    }
    const columnWidths = [0, 0];
    const bandHeights = [0, 0];
    for (const [i, zone] of kwRuntime.zones.entries()) {
      const rowHeights = [];
      let cardWidth = 0;
      for (const item of zone.items) {
        rowHeights[item.row] = Math.max(rowHeights[item.row] || 0, item.h);
        cardWidth = Math.max(cardWidth, item.w);
      }
      const stride = cardWidth + 100;
      let y = 64;
      const rowOffsets = Array.from(rowHeights, (height) => {
        const top = y;
        y += (height || 0) + 64;
        return top;
      });
      zone.w = (zone.cols - 1) * stride + cardWidth + 56;
      zone.h = y - 36;
      for (const item of zone.items) {
        item.x = 28 + item.col * stride;
        item.y = rowOffsets[item.row];
      }
      columnWidths[i % 2] = Math.max(columnWidths[i % 2], zone.w);
      const band = Math.floor(i / 2);
      bandHeights[band] = Math.max(bandHeights[band], zone.h);
    }
    kwRuntime.zones.forEach((zone, i) => {
      zone.x = 36 + (i % 2 ? columnWidths[0] + 120 : 0);
      zone.y = 26 + (i >= 2 ? bandHeights[0] + 100 : 0);
      zone.items.forEach((item) => {
        const moved = overrides?.get(item.id);
        item.x = moved?.x ?? (zone.x + item.x);
        item.y = moved?.y ?? (zone.y + item.y);
      });
    });
    for (const item of kwRuntime.nodes) {
      const el = kwRuntime.nodeEls.get(item.id);
      el.style.left = item.x + 'px';
      el.style.top = item.y + 'px';
    }
    renderKwZones();
  }

  function renderKwL2CrossPanel() {
    const panel = document.getElementById('kw-l2-cross-panel');
    if (!panel) return;

    const pinnedId = state.kwSelectedNodeId;
    const nodeId = pinnedId || state.kwL2CrossPreviewId;
    const key = pinnedId ? `pinned:${pinnedId}` : nodeId || '';
    if (panel.dataset.focusKey === key) return;
    panel.dataset.focusKey = key;

    const node = idx.nodeById.get(nodeId);
    const info = idx.crossInfoByNodeId.get(nodeId);
    const heading = node ? `${node.short_title} · 跨章关联 (${info.total})` : '跨章关联 · 按需展开';
    const summary = !node ? '悬停预览，点击固定。' : pinnedId ? '已固定 · 点空白处或按 Esc 取消' : '预览中 · 点击卡片可固定';
    const total = (idx.nodesByModule.get(state.activeModule) || []).reduce((sum, n) => sum + idx.crossInfoByNodeId.get(n.id).total, 0);
    const groups = RAW_DATA.modules.map((mod) => {
      const bucket = info?.byModule.get(mod.id);
      if (!bucket) return '';
      const rows = bucket.edges.map((edge) => {
        const incoming = edge.to === nodeId;
        const other = idx.nodeById.get(incoming ? edge.from : edge.to);
        const direction = edge.type === 'iff' ? '⇔ 等价' : incoming ? '← 来自' : '→ 推向';
        return `
          <button type="button" class="kw-ml-local-item" data-module="${mod.id}" data-kw-cross-node="${other.id}">
            <span class="kw-ml-local-item-top">
              <span class="kw-ml-local-arrow">${escapeHtml(other.short_title)}</span>
              <span class="kw-ml-local-edge-label">${direction} · ${escapeHtml(edge.short_label)}</span>
            </span>
            <span class="kw-ml-local-edge-cond">${formatRichText(edge.condition || '', { inline: true })}</span>
          </button>`;
      }).join('');
      return `
        <section class="kw-l2-cross-group" data-module="${mod.id}">
          <h4>${escapeHtml(mod.name)} <span>${bucket.edges.length} 项</span></h4>
          <div class="kw-ml-local-list">${rows}</div>
        </section>`;
    }).join('');
    const empty = node ? '这个知识点暂无直接跨章关联。' : `本章有 ${total} 条跨章关联。悬停或点击卡片可按章查看。`;

    panel.innerHTML = `
      <div class="kw-l2-cross-head">
        <h3>${escapeHtml(heading)}</h3>
        <p>${summary}</p>
        ${node ? `<div class="kw-l2-cross-actions">
          <button type="button" class="net-btn-sm" data-ml-l3="${node.id}">L3 精读 ↗</button>
          ${pinnedId ? '<button type="button" class="net-btn-sm" id="btn-kw-l2-unpin">取消固定</button>' : ''}
        </div>` : ''}
      </div>
      <div class="kw-l2-cross-scroll">${groups || `<p class="kw-l2-cross-empty">${empty}</p>`}</div>`;
    renderMath(panel);
  }

  function clearKwL2Focus() {
    state.kwSelectedNodeId = null;
    state.kwL2CrossPreviewId = null;
    state.kwHover = null;
    updateKwHighlight();
    renderKwMinimap();
  }

  function renderKwZones() {
    const layer = document.getElementById('kw-zones-layer');
    if (!layer) return;
    layer.innerHTML = kwRuntime.zones
      .map(
        (z) => `
          <div class="kw-zone" data-module="${z.module}"
            style="left:${z.x}px;top:${z.y}px;width:${z.w}px;height:${z.h}px;">
            <div class="kw-zone-head">
              <div class="kw-zone-title">
                <span>${escapeHtml(z.title)}</span>
                <span class="kw-zone-stat">${escapeHtml(z.stat)}</span>
              </div>
              ${z.showEnterL2 ? `<button type="button" class="btn-enter-l2" data-enter-l2="${z.module}">进入 L2 精读网 →</button>` : ''}
            </div>
          </div>
        `
      )
      .join('');
  }

  function renderKwNodes() {
    const layer = document.getElementById('kw-nodes-layer');
    if (!layer) return;
    layer.innerHTML = '';

    kwRuntime.nodes.forEach((item) => {
      const node = item.node;
      const st = getNodeStatus(node.id);
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `kw-node ${node.tier === 'hub' ? 'is-hub' : ''}`;
      el.dataset.nodeId = node.id;
      el.dataset.module = node.module;
      const section = node.sub_topic.startsWith('【') ? '补充' : node.sub_topic.split(' ')[0];
      const isL2 = state.networkLevel === 'L2';
      const crossCount = isL2 ? idx.crossInfoByNodeId.get(node.id).total : 0;
      const scope = node.sub_topic.includes('仅数一') ? ' · 数一' : '';
      el.innerHTML = `
        <span class="kw-node-heading">
          <span class="kw-section">${escapeHtml(section + scope)}</span>
          <strong class="kw-node-title">${escapeHtml(node.short_title)}</strong>
          <span class="status-dot ${st}" aria-label="${STATUS_META[st].short}" title="${STATUS_META[st].short}"></span>
        </span>
        <span class="kw-node-formula">${formatRichText(node.short_formula, { inline: true })}</span>
        ${isL2 && (node.tier === 'hub' || crossCount) ? `<span class="kw-l2-node-badges">
          ${node.tier === 'hub' ? '<span class="kw-l2-node-hub">核心枢纽</span>' : ''}
          ${crossCount ? `<span class="kw-l2-node-cross">跨章 ${crossCount}</span>` : ''}
        </span>` : ''}
      `;

      el.addEventListener('mouseenter', () => {
        state.kwHover = { type: 'node', id: node.id };
        if (isL2) state.kwL2CrossPreviewId = node.id;
        updateKwHighlight();
      });
      if (isL2) {
        el.addEventListener('focus', () => {
          state.kwL2CrossPreviewId = node.id;
          updateKwHighlight();
        });
      }
      el.addEventListener('mouseleave', () => {
        if (state.kwHover && state.kwHover.type === 'node' && state.kwHover.id === node.id) {
          state.kwHover = null;
          updateKwHighlight();
        }
      });

      el.addEventListener('mousedown', (e) => {
        if (e.button !== 0 || kwRuntime.spaceHeld) return;
        e.stopPropagation();
        kwRuntime.draggingItem = item;
        kwRuntime.didDrag = false;
        const rect = el.getBoundingClientRect();
        kwRuntime.dragOffset.x = (e.clientX - rect.left) / kwRuntime.scale;
        kwRuntime.dragOffset.y = (e.clientY - rect.top) / kwRuntime.scale;
        el.classList.add('is-dragging');
      });

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (kwRuntime.spaceHeld) return;
        if (!kwRuntime.didDrag || e.detail === 0) {
          if (isL2 && state.kwSelectedNodeId === node.id) clearKwL2Focus();
          else selectKwNode(node.id, false);
          if (!isL2) openL3Modal(node.id, false);
        }
      });

      layer.appendChild(el);
      kwRuntime.nodeEls.set(node.id, el);
    });
  }

  function getKwItemBox(item) {
    const { w, h } = item;
    return { x: item.x, y: item.y, w, h, cx: item.x + w / 2, cy: item.y + h / 2 };
  }

  function drawKwEdges() {
    const svg = document.getElementById('kw-edges-svg');
    const labelsLayer = document.getElementById('kw-labels-layer');
    if (!svg || !labelsLayer) return;

    const itemById = new Map();
    kwRuntime.nodes.forEach((it) => itemById.set(it.id, it));

    svg.innerHTML = '';
    labelsLayer.innerHTML = '';

    const isDark = state.theme === 'dark';
    const colIff = isDark ? '#22d3ee' : '#2563eb';
    const colImp = isDark ? '#fbbf24' : '#d97706';
    const colCross = isDark ? '#c084fc' : '#7c3aed';

    const defs = createSvgEl('defs');
    const mkArrow = (id, color, isStart) => {
      const m = createSvgEl('marker', {
        id,
        viewBox: '0 0 10 10',
        refX: isStart ? '2' : '8.5',
        refY: '5',
        markerWidth: '7',
        markerHeight: '7',
        orient: 'auto-start-reverse',
      });
      m.appendChild(
        createSvgEl('path', {
          d: 'M 1 1.5 L 8.5 5 L 1 8.5',
          fill: 'none',
          stroke: color,
          'stroke-width': '1.8',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        })
      );
      return m;
    };
    defs.appendChild(mkArrow('kw-arr-iff', colIff, false));
    defs.appendChild(mkArrow('kw-arr-iff-s', colIff, true));
    defs.appendChild(mkArrow('kw-arr-imp', colImp, false));
    defs.appendChild(mkArrow('kw-arr-cross', colCross, false));
    defs.appendChild(mkArrow('kw-arr-cross-s', colCross, true));
    svg.appendChild(defs);
    const leaders = createSvgEl('g', { class: 'kw-label-leaders', 'pointer-events': 'none' });
    svg.appendChild(leaders);

    const pairCount = new Map();
    kwRuntime.labelPaths = new Map();

    kwRuntime.edges.forEach((edge) => {
      const itA = itemById.get(edge.from);
      const itB = itemById.get(edge.to);
      if (!itA || !itB) return;

      const boxA = getKwItemBox(itA);
      const boxB = getKwItemBox(itB);
      const pairKey = [edge.from, edge.to].sort().join('__');
      const offsetIdx = pairCount.get(pairKey) || 0;
      pairCount.set(pairKey, offsetIdx + 1);
      const spread = ((offsetIdx % 3) - 1) * 16;

      const dx = boxB.cx - boxA.cx;
      const dy = boxB.cy - boxA.cy;
      let sx, sy, ex, ey, cx1, cy1, cx2, cy2;

      if (Math.abs(dx) >= Math.abs(dy) * 0.8) {
        const dir = dx >= 0 ? 1 : -1;
        sx = boxA.cx + dir * (boxA.w / 2);
        sy = boxA.cy + spread;
        ex = boxB.cx - dir * (boxB.w / 2 + 4);
        ey = boxB.cy + spread;
        const bend = Math.max(55, Math.abs(ex - sx) * 0.42);
        cx1 = sx + dir * bend;
        cy1 = sy + spread * 0.4;
        cx2 = ex - dir * bend;
        cy2 = ey + spread * 0.4;
      } else {
        const dir = dy >= 0 ? 1 : -1;
        sx = boxA.cx + spread;
        sy = boxA.cy + dir * (boxA.h / 2);
        ex = boxB.cx + spread;
        ey = boxB.cy - dir * (boxB.h / 2 + 4);
        const bend = Math.max(48, Math.abs(ey - sy) * 0.42);
        cx1 = sx + spread * 0.5;
        cy1 = sy + dir * bend;
        cx2 = ex + spread * 0.5;
        cy2 = ey - dir * bend;
      }

      const isCross = itA.module !== itB.module;
      const isIff = edge.type === 'iff';
      const strokeColor = isCross ? colCross : isIff ? colIff : colImp;
      const endMarker = isCross ? 'url(#kw-arr-cross)' : isIff ? 'url(#kw-arr-iff)' : 'url(#kw-arr-imp)';
      const startMarker = isIff ? (isCross ? 'url(#kw-arr-cross-s)' : 'url(#kw-arr-iff-s)') : 'none';

      const d = `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`;
      const path = createSvgEl('path', {
        d,
        stroke: strokeColor,
        class: `kw-edge-path ${isIff ? '' : 'is-dashed'}`,
        'marker-end': endMarker,
        'marker-start': startMarker,
        'data-edge-id': edge.id,
        'data-from': edge.from,
        'data-to': edge.to,
      });

      const hit = createSvgEl('path', {
        d,
        class: 'kw-edge-hit',
        'data-edge-id': edge.id,
      });
      hit.addEventListener('mouseenter', () => {
        state.kwHover = { type: 'edge', id: edge.id };
        updateKwHighlight();
      });
      hit.addEventListener('mouseleave', () => {
        if (state.kwHover && state.kwHover.type === 'edge' && state.kwHover.id === edge.id) {
          state.kwHover = null;
          updateKwHighlight();
        }
      });

      svg.appendChild(path);
      svg.appendChild(hit);

      const pill = document.createElement('div');
      pill.className = 'kw-edge-pill';
      kwRuntime.labelPaths.set(edge.id, path);
      pill.dataset.edgeId = edge.id;
      pill.dataset.from = edge.from;
      pill.dataset.to = edge.to;
      pill.textContent = edge.short_label;
      labelsLayer.appendChild(pill);
    });

    updateKwHighlight();
  }

  function updateKwHighlight() {
    const svg = document.getElementById('kw-edges-svg');
    const labelsLayer = document.getElementById('kw-labels-layer');
    const banner = document.getElementById('kw-hover-banner');
    if (!svg || !labelsLayer || !banner) return;
    const isL2 = state.networkLevel === 'L2';
    svg.classList.toggle('is-quiet', isL2 && !state.kwL2ShowAllLines);

    const drawerFocus = getActiveDrawerFocus();
    const activeMlCtx = state.kwDrawerOpen && state.kwDrawerMode === 'mainline' ? getActiveMainlineContext() : null;
    const localNodeId = state.kwDrawerOpen && state.kwDrawerMode === 'local' ? (state.kwLocalNodeId || state.kwSelectedNodeId) : null;

    let focus = null;
    if (state.kwHover) {
      focus = state.kwHover;
    } else if (drawerFocus) {
      focus = { type: 'drawer', data: drawerFocus };
    } else if (activeMlCtx && activeMlCtx.meta) {
      focus = { type: 'mainline', ml: activeMlCtx.ml, meta: activeMlCtx.meta };
    } else if (localNodeId) {
      focus = { type: 'node', id: localNodeId };
    } else if (state.kwSelectedNodeId) {
      focus = { type: 'node', id: state.kwSelectedNodeId };
    }

    const activeNodes = new Set();
    const activeEdgeIds = new Set();

    if (focus) {
      if (focus.type === 'drawer') {
        (focus.data.nodeIds || []).forEach((nid) => activeNodes.add(nid));
        (focus.data.edgeIds || []).forEach((eid) => activeEdgeIds.add(eid));
        kwRuntime.edges.forEach((e) => {
          if (activeEdgeIds.has(e.id)) {
            activeNodes.add(e.from);
            activeNodes.add(e.to);
          }
        });
        if (focus.data.kind === 'node' && focus.data.nodeIds && focus.data.nodeIds.length === 1) {
          const nid = focus.data.nodeIds[0];
          kwRuntime.edges.forEach((e) => {
            if ((e.from === nid || e.to === nid) && (!activeMlCtx || activeMlCtx.meta.allEdgeIds.has(e.id))) {
              activeNodes.add(e.from);
              activeNodes.add(e.to);
              activeEdgeIds.add(e.id);
            }
          });
        }
      } else if (focus.type === 'mainline') {
        focus.meta.allNodeIds.forEach((nid) => activeNodes.add(nid));
        focus.meta.allEdgeIds.forEach((eid) => activeEdgeIds.add(eid));
      } else if (focus.type === 'node') {
        activeNodes.add(focus.id);
        kwRuntime.edges.forEach((e) => {
          if (e.from === focus.id || e.to === focus.id) {
            activeNodes.add(e.from);
            activeNodes.add(e.to);
            activeEdgeIds.add(e.id);
          }
        });
      } else if (focus.type === 'edge') {
        const eObj = kwRuntime.edges.find((e) => e.id === focus.id);
        if (eObj) {
          activeNodes.add(eObj.from);
          activeNodes.add(eObj.to);
          activeEdgeIds.add(eObj.id);
        }
      }
    }

    const mlMemberSet = activeMlCtx && activeMlCtx.meta ? activeMlCtx.meta.allNodeIds : null;
    kwRuntime.nodeEls.forEach((el, nid) => {
      const selected = nid === state.kwSelectedNodeId;
      el.classList.toggle('is-selected', selected);
      if (isL2) el.setAttribute('aria-pressed', String(selected));
      el.classList.toggle('is-mainline-member', Boolean(mlMemberSet && mlMemberSet.has(nid)));
      el.classList.toggle('is-highlighted', Boolean(focus && activeNodes.has(nid)));
      el.classList.toggle('is-dimmed', Boolean(focus && !activeNodes.has(nid)));
    });

    svg.querySelectorAll('.kw-edge-path').forEach((p) => {
      const eid = p.getAttribute('data-edge-id');
      const isRel = Boolean(focus && activeEdgeIds.has(eid));
      p.classList.toggle('is-highlighted', isRel);
      p.classList.toggle('is-dimmed', Boolean(focus && !isRel));
    });

    const obstacles = kwRuntime.nodes.map((n) => ({ x: n.x, y: n.y, w: n.w, h: n.h }));
    const showLabels = state.kwShowAllLabels;
    const visible = [];
    labelsLayer.querySelectorAll('.kw-edge-pill').forEach((pill) => {
      const related = activeEdgeIds.has(pill.dataset.edgeId);
      const showPill = focus?.type === 'mainline' ? (showLabels && related) : (related || showLabels);
      pill.classList.toggle('is-active', related);
      pill.classList.toggle('is-visible', showPill);
      pill.classList.toggle('is-dimmed', Boolean(focus && !related && showPill));
      if (showPill) visible.push(pill);
    });
    // 优先为焦点边分配曲线上的空位；稠密区再向相邻空白小幅移动。
    visible.sort((a, b) => Number(activeEdgeIds.has(b.dataset.edgeId)) - Number(activeEdgeIds.has(a.dataset.edgeId)));
    const leaders = svg.querySelector('.kw-label-leaders');
    leaders?.replaceChildren();
    visible.forEach((pill, i) => {
      const path = kwRuntime.labelPaths.get(pill.dataset.edgeId);
      if (!path) return;
      const length = path.getTotalLength();
      const fractions = [0.35, 0.5, 0.65];
      const first = fractions[i % fractions.length];
      const samples = [first, ...fractions, 0.2, 0.8, 0.1, 0.9].map((t) => path.getPointAtLength(t * length));
      const w = pill.offsetWidth;
      const h = pill.offsetHeight;
      if (!w || !h) return;
      for (let ring = 0; ; ring++) {
        const offsets = ring ? [[0, -ring*h], [0, ring*h], [-ring*w/2, 0], [ring*w/2, 0]] : [[0, 0]];
        for (const [dx, dy] of offsets) {
          for (const p of samples) {
            const x = p.x + dx - w/2, y = p.y + dy - h/2;
            if (obstacles.some((b) => x < b.x+b.w+4 && x+w+4 > b.x && y < b.y+b.h+4 && y+h+4 > b.y)) continue;
            pill.style.left = (x + w/2) + 'px';
            pill.style.top = (y + h/2) + 'px';
            if (ring && leaders) {
              leaders.appendChild(createSvgEl('line', {
                x1: p.x, y1: p.y, x2: x + w/2, y2: y + h/2,
                stroke: path.getAttribute('stroke'), 'stroke-dasharray': '2 2',
                opacity: focus && !activeEdgeIds.has(pill.dataset.edgeId) ? 0.1 : 0.7,
              }));
            }
            obstacles.push({ x, y, w, h });
            return;
          }
        }
      }
    });

    if (!focus) {
      banner.classList.remove('is-active');
      banner.textContent = getKwBannerDefaultText();
    } else if (focus.type === 'edge') {
      const eObj = RAW_DATA.edges.find((e) => e.id === focus.id);
      if (eObj) {
        const nf = idx.nodeById.get(eObj.from);
        const nt = idx.nodeById.get(eObj.to);
        const sym = eObj.type === 'iff' ? '⇔' : '⇒';
        banner.classList.add('is-active');
        banner.innerHTML = `<strong>${escapeHtml(nf.sub_topic.split(' ')[0])} ${sym} ${escapeHtml(nt.sub_topic.split(' ')[0])}</strong>：${formatRichText(eObj.condition, { inline: true })}`;
        renderMath(banner);
      }
    } else if (focus.type === 'drawer') {
      banner.classList.add('is-active');
      banner.innerHTML = `<strong>${formatRichText(focus.data.label, { inline: true })}</strong> · 高亮 ${activeEdgeIds.size} 条真实边`;
      renderMath(banner);
    } else if (focus.type === 'mainline') {
      banner.classList.add('is-active');
      banner.innerHTML = `<strong>${escapeHtml(focus.ml.shortName)}</strong> · 已点亮 ${focus.meta.allNodeIds.size} 个节点与 ${focus.meta.allEdgeIds.size} 条真实连线 · 悬停任意节点或点击右侧步骤继续聚焦`;
    } else {
      const nObj = idx.nodeById.get(focus.id);
      if (nObj) {
        banner.classList.add('is-active');
        const hint = isL2 ? '点击卡片固定关联' : '单击打开 L3 精读';
        banner.innerHTML = `<strong>${escapeHtml(nObj.short_title)}</strong> · 关联 ${activeEdgeIds.size} 条关系 · ${hint}`;
      }
    }

    if (isL2) renderKwL2CrossPanel();
    syncDrawerFocusClasses();
  }

  function scheduleKwMinimap() {
    if (kwRuntime.minimapRaf) return;
    kwRuntime.minimapRaf = requestAnimationFrame(() => {
      kwRuntime.minimapRaf = 0;
      renderKwMinimap();
    });
  }

  function applyKwTransform(animate) {
    const world = document.getElementById('kw-world');
    const badge = document.getElementById('kw-lod-badge');
    if (!world) return;
    if (kwRuntime.transitionTimer) {
      clearTimeout(kwRuntime.transitionTimer);
      kwRuntime.transitionTimer = null;
    }
    if (animate) {
      world.style.transition = 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)';
      kwRuntime.transitionTimer = setTimeout(() => {
        kwRuntime.transitionTimer = null;
        if (world) world.style.transition = '';
      }, 300);
    } else {
      world.style.transition = '';
    }
    world.style.transform = `translate3d(${kwRuntime.tx}px, ${kwRuntime.ty}px, 0) scale(${kwRuntime.scale})`;
    world.classList.remove('lod-overview', 'lod-detail');
    let lodLabel = '标准视图';
    if (kwRuntime.scale < 0.66) {
      world.classList.add('lod-overview');
      lodLabel = '全局概览';
    } else if (kwRuntime.scale > 1.14) {
      world.classList.add('lod-detail');
      lodLabel = '局部放大';
    }
    if (badge) {
      badge.textContent = `${lodLabel} · ${Math.round(kwRuntime.scale * 100)}%`;
    }
    kwRuntime.cameras.set(kwRuntime.viewKey, {
      scale: kwRuntime.scale,
      tx: kwRuntime.tx,
      ty: kwRuntime.ty,
    });
    scheduleKwMinimap();
  }

  function zoomKwAt(factor, x, y, animate) {
    const next = Math.min(1.75, Math.max(0.05, kwRuntime.scale * factor));
    if (next === kwRuntime.scale) return;
    const ratio = next / kwRuntime.scale;
    kwRuntime.tx = x - (x - kwRuntime.tx) * ratio;
    kwRuntime.ty = y - (y - kwRuntime.ty) * ratio;
    kwRuntime.scale = next;
    applyKwTransform(animate);
  }

  function fitKwScreen(animate) {
    const vp = document.getElementById('kw-viewport');
    if (!vp || !kwRuntime.nodes.length) return;
    const rect = vp.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    kwRuntime.nodes.forEach((it) => {
      minX = Math.min(minX, it.x - 30);
      minY = Math.min(minY, it.y - 50);
      maxX = Math.max(maxX, it.x + it.w + 24);
      maxY = Math.max(maxY, it.y + it.h + 24);
    });
    kwRuntime.zones.forEach((z) => {
      minX = Math.min(minX, z.x);
      minY = Math.min(minY, z.y);
      maxX = Math.max(maxX, z.x + z.w);
      maxY = Math.max(maxY, z.y + z.h);
    });

    const availW = rect.width;
    const availH = Math.max(240, rect.height - 20);
    const gw = Math.max(1, maxX - minX);
    const gh = Math.max(1, maxY - minY);

    kwRuntime.scale = Math.min(1.05, Math.max(0.05, Math.min((availW - 48) / gw, (availH - 48) / gh)));
    kwRuntime.tx = (availW - gw * kwRuntime.scale) / 2 - minX * kwRuntime.scale;
    kwRuntime.ty = (availH - gh * kwRuntime.scale) / 2 - minY * kwRuntime.scale + 10;
    applyKwTransform(Boolean(animate));
  }

  function flyToKwNode(nodeId) {
    const item = kwRuntime.nodes.find((it) => it.id === nodeId);
    const vp = document.getElementById('kw-viewport');
    if (!item || !vp) return;
    const rect = vp.getBoundingClientRect();
    const box = getKwItemBox(item);
    const targetScale = Math.max(kwRuntime.scale, 0.94);
    const availW = rect.width;
    kwRuntime.scale = Math.min(1.3, targetScale);
    kwRuntime.tx = availW / 2 - box.cx * kwRuntime.scale;
    kwRuntime.ty = rect.height / 2 - box.cy * kwRuntime.scale;
    applyKwTransform(true);
  }

  function fitKwNodes(nodeIds, animate) {
    const vp = document.getElementById('kw-viewport');
    if (!vp) return;
    const idSet = new Set(nodeIds || []);
    const items = kwRuntime.nodes.filter((it) => idSet.has(it.id));
    if (!items.length) {
      fitKwScreen(animate);
      return;
    }
    const rect = vp.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    items.forEach((it) => {
      minX = Math.min(minX, it.x - 45);
      minY = Math.min(minY, it.y - 45);
      maxX = Math.max(maxX, it.x + it.w + 45);
      maxY = Math.max(maxY, it.y + it.h + 45);
    });
    const availW = rect.width;
    const availH = Math.max(240, rect.height - 20);
    const gw = Math.max(1, maxX - minX);
    const gh = Math.max(1, maxY - minY);

    kwRuntime.scale = Math.min(1.02, Math.max(0.18, Math.min((availW - 44) / gw, (availH - 44) / gh)));
    kwRuntime.tx = (availW - gw * kwRuntime.scale) / 2 - minX * kwRuntime.scale;
    kwRuntime.ty = (availH - gh * kwRuntime.scale) / 2 - minY * kwRuntime.scale + 8;
    applyKwTransform(Boolean(animate));
  }

  function renderKwMinimap() {
    const svg = document.getElementById('kw-minimap-svg');
    const vp = document.getElementById('kw-viewport');
    if (!svg || !vp || !kwRuntime.nodes.length) return;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    kwRuntime.nodes.forEach((it) => {
      minX = Math.min(minX, it.x - 40);
      minY = Math.min(minY, it.y - 40);
      maxX = Math.max(maxX, it.x + it.w + 24);
      maxY = Math.max(maxY, it.y + it.h + 24);
    });
    const vw = Math.max(1, maxX - minX);
    const vh = Math.max(1, maxY - minY);
    kwRuntime.minimapBounds = { minX, minY, vw, vh };
    svg.setAttribute('viewBox', `${minX} ${minY} ${vw} ${vh}`);

    const itemById = new Map();
    kwRuntime.nodes.forEach((it) => itemById.set(it.id, it));

    let html = '';
    kwRuntime.edges.forEach((e) => {
      const a = itemById.get(e.from);
      const b = itemById.get(e.to);
      if (!a || !b) return;
      html += `<line x1="${a.x + a.w / 2}" y1="${a.y + a.h / 2}" x2="${b.x + b.w / 2}" y2="${b.y + b.h / 2}" stroke="rgba(148,163,184,0.35)" stroke-width="6"/>`;
    });
    const drawerFocus = getActiveDrawerFocus();
    const activeMlCtx = state.kwDrawerOpen && state.kwDrawerMode === 'mainline' ? getActiveMainlineContext() : null;
    kwRuntime.nodes.forEach((it) => {
      const accent = (MODULE_COLORS[it.module] || {}).accent || '#3b82f6';
      const active = drawerFocus
        ? (drawerFocus.nodeIds || []).includes(it.id)
        : activeMlCtx?.meta
          ? activeMlCtx.meta.allNodeIds.has(it.id)
          : it.id === state.kwSelectedNodeId;
      html += `<rect x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" rx="22" fill="${accent}" fill-opacity="${active ? 0.95 : 0.45}"/>`;
    });

    const rect = vp.getBoundingClientRect();
    const rx = -kwRuntime.tx / kwRuntime.scale;
    const ry = -kwRuntime.ty / kwRuntime.scale;
    const rw = rect.width / kwRuntime.scale;
    const rh = rect.height / kwRuntime.scale;
    const frameColor = state.theme === 'dark' ? '#22d3ee' : '#2563eb';
    html += `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="${frameColor}" fill-opacity="0.09" stroke="${frameColor}" stroke-width="${Math.max(8, vw * 0.008)}"/>`;
    svg.innerHTML = html;
  }

  function panKwToMinimapPoint(clientX, clientY) {
    const mm = document.getElementById('kw-minimap');
    const vp = document.getElementById('kw-viewport');
    const bounds = kwRuntime.minimapBounds;
    if (!mm || !vp || !bounds) return;
    const mmRect = mm.getBoundingClientRect();
    const vpRect = vp.getBoundingClientRect();
    if (!mmRect.width || !mmRect.height || !vpRect.width || !vpRect.height) return;
    const scaleX = mmRect.width / bounds.vw;
    const scaleY = mmRect.height / bounds.vh;
    const svgScale = Math.min(scaleX, scaleY);
    const drawnW = bounds.vw * svgScale;
    const drawnH = bounds.vh * svgScale;
    const offsetX = (mmRect.width - drawnW) / 2;
    const offsetY = (mmRect.height - drawnH) / 2;
    const worldX = bounds.minX + (clientX - mmRect.left - offsetX) / svgScale;
    const worldY = bounds.minY + (clientY - mmRect.top - offsetY) / svgScale;
    kwRuntime.tx = vpRect.width / 2 - worldX * kwRuntime.scale;
    kwRuntime.ty = vpRect.height / 2 - worldY * kwRuntime.scale;
    applyKwTransform(false);
  }

  function selectKwNode(nodeId, shouldFly) {
    if (!idx.nodeById.has(nodeId)) return;
    state.kwSelectedNodeId = nodeId;
    state.kwHover = null;
    if (state.kwDrawerOpen && state.kwDrawerMode === 'local') {
      state.kwLocalNodeId = nodeId;
      renderMainlineDrawer();
    }
    if (shouldFly) flyToKwNode(nodeId);
    updateKwHighlight();
    renderKwMinimap();
  }

  function redrawActiveNetworkSVGs() {
    if (state.activeView !== 'network') return;
    layoutKwRows();
    drawKwEdges();
    renderKwMinimap();
  }

  // =========================================================
  // 9. L3 NODE DETAIL MODAL
  // =========================================================
  function renderL3Modal(resetScroll) {
    const backdrop = document.getElementById('l3-modal-backdrop');
    const header = document.getElementById('l3-modal-header');
    const body = document.getElementById('l3-modal-body');
    const nodeId = state.l3HistoryStack[state.l3HistoryStack.length - 1];
    const node = idx.nodeById.get(nodeId);
    if (!node) return;

    const groups = { '前置': [], '推导': [], '跨章': [] };
    for (const edge of RAW_DATA.edges) {
      if (edge.from !== nodeId && edge.to !== nodeId) continue;
      const incoming = edge.to === nodeId;
      const other = idx.nodeById.get(incoming ? edge.from : edge.to);
      const group = other.module !== node.module ? '跨章' : incoming ? '前置' : '推导';
      const arrow = edge.type === 'iff' ? '⇔' : incoming ? '←' : '→';
      groups[group].push(`<button type="button" class="ref-node-chip" data-module="${other.module}" data-l3-jump="${other.id}">${arrow} ${escapeHtml(other.short_title)} · ${escapeHtml(edge.short_label)}</button>`);
    }
    const relations = Object.entries(groups).filter(([, chips]) => chips.length).map(([name, chips]) =>
      `<div class="kw-relation-row"><strong>${name}</strong><div>${chips.join('')}</div></div>`
    ).join('');
    const mod = idx.moduleById.get(node.module);
    const st = getNodeStatus(node.id);
    const canBack = state.l3HistoryStack.length > 1;
    const mlRefs = idx.mainlinesByNodeId.get(node.id) || [];
    const labEntry = window.LA_LOGIC_LAB && typeof window.LA_LOGIC_LAB.getNodeLabEntry === 'function'
      ? window.LA_LOGIC_LAB.getNodeLabEntry(node.id)
      : null;
    const linkedProblems = idx.problemsByNodeId.get(node.id) || [];
    const incompleteProblems = linkedProblems.filter((x) => getProblemStatus(x.problem.id) !== 'mastered');
    const showFalseMastery = st === 'mastered' && incompleteProblems.length > 0;

    header.innerHTML = `
      <div class="l3-head-top">
        <div class="l3-head-title-area">
          <div class="l3-head-badges">
            <span class="module-chip" data-module="${node.module}">${escapeHtml(mod ? mod.name : '')}</span>
            <span class="source-badge">${escapeHtml(node.sub_topic)}</span>
            ${node.tier === 'hub' ? `<span class="hub-badge">核心枢纽</span>` : ''}
          </div>
          <h2 class="l3-modal-title" id="l3-modal-title">${formatRichText(node.title, { inline: true })}</h2>
        </div>
        <div class="l3-nav-btns">
          ${canBack ? `<button type="button" class="action-btn" id="btn-l3-back">← 返回上一节点 (${state.l3HistoryStack.length - 1})</button>` : ''}
          ${
            labEntry
              ? `<button type="button" class="action-btn" data-open-lab-node="${node.id}">🧪 ${escapeHtml(labEntry.label)}</button>`
              : ''
          }
          ${
            mlRefs.length
              ? `<button type="button" class="action-btn" data-open-mainline="${mlRefs[0].mainline.id}" data-open-mainline-node="${node.id}">🧭 跨章主线</button>`
              : `<button type="button" class="action-btn" data-open-local-drawer="${node.id}">🕸️ 抽屉看脉络</button>`
          }
          <button type="button" class="action-btn" id="btn-l3-locate" data-locate-mod="${node.module}" data-locate-node="${node.id}">🔍 定位织网图</button>
          <button type="button" class="icon-btn" id="btn-l3-close" aria-label="关闭弹窗">✕</button>
        </div>
      </div>

      <div class="l3-head-controls">
        <div style="font-size:12px;color:var(--ink-muted);">知识点熟练度（实时联动进度条与假掌握检测）：</div>
        <div class="proficiency-switcher" role="group" aria-label="知识点熟练度切换">
          ${VALID_STATUSES.map(
            (s) => `
              <button
                type="button"
                class="prof-btn ${st === s ? 'is-active' : ''}"
                data-status="${s}"
                data-set-node-status="${s}"
              >${STATUS_META[s].label}</button>
            `
          ).join('')}
        </div>
      </div>
    `;

    let falseBannerHtml = '';
    if (showFalseMastery) {
      falseBannerHtml = `
        <div class="false-mastery-alert">
          <div>
            <strong>🚨 假掌握反向预警：结论已标为「已通」，但实战尚未闭环！</strong>
            <div style="font-size:12.5px;margin-top:2px;">
              关联例题中有 <strong>${incompleteProblems.length}/${linkedProblems.length}</strong> 道仍为 🔴未熟 或 🟡模糊，请先用下方「去刷此题」完成实战验证。
            </div>
          </div>
        </div>
      `;
    }

    const conclusionsHtml = (node.conclusions || [])
      .map((c) => {
        const ideaOpen = state.l3ExpandedIdeas.has(c.cid);
        const stepsOpen = state.l3ExpandedSteps.has(c.cid);
        const refs = (c.ref_nodes || [])
          .map((rid) => idx.nodeById.get(rid))
          .filter(Boolean);

        return `
          <article class="conclusion-card">
            <div class="conclusion-name">${formatRichText(c.name, { inline: true })}</div>
            <div class="conclusion-formula">${formatRichText(c.formula, { inline: false })}</div>
            ${
              c.pitfall
                ? `<div class="pitfall-box"><span class="pitfall-label">⚠ 边界条件与陷阱</span>${formatRichText(c.pitfall, { inline: false })}</div>`
                : ''
            }
            ${
              refs.length
                ? `
                  <div class="ref-nodes-row">
                    <span style="font-size:11.5px;color:var(--ink-muted);font-weight:600;">引用定理（弹窗内跳转）：</span>
                    ${refs
                      .map(
                        (rn) => `
                          <button type="button" class="ref-node-chip" data-module="${rn.module}" data-l3-jump="${rn.id}">
                            ↗ ${escapeHtml(rn.sub_topic.split(' ')[0])} · ${formatRichText(rn.title, { inline: true })}
                          </button>
                        `
                      )
                      .join('')}
                  </div>
                `
                : ''
            }
            <div class="proof-controls">
              <button type="button" class="btn-proof-toggle ${ideaOpen ? 'is-open' : ''}" data-toggle-idea="${c.cid}">
                🔑 ${ideaOpen ? '收起证明核心手法 (思路)' : '展开证明核心手法 (思路)'}
              </button>
              <button type="button" class="btn-proof-toggle ${stepsOpen ? 'is-open' : ''}" data-toggle-steps="${c.cid}">
                📐 ${stepsOpen ? '收起完整严谨推导 (证明)' : '展开完整严谨推导 (证明)'}
              </button>
            </div>
            ${
              ideaOpen && c.proof_idea
                ? `<div class="proof-box"><strong>🔑 核心思路：</strong>${formatRichText(c.proof_idea, { inline: false })}</div>`
                : ''
            }
            ${
              stepsOpen && c.proof_steps
                ? `<div class="proof-box steps-box"><strong>📐 严谨推导：</strong><div style="margin-top:6px;">${formatRichText(c.proof_steps, { inline: false })}</div></div>`
                : ''
            }
          </article>
        `;
      })
      .join('');

    const linkedProblemsHtml = linkedProblems.length
      ? linkedProblems
          .map(({ problem, matches }) => {
            const pst = getProblemStatus(problem.id);
            const firstMatch = matches[0] || { solIdx: 0 };
            return `
              <div class="linked-prob-row">
                <div class="linked-prob-info">
                  <div class="linked-prob-title-line">
                    <span class="status-dot ${pst}" title="${STATUS_META[pst].label}"></span>
                    <span class="source-badge">[${escapeHtml(problem.source_index)}]</span>
                    <span class="prob-type-badge">${escapeHtml(problem.problem_type)}</span>
                    <span>${formatRichText(problem.title, { inline: true })}</span>
                  </div>
                  <div class="linked-prob-sols">
                    ${matches
                      .map(
                        (m) => `
                          <button type="button" class="sol-go-btn" data-go-prob="${problem.id}" data-go-sol="${m.solIdx}">
                            解法 ${m.solIdx + 1}（${escapeHtml(m.source)}）：${formatRichText(m.method_name, { inline: true })}
                          </button>
                        `
                      )
                      .join('')}
                  </div>
                </div>
                <button type="button" class="action-btn" data-go-prob="${problem.id}" data-go-sol="${firstMatch.solIdx}">
                  去刷此题 →
                </button>
              </div>
            `;
          })
          .join('')
      : `<div style="font-size:13px;color:var(--ink-muted);">暂无直接关联例题</div>`;

    body.innerHTML = `
      <div class="l3-split">
        <div class="l3-left-col">
          ${falseBannerHtml}
          <section class="l3-section">
            <h3 class="l3-section-title">1. 底层本质</h3>
            <div class="essence-card">${formatRichText(node.essence, { inline: false })}</div>
          </section>

          <section class="l3-section">
            <h3 class="l3-section-title">关联知识点</h3>
            ${relations}
          </section>

          <section class="l3-section">
            <h3 class="l3-section-title">3. 关联实战例题闭环核验（共 ${linkedProblems.length} 题，未通关 ${incompleteProblems.length} 题）</h3>
            <div class="linked-problems-list">${linkedProblemsHtml}</div>
          </section>
        </div>

        <div class="l3-right-col">
          <section class="l3-section">
            <h3 class="l3-section-title">2. 结论清单与两级证明（${(node.conclusions || []).length} 条）</h3>
            ${conclusionsHtml}
          </section>
        </div>
      </div>
    `;

    backdrop.classList.remove('hidden');
    if (resetScroll) body.scrollTop = 0;
    renderMath(backdrop);
  }

  // =========================================================
  // 10. VIEW 2: TRIGGERS TRANSLATOR
  // =========================================================
  function renderTriggersView() {
    const pane = document.getElementById('view-triggers');
    if (!pane) return;

    const q = state.triggerSearchQuery.trim().toLowerCase();
    const cats = ['代数方程型', '秩与结构型', '特殊矩阵型', '关系判定型'];

    const filteredTriggers = RAW_DATA.triggers.filter((t) => {
      if (!q) return true;
      if ((t.label || '').toLowerCase().includes(q)) return true;
      if ((t.category || '').toLowerCase().includes(q)) return true;
      return (t.keywords || []).some((kw) => kw.toLowerCase().includes(q));
    });

    if (!idx.triggerById.has(state.activeTriggerId) && filteredTriggers.length) {
      state.activeTriggerId = filteredTriggers[0].id;
    }
    const activeTrig = idx.triggerById.get(state.activeTriggerId) || RAW_DATA.triggers[0];

    const groupsHtml = cats
      .map((cat) => {
        const items = filteredTriggers.filter((t) => t.category === cat);
        return `
          <div class="trigger-cat-box">
            <div class="trigger-cat-label">${escapeHtml(cat)}（${items.length}）</div>
            <div class="trigger-pills-wrap">
              ${
                items.length
                  ? items
                      .map(
                        (t) => `
                          <button
                            type="button"
                            class="trigger-pill ${t.id === activeTrig.id ? 'is-active' : ''}"
                            data-select-trigger="${t.id}"
                          >${formatRichText(t.label, { inline: true })}</button>
                        `
                      )
                      .join('')
                  : `<span style="font-size:11.5px;color:var(--ink-muted);">无匹配题眼</span>`
              }
            </div>
          </div>
        `;
      })
      .join('');

    // 四模块条件反射矩阵
    const reflexGridHtml = RAW_DATA.modules
      .map((mod) => {
        const items = (activeTrig.reflex_by_module && activeTrig.reflex_by_module[mod.id]) || [];
        return `
          <div class="reflex-mod-col" data-module="${mod.id}">
            <div class="reflex-mod-head">
              <span>${escapeHtml(mod.name)}</span>
              <span>${items.length} 条反射</span>
            </div>
            ${
              items.length
                ? items
                    .map((item, idxItem) => {
                      const revealKey = `${activeTrig.id}__${mod.id}__${idxItem}`;
                      const isMasked = state.blindMode && !state.revealedReflexKeys.has(revealKey);
                      const refNode = idx.nodeById.get(item.node_id);
                      return `
                        <div class="reflex-card ${isMasked ? 'is-masked' : ''}" data-reveal-key="${revealKey}">
                          <div class="reflex-card-content">
                            <div>${formatRichText(item.text, { inline: false })}</div>
                            ${
                              item.pitfall
                                ? `<div class="pitfall-box" style="margin-top:8px;"><span class="pitfall-label">⚠ 陷阱</span>${formatRichText(item.pitfall, { inline: false })}</div>`
                                : ''
                            }
                            <div class="reflex-card-foot" style="margin-top:8px;">
                              ${
                                refNode
                                  ? `<button type="button" class="chain-btn" data-open-l3="${refNode.id}">📖 看证明 (L3)：${escapeHtml(refNode.sub_topic.split(' ')[0])}</button>`
                                  : ''
                              }
                            </div>
                          </div>
                          ${
                            isMasked
                              ? `<div class="blind-cover"><span>👁️ 盲测遮罩中</span><span style="font-size:11px;font-weight:500;color:var(--ink-muted);">点击翻牌揭晓反射结论</span></div>`
                              : ''
                          }
                        </div>
                      `;
                    })
                    .join('')
                : `<div style="font-size:12px;color:var(--ink-muted);padding:8px 0;">该题眼在本模块暂无直接反射条目</div>`
            }
          </div>
        `;
      })
      .join('');

    // Combo 叠加触发器
    const combos = activeTrig.combos || [];
    const selectedCombo =
      state.activeComboIndex >= 0 && state.activeComboIndex < combos.length
        ? combos[state.activeComboIndex]
        : null;

    const combosHtml = combos.length
      ? `
        <div class="combo-chips-row">
          ${combos
            .map(
              (cb, i) => `
                <button
                  type="button"
                  class="combo-chip ${state.activeComboIndex === i ? 'is-active' : ''}"
                  data-select-combo="${i}"
                >+ ${formatRichText(cb.add_condition, { inline: true })}</button>
              `
            )
            .join('')}
        </div>
        ${
          selectedCombo
            ? `
              <div class="combo-result-box">
                <div style="font-weight:700;font-size:13px;">⚡ 叠加升级结论：</div>
                <div style="font-size:14px;line-height:1.72;">${formatRichText(selectedCombo.result, { inline: false })}</div>
                <div class="combo-links-row">
                  ${(selectedCombo.node_ids || [])
                    .map((nid) => idx.nodeById.get(nid))
                    .filter(Boolean)
                    .map(
                      (n) => `
                        <button type="button" class="ref-node-chip" data-module="${n.module}" data-open-l3="${n.id}">
                          📖 L3：${formatRichText(n.title, { inline: true })}
                        </button>
                      `
                    )
                    .join('')}
                  ${(selectedCombo.linked_problem_ids || [])
                    .map((pid) => idx.problemById.get(pid))
                    .filter(Boolean)
                    .map(
                      (p) => `
                        <button type="button" class="sol-go-btn" data-go-prob="${p.id}" data-go-sol="0">
                          <span class="status-dot ${getProblemStatus(p.id)}"></span> [${escapeHtml(p.source_index)}] ${formatRichText(p.title, { inline: true })}
                        </button>
                      `
                    )
                    .join('')}
                </div>
              </div>
            `
            : `<div style="font-size:12.5px;color:var(--ink-muted);">点击上方任意「+ 附加条件」芯片，查看多条件叠加后的升级结论。</div>`
        }
      `
      : `<div style="font-size:12.5px;color:var(--ink-muted);">本条题眼暂无叠加条件触发器</div>`;

    // 关联实战例题
    const linkedProbs = (activeTrig.linked_problem_ids || [])
      .map((pid) => idx.problemById.get(pid))
      .filter(Boolean);

    const probsHtml = linkedProbs.length
      ? linkedProbs
          .map((p) => {
            const pst = getProblemStatus(p.id);
            return `
              <div class="linked-prob-row">
                <div class="linked-prob-info">
                  <div class="linked-prob-title-line">
                    <span class="status-dot ${pst}"></span>
                    <span class="module-chip" data-module="${p.module}">${escapeHtml((idx.moduleById.get(p.module) || {}).name || '')}</span>
                    <span class="source-badge">[${escapeHtml(p.source_index)}]</span>
                    <span class="prob-type-badge">${escapeHtml(p.problem_type)}</span>
                    <span>${formatRichText(p.title, { inline: true })}</span>
                  </div>
                </div>
                <button type="button" class="action-btn" data-go-prob="${p.id}" data-go-sol="0">
                  去多解路线图 (${(p.solutions || []).length}解) →
                </button>
              </div>
            `;
          })
          .join('')
      : `<div style="font-size:13px;color:var(--ink-muted);">暂无关联例题</div>`;

    const modeBarHtml = `
      <div class="triggers-mode-bar" role="tablist" aria-label="题眼反查台子视图">
        <button type="button" role="tab" aria-selected="${state.triggerSubTab === 'deep20' ? 'true' : 'false'}"
          data-trigger-subtab="deep20"
          class="triggers-mode-tab ${state.triggerSubTab === 'deep20' ? 'is-active' : ''}">
          <span>🎯 20 大核心题眼</span>
          <span class="triggers-mode-sub">四章反射 · 63组Combo · 关联例题</span>
        </button>
        <button type="button" role="tab" aria-selected="${state.triggerSubTab === 'cues36' ? 'true' : 'false'}"
          data-trigger-subtab="cues36"
          class="triggers-mode-tab ${state.triggerSubTab === 'cues36' ? 'is-active' : ''}">
          <span>⚡ 36 条题眼速查</span>
          <span class="triggers-mode-sub">暗语快译 · 盲测翻牌 · 直达实验</span>
        </button>
      </div>
    `;

    if (state.triggerSubTab === 'cues36') {
      pane.innerHTML = `${modeBarHtml}<div id="triggers-cues36-host" class="lab-scope"></div>`;
      const host = document.getElementById('triggers-cues36-host');
      if (host && window.LA_LOGIC_LAB && typeof window.LA_LOGIC_LAB.mountQuickCues === 'function') {
        window.LA_LOGIC_LAB.mountQuickCues(host);
      }
      return;
    }

    const trigLabEntry = window.LA_LOGIC_LAB && typeof window.LA_LOGIC_LAB.getTriggerLabEntry === 'function'
      ? window.LA_LOGIC_LAB.getTriggerLabEntry(activeTrig.id)
      : null;

    pane.innerHTML = `
      ${modeBarHtml}
      <div class="triggers-split">
        <div class="triggers-left-col">
          <div class="triggers-index-card">
            <div class="triggers-head-bar">
              <strong style="font-size:15px;">🎯 20 大核心题眼</strong>
              <div class="blind-controls">
                ${
                  state.blindMode
                    ? `
                      <button type="button" class="action-btn" id="btn-reveal-all">全部揭晓</button>
                      <button type="button" class="action-btn" id="btn-mask-all">重新遮罩</button>
                    `
                    : ''
                }
                <button type="button" class="blind-toggle-btn ${state.blindMode ? 'is-active' : ''}" id="btn-toggle-blind">
                  👁️ 盲测：${state.blindMode ? '开' : '关'}
                </button>
              </div>
            </div>
            <input
              id="triggers-search-input"
              class="triggers-search-input"
              type="search"
              value="${escapeHtml(state.triggerSearchQuery)}"
              placeholder="搜题眼关键词（如 AB=O、秩 1、实对称、正定）…"
            />
            <div class="trigger-groups-grid">${groupsHtml}</div>
          </div>
        </div>

        <div class="triggers-right-col">
          <div class="trigger-detail-stack">
            <section class="section-panel">
              <h3 class="section-panel-title">
                <span>A. 四模块条件反射矩阵 · ${formatRichText(activeTrig.label, { inline: true })}</span>
                <span style="display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  ${
                    trigLabEntry
                      ? `<button type="button" class="action-btn" data-open-lab-trigger="${activeTrig.id}">🧪 交互实操：${escapeHtml(trigLabEntry.label)} →</button>`
                      : ''
                  }
                  <span class="prob-type-badge">${escapeHtml(activeTrig.category)}</span>
                </span>
              </h3>
              <div class="reflex-grid">${reflexGridHtml}</div>
            </section>

            <section class="section-panel">
              <h3 class="section-panel-title">
                <span>B. ⚡ Combo 叠加条件触发器（${combos.length} 组）</span>
              </h3>
              ${combosHtml}
            </section>

            <section class="section-panel">
              <h3 class="section-panel-title">
                <span>C. 关联实战例题（共 ${linkedProbs.length} 题）</span>
              </h3>
              <div class="linked-problems-list">${probsHtml}</div>
            </section>
          </div>
        </div>
      </div>
    `;

    renderMath(pane);
  }

  // =========================================================
  // 11. VIEW 3: PROBLEM MULTI-SOLUTION ROADMAP
  // =========================================================
  function renderRoadmapView() {
    const pane = document.getElementById('view-roadmap');
    if (!pane) return;

    const prob = idx.problemById.get(state.activeProblemId) || RAW_DATA.problems[0];
    if (!prob) return;
    state.activeProblemId = prob.id;

    const allProbs = RAW_DATA.problems;
    const probIdx = allProbs.findIndex((p) => p.id === prob.id);
    const prevProb = probIdx > 0 ? allProbs[probIdx - 1] : null;
    const nextProb = probIdx >= 0 && probIdx < allProbs.length - 1 ? allProbs[probIdx + 1] : null;

    const solutions = prob.solutions || [];
    if (state.activeSolutionIdx >= solutions.length) state.activeSolutionIdx = 0;
    const activeSol = solutions[state.activeSolutionIdx] || solutions[0];
    const mod = idx.moduleById.get(prob.module);
    const pst = getProblemStatus(prob.id);

    const solTabsHtml = solutions
      .map((s, i) => {
        const isOrig = s.source === '讲义原解';
        const sModColor = (MODULE_COLORS[s.primary_module] || {}).accent || '#3b5bdb';
        return `
          <button
            type="button"
            class="solution-tab ${i === state.activeSolutionIdx ? 'is-active' : ''}"
            data-select-sol="${i}"
          >
            <span class="status-dot" style="background:${sModColor}"></span>
            <span>解法 ${i + 1}：${formatRichText(s.method_name, { inline: true })}</span>
            <span class="sol-source-tag ${isOrig ? 'orig' : 'cross'}">${escapeHtml(s.source)}</span>
          </button>
        `;
      })
      .join('');

    const chainNodes = (activeSol ? activeSol.linked_nodes || [] : [])
      .map((nid) => idx.nodeById.get(nid))
      .filter(Boolean);

    const chainHtml = chainNodes.length
      ? chainNodes
          .map((n, i) => {
            const nSt = getNodeStatus(n.id);
            return `
              ${i > 0 ? `<div class="chain-arrow" aria-hidden="true">→</div>` : ''}
              <div class="chain-step-card" data-module="${n.module}">
                <div>
                  <div class="chain-step-head">
                    <span class="module-chip" data-module="${n.module}">${escapeHtml(n.sub_topic.split(' ')[0])}</span>
                    <span class="status-dot ${nSt}" title="${STATUS_META[nSt].label}"></span>
                  </div>
                  <div class="chain-step-title" style="margin:6px 0;">${formatRichText(n.title, { inline: true })}</div>
                  <div class="chain-step-formula">${formatRichText(n.preview_formula, { inline: true })}</div>
                </div>
                <div class="chain-step-actions">
                  <button type="button" class="chain-btn" data-trace-l2-mod="${n.module}" data-trace-l2-node="${n.id}">
                    🔍 溯源到二级网
                  </button>
                  <button type="button" class="chain-btn" data-open-l3="${n.id}">
                    📖 看 L3 证明
                  </button>
                </div>
              </div>
            `;
          })
          .join('')
      : `<div style="font-size:12.5px;color:var(--ink-muted);">本解法未挂载关联定理节点</div>`;

    pane.innerHTML = `
      <div class="roadmap-split">
        <div class="roadmap-left-col">
          <section class="problem-header-card">
            <div class="problem-meta-bar">
              <div class="problem-meta-left">
                <span class="module-chip" data-module="${prob.module}">${escapeHtml(mod ? mod.name : '')}</span>
                <span class="source-badge">[${escapeHtml(prob.source_index)}]</span>
                <span class="page-hint-badge">${escapeHtml(prob.page_hint || '')}</span>
                <span class="prob-type-badge">${escapeHtml(prob.problem_type)}</span>
              </div>
              <div class="problem-nav-btns">
                <button type="button" class="action-btn" ${prevProb ? `data-go-prob="${prevProb.id}"` : 'disabled'}>← 上一题</button>
                <button type="button" class="action-btn" ${nextProb ? `data-go-prob="${nextProb.id}"` : 'disabled'}>下一题 →</button>
              </div>
            </div>

            <h2 class="problem-title">${formatRichText(prob.title, { inline: true })}</h2>
            <div class="problem-stem">${formatRichText(prob.problem, { inline: false })}</div>

            <div class="self-eval-row">
              <div class="proficiency-switcher" role="group" aria-label="例题掌握度自评">
                ${VALID_STATUSES.map(
                  (s) => `
                    <button
                      type="button"
                      class="prof-btn ${pst === s ? 'is-active' : ''}"
                      data-status="${s}"
                      data-set-prob-status="${s}"
                    >${STATUS_META[s].label}</button>
                  `
                ).join('')}
              </div>
              <span class="ruler-hint">🔴 抓不到题眼 · 🟡 通法可行缺巧解 · 🟢 秒出路径明边界</span>
            </div>
          </section>
        </div>

        <div class="roadmap-right-col">
          <div class="solution-tabs-bar">${solTabsHtml}</div>

          ${
            activeSol
              ? `
                <section class="roadmap-canvas" id="roadmap-canvas">
                  <div class="signal-box">
                    <div class="box-kicker">💡 第一步破题信号</div>
                    <div>${formatRichText(activeSol.first_step_signal, { inline: false })}</div>
                  </div>

                  <div>
                    <div class="box-kicker">🕸️ 本解法串联结论链（与知识网双向溯源）</div>
                    <div class="node-chain">${chainHtml}</div>
                  </div>

                  <div class="pros-cons-box">
                    <div class="box-kicker">⚖️ 优缺点与适用边界</div>
                    <div>${formatRichText(activeSol.pros_cons, { inline: false })}</div>
                  </div>

                  <div class="steps-collapse-wrap">
                    <button type="button" class="steps-toggle-btn" id="btn-toggle-steps">
                      <span>📝 完整逻辑推导</span>
                      <span>${state.stepsExpanded ? '▲ 收起推导' : '▼ 展开逐步严谨推导'}</span>
                    </button>
                    ${
                      state.stepsExpanded
                        ? `<div class="steps-body" id="roadmap-steps-body">${formatRichText(activeSol.steps, { inline: false })}</div>`
                        : ''
                    }
                  </div>
                </section>
              `
              : ''
          }

          <section class="comparison-card">
            <div class="box-kicker">🧭 考场选型对比</div>
            <div>${formatRichText(prob.method_comparison, { inline: false })}</div>
          </section>
        </div>
      </div>
    `;

    renderMath(pane);
  }

  // =========================================================
  // 12. GLOBAL QUICK SEARCH MODAL
  // =========================================================
  function openSearchModal() {
    const backdrop = document.getElementById('search-modal-backdrop');
    const input = document.getElementById('global-search-input');
    backdrop.classList.remove('hidden');
    input.value = '';
    runGlobalSearch('');
    requestAnimationFrame(() => input.focus());
  }

  function closeSearchModal() {
    document.getElementById('search-modal-backdrop').classList.add('hidden');
  }

  function runGlobalSearch(rawQuery) {
    const q = rawQuery.trim();
    const ql = q.toLowerCase();
    const normQ = normalizeSourceQuery(ql);
    const results = [];

    if (!q) {
      // 默认推荐快捷入口
      RAW_DATA.triggers.slice(0, 4).forEach((t) => {
        results.push({
          kind: 'trigger',
          id: t.id,
          badge: t.category,
          title: t.label,
          sub: '题眼反查',
        });
      });
      RAW_DATA.problems.slice(0, 6).forEach((p) => {
        results.push({
          kind: 'problem',
          id: p.id,
          badge: `[${p.source_index}]`,
          title: p.title,
          sub: p.problem_type,
        });
      });
    } else {
      // 1. 题号精准/模糊优先匹配
      const probScored = [];
      RAW_DATA.problems.forEach((p) => {
        const src = (p.source_index || '').toLowerCase();
        const normSrc = normalizeSourceQuery(src);
        let score = 0;
        if (normQ && normSrc === normQ) score = 100;
        else if (src.includes(ql)) score = 85;
        else if (normQ && normSrc.includes(normQ)) score = 80;
        else if ((p.title || '').toLowerCase().includes(ql)) score = 50;
        else if ((p.problem_type || '').toLowerCase().includes(ql)) score = 40;
        else if ((p.problem || '').toLowerCase().includes(ql)) score = 20;
        if (score > 0) probScored.push({ p, score });
      });
      probScored.sort((a, b) => b.score - a.score);

      // 2. 题眼匹配
      const trigMatches = RAW_DATA.triggers.filter((t) => {
        if ((t.label || '').toLowerCase().includes(ql)) return true;
        return (t.keywords || []).some((kw) => kw.toLowerCase().includes(ql));
      });

      // 3. 知识点匹配
      const nodeMatches = RAW_DATA.nodes.filter((n) => {
        if ((n.title || '').toLowerCase().includes(ql)) return true;
        if ((n.sub_topic || '').toLowerCase().includes(ql)) return true;
        return (n.conclusions || []).some((c) => (c.name || '').toLowerCase().includes(ql));
      });

      // 4. 交互逻辑网实验与 36 条暗语匹配
      const labEntries = window.LA_LOGIC_LAB && typeof window.LA_LOGIC_LAB.getSearchEntries === 'function'
        ? window.LA_LOGIC_LAB.getSearchEntries().filter((entry) => entry.searchText.includes(ql))
        : [];

      // 若是纯数字/题号风格，例题排最前；否则题眼与知识点并重
      if (/^\d|例/.test(ql)) {
        probScored.slice(0, 12).forEach(({ p }) => {
          results.push({ kind: 'problem', id: p.id, badge: `[${p.source_index}]`, title: p.title, sub: p.problem_type });
        });
        trigMatches.slice(0, 4).forEach((t) => {
          results.push({ kind: 'trigger', id: t.id, badge: t.category, title: t.label, sub: '题眼' });
        });
        nodeMatches.slice(0, 5).forEach((n) => {
          results.push({ kind: 'node', id: n.id, badge: n.sub_topic.split(' ')[0], title: n.title, sub: (idx.moduleById.get(n.module) || {}).name || '' });
        });
        labEntries.slice(0, 3).forEach((entry) => {
          results.push(entry);
        });
      } else {
        trigMatches.slice(0, 6).forEach((t) => {
          results.push({ kind: 'trigger', id: t.id, badge: t.category, title: t.label, sub: '题眼' });
        });
        nodeMatches.slice(0, 7).forEach((n) => {
          results.push({ kind: 'node', id: n.id, badge: n.sub_topic.split(' ')[0], title: n.title, sub: (idx.moduleById.get(n.module) || {}).name || '' });
        });
        labEntries.slice(0, 5).forEach((entry) => {
          results.push(entry);
        });
        probScored.slice(0, 9).forEach(({ p }) => {
          results.push({ kind: 'problem', id: p.id, badge: `[${p.source_index}]`, title: p.title, sub: p.problem_type });
        });
      }
    }

    state.searchResults = results;
    state.searchActiveIdx = 0;
    renderSearchResults();
  }

  function renderSearchResults() {
    const box = document.getElementById('global-search-results');
    if (!box) return;
    if (!state.searchResults.length) {
      box.innerHTML = `<div style="padding:20px;text-align:center;color:var(--ink-muted);font-size:13px;">未找到匹配的题号、题眼或知识点</div>`;
      return;
    }

    const kindLabel = { problem: '例题直达', trigger: '题眼反查', node: '知识点 L3', lab: '交互逻辑网' };
    box.innerHTML = state.searchResults
      .map(
        (item, i) => `
          <button
            type="button"
            class="search-result-item ${i === state.searchActiveIdx ? 'is-active' : ''}"
            data-search-idx="${i}"
          >
            <div class="search-result-main">
              <span class="source-badge">${escapeHtml(item.badge)}</span>
              <span class="search-result-title">${formatRichText(item.title, { inline: true })}</span>
            </div>
            <span class="search-result-sub">${kindLabel[item.kind] || '直达'} · ${escapeHtml(item.sub)}</span>
          </button>
        `
      )
      .join('');

    renderMath(box);
  }

  function activateSearchResult(item) {
    if (!item) return;
    if (item.kind === 'problem') {
      openProblemRoadmap(item.id, 0);
    } else if (item.kind === 'trigger') {
      openTriggerView(item.id);
    } else if (item.kind === 'node') {
      closeSearchModal();
      openL3Modal(item.id, false);
    } else if (item.kind === 'lab') {
      openLabView(item.tab, item.patch);
    }
  }

  // =========================================================
  // 13. EXPORT / IMPORT PROGRESS JSON
  // =========================================================
  function exportProgress() {
    const payload = {
      app: 'kaoyan_linear_algebra_workbench',
      version: 1,
      exportedAt: new Date().toISOString(),
      theme: state.theme,
      blindMode: state.blindMode,
      nodeStatus: state.nodeStatus,
      problemStatus: state.problemStatus,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `line_alg_progress_${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('学习进度 JSON 已导出', 'success');
  }

  function importProgressFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        if (!parsed || typeof parsed !== 'object') {
          throw new Error('JSON 根结构无效');
        }
        if (parsed.nodeStatus !== undefined && (typeof parsed.nodeStatus !== 'object' || Array.isArray(parsed.nodeStatus))) {
          throw new Error('nodeStatus 字段格式错误');
        }
        if (parsed.problemStatus !== undefined && (typeof parsed.problemStatus !== 'object' || Array.isArray(parsed.problemStatus))) {
          throw new Error('problemStatus 字段格式错误');
        }

        const nextNodeStatus = {};
        let restoredNodes = 0;
        Object.entries(parsed.nodeStatus || {}).forEach(([k, v]) => {
          if (idx.nodeById.has(k) && VALID_STATUSES.includes(v) && v !== 'unfamiliar') {
            nextNodeStatus[k] = v;
            restoredNodes += 1;
          }
        });

        const nextProbStatus = {};
        let restoredProbs = 0;
        Object.entries(parsed.problemStatus || {}).forEach(([k, v]) => {
          if (idx.problemById.has(k) && VALID_STATUSES.includes(v) && v !== 'unfamiliar') {
            nextProbStatus[k] = v;
            restoredProbs += 1;
          }
        });

        state.nodeStatus = nextNodeStatus;
        state.problemStatus = nextProbStatus;
        if (parsed.theme === 'dark' || parsed.theme === 'light') {
          state.theme = parsed.theme;
          applyTheme();
        }
        if (typeof parsed.blindMode === 'boolean') {
          state.blindMode = parsed.blindMode;
        }

        saveState();
        syncProgressBars();
        renderSidebar();
        if (state.activeView === 'network') renderNetworkView();
        if (state.activeView === 'triggers') renderTriggersView();
        if (state.activeView === 'roadmap') renderRoadmapView();
        if (state.l3HistoryStack.length) renderL3Modal(false);

        showToast(`导入成功：已恢复 ${restoredNodes} 个知识点与 ${restoredProbs} 道例题状态`, 'success');
      } catch (err) {
        showToast(`导入失败：${err.message || 'JSON 格式非法'}`, 'error');
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  // =========================================================
  // 14. EVENT BINDINGS
  // =========================================================
  function bindEvents() {
    // 顶栏一级导航
    document.getElementById('primary-tabs').addEventListener('click', (e) => {
      const tabBtn = e.target.closest('.primary-tab');
      if (tabBtn) {
        switchView(tabBtn.dataset.view);
        return;
      }
      if (e.target.closest('#crumb-l1')) {
        enterL1();
      }
    });

    // 侧栏开关 & 主题 & 导入导出 & 搜索按钮
    document.getElementById('btn-toggle-sidebar').addEventListener('click', () => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      applySidebarState();
      saveState();
      setTimeout(() => requestAnimationFrame(redrawActiveNetworkSVGs), 240);
    });

    document.getElementById('btn-toggle-theme').addEventListener('click', () => {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
      applyTheme();
      saveState();
      requestAnimationFrame(redrawActiveNetworkSVGs);
    });

    const toggleHeader = () => {
      state.headerCollapsed = !state.headerCollapsed;
      applyHeaderState();
      saveState();
    };
    document.getElementById('btn-toggle-header')?.addEventListener('click', toggleHeader);
    document.getElementById('btn-expand-header')?.addEventListener('click', toggleHeader);

    document.getElementById('btn-export-progress').addEventListener('click', exportProgress);

    const fileInput = document.getElementById('input-import-file');
    document.getElementById('btn-import-progress').addEventListener('click', () => {
      fileInput.value = '';
      fileInput.click();
    });
    fileInput.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) importProgressFile(f);
    });

    document.getElementById('btn-open-search').addEventListener('click', openSearchModal);

    // 左侧题型树筛选胶囊、快筛与点击
    document.getElementById('sidebar-filter-pills').addEventListener('click', (e) => {
      const pill = e.target.closest('.filter-pill');
      if (!pill) return;
      state.sidebarFilter = pill.dataset.filter;
      renderSidebar();
    });

    document.getElementById('sidebar-search-input').addEventListener('input', (e) => {
      state.sidebarQuery = e.target.value;
      renderSidebar();
    });

    document.getElementById('sidebar-tree').addEventListener('click', (e) => {
      const l2Btn = e.target.closest('[data-enter-l2]');
      if (l2Btn) {
        e.stopPropagation();
        enterL2(l2Btn.dataset.enterL2);
        return;
      }
      const modHead = e.target.closest('[data-toggle-mod]');
      if (modHead) {
        const modId = modHead.dataset.toggleMod;
        state.collapsedModules[modId] = !state.collapsedModules[modId];
        renderSidebar();
        return;
      }
      const probItem = e.target.closest('[data-prob-id]');
      if (probItem) {
        openProblemRoadmap(probItem.dataset.probId, 0);
      }
    });

    // 视图一（无限画布织网）交互委派
    const netPane = document.getElementById('view-network');

    netPane.addEventListener('mousedown', (e) => {
      const mm = e.target.closest('#kw-minimap');
      if (mm && e.button === 0) {
        e.preventDefault();
        e.stopPropagation();
        kwRuntime.isMinimapDragging = true;
        panKwToMinimapPoint(e.clientX, e.clientY);
        return;
      }
      const vp = e.target.closest('#kw-viewport');
      if (!vp) return;
      const isMiddle = e.button === 1;
      const isSpacePan = e.button === 0 && kwRuntime.spaceHeld;
      const isBgLeft = e.button === 0 && !e.target.closest('.kw-node') && !e.target.closest('button');
      if (!isMiddle && !isSpacePan && !isBgLeft) return;
      if (isMiddle || isSpacePan) e.preventDefault();
      kwRuntime.isPanning = true;
      kwRuntime.didDrag = false;
      kwRuntime.panOrigin = { x: e.clientX, y: e.clientY, tx: kwRuntime.tx, ty: kwRuntime.ty };
      kwRuntime.panStart = { x: e.clientX - kwRuntime.tx, y: e.clientY - kwRuntime.ty };
      vp.classList.add('is-panning');
    });

    netPane.addEventListener(
      'wheel',
      (e) => {
        const vp = e.target.closest('#kw-viewport');
        if (!vp) return;
        e.preventDefault();
        const rect = vp.getBoundingClientRect();
        const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? rect.height : 1;
        if (e.ctrlKey || e.metaKey) {
          // 触控板双指捏合缩放 / Ctrl+滚轮缩放
          const pinch = Math.max(-160, Math.min(160, e.deltaY * unit));
          zoomKwAt(Math.exp(-pinch * 0.006), e.clientX - rect.left, e.clientY - rect.top, false);
          return;
        }
        if (state.kwWheelMode === 'pan') {
          // 明确切到“滑动画布”模式：双指/滚轮二维平移，避免误触发缩放
          const dx = (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * unit;
          const dy = (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * unit;
          kwRuntime.tx -= dx * 1.5;
          kwRuntime.ty -= dy * 1.5;
          applyKwTransform(false);
          return;
        }
        if (e.shiftKey) {
          // Shift+滚轮横向平移；缩放模式下忽略触控板垂直滚动附带的微弱 deltaX 抖动
          const dx = (e.deltaX || e.deltaY) * unit;
          kwRuntime.tx -= dx * 1.5;
          applyKwTransform(false);
          return;
        }
        const pixels = Math.max(-200, Math.min(200, e.deltaY * unit));
        zoomKwAt(Math.exp(-pixels * 0.0014), e.clientX - rect.left, e.clientY - rect.top, false);
      },
      { passive: false }
    );

    window.addEventListener('mousemove', (e) => {
      if (state.activeView !== 'network') return;
      if (kwRuntime.isMinimapDragging) {
        panKwToMinimapPoint(e.clientX, e.clientY);
        return;
      }
      if (kwRuntime.draggingItem) {
        const vp = document.getElementById('kw-viewport');
        if (!vp) return;
        const rect = vp.getBoundingClientRect();
        const nx = Math.round((e.clientX - rect.left - kwRuntime.tx) / kwRuntime.scale - kwRuntime.dragOffset.x);
        const ny = Math.round((e.clientY - rect.top - kwRuntime.ty) / kwRuntime.scale - kwRuntime.dragOffset.y);
        if (!kwRuntime.didDrag && Math.hypot(nx - kwRuntime.draggingItem.x, ny - kwRuntime.draggingItem.y) * kwRuntime.scale < 4) return;
        kwRuntime.didDrag = true;
        kwRuntime.draggingItem.x = nx;
        kwRuntime.draggingItem.y = ny;
        if (!kwRuntime.posOverrides.has(kwRuntime.viewKey)) {
          kwRuntime.posOverrides.set(kwRuntime.viewKey, new Map());
        }
        kwRuntime.posOverrides.get(kwRuntime.viewKey).set(kwRuntime.draggingItem.id, { x: nx, y: ny });
        const el = kwRuntime.nodeEls.get(kwRuntime.draggingItem.id);
        if (el) {
          el.style.left = `${nx}px`;
          el.style.top = `${ny}px`;
        }
        if (!kwRuntime.dragRaf) {
          kwRuntime.dragRaf = requestAnimationFrame(() => {
            kwRuntime.dragRaf = 0;
            drawKwEdges();
            renderKwMinimap();
          });
        }
      } else if (kwRuntime.isPanning) {
        const dx = e.clientX - kwRuntime.panOrigin.x;
        const dy = e.clientY - kwRuntime.panOrigin.y;
        if (!kwRuntime.didDrag && Math.hypot(dx, dy) < 2) return;
        kwRuntime.didDrag = true;
        kwRuntime.tx = kwRuntime.panOrigin.tx + dx * KW_PAN_GAIN;
        kwRuntime.ty = kwRuntime.panOrigin.ty + dy * KW_PAN_GAIN;
        applyKwTransform(false);
      }
    });

    window.addEventListener('mouseup', () => {
      if (kwRuntime.isMinimapDragging) {
        kwRuntime.isMinimapDragging = false;
      }
      if (kwRuntime.draggingItem) {
        const el = kwRuntime.nodeEls.get(kwRuntime.draggingItem.id);
        if (el) el.classList.remove('is-dragging');
        kwRuntime.draggingItem = null;
        if (kwRuntime.didDrag && state.networkLevel === 'L2') redrawActiveNetworkSVGs();
      }
      if (kwRuntime.isPanning) {
        kwRuntime.isPanning = false;
        const vp = document.getElementById('kw-viewport');
        if (vp) vp.classList.remove('is-panning');
      }
    });

    netPane.addEventListener('input', (e) => {
      if (e.target.id !== 'kw-search-input') return;
      const dd = document.getElementById('kw-search-dropdown');
      if (!dd) return;
      const q = e.target.value.trim().toLowerCase();
      if (!q) {
        dd.classList.remove('is-open');
        return;
      }
      const matches = RAW_DATA.nodes
        .filter(
          (n) =>
            (n.short_title || '').toLowerCase().includes(q) ||
            (n.title || '').toLowerCase().includes(q) ||
            (n.sub_topic || '').toLowerCase().includes(q) ||
            (n.essence || '').toLowerCase().includes(q)
        )
        .slice(0, 10);
      dd.innerHTML = matches.length
        ? matches
            .map(
              (n) => `
                <button type="button" class="kw-search-item" data-kw-search-pick="${n.id}" data-kw-search-mod="${n.module}">
                  <span class="kw-search-item-title">${escapeHtml(n.short_title)}</span>
                  <span class="kw-search-item-sub">${escapeHtml((MODULE_COLORS[n.module] || {}).name || '')} · ${escapeHtml(n.sub_topic)}</span>
                </button>
              `
            )
            .join('')
        : `<div style="padding:10px;font-size:12px;color:var(--ink-muted);text-align:center;">未找到匹配知识点</div>`;
      dd.classList.add('is-open');
    });

    netPane.addEventListener('mouseover', (e) => {
      const drawer = e.target.closest('#kw-mainline-drawer');
      if (!drawer || !state.kwDrawerOpen || Date.now() < kwDrawerSuppressHoverUntil) return;

      const localItem = e.target.closest('[data-ml-local-pick]');
      if (localItem) {
        const nid = localItem.dataset.mlLocalPick;
        const eid = localItem.dataset.mlEdgeId;
        const baseId = state.kwLocalNodeId || state.kwSelectedNodeId;
        const other = idx.nodeById.get(nid);
        state.kwDrawerHoverFocus = {
          kind: 'local-edge',
          key: eid,
          nodeIds: [baseId, nid].filter(Boolean),
          edgeIds: eid ? [eid] : [],
          label: `邻接连线：${other ? other.short_title : nid}`,
        };
        updateKwHighlight();
        return;
      }

      const stepEl = e.target.closest('[data-ml-step]');
      if (stepEl) {
        const ml = mainlines.get(state.kwMainlineId);
        const sIdx = Number(stepEl.dataset.mlStep);
        const st = ml?.trunk?.[sIdx];
        const nextSt = ml?.trunk?.[sIdx + 1];
        if (st?.next && nextSt) {
          state.kwDrawerHoverFocus = {
            kind: 'step',
            key: `step-${sIdx}`,
            nodeIds: [st.nodeId, nextSt.nodeId],
            edgeIds: st.next.edgeIds || [],
            label: `主干第 ${sIdx + 1} 步：${st.next.label}`,
          };
          updateKwHighlight();
        }
        return;
      }

      const brEl = e.target.closest('[data-ml-branch]');
      if (brEl) {
        const ml = mainlines.get(state.kwMainlineId);
        const br = ml?.branches?.find((b) => b.id === brEl.dataset.mlBranch);
        if (br) {
          state.kwDrawerHoverFocus = {
            kind: 'branch',
            key: br.id,
            nodeIds: br.nodeIds || [],
            edgeIds: br.edgeIds || [],
            label: `${br.tag}：${br.title}`,
          };
          updateKwHighlight();
        }
        return;
      }

      const stEl = e.target.closest('[data-ml-node]');
      if (stEl) {
        const nid = stEl.dataset.mlNode;
        const node = idx.nodeById.get(nid);
        const meta = idx.mainlineMetaById.get(state.kwMainlineId);
        const relEdges = RAW_DATA.edges
          .filter((edge) => (edge.from === nid || edge.to === nid) && (!meta || meta.allEdgeIds.has(edge.id)))
          .map((edge) => edge.id);
        state.kwDrawerHoverFocus = {
          kind: 'node',
          key: nid,
          nodeIds: [nid],
          edgeIds: relEdges,
          label: `主干站点：${node ? node.short_title : nid}`,
        };
        updateKwHighlight();
      }
    });

    netPane.addEventListener('mouseout', (e) => {
      const drawer = e.target.closest('#kw-mainline-drawer');
      if (!drawer || !state.kwDrawerHoverFocus) return;
      if (!drawer.contains(e.relatedTarget) || !e.relatedTarget?.closest('[data-ml-step], [data-ml-branch], [data-ml-node], [data-ml-local-pick]')) {
        state.kwDrawerHoverFocus = null;
        updateKwHighlight();
      }
    });

    netPane.addEventListener('click', (e) => {
      const crossNode = e.target.closest('[data-kw-cross-node]');
      if (crossNode) {
        const node = idx.nodeById.get(crossNode.dataset.kwCrossNode);
        if (node) enterL2(node.module, node.id);
        return;
      }
      if (e.target.closest('#btn-kw-l2-unpin')) {
        clearKwL2Focus();
        return;
      }
      if (e.target.closest('#btn-kw-l2-hubs')) {
        state.kwL2HubsOnly = !state.kwL2HubsOnly;
        renderNetworkView();
        document.getElementById('btn-kw-l2-hubs')?.focus();
        return;
      }
      const allLines = e.target.closest('#btn-kw-l2-lines');
      if (allLines) {
        state.kwL2ShowAllLines = !state.kwL2ShowAllLines;
        allLines.classList.toggle('is-active', state.kwL2ShowAllLines);
        allLines.setAttribute('aria-pressed', state.kwL2ShowAllLines);
        updateKwHighlight();
        return;
      }
      if (e.target.closest('#btn-toggle-mainline-drawer')) {
        if (state.kwDrawerOpen) closeMainlineDrawer();
        else openMainlineDrawer(state.kwMainlineId);
        return;
      }
      if (e.target.closest('[data-ml-close]')) {
        closeMainlineDrawer();
        return;
      }
      const mlSwitch = e.target.closest('[data-ml-switch]');
      if (mlSwitch) {
        openMainlineDrawer(mlSwitch.dataset.mlSwitch);
        return;
      }
      const localTab = e.target.closest('[data-ml-local-tab]');
      if (localTab) {
        state.kwDrawerMode = 'local';
        state.kwDrawerFocus = null;
        state.kwDrawerHoverFocus = null;
        state.kwLocalNodeId = localTab.dataset.mlLocalTab || state.kwLocalNodeId || state.kwSelectedNodeId;
        renderMainlineDrawer();
        updateKwHighlight();
        return;
      }
      const densityBtn = e.target.closest('[data-ml-density]');
      if (densityBtn) {
        state.kwDrawerDetailMode = densityBtn.dataset.mlDensity;
        renderMainlineDrawer();
        return;
      }
      if (e.target.closest('[data-ml-fit-all]')) {
        state.kwDrawerFocus = null;
        state.kwDrawerHoverFocus = null;
        updateKwHighlight();
        const meta = idx.mainlineMetaById.get(state.kwMainlineId);
        if (meta) fitKwNodes(Array.from(meta.allNodeIds), true);
        return;
      }
      const toggleStepBtn = e.target.closest('[data-ml-toggle-step]');
      if (toggleStepBtn) {
        const key = toggleStepBtn.dataset.mlToggleStep;
        if (state.kwDrawerExpandedSteps.has(key)) state.kwDrawerExpandedSteps.delete(key);
        else state.kwDrawerExpandedSteps.add(key);
        renderMainlineDrawer();
        return;
      }
      const mlL3Btn = e.target.closest('[data-ml-l3]');
      if (mlL3Btn) {
        openL3Modal(mlL3Btn.dataset.mlL3, false);
        return;
      }
      const mlFlyBtn = e.target.closest('[data-ml-fly]');
      if (mlFlyBtn) {
        const nid = mlFlyBtn.dataset.mlFly;
        if (!kwRuntime.nodeEls.has(nid)) openMainlineDrawer(state.kwMainlineId, { focusNodeId: nid });
        else selectKwNode(nid, true);
        return;
      }
      const mlTransferBtn = e.target.closest('[data-ml-transfer]');
      if (mlTransferBtn) {
        openMainlineDrawer(mlTransferBtn.dataset.mlTransfer, {
          branchId: mlTransferBtn.dataset.mlBranch || undefined,
          focusNodeId: mlTransferBtn.dataset.mlTarget || undefined,
        });
        return;
      }
      const mlJumpBtn = e.target.closest('[data-ml-jump-node]');
      if (mlJumpBtn) {
        const nid = mlJumpBtn.dataset.mlJumpNode;
        const node = idx.nodeById.get(nid);
        const meta = idx.mainlineMetaById.get(state.kwMainlineId);
        const relEdges = RAW_DATA.edges
          .filter((edge) => (edge.from === nid || edge.to === nid) && (!meta || meta.allEdgeIds.has(edge.id)))
          .map((edge) => edge.id);
        state.kwDrawerFocus = {
          kind: 'node',
          key: nid,
          nodeIds: [nid],
          edgeIds: relEdges,
          label: `主干站点：${node ? node.short_title : nid}`,
        };
        state.kwSelectedNodeId = nid;
        flyToKwNode(nid);
        updateKwHighlight();
        const stEl = document.querySelector(`#kw-mainline-drawer [data-ml-node="${nid}"]`);
        stEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const mlTrigBtn = e.target.closest('[data-ml-trigger]');
      if (mlTrigBtn) {
        openTriggerView(mlTrigBtn.dataset.mlTrigger);
        return;
      }
      const mlProbBtn = e.target.closest('[data-ml-prob]');
      if (mlProbBtn) {
        openProblemRoadmap(mlProbBtn.dataset.mlProb, 0);
        return;
      }
      const mlLocalPick = e.target.closest('[data-ml-local-pick]');
      if (mlLocalPick) {
        openLocalNodeDrawer(mlLocalPick.dataset.mlLocalPick);
        return;
      }
      const mlStepEl = e.target.closest('[data-ml-focus-step], [data-ml-step]');
      if (mlStepEl && e.target.closest('#kw-mainline-drawer')) {
        const stepWrap = e.target.closest('[data-ml-step]');
        const sIdx = Number(stepWrap ? stepWrap.dataset.mlStep : mlStepEl.dataset.mlFocusStep);
        const key = `step-${sIdx}`;
        const ml = mainlines.get(state.kwMainlineId);
        const st = ml?.trunk?.[sIdx];
        const nextSt = ml?.trunk?.[sIdx + 1];
        if (st?.next && nextSt) {
          if (state.kwDrawerFocus?.kind === 'step' && state.kwDrawerFocus.key === key) {
            state.kwDrawerFocus = null;
            updateKwHighlight();
            const meta = idx.mainlineMetaById.get(ml.id);
            if (meta) fitKwNodes(Array.from(meta.allNodeIds), true);
          } else {
            state.kwDrawerFocus = {
              kind: 'step',
              key,
              nodeIds: [st.nodeId, nextSt.nodeId],
              edgeIds: st.next.edgeIds || [],
              label: `主干第 ${sIdx + 1} 步：${st.next.label}`,
            };
            updateKwHighlight();
            fitKwNodes([st.nodeId, nextSt.nodeId], true);
          }
        }
        return;
      }
      const mlBranchEl = e.target.closest('[data-ml-branch]');
      if (mlBranchEl && e.target.closest('#kw-mainline-drawer')) {
        const bid = mlBranchEl.dataset.mlBranch;
        const ml = mainlines.get(state.kwMainlineId);
        const br = ml?.branches?.find((b) => b.id === bid);
        if (br) {
          if (state.kwDrawerFocus?.kind === 'branch' && state.kwDrawerFocus.key === bid) {
            state.kwDrawerFocus = null;
            updateKwHighlight();
            const meta = idx.mainlineMetaById.get(ml.id);
            if (meta) fitKwNodes(Array.from(meta.allNodeIds), true);
          } else {
            state.kwDrawerFocus = {
              kind: 'branch',
              key: bid,
              nodeIds: br.nodeIds || [],
              edgeIds: br.edgeIds || [],
              label: `${br.tag}：${br.title}`,
            };
            updateKwHighlight();
            fitKwNodes(br.nodeIds || [], true);
          }
        }
        return;
      }
      const mlStationEl = e.target.closest('[data-ml-node]');
      if (mlStationEl && e.target.closest('#kw-mainline-drawer')) {
        const nid = mlStationEl.dataset.mlNode;
        const node = idx.nodeById.get(nid);
        const meta = idx.mainlineMetaById.get(state.kwMainlineId);
        if (state.kwDrawerFocus?.kind === 'node' && state.kwDrawerFocus.key === nid) {
          state.kwDrawerFocus = null;
          updateKwHighlight();
          if (meta) fitKwNodes(Array.from(meta.allNodeIds), true);
        } else {
          const relEdges = RAW_DATA.edges
            .filter((edge) => (edge.from === nid || edge.to === nid) && (!meta || meta.allEdgeIds.has(edge.id)))
            .map((edge) => edge.id);
          state.kwSelectedNodeId = nid;
          state.kwDrawerFocus = {
            kind: 'node',
            key: nid,
            nodeIds: [nid],
            edgeIds: relEdges,
            label: `主干站点：${node ? node.short_title : nid}`,
          };
          flyToKwNode(nid);
          updateKwHighlight();
        }
        return;
      }
      if (e.target.closest('#btn-wide-canvas')) {
        state.sidebarCollapsed = !state.sidebarCollapsed;
        applySidebarState();
        saveState();
        const wideBtn = document.getElementById('btn-wide-canvas');
        if (wideBtn) wideBtn.textContent = state.sidebarCollapsed ? '◧ 题型树' : '⛶ 宽屏';
        setTimeout(() => requestAnimationFrame(renderKwMinimap), 240);
        return;
      }
      if (e.target.closest('#btn-collapse-header-net')) {
        state.headerCollapsed = true;
        applyHeaderState();
        saveState();
        return;
      }
      if (e.target.closest('#btn-back-l1')) {
        enterL1();
        return;
      }
      const scopeBtn = e.target.closest('[data-kw-scope]');
      if (scopeBtn) {
        state.kwL1Scope = scopeBtn.dataset.kwScope;
        renderNetworkView();
        return;
      }
      const relBtn = e.target.closest('[data-kw-rel]');
      if (relBtn) {
        state.kwRelFilter = relBtn.dataset.kwRel;
        renderNetworkView();
        return;
      }
      if (e.target.closest('#btn-kw-labels')) {
        state.kwShowAllLabels = !state.kwShowAllLabels;
        const btn = document.getElementById('btn-kw-labels');
        if (btn) {
          btn.classList.toggle('is-active', state.kwShowAllLabels);
          btn.textContent = state.kwShowAllLabels ? '隐藏关系词' : '显示关系词';
        }
        updateKwHighlight();
        return;
      }
      if (e.target.closest('#btn-kw-fit')) {
        fitKwScreen(true);
        return;
      }
      const zoomBtn = e.target.closest('#btn-kw-zoom-in, #btn-kw-zoom-out');
      if (zoomBtn) {
        const rect = document.getElementById('kw-viewport').getBoundingClientRect();
        const factor = zoomBtn.id === 'btn-kw-zoom-in' ? 1.2 : 1 / 1.2;
        zoomKwAt(factor, rect.width / 2, rect.height / 2, true);
        return;
      }
      const wheelBtn = e.target.closest('#btn-kw-wheel-mode');
      if (wheelBtn) {
        state.kwWheelMode = state.kwWheelMode === 'pan' ? 'zoom' : 'pan';
        const isPan = state.kwWheelMode === 'pan';
        wheelBtn.textContent = isPan ? '🖐️ 滑动画布' : '🔍 滚轮缩放';
        wheelBtn.classList.toggle('active', isPan);
        const banner = document.getElementById('kw-hover-banner');
        if (banner) {
          banner.textContent = getKwBannerDefaultText();
        }
        saveState();
        return;
      }
      if (e.target.closest('#btn-kw-reset')) {
        kwRuntime.posOverrides.delete(kwRuntime.viewKey);
        kwRuntime.cameras.delete(kwRuntime.viewKey);
        renderNetworkView();
        return;
      }

      const pickBtn = e.target.closest('[data-kw-search-pick]');
      if (pickBtn) {
        const nid = pickBtn.dataset.kwSearchPick;
        const mod = pickBtn.dataset.kwSearchMod;
        const dd = document.getElementById('kw-search-dropdown');
        const inp = document.getElementById('kw-search-input');
        if (dd) dd.classList.remove('is-open');
        if (inp) inp.value = '';
        if (kwRuntime.nodeEls.has(nid)) {
          selectKwNode(nid, true);
        } else {
          enterL2(mod, nid);
        }
        return;
      }

      const enterBtn = e.target.closest('[data-enter-l2]');
      if (enterBtn) {
        enterL2(enterBtn.dataset.enterL2);
        return;
      }
      const switchL2 = e.target.closest('[data-switch-l2]');
      if (switchL2) {
        enterL2(switchL2.dataset.switchL2);
        return;
      }
      if (e.target.closest('#kw-viewport') && !e.target.closest('.kw-node') && !kwRuntime.didDrag) {
        const dd = document.getElementById('kw-search-dropdown');
        if (dd) dd.classList.remove('is-open');
        if (state.networkLevel === 'L2') {
          clearKwL2Focus();
          return;
        }
        state.kwSelectedNodeId = null;
        updateKwHighlight();
        renderKwMinimap();
      }
    });

    // 视图二（题眼反查台）交互委派
    const trigPane = document.getElementById('view-triggers');
    trigPane.addEventListener('input', (e) => {
      if (e.target.id === 'triggers-search-input') {
        const caret = e.target.selectionStart;
        state.triggerSearchQuery = e.target.value;
        renderTriggersView();
        const inp = document.getElementById('triggers-search-input');
        if (inp) {
          inp.focus();
          try { inp.setSelectionRange(caret, caret); } catch (_) {}
        }
      }
    });

    trigPane.addEventListener('click', (e) => {
      const subTabBtn = e.target.closest('[data-trigger-subtab]');
      if (subTabBtn) {
        state.triggerSubTab = subTabBtn.dataset.triggerSubtab === 'cues36' ? 'cues36' : 'deep20';
        saveState();
        renderTriggersView();
        return;
      }
      const openLabTrigBtn = e.target.closest('[data-open-lab-trigger]');
      if (openLabTrigBtn) {
        const entry = window.LA_LOGIC_LAB && typeof window.LA_LOGIC_LAB.getTriggerLabEntry === 'function'
          ? window.LA_LOGIC_LAB.getTriggerLabEntry(openLabTrigBtn.dataset.openLabTrigger)
          : null;
        if (entry) openLabView(entry.tab, entry.patch);
        return;
      }
      if (e.target.closest('#btn-toggle-blind')) {
        state.blindMode = !state.blindMode;
        state.revealedReflexKeys.clear();
        state.activeComboIndex = state.blindMode ? -1 : 0;
        saveState();
        renderTriggersView();
        return;
      }
      if (e.target.closest('#btn-reveal-all')) {
        const activeTrig = idx.triggerById.get(state.activeTriggerId);
        if (activeTrig) {
          Object.entries(activeTrig.reflex_by_module || {}).forEach(([mid, arr]) => {
            arr.forEach((_, i) => state.revealedReflexKeys.add(`${activeTrig.id}__${mid}__${i}`));
          });
          renderTriggersView();
        }
        return;
      }
      if (e.target.closest('#btn-mask-all')) {
        state.revealedReflexKeys.clear();
        renderTriggersView();
        return;
      }
      const selTrig = e.target.closest('[data-select-trigger]');
      if (selTrig) {
        openTriggerView(selTrig.dataset.selectTrigger);
        return;
      }
      const selCombo = e.target.closest('[data-select-combo]');
      if (selCombo) {
        const nextIdx = Number(selCombo.dataset.selectCombo);
        state.activeComboIndex = state.activeComboIndex === nextIdx ? -1 : nextIdx;
        renderTriggersView();
        return;
      }
      const openL3Btn = e.target.closest('[data-open-l3]');
      if (openL3Btn) {
        openL3Modal(openL3Btn.dataset.openL3, false);
        return;
      }
      const goProbBtn = e.target.closest('[data-go-prob]');
      if (goProbBtn) {
        openProblemRoadmap(goProbBtn.dataset.goProb, Number(goProbBtn.dataset.goSol || 0));
        return;
      }
      const maskedCard = e.target.closest('.reflex-card.is-masked');
      if (maskedCard) {
        state.revealedReflexKeys.add(maskedCard.dataset.revealKey);
        renderTriggersView();
      }
    });

    // 视图三（多解路线图）交互委派
    const roadPane = document.getElementById('view-roadmap');
    roadPane.addEventListener('click', (e) => {
      const setStatus = e.target.closest('[data-set-prob-status]');
      if (setStatus) {
        setProblemStatus(state.activeProblemId, setStatus.dataset.setProbStatus);
        return;
      }
      const goProb = e.target.closest('[data-go-prob]');
      if (goProb) {
        openProblemRoadmap(goProb.dataset.goProb, 0);
        return;
      }
      const solTab = e.target.closest('[data-select-sol]');
      if (solTab) {
        state.activeSolutionIdx = Number(solTab.dataset.selectSol);
        state.stepsExpanded = false;
        renderRoadmapView();
        return;
      }
      if (e.target.closest('#btn-toggle-steps')) {
        state.stepsExpanded = !state.stepsExpanded;
        renderRoadmapView();
        return;
      }
      const traceL2 = e.target.closest('[data-trace-l2-mod]');
      if (traceL2) {
        enterL2(traceL2.dataset.traceL2Mod, traceL2.dataset.traceL2Node);
        return;
      }
      const openL3Btn = e.target.closest('[data-open-l3]');
      if (openL3Btn) {
        openL3Modal(openL3Btn.dataset.openL3, false);
      }
    });

    // L3 弹窗交互
    const l3Backdrop = document.getElementById('l3-modal-backdrop');
    l3Backdrop.addEventListener('click', (e) => {
      if (e.target === l3Backdrop || e.target.closest('#btn-l3-close')) {
        closeL3Modal();
        return;
      }
      if (e.target.closest('#btn-l3-back')) {
        popL3History();
        return;
      }
      const openLabNodeBtn = e.target.closest('[data-open-lab-node]');
      if (openLabNodeBtn) {
        const entry = window.LA_LOGIC_LAB && typeof window.LA_LOGIC_LAB.getNodeLabEntry === 'function'
          ? window.LA_LOGIC_LAB.getNodeLabEntry(openLabNodeBtn.dataset.openLabNode)
          : null;
        if (entry) openLabView(entry.tab, entry.patch);
        return;
      }
      const openMlBtn = e.target.closest('[data-open-mainline]');
      if (openMlBtn) {
        closeL3Modal();
        openMainlineDrawer(openMlBtn.dataset.openMainline, {
          focusNodeId: openMlBtn.dataset.openMainlineNode || undefined,
        });
        return;
      }
      const openLocalBtn = e.target.closest('[data-open-local-drawer]');
      if (openLocalBtn) {
        closeL3Modal();
        openLocalNodeDrawer(openLocalBtn.dataset.openLocalDrawer);
        return;
      }
      const locBtn = e.target.closest('#btn-l3-locate');
      if (locBtn) {
        closeL3Modal();
        const target = locBtn.dataset.locateNode;
        if (state.activeView === 'network' && kwRuntime.nodeEls.has(target)) selectKwNode(target, true);
        else enterL2(locBtn.dataset.locateMod, target);
        return;
      }
      const setSt = e.target.closest('[data-set-node-status]');
      if (setSt) {
        const curNodeId = state.l3HistoryStack[state.l3HistoryStack.length - 1];
        setNodeStatus(curNodeId, setSt.dataset.setNodeStatus);
        return;
      }
      const jumpBtn = e.target.closest('[data-l3-jump]');
      if (jumpBtn) {
        openL3Modal(jumpBtn.dataset.l3Jump, true);
        return;
      }
      const ideaBtn = e.target.closest('[data-toggle-idea]');
      if (ideaBtn) {
        const cid = ideaBtn.dataset.toggleIdea;
        if (state.l3ExpandedIdeas.has(cid)) state.l3ExpandedIdeas.delete(cid);
        else state.l3ExpandedIdeas.add(cid);
        renderL3Modal(false);
        return;
      }
      const stepsBtn = e.target.closest('[data-toggle-steps]');
      if (stepsBtn) {
        const cid = stepsBtn.dataset.toggleSteps;
        if (state.l3ExpandedSteps.has(cid)) state.l3ExpandedSteps.delete(cid);
        else state.l3ExpandedSteps.add(cid);
        renderL3Modal(false);
        return;
      }
      const goProbBtn = e.target.closest('[data-go-prob]');
      if (goProbBtn) {
        openProblemRoadmap(goProbBtn.dataset.goProb, Number(goProbBtn.dataset.goSol || 0));
      }
    });

    // 全局秒搜弹窗交互
    const searchBackdrop = document.getElementById('search-modal-backdrop');
    const searchInput = document.getElementById('global-search-input');
    searchBackdrop.addEventListener('click', (e) => {
      if (e.target === searchBackdrop) {
        closeSearchModal();
        return;
      }
      const itemBtn = e.target.closest('[data-search-idx]');
      if (itemBtn) {
        activateSearchResult(state.searchResults[Number(itemBtn.dataset.searchIdx)]);
      }
    });

    searchInput.addEventListener('input', (e) => {
      runGlobalSearch(e.target.value);
    });

    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (state.searchResults.length) {
          state.searchActiveIdx = (state.searchActiveIdx + 1) % state.searchResults.length;
          renderSearchResults();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (state.searchResults.length) {
          state.searchActiveIdx = (state.searchActiveIdx - 1 + state.searchResults.length) % state.searchResults.length;
          renderSearchResults();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        activateSearchResult(state.searchResults[state.searchActiveIdx]);
      }
    });

    // 全局快捷键：/ 唤起秒搜，Esc 关闭弹窗
    document.addEventListener('keydown', (e) => {
      const searchOpen = !searchBackdrop.classList.contains('hidden');
      const l3Open = !l3Backdrop.classList.contains('hidden');

      if (e.key === 'Escape') {
        if (searchOpen) closeSearchModal();
        else if (l3Open) closeL3Modal();
        else if (state.activeView === 'network' && state.networkLevel === 'L2') clearKwL2Focus();
        return;
      }

      if ((e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        const tag = (document.activeElement && document.activeElement.tagName) || '';
        const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || (document.activeElement && document.activeElement.isContentEditable);
        if (e.key === '/' && isTyping) return;
        e.preventDefault();
        if (searchOpen) closeSearchModal();
        else openSearchModal();
        return;
      }

      if (e.code === 'Space' && state.activeView === 'network' && !searchOpen && !l3Open && !e.repeat) {
        const tag = (document.activeElement && document.activeElement.tagName) || '';
        const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (document.activeElement && document.activeElement.isContentEditable);
        if (isTyping) return;
        e.preventDefault();
        kwRuntime.spaceHeld = true;
        const vp = document.getElementById('kw-viewport');
        if (vp) vp.classList.add('is-space-pan');
      }
    });

    document.addEventListener('keyup', (e) => {
      if (e.code === 'Space' && kwRuntime.spaceHeld) {
        kwRuntime.spaceHeld = false;
        const vp = document.getElementById('kw-viewport');
        if (vp) vp.classList.remove('is-space-pan');
      }
    });

    window.addEventListener('blur', () => {
      kwRuntime.spaceHeld = false;
      kwRuntime.isPanning = false;
      kwRuntime.isMinimapDragging = false;
      const vp = document.getElementById('kw-viewport');
      if (vp) vp.classList.remove('is-space-pan', 'is-panning');
    });

    // 窗口缩放与容器变更自动重绘 SVG 连线
    window.addEventListener('resize', () => {
      requestAnimationFrame(redrawActiveNetworkSVGs);
    });
    if (typeof ResizeObserver === 'function') {
      resizeObserver = new ResizeObserver(() => {
        requestAnimationFrame(redrawActiveNetworkSVGs);
      });
      resizeObserver.observe(document.getElementById('main-stage'));
    }

    window.addEventListener('load', () => {
      renderMath(document.body);
      requestAnimationFrame(redrawActiveNetworkSVGs);
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushAutosaveBeacon();
    });
    window.addEventListener('pagehide', flushAutosaveBeacon);
  }

  // =========================================================
  // 15. BOOTSTRAP
  // =========================================================
  async function init() {
    try {
      const data = await loadWorkbenchData();
      buildIndexes(data);
      loadPersistedState();
      await syncProgressOnInit();
      applyTheme();
      applySidebarState();
      applyHeaderState();
      syncProgressBars();
      syncNavAndBreadcrumbs();
      renderSidebar();
      bindEvents();
      const params = new URLSearchParams(location.search);
      const requestedTab = params.get('tab');
      if (window.LA_LOGIC_LAB && typeof window.LA_LOGIC_LAB.init === 'function') {
        window.LA_LOGIC_LAB.init({
          initialTab: requestedTab && /^v[1-7]$/.test(requestedTab) ? requestedTab : state.labTab,
          formatRichText,
          escapeHtml,
          renderMath,
          showToast,
          openL3: (nodeId) => openL3Modal(nodeId, false),
          openTrigger: (trigId) => openTriggerView(trigId),
          openMainline: (mlId, branchId) => openMainlineDrawer(mlId, branchId ? { branchId } : {}),
          openLab: (tabId, patch) => openLabView(tabId, patch),
          openQuickCues: (query, filter) => openQuickCuesView(query, filter),
          onTabChange: (tabId) => {
            state.labTab = tabId;
            saveState();
          },
        });
      }

      const requestedGuide = params.get('guide');
      const requestedView = params.get('view');
      const requestedSub = params.get('sub');
      if (requestedGuide === 'all') {
        openMainlineDrawer('full-rank-posdef');
      } else if (mainlines.has(requestedGuide)) {
        openMainlineDrawer(requestedGuide);
      } else if (mainlineAliases[requestedGuide]) {
        const alias = mainlineAliases[requestedGuide];
        openMainlineDrawer(alias.mainlineId, {
          branchId: alias.branchId,
          focusNodeId: alias.branchId ? undefined : (idx.nodeById.has(requestedGuide) ? requestedGuide : undefined),
        });
      } else if (requestedView === 'triggers' && requestedSub === 'cues36') {
        openQuickCuesView('', 'all');
      } else if (requestedView === 'lab' && requestedTab === 'v8') {
        openQuickCuesView('', 'all');
      } else if (requestedView === 'lab') {
        openLabView(requestedTab && /^v[1-7]$/.test(requestedTab) ? requestedTab : state.labTab);
      } else {
        renderNetworkView();
      }
    } catch (err) {
      const stage = document.getElementById('main-stage');
      if (stage) {
        stage.innerHTML = `
          <div style="max-width:540px;margin:60px auto;padding:22px;background:var(--bg-surface);border:1px solid var(--unfamiliar);border-radius:14px;">
            <h3 style="margin-top:0;color:var(--unfamiliar);">工作台数据加载失败</h3>
            <p style="font-size:13.5px;">${escapeHtml(err.message)}</p>
          </div>
        `;
      }
    }
  }

  init();
})();

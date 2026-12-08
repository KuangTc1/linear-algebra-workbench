/**
 * 考研线代织网工作台 · 交互逻辑网模块（7 大交互实验室 + 36 条高频暗语速查面板）
 * 零外部 CDN 依赖，兼容 file:// 离线打开，与主工作台（L3 / 主线抽屉 / 题眼反查 / 全局搜索）双向联动
 */
(function () {
  'use strict';

  const CHAPTER_STYLES = {
    det: { name: '行列式', cls: 'ch-det', stroke: '#e03131' },
    matrix: { name: '矩阵与秩', cls: 'ch-matrix', stroke: '#3b5bdb' },
    vector: { name: '向量组', cls: 'ch-vector', stroke: '#7950f2' },
    system: { name: '线性方程组', cls: 'ch-system', stroke: '#2b8a3e' },
    eigen: { name: '特征值与相似', cls: 'ch-eigen', stroke: '#e67700' },
    quad: { name: '二次型与正交', cls: 'ch-quad', stroke: '#0ca678' },
    adv: { name: '进阶打洞/初等', cls: 'ch-adv', stroke: '#495057' },
  };

  const TABS = [
    { id: 'v1', label: '满秩与降秩', short: '三态放射网', keywords: ['满秩', '降秩', '奇异', '特征值代入', '双射', '维度坍缩'] },
    { id: 'v2', label: '矩阵三等价', short: '阶梯/反例/方程', keywords: ['矩阵等价', '相似', '合同', '正交相似', '实对称', '向量组等价', '同解', 'AX=B', 'XA=B'] },
    { id: 'v3', label: '方程与伴随阵', short: '伴随跳变/6暗道', keywords: ['伴随矩阵', 'A*', 'AB=O', '幂等阵', 'A^TA', '公共解', '同解', '证明暗道'] },
    { id: 'v4', label: '对角化与多项式', short: '含参实验/f(A)=O', keywords: ['相似对角化', '几何重数', '代数重数', '零化多项式', '幂零阵', '重根'] },
    { id: 'v5', label: '正交阵与惯性', short: '正定环/惯性定理', keywords: ['正交矩阵', '正定', '半正定', '惯性指数', '配方法', '正交变换', '顺序主子式'] },
    { id: 'v6', label: '秩不等式与分块', short: '西尔维斯特/打洞', keywords: ['西尔维斯特', '弗罗贝尼乌斯', '舒尔补', '打洞', '分块矩阵', '秩不等式'] },
    { id: 'v7', label: '初等阵与秩 1', short: '左行右列/迹开关', keywords: ['初等矩阵', '左行右列', '倍加', '互换', '倍乘', '秩1矩阵', '高次幂'] },
  ];

  // =========================================================
  // V1 DATA
  // =========================================================
  const V1_MODES = {
    full: {
      id: 'full',
      title: '满秩态',
      short: '$|A| \\neq 0$',
      hubLine1: '$n$ 阶方阵 $A$',
      hubLine2: '$r(A) = n$',
      hubSub: '可逆 · 双射无坍缩',
      tone: 'success',
      summary: '线性变换 $T(x)=Ax$ 是 $\\mathbb{R}^n \\to \\mathbb{R}^n$ 的**双射**，空间维度完整保留，信息零丢失，必存在逆变换 $A^{-1}$。',
    },
    deficient: {
      id: 'deficient',
      title: '降秩态',
      short: '$|A| = 0$',
      hubLine1: '$n$ 阶方阵 $A$',
      hubLine2: '$r(A) < n$',
      hubSub: '奇异 · 维度坍缩',
      tone: 'danger',
      summary: '线性变换 $T(x)=Ax$ 将 $n$ 维空间**压扁**到低维子空间，存在非零核空间被压成原点，信息不可逆丢失。',
    },
    eigen: {
      id: 'eigen',
      title: '特征值代入态',
      short: '$|\\lambda E - A| = 0$',
      hubLine1: '令 $B = \\lambda E - A$',
      hubLine2: '$r(\\lambda E - A) < n$',
      hubSub: '降秩网整体代入',
      tone: 'warn',
      summary: '把降秩网里的 $A$ 整体换成 $(\\lambda E - A)$！求特征值本质上就是寻找让 $(\\lambda E - A)$ **刚好发生降维坍缩**的参数 $\\lambda$。',
    },
  };

  const V1_NODE_TO_KB = {
    det: 'm1_det_core',
    matrix: 'm1_rank_core',
    vector: 'm2_lin_dep_core',
    system: 'm2_eq_judge_core',
    eigen: 'm3_eig_core',
    quad: 'm4_pos_def_core',
  };

  const V1_NODES = [
    {
      id: 'det',
      ch: 'det',
      pos: { x: 20, y: 18 },
      modes: {
        full: {
          short: '$|A| \\neq 0$',
          sub: '非奇异，体积缩放非零',
          exact: '$$|A| \\neq 0 \\iff |A^T| \\neq 0 \\iff |A^*| = |A|^{n-1} \\neq 0$$',
          intuition: '$|A|$ 的绝对值是变换对 $n$ 维超立方体的**体积缩放因子**。体积不为 $0$ 说明空间没被压扁，可以倒放复原。',
          chain: ['构造逆矩阵：$A^{-1} = \\frac{1}{|A|}A^*$。', '克莱姆法则：$Ax=b$ 唯一解。', '特征值积 $|A|=\\prod \\lambda_i \\neq 0 \\implies$ 特征值全非零。'],
          boundary: '⚠️ **方阵限定**：行列式仅对 $n\\times n$ 方阵有定义！长方阵 $A_{m\\times n}$ 绝不能写 $|A|\\neq 0$。',
        },
        deficient: {
          short: '$|A| = 0$',
          sub: '奇异，体积压扁为零',
          exact: '$$|A| = 0 \\iff A \\text{ 不可逆} \\iff AA^* = |A|E = O$$',
          intuition: '体积缩放因子为 $0$，空间至少丢失一个维度，多点映射到同一点，无法还原。',
          chain: ['化阶梯形必有全零行 $\\implies r(A) < n$。', '存在自由未知量 $\\implies Ax=0$ 有非零解。', '$\\prod \\lambda_i = 0 \\implies 0$ 必是特征值。'],
          boundary: '⚠️ **伴随阵陷阱**：$|A|=0$ 不能推出 $A^*=O$！当 $r(A)=n-1$ 时 $r(A^*)=1$，仅当 $r(A)\\le n-2$ 时才 $A^*=O$。',
        },
        eigen: {
          short: '$|\\lambda E - A| = 0$',
          sub: '特征方程，锁定坍缩点',
          exact: '$$|\\lambda E - A| = 0 \\iff \\lambda \\text{ 是 } A \\text{ 的特征值}$$',
          intuition: '$A\\alpha=\\lambda\\alpha \\iff (\\lambda E-A)\\alpha=0$ 有非零解，充要条件正是 $(\\lambda E-A)$ 体积压扁为零。',
          chain: ['看到“$A-kE$ 不可逆” $\\implies k$ 是特征值。', '看到“每行和为 $k$” $\\implies A(1,\\dots,1)^T=k(1,\\dots,1)^T \\implies k$ 是特征值。'],
          boundary: '⚠️ $f(A)=O \\implies$ 特征值必满足 $f(\\lambda)=0$，但满足 $f(\\lambda)=0$ 的根**未必都是**特征值！',
        },
      },
    },
    {
      id: 'matrix',
      ch: 'matrix',
      pos: { x: 80, y: 18 },
      modes: {
        full: {
          short: '$r(A)=n$，$A$ 可逆',
          sub: '初等阵乘积，$A \\cong E$',
          exact: '$$r(A)=n \\iff A \\text{ 可逆} \\iff A = P_1\\cdots P_k \\iff A \\cong E$$',
          intuition: '像空间维度拉满为 $n$，等价于一系列可逆基本拉伸、互换、倍加变换的复合。',
          chain: ['化行最简形必为 $E$，左乘可逆阵 $P$ 得 $PA=E$。', '乘法可消去：$r(AB)=r(B)$，$r(CA)=r(C)$。', '方阵单边可逆即双边可逆：$AB=E \\iff BA=E$。'],
          boundary: '⚠️ 长方阵 $A_{m\\times n}$ 即使 $AB=E_m$ 也绝不能推 $BA=E_n$！',
        },
        deficient: {
          short: '$r(A) < n$，不可逆',
          sub: '含自由度，无法等价于 $E$',
          exact: '$$r(A) < n \\iff A \\text{ 不可逆} \\iff \\exists B\\neq O,\\; AB=O$$',
          intuition: '列空间只是 $\\mathbb{R}^n$ 的真子空间，变换存在信息瓶颈。',
          chain: ['$n-r(A)\\ge 1$，齐次解空间非零。', '不可消去：由 $AB=AC$ 只能移项得 $A(B-C)=O$，转向暗道 1。'],
          boundary: '⚠️ 不可逆不等于零矩阵！降秩阵的乘积仍可能非零，也可能是零（如幂零阵 $A^2=O$）。',
        },
        eigen: {
          short: '$r(\\lambda E - A) < n$',
          sub: '几何重数 $g_i = n - r(\\lambda E - A)$',
          exact: '$$1 \\le g_i = n - r(\\lambda_i E - A) \\le k_i$$',
          intuition: '$(\\lambda_i E - A)$ 降了多少秩，就释放了多少维的独立特征子空间。',
          chain: ['可对角化充要条件：对每个 $k_i$ 重根，$r(\\lambda_i E - A) = n - k_i$。', '单特征值（$k_i=1$）必有 $r(\\lambda_i E-A)=n-1$，考场免检。'],
          boundary: '⚠️ 零特征值的代数重数 $\\ge n-r(A)$，只有当 $A$ 可对角化时才严格相等！',
        },
      },
    },
    {
      id: 'vector',
      ch: 'vector',
      pos: { x: 14, y: 50 },
      modes: {
        full: {
          short: '列/行向量线性无关',
          sub: '构成 $\\mathbb{R}^n$ 的一组基',
          exact: '$$\\alpha_1,\\dots,\\alpha_n \\text{ 线性无关} \\iff \\forall b\\in\\mathbb{R}^n \\text{ 可唯一线性表出}$$',
          intuition: '$n$ 根变换后的坐标轴互不共面，刚好无冗余地撑满整个 $n$ 维空间。',
          chain: ['列向量组与单位向量组 $e_1,\\dots,e_n$ 等价。', '行秩=列秩=$n$，列无关 $\\iff$ 行无关。'],
          boundary: '⚠️ 必须保证“$n$ 维空间里的 $n$ **个**向量”！若个数 $s < n$，无关也不能张成 $\\mathbb{R}^n$。',
        },
        deficient: {
          short: '列/行向量线性相关',
          sub: '存在冗余方向，撑不满空间',
          exact: '$$\\alpha_1,\\dots,\\alpha_n \\text{ 线性相关} \\iff \\exists \\text{ 非零 } x,\\; Ax=0$$',
          intuition: '至少有一根轴躺在了其余轴张成的超平面里，空间发生坍缩。',
          chain: ['存在 $b$ 不能由列向量线性表出；或表出方式不唯一。', '极大无关组个数 $r < n$。'],
          boundary: '⚠️ 线性相关只推出**至少有一个**向量可由其余表出，绝不是“每一个”都能！',
        },
        eigen: {
          short: '特征向量组的线性无关性',
          sub: '不同特征值的特征向量必无关',
          exact: '$$\\lambda_i \\neq \\lambda_j \\implies \\text{对应特征向量线性无关}$$',
          intuition: '不同拉伸倍数的特征子空间呈直和关系，把各子空间的基拼起来依然线性无关。',
          chain: ['总无关特征向量数 $= \\sum [n - r(\\lambda_i E - A)]$。', '当且仅当总数为 $n$ 时构成 $\\mathbb{R}^n$ 的基，$P$ 可逆。'],
          boundary: '⚠️ 不同特征值的特征向量相加（非零系数）**一定不是**特征向量！',
        },
      },
    },
    {
      id: 'system',
      ch: 'system',
      pos: { x: 86, y: 50 },
      modes: {
        full: {
          short: '$Ax=0$ 仅零解；$Ax=b$ 唯一解',
          sub: '核空间 $\\ker(A)=\\{0\\}$',
          exact: '$$Ax=0 \\text{ 仅零解} \\iff \\forall b,\\; Ax=b \\text{ 有唯一解 } x=A^{-1}b$$',
          intuition: '双射下只有原点映到原点；任何目标 $b$ 都有唯一原像。',
          chain: ['齐次解空间维数 $n-r(A)=0$，无基础解系。', '增广阵 $r(A)=r(A,b)=n$。'],
          boundary: '⚠️ 非方阵 $A_{m\\times n}$：$Ax=0$ 仅零解 $\\iff$ 列满秩；$\\forall b$ 有解 $\\iff$ 行满秩。',
        },
        deficient: {
          short: '$Ax=0$ 有非零解；$Ax=b$ 无/无穷解',
          sub: '核空间维数 $n-r(A)\\ge 1$',
          exact: '$$Ax=0 \\text{ 有非零解} \\iff \\dim(\\ker A) = n-r(A) \\ge 1$$',
          intuition: '至少有一条过原点的直线被压成原点；非齐次方程要么无解，要么加上任意核向量产生无穷多解。',
          chain: ['若 $Ax=b$ 有两不同解 $\\eta_1,\\eta_2$，则 $\\eta_1-\\eta_2$ 是 $Ax=0$ 非零解 $\\implies |A|=0$！'],
          boundary: '⚠️ $|A|=0$ 不能直接判 $Ax=b$ 无解还是无穷解，必须比较 $r(A)$ 与 $r(A,b)$！',
        },
        eigen: {
          short: '$(\\lambda E - A)x = 0$ 有非零解',
          sub: '基础解系 = 特征子空间基',
          exact: '$$(\\lambda E - A)x=0 \\text{ 的全部非零解} = \\text{属于 } \\lambda \\text{ 的特征向量}$$',
          intuition: '求特征向量本质上就是解含参齐次线性方程组。',
          chain: ['若 $x_0\\neq 0$ 满足 $(A-3E)x_0=0$，立刻翻译：$x_0$ 是 $\\lambda=3$ 的特征向量。'],
          boundary: '⚠️ 齐次解空间包含零向量，但**特征向量严格要求非零**！',
        },
      },
    },
    {
      id: 'eigen',
      ch: 'eigen',
      pos: { x: 20, y: 82 },
      modes: {
        full: {
          short: '$0$ 不是 $A$ 的特征值',
          sub: '全部特征值 $\\lambda_i \\neq 0$',
          exact: '$$\\forall i,\\; \\lambda_i \\neq 0 \\iff A^{-1} \\text{ 特征值为 } \\lambda_i^{-1}$$',
          intuition: '没有任何特征方向被缩放为 $0$ 倍。',
          chain: ['$|A|=\\prod \\lambda_i \\neq 0$。', '$A^2+A+E=O \\implies \\lambda^2+\\lambda+1=0 \\implies \\lambda\\neq 0 \\implies A$ 必可逆！'],
          boundary: '⚠️ 实方阵可能有共轭复特征值，只要无 $0$ 根依然可逆。',
        },
        deficient: {
          short: '$0$ 是 $A$ 的特征值',
          sub: '至少有一个 $\\lambda_i = 0$',
          exact: '$$\\exists i,\\; \\lambda_i = 0 \\iff |A| = 0$$',
          intuition: '存在非零向量被缩放 $0$ 倍（直接压成原点）。',
          chain: ['秩 1 矩阵（$n\\ge 2$）必有 $n-1$ 个 $0$ 特征值，剩余一个为 $\\operatorname{tr}(A)$。'],
          boundary: '⚠️ 最致命坑：零特征值的**代数重数**不一定等于 $n-r(A)$！反例 $\\begin{pmatrix}0&1\\\\0&0\\end{pmatrix}$。',
        },
        eigen: {
          short: '迹与行列式锁死特征值',
          sub: '$\\sum \\lambda_i = \\operatorname{tr}(A),\\; \\prod \\lambda_i = |A|$',
          exact: '$$\\sum_{i=1}^n \\lambda_i = \\operatorname{tr}(A), \\quad \\prod_{i=1}^n \\lambda_i = |A|$$',
          intuition: '不解高次特征方程、直接秒求缺失特征值的最强捷径。',
          chain: ['已知三阶不可逆且 $\\operatorname{tr}(A)=5$，一特征值为 $2 \\implies$ 特征值必为 $0, 2, 3$。'],
          boundary: '⚠️ 必须按**代数重数**（含复根）计入总和与总积！',
        },
      },
    },
    {
      id: 'quad',
      ch: 'quad',
      pos: { x: 80, y: 82 },
      modes: {
        full: {
          short: '$A^TA$ 正定（实阵）',
          sub: '$\\forall x\\neq 0,\\; \\|Ax\\|^2 > 0$',
          exact: '$$A \\text{ 实可逆} \\iff A^TA \\text{ 正定}$$',
          intuition: '$x^TA^TAx = \\|Ax\\|^2$。无坍缩意味着任何非零向量变换后长度严格大于 $0$。',
          chain: ['长方实阵 $A_{m\\times n}$ 列满秩 $\\iff A^TA$ 正定。', '正定阵 $B$ 必可分解为 $B=C^TC$（$C$ 可逆）。'],
          boundary: '⚠️ 若 $m < n$，$r(A)\\le m < n$，则 $A^TA$ 必不满秩，绝不正定！',
        },
        deficient: {
          short: '$A^TA$ 半正定且不可逆',
          sub: '存在 $x\\neq 0$ 使 $\\|Ax\\|^2=0$',
          exact: '$$r(A) < n \\iff r(A^TA)=r(A) < n \\iff A^TA \\text{ 半正定非正定}$$',
          intuition: '核空间方向上二次型退化为 $0$，形成被拉平的槽。',
          chain: ['$A^TA$ 负惯性指数恒为 $0$，正惯性指数 $p = r(A) < n$。'],
          boundary: '⚠️ $A^TA$ 永远不会出现负特征值，只能是正定或半正定二选一。',
        },
        eigen: {
          short: '正交变换标准形系数 = 特征值',
          sub: '$x^TAx = \\sum \\lambda_i y_i^2$',
          exact: '$$Q^TAQ = \\Lambda \\implies x^TAx = \\lambda_1 y_1^2 + \\dots + \\lambda_n y_n^2$$',
          intuition: '刚体旋转到主轴，主轴系数直接暴露特征值，且保球面 $\\|x\\|=\\|y\\|$ 可求瑞利商最值。',
          chain: ['$\\lambda_{\\min} \\le \\frac{x^TAx}{x^Tx} \\le \\lambda_{\\max}$。'],
          boundary: '⚠️ 仅**正交变换**标准形系数是特征值；**配方法**系数不是特征值，只保 $(p,q)$！',
        },
      },
    },
  ];

  // =========================================================
  // V2 DATA
  // =========================================================
  const V2_TIERS = {
    equiv: {
      title: '矩阵等价 ($A \\cong B$)',
      ch: 'matrix',
      formula: '$$PAQ = B \\quad (P, Q \\text{ 可逆})$$',
      iff: '充要条件：$A, B$ 同型且 $r(A) = r(B)$',
      tip: '最宽泛的关系，只保秩。相似、合同都能推出等价，反之不成立。',
    },
    similar: {
      title: '矩阵相似 ($A \\sim B$)',
      ch: 'eigen',
      formula: '$$P^{-1}AP = B \\quad (P \\text{ 可逆})$$',
      iff: '一般阵需查特征多项式与 $r(\\lambda_i E - A)$；**均可对角化（含实对称）时**：充要条件为特征值完全相同！',
      tip: '保特征值、迹、行列式、秩、$r(\\lambda E-A)$。',
    },
    congruent: {
      title: '矩阵合同 ($A \\simeq B$)',
      ch: 'quad',
      formula: '$$C^TAC = B \\quad (C \\text{ 可逆})$$',
      iff: '**实对称阵**充要条件（惯性定理）：正、负惯性指数完全相同 $(p_A=p_B,\\; q_A=q_B)$。',
      tip: '只保对称性、秩与符号分布 $(p,q)$，不保特征值具体大小！',
    },
    ortho: {
      title: '正交相似 ($Q^TAQ = B$)',
      ch: 'eigen',
      formula: '$$Q^{-1}AQ = Q^TAQ = B \\quad (Q^TQ = E)$$',
      iff: '既是相似又是合同！实对称阵下“相似”自动升级为“正交相似”，直接打通合同。',
      tip: '保所有相似不变量、合同不变量与向量内积长度。',
    },
  };

  const V2_COUNTEREXAMPLES = [
    { id: 'c1', q: '等价 $\\not\\Rightarrow$ 相似', mat: '$$A=\\begin{pmatrix}1&0\\\\0&1\\end{pmatrix},\\; B=\\begin{pmatrix}2&0\\\\0&2\\end{pmatrix}$$', desc: '$r(A)=r(B)=2$ 故等价，但特征值 $\\{1,1\\}\\neq\\{2,2\\}$，不相似。' },
    { id: 'c2', q: '相似 $\\not\\Rightarrow$ 合同（非对称）', mat: '$$A=\\begin{pmatrix}1&0\\\\0&2\\end{pmatrix},\\; B=\\begin{pmatrix}1&1\\\\0&2\\end{pmatrix}$$', desc: '特征值均为 $1,2$ 故相似；但合同必保对称性，$A$ 对称而 $B$ 不对称，绝不合同！' },
    { id: 'c3', q: '合同 $\\not\\Rightarrow$ 相似（实对称）', mat: '$$A=\\begin{pmatrix}1&0\\\\0&2\\end{pmatrix},\\; B=\\begin{pmatrix}1&0\\\\0&3\\end{pmatrix}$$', desc: '正惯性指数均为 $p=2,q=0$ 故合同；但迹 $3\\neq 4$，不相似！' },
    { id: 'c4', q: '特征值同 $\\not\\Rightarrow$ 相似（一般阵）', mat: '$$A=\\begin{pmatrix}1&0\\\\0&1\\end{pmatrix},\\; B=\\begin{pmatrix}1&1\\\\0&1\\end{pmatrix}$$', desc: '特征值均为 $1,1$，但 $r(E-A)=0 \\neq r(E-B)=1$，不相似！' },
  ];

  const V2_TRI_COMPARE = {
    mv: {
      verdict: '向量组等价（列数相同时）$\\implies$ 矩阵等价；但 **矩阵等价** $\\not\\Rightarrow$ **向量组等价**！',
      example: '$$A = \\begin{pmatrix}1&0\\\\0&0\\end{pmatrix}, \\quad B = \\begin{pmatrix}0&0\\\\0&1\\end{pmatrix}$$',
      reason: '$r(A)=r(B)=1$，所以矩阵 $A,B$ 等价；但 $r(A,B)=2 \\neq 1$，$A$ 的列张成 $x$ 轴，$B$ 的列张成 $y$ 轴，完全不能互相线性表出！',
    },
    ms: {
      verdict: '同解（行数相同时）$\\implies$ 矩阵等价；但 **矩阵等价** $\\not\\Rightarrow$ **方程组同解**！',
      example: '$$A = \\begin{pmatrix}1&0\\end{pmatrix}, \\quad B = \\begin{pmatrix}0&1\\end{pmatrix}$$',
      reason: '$r(A)=r(B)=1$，矩阵等价；但 $Ax=0$ 解为 $x_1=0$，$Bx=0$ 解为 $x_2=0$，解空间完全不同（因为 $r\\binom{A}{B}=2\\neq 1$）！',
    },
    vs: {
      verdict: '列向量组等价看**左右拼** $r(A)=r(B)=r(A,B)$；方程组同解是**行向量组等价**，看**上下拼** $r(A)=r(B)=r\\binom{A}{B}$！',
      example: '$$A=\\begin{pmatrix}1&0\\\\0&0\\end{pmatrix},\\; B=\\begin{pmatrix}1&1\\\\0&0\\end{pmatrix}$$',
      reason: '两者列空间都是 $(1,0)^T$ 张成的直线（列向量组等价），但行空间不同：$Ax=0$ 为 $x_1=0$，$Bx=0$ 为 $x_1+x_2=0$，不同解！',
    },
  };

  // =========================================================
  // V3 DATA
  // =========================================================
  const V3_CHAINS = {
    A: {
      code: '暗道 1',
      title: '$AB = O$ 秩的不等式链',
      trigger: '$A_{m\\times n} B_{n\\times s} = O$',
      steps: [
        { f: '$$A[\\beta_1, \\dots, \\beta_s] = O \\implies \\beta_1,\\dots,\\beta_s \\text{ 均为 } Ax=0 \\text{ 的解}$$', t: '把右边矩阵 $B$ 按列劈开，把矩阵乘法翻译成齐次方程组的解。' },
        { f: '$$\\operatorname{Col}(B) \\subseteq \\ker(A) \\implies r(B) \\le \\dim(\\ker A) = n - r(A)$$', t: '子空间维数不可能超过母空间维数。' },
        { f: '$$r(A) + r(B) \\le n$$', t: '终极结论：若 $B\\neq O$ 则 $r(A) < n$；若 $A$ 列满秩则必 $B=O$。' },
      ],
    },
    B: {
      code: '暗道 2',
      title: '幂等阵 $A^2=A$ 夹逼必对角化',
      trigger: '$A^2 = A$（或 $A^2=E$）',
      steps: [
        { f: '$$A(A - E) = O \\implies r(A) + r(E - A) \\le n$$', t: '移项因式分解，直接套用暗道 1 拿到上界 $\\le n$。' },
        { f: '$$r(A) + r(E - A) \\ge r(A + E - A) = r(E) = n$$', t: '用秩的次可加性消去 $A$，拿到下界 $\\ge n$。' },
        { f: '$$r(A) + r(E - A) = n \\iff [n-r(A)] + [n-r(E-A)] = n$$', t: '上下界夹出等号：$0$ 和 $1$ 的几何重数之和恰为 $n$，必可相似对角化，且 $\\operatorname{tr}(A)=r(A)$！' },
      ],
    },
    C: {
      code: '暗道 3',
      title: '$A^TA$ 实矩阵降维保秩铁律',
      trigger: '任意实矩阵 $A_{m\\times n}$',
      steps: [
        { f: '$$A^TAx = 0 \\xrightarrow{\\text{左乘 } x^T} x^TA^TAx = \\|Ax\\|_2^2 = 0$$', t: '证明同解核心动作：左乘 $x^T$ 构造实数平方和。' },
        { f: '$$\\|Ax\\|_2^2 = 0 \\iff Ax = 0 \\quad (\\text{实数域专属})$$', t: '平方和为零必全为零，故 $A^TAx=0$ 与 $Ax=0$ 同解。' },
        { f: '$$r(A^TA) = r(A) = r(A^T) = r(AA^T)$$', t: '派生大招：$A^TA=O \\implies A=O$；$A^TAB=O \\implies AB=O$。' },
      ],
    },
    D: {
      code: '暗道 4',
      title: '$AA^* = |A|E$ 退化态秒杀基础解系',
      trigger: '$|A| = 0$ 且 $r(A) = n - 1$',
      steps: [
        { f: '$$AA^* = |A|E = O \\implies r(A) + r(A^*) \\le n$$', t: '当 $|A|=0$ 时，$AA^*=O$ 直接接入暗道 1！' },
        { f: '$$r(A)=n-1 \\implies \\text{存在 } n-1 \\text{ 阶非零余子式} \\implies r(A^*) \\ge 1$$', t: '结合上界 $r(A^*) \\le n - (n-1) = 1$，双边夹逼得 $r(A^*)=1$。' },
        { f: '$$A^* \\text{ 的任意非零列向量就是 } Ax=0 \\text{ 的基础解系！}$$', t: '因为 $Ax=0$ 解空间维数恰为 $1$，而 $A^*$ 的列全是它的解！' },
      ],
    },
    E: {
      code: '暗道 5',
      title: '公共解与同解转换暗道',
      trigger: '$Ax=0$ 与 $Bx=0$ 联立/同解',
      steps: [
        { f: '$$\\text{公共解} \\iff \\text{联立方程组 } \\begin{pmatrix}A\\\\B\\end{pmatrix}x = 0$$', t: '求公共解：把两方程组上下叠在一起求解；或把 $Ax=0$ 的通解代入 $Bx=0$。' },
        { f: '$$Ax=0 \\text{ 的解都是 } Bx=0 \\text{ 的解} \\iff r(A) = r\\begin{pmatrix}A\\\\B\\end{pmatrix} \\implies r(B)\\le r(A)$$', t: '解空间包含关系 $\\ker(A)\\subseteq\\ker(B)$ 等价于 $B$ 的行可由 $A$ 的行表出。' },
        { f: '$$\\text{同解} \\iff r(A) = r(B) = r\\begin{pmatrix}A\\\\B\\end{pmatrix}$$', t: '考场大招：若已证单向包含，只需补证 $r(A)=r(B)$ 立刻升格为同解！' },
      ],
    },
    F: {
      code: '暗道 6',
      title: '$r(A+B) = r(A) + r(B)$ 与列/行分解',
      trigger: '证明秩的可加性等号',
      steps: [
        { f: '$$r(A+B) \\le r(A) + r(B) \\quad (\\text{恒成立})$$', t: '一般情况秩只满足次可加性，取等号需要强正交或直和条件。' },
        { f: '$$\\text{若 } A+B=E \\text{ 且 } AB=O \\implies A^2=A,\\; B^2=B,\\; r(A)+r(B)=n$$', t: '把 $B=E-A$ 代入 $AB=O$ 即得 $A(E-A)=O$，直通暗道 2！' },
        { f: '$$\\text{若 } r(A)+r(B)=r(A+B) \\text{ 且 } A+B=E \\implies AB=BA=O$$', t: '这是极高频的考研压轴证明逆定理：用分块矩阵或满秩分解可证出 $AB=O$。' },
      ],
    },
  };

  // =========================================================
  // V4 DATA
  // =========================================================
  const V4_POLYS = {
    p1: {
      id: 'p1',
      label: 'A² - 3A + 2E = O',
      tag: '无重根 · 必可对角化',
      canDiag: true,
      factor: '$$(A - E)(A - 2E) = O$$',
      candidates: '$\\lambda \\in \\{1, 2\\}$（候选池，**未必两个都出现**！反例：$A=E$ 满足方程，但只有特征值 $1$）',
      proof: [
        '由 $(A-E)(A-2E)=O$，套用 $AB=O$ 暗道得：$r(A-E) + r(A-2E) \\le n$。',
        '由次可加性：$r(A-E) + r(2E-A) \\ge r((A-E)+(2E-A)) = r(E) = n$。',
        '夹逼得 $r(A-E)+r(2E-A)=n \\iff [n-r(E-A)]+[n-r(2E-A)]=n$，即几何重数之和恰为 $n$，**必可相似对角化**！',
      ],
    },
    p2: {
      id: 'p2',
      label: 'A² = A (幂等阵)',
      tag: '无重根 · 必可对角化',
      canDiag: true,
      factor: '$$A(A - E) = O$$',
      candidates: '$\\lambda \\in \\{0, 1\\}$（反例：$A=O$ 或 $A=E$ 只取其中一个根）',
      proof: [
        '上界：$r(A) + r(E-A) \\le n$；下界：$r(A)+r(E-A) \\ge r(A+E-A)=r(E)=n$。',
        '夹逼得 $r(A)+r(E-A)=n$，几何重数之和为 $n$，必可相似对角化。',
        '白嫖秒杀结论：$\\operatorname{tr}(A) = r(A)$！',
      ],
    },
    p3: {
      id: 'p3',
      label: 'A² = E (对合阵)',
      tag: '无重根 · 必可对角化',
      canDiag: true,
      factor: '$$(A - E)(A + E) = O$$',
      candidates: '$\\lambda \\in \\{1, -1\\}$（$A$ 必可逆且 $A^{-1}=A$）',
      proof: [
        '上界：$r(A-E) + r(A+E) \\le n$。',
        '下界：$r(E-A) + r(E+A) \\ge r(2E) = n$。',
        '夹逼得 $[n-r(E-A)]+[n-r(-E-A)]=n$，必可相似对角化！',
      ],
    },
    p4: {
      id: 'p4',
      label: '(A - 2E)² = O (A ≠ 2E)',
      tag: '重根陷阱 · 必不可对角化！',
      canDiag: false,
      factor: '$$(A - 2E)(A - 2E) = O, \\quad \\text{但 } A \\neq 2E$$',
      candidates: '全部特征值均为 $\\lambda = 2$（$n$ 重根）！',
      proof: [
        '反证法秒杀：假设 $A$ 可相似对角化，因为所有特征值全是 $2$，必有 $P^{-1}AP = 2E$。',
        '两边还原得 $A = P(2E)P^{-1} = 2E$，与已知条件 $A \\neq 2E$ 矛盾！',
        '本质原因：两因子相同，线性组合拼不出单位阵 $E$，无法触发夹逼！凡是 $(A-\\lambda E)^k=O$ 且 $A\\neq \\lambda E$，**绝不可对角化**！',
      ],
    },
  };

  // =========================================================
  // V5 DATA
  // =========================================================
  const V5_NODES = [
    { id: 'def', ch: 'quad', short: '定义：$\\forall x\\neq 0,\\; x^TAx > 0$', exact: '$$A^T=A,\\; \\forall x\\neq 0,\\; x^TAx > 0$$', tip: '证明抽象矩阵（如 $A+B, C^TAC, A^TA$）正定的第一首选！' },
    { id: 'eigen', ch: 'eigen', short: '特征值：全 $\\lambda_i > 0$', exact: '$$A^T=A,\\; \\lambda_1, \\dots, \\lambda_n > 0$$', tip: '证明 $A^{-1}, A^*, A^2+E, A+kE$ 正定最无脑高效！' },
    { id: 'cong', ch: 'quad', short: '合同：$p = n \\iff A \\simeq E$', exact: '$$\\exists \\text{ 可逆 } C,\\; C^TAC = E$$', tip: '看到“可逆线性变换化为 $y_1^2+\\dots+y_n^2$”立刻翻译为正定！' },
    { id: 'decomp', ch: 'matrix', short: '分解：$A = D^TD$ ($D$ 可逆)', exact: '$$\\exists \\text{ 可逆 } D,\\; A = D^TD$$', tip: '直通网1二次型节点：$x^TAx = \\|Dx\\|^2 > 0$。' },
    { id: 'minor', ch: 'det', short: '顺序主子式：$\\Delta_1,\\dots,\\Delta_n > 0$', exact: '$$\\Delta_1 > 0,\\; \\Delta_2 > 0,\\; \\dots,\\; \\Delta_n = |A| > 0$$', tip: '具体含参数字矩阵求正定范围的唯一首选！' },
  ];

  // =========================================================
  // V6 DATA
  // =========================================================
  const V6_HOLES = {
    sylvester: {
      title: '模板 1：打洞一击证明西尔维斯特不等式',
      goal: '证明 $r(AB) \\ge r(A) + r(B) - n$（即 $r(A) + r(B) \\le n + r(AB)$）',
      steps: [
        {
          label: 'Step 1 · 构造初始分块对角阵',
          mat: '$$M_0 = \\begin{pmatrix} E_n & O \\\\ O & AB \\end{pmatrix}$$',
          note: '左上是 $n$ 阶单位阵 $E_n$，右下是目标乘积 $AB$。分块对角阵的秩直接等于两块之和：$r(M_0) = n + r(AB)$。',
        },
        {
          label: 'Step 2 · 初等列变换（$C_2 + C_1 B$）把 $B$ 搬到右上角',
          mat: '$$M_1 = \\begin{pmatrix} E_n & B \\\\ O & AB \\end{pmatrix}$$',
          note: '把第 1 列块右乘 $B$ 加到第 2 列块。初等变换保秩：$r(M_1) = n + r(AB)$。',
        },
        {
          label: 'Step 3 · 初等行变换（$R_2 - A R_1$）把右下角打穿成零（打洞！）',
          mat: '$$M_2 = \\begin{pmatrix} E_n & B \\\\ -A & O \\end{pmatrix}$$',
          note: '把第 1 行块左乘 $-A$ 加到第 2 行块，右下角 $AB - AB = O$ 成功打洞！',
        },
        {
          label: 'Step 4 · 副对角分块下界收割',
          mat: '$$n + r(AB) = r\\begin{pmatrix} E_n & B \\\\ -A & O \\end{pmatrix} \\ge r(-A) + r(B) = r(A) + r(B)$$',
          note: '为什么 $\\ge r(A)+r(B)$？因为从右下角零块出发，$-A$ 的 $r(A)$ 个无关行与 $B$ 的 $r(B)$ 个无关列所对应的行必然整体线性无关！移项即得西尔维斯特不等式！',
        },
      ],
    },
    frobenius: {
      title: '模板 2：同一套打洞秒杀弗罗贝尼乌斯不等式',
      goal: '证明 $r(AB) + r(BC) \\le r(B) + r(ABC)$',
      steps: [
        {
          label: 'Step 1 · 构造分块对角阵',
          mat: '$$M_0 = \\begin{pmatrix} B & O \\\\ O & ABC \\end{pmatrix}$$',
          note: '显然 $r(M_0) = r(B) + r(ABC)$。当 $B=E_n$ 时，它就退化回西尔维斯特不等式！',
        },
        {
          label: 'Step 2 · 列变换 $C_2 + C_1 C$ 制造 $BC$',
          mat: '$$M_1 = \\begin{pmatrix} B & BC \\\\ O & ABC \\end{pmatrix}$$',
          note: '初等列变换保秩：$r(M_1) = r(B) + r(ABC)$。',
        },
        {
          label: 'Step 3 · 行变换 $R_2 - A R_1$ 打洞消去 $ABC$',
          mat: '$$M_2 = \\begin{pmatrix} B & BC \\\\ -AB & O \\end{pmatrix}$$',
          note: '右下角 $ABC - A(BC) = O$，再次出现完美的右下角零块！',
        },
        {
          label: 'Step 4 · 副对角下界秒出结论',
          mat: '$$r(B) + r(ABC) = r\\begin{pmatrix} B & BC \\\\ -AB & O \\end{pmatrix} \\ge r(-AB) + r(BC) = r(AB) + r(BC)$$',
          note: '四步直接干掉考研最难的秩不等式！记忆口诀：把中间公共阵 $B$ 放左上，三连乘 $ABC$ 放右下，右乘 $C$、左乘 $-A$ 一击打洞！',
        },
      ],
    },
    schur: {
      title: '模板 3：舒尔补（Schur Complement）行列式与秩降阶',
      goal: '当 $A$ 可逆时，求分块阵 $\\begin{pmatrix} A & B \\\\ C & D \\end{pmatrix}$ 的行列式与秩',
      steps: [
        {
          label: 'Step 1 · 初始一般分块矩阵（已知 $|A| \\neq 0$）',
          mat: '$$M = \\begin{pmatrix} A & B \\\\ C & D \\end{pmatrix}$$',
          note: '四个块都不为零时，绝不能直接写成 $|A||D|-|B||C|$（那是考研最惨烈的错法之一！）。',
        },
        {
          label: 'Step 2 · 左乘打洞初等块（$R_2 - C A^{-1} R_1$）消去左下角 $C$',
          mat: '$$\\begin{pmatrix} E & O \\\\ -CA^{-1} & E \\end{pmatrix} \\begin{pmatrix} A & B \\\\ C & D \\end{pmatrix} = \\begin{pmatrix} A & B \\\\ O & D - CA^{-1}B \\end{pmatrix}$$',
          note: '左乘的单位下三角分块矩阵行列式恒为 $1$，既保行列式又保秩！',
        },
        {
          label: 'Step 3 · 导出拉普拉斯行列式公式与秩公式',
          mat: '$$\\begin{vmatrix} A & B \\\\ C & D \\end{vmatrix} = |A|\\cdot |D - CA^{-1}B|, \\quad r\\begin{pmatrix} A & B \\\\ C & D \\end{pmatrix} = r(A) + r(D - CA^{-1}B)$$',
          note: '其中 $D - CA^{-1}B$ 就是大名鼎鼎的**舒尔补**！特例：当 $A$ 可逆且 $r\\begin{pmatrix}A&B\\\\C&D\\end{pmatrix}=r(A)$ 时，必有 $D = CA^{-1}B$！',
        },
      ],
    },
  };

  // =========================================================
  // V7 DATA
  // =========================================================
  const V7_P_MATS = {
    swap: { name: '互换阵 $E_{12}$', mat: '$$P = \\begin{pmatrix}0&1&0\\\\1&0&0\\\\0&0&1\\end{pmatrix}$$', inv: '$P^{-1} = P$', trans: '$P^T = P$' },
    scale: { name: '倍乘阵 $E_1(k)$', mat: '$$P = \\begin{pmatrix}k&0&0\\\\0&1&0\\\\0&0&1\\end{pmatrix}\\;(k\\neq 0)$$', inv: '$P^{-1} = E_1(1/k)$', trans: '$P^T = P$' },
    add: { name: '倍加阵 $E_{12}(k)$', mat: '$$P = \\begin{pmatrix}1&k&0\\\\0&1&0\\\\0&0&1\\end{pmatrix}$$', inv: '$P^{-1} = E_{12}(-k)$', trans: '$P^T = E_{21}(k)$' },
  };

  const V7_OP_RESULTS = {
    swap: {
      PA: { res: '$$PA = \\begin{pmatrix}a_{21}&a_{22}&a_{23}\\\\a_{11}&a_{12}&a_{13}\\\\a_{31}&a_{32}&a_{33}\\end{pmatrix}$$', msg: '左乘 $P$：交换 $A$ 的**第 1 行与第 2 行**。' },
      AP: { res: '$$AP = \\begin{pmatrix}a_{12}&a_{11}&a_{13}\\\\a_{22}&a_{21}&a_{23}\\\\a_{32}&a_{31}&a_{33}\\end{pmatrix}$$', msg: '右乘 $P$：交换 $A$ 的**第 1 列与第 2 列**。' },
      sim: { res: '$$P^{-1}AP = \\begin{pmatrix}a_{22}&a_{21}&a_{23}\\\\a_{12}&a_{11}&a_{13}\\\\a_{32}&a_{31}&a_{33}\\end{pmatrix}$$', msg: '相似变换：同时交换第 1、2 行与第 1、2 列（因为 $P^{-1}=P$）。' },
      cong: { res: '$$P^TAP = \\begin{pmatrix}a_{22}&a_{21}&a_{23}\\\\a_{12}&a_{11}&a_{13}\\\\a_{32}&a_{31}&a_{33}\\end{pmatrix}$$', msg: '合同变换：行与列完全同步互换，保持矩阵对称性！' },
      inv: { res: '$$(PA)^{-1} = A^{-1}P^{-1} = A^{-1}E_{12}$$', msg: '穿脱原则：左行变右列！对 $A$ 换 1、2 行，等于对 $A^{-1}$ 换 1、2 列！' },
      adj: { res: '$$(PA)^* = A^*P^* = A^*(-E_{12})$$', msg: '因为 $|E_{12}|=-1$，故 $P^* = |P|P^{-1} = -E_{12}$，对 $A^*$ 换 1、2 列再全变号！' },
    },
    scale: {
      PA: { res: '$$PA = \\begin{pmatrix}ka_{11}&ka_{12}&ka_{13}\\\\a_{21}&a_{22}&a_{23}\\\\a_{31}&a_{32}&a_{33}\\end{pmatrix}$$', msg: '左乘 $P$：$A$ 的**第 1 行**乘以 $k$。' },
      AP: { res: '$$AP = \\begin{pmatrix}ka_{11}&a_{12}&a_{13}\\\\ka_{21}&a_{22}&a_{23}\\\\ka_{31}&a_{32}&a_{33}\\end{pmatrix}$$', msg: '右乘 $P$：$A$ 的**第 1 列**乘以 $k$。' },
      sim: { res: '$$P^{-1}AP = \\begin{pmatrix}a_{11}&a_{12}/k&a_{13}/k\\\\ka_{21}&a_{22}&a_{23}\\\\ka_{31}&a_{32}&a_{33}\\end{pmatrix}$$', msg: '相似变换：第 1 行乘 $1/k$，第 1 列乘 $k$（主对角元 $a_{11}$ 不变！）。' },
      cong: { res: '$$P^TAP = \\begin{pmatrix}k^2a_{11}&ka_{12}&ka_{13}\\\\ka_{21}&a_{22}&a_{23}\\\\ka_{31}&a_{32}&a_{33}\\end{pmatrix}$$', msg: '合同变换：第 1 行与第 1 列同步乘 $k$，左上角变为 $k^2 a_{11}$！' },
      inv: { res: '$$(PA)^{-1} = A^{-1}E_1(1/k)$$', msg: '对 $A$ 第 1 行乘 $k$，等于对 $A^{-1}$ 第 1 列乘 $1/k$！' },
      adj: { res: '$$(PA)^* = A^* P^* = A^* \\operatorname{diag}(1, k, k)$$', msg: '因 $|P|=k$，故 $P^* = k E_1(1/k)$（主对角元依次为 $1,k,k$ 的对角阵），对 $A^*$ 的第 2、3 列乘 $k$！' },
    },
    add: {
      PA: { res: '$$PA = \\begin{pmatrix}a_{11}+ka_{21}&a_{12}+ka_{22}&a_{13}+ka_{23}\\\\a_{21}&a_{22}&a_{23}\\\\a_{31}&a_{32}&a_{33}\\end{pmatrix}$$', msg: '左乘 $E_{12}(k)$：把**第 2 行** $\\times k$ **加到第 1 行**！' },
      AP: { res: '$$AP = \\begin{pmatrix}a_{11}&a_{12}+ka_{11}&a_{13}\\\\a_{21}&a_{22}+ka_{21}&a_{23}\\\\a_{31}&a_{32}+ka_{31}&a_{33}\\end{pmatrix}$$', msg: '🚨 **方向反转警示！**右乘 $E_{12}(k)$ 是把**第 1 列** $\\times k$ **加到第 2 列**（不是第 2 列加到第 1 列）！' },
      sim: { res: '$$P^{-1}AP = E_{12}(-k)\\,A\\,E_{12}(k)$$', msg: '相似变换：第 2 行 $\\times (-k)$ 加到第 1 行，同时第 1 列 $\\times k$ 加到第 2 列。' },
      cong: { res: '$$P^TAP = E_{21}(k)\\,A\\,E_{12}(k)$$', msg: '✨ **合同同步对称：**左乘 $E_{21}(k)$（第 1 行 $\\times k$ 加到第 2 行）+ 右乘 $E_{12}(k)$（第 1 列 $\\times k$ 加到第 2 列），行列操作完全一模一样！这正是配方法消去交叉项的底层机制。' },
      inv: { res: '$$(PA)^{-1} = A^{-1}E_{12}(-k)$$', msg: '对 $A$ 做“第 2 行 $\\times k$ 加到第 1 行”，等于对 $A^{-1}$ 做“第 1 列 $\\times (-k)$ 加到第 2 列”！' },
      adj: { res: '$$(PA)^* = A^* E_{12}(-k)$$', msg: '因为 $|E_{12}(k)|=1$，所以 $P^* = P^{-1} = E_{12}(-k)$，与逆阵联动完全一致！' },
    },
  };

  // =========================================================
  // V8 DATA: 36 High-Frequency Exam Cues (linked to KB nodes & triggers)
  // =========================================================
  const V8_CUES = [
    { id: 'c01', cat: 'det', disguise: '$|A| = 0$（$A$ 为 $n$ 阶方阵）', core: '$A$ 降秩不可逆，触发网1降秩态全景', firstStep: '立刻联动：$r(A) < n$、$Ax=0$ 有非零解、列/行相关、$0$ 是特征值、$AA^*=O$。', jump: { tab: 'v1', v1Mode: 'deficient', v1Node: 'det' }, nodeId: 'm1_det_core', triggerId: 't_adj_matrix' },
    { id: 'c02', cat: 'vector', disguise: '任意 $n$ 维向量 $b$ 可由 $\\alpha_1,\\dots,\\alpha_n$ 唯一线性表出', core: '以 $\\alpha_i$ 为列的方阵 $A$ 满秩可逆（$r(A)=n$）', firstStep: '立刻解锁：$|A|\\neq 0$、$Ax=0$ 仅零解、$0$ 不是特征值、$A^TA$ 正定。', jump: { tab: 'v1', v1Mode: 'full', v1Node: 'vector' }, nodeId: 'm2_lin_dep_core', triggerId: 't_lin_dep_vec_equiv' },
    { id: 'c03', cat: 'system', disguise: '非齐次方程组 $Ax=b$ 有两个不同的解 $\\eta_1, \\eta_2$', core: '$\\eta_1 - \\eta_2$ 是 $Ax=0$ 的非零解 $\\implies r(A) < n$', firstStep: '两解作差消去 $b$！若 $A$ 为方阵立刻得 $|A|=0$ 且 $0$ 是特征值。', jump: { tab: 'v1', v1Mode: 'deficient', v1Node: 'system' }, nodeId: 'm2_eq_struct_core', triggerId: 't_sol_struct_basis' },
    { id: 'c04', cat: 'eigen', disguise: '矩阵 $A - kE$ 不可逆（或 $|kE - A| = 0$）', core: '$k$ 必是矩阵 $A$ 的特征值', firstStep: '翻译为 $(\\lambda E-A)$ 降秩态，结合 $\\sum\\lambda_i=\\operatorname{tr}(A)$ 求其余特征值。', jump: { tab: 'v1', v1Mode: 'eigen', v1Node: 'det' }, nodeId: 'm3_eig_core', triggerId: 't_eig_info_extract' },
    { id: 'c05', cat: 'eigen', disguise: '矩阵 $A$ 的每行元素之和均为常数 $k$', core: '$k$ 是特征值，$(1,1,\\dots,1)^T$ 是对应特征向量', firstStep: '验证 $A(1,\\dots,1)^T = k(1,\\dots,1)^T$；若 $A$ 实对称，其余特征向量分量之和必为 $0$！', jump: { tab: 'v1', v1Mode: 'eigen', v1Node: 'det' }, nodeId: 'm3_inv_matrix_recover', triggerId: 't_eig_info_extract' },
    { id: 'c06', cat: 'matrix', disguise: '方阵满足 $A$ 可表示为若干初等矩阵的乘积', core: '$A$ 满秩可逆（$r(A)=n$），$A \\cong E$', firstStep: '等价于 $|A|\\neq 0$，触发网1满秩态全部结论。', jump: { tab: 'v1', v1Mode: 'full', v1Node: 'matrix' }, nodeId: 'm1_elem_mat', triggerId: 't_elem_common_equiv_eq' },

    { id: 'c07', cat: 'eigen', disguise: '实对称矩阵 $A, B$ 有完全相同的特征值', core: '$A, B$ 正交相似 $\\implies$ 既相似又合同又等价', firstStep: '打开实对称特权开关：特征值同 $\\iff$ 相似 $\\implies$ 正交相似 $\\implies$ 合同！', jump: { tab: 'v2', v2Symmetric: true, v2Tier: 'ortho' }, nodeId: 'm4_equiv_sim_cong', triggerId: 't_congruence_equiv_sim' },
    { id: 'c08', cat: 'quad', disguise: '实对称矩阵 $A, B$ 合同（$A \\simeq B$）', core: '正、负惯性指数 $(p,q)$ 完全相同', firstStep: '分别算 $A, B$ 有几个正特征值、几个负特征值（只需看符号，不看大小）。', jump: { tab: 'v2', v2Symmetric: true, v2Tier: 'congruent' }, nodeId: 'm4_congruence_inertia', triggerId: 't_congruence_equiv_sim' },
    { id: 'c09', cat: 'matrix', disguise: '两一般方阵特征值完全相同，问是否相似', core: '不一定相似！必须检查重特征值的 $r(\\lambda_i E - A)$', firstStep: '反例 $E$ 与 $\\begin{pmatrix}1&1\\\\0&1\\end{pmatrix}$；只有均可对角化（或实对称）时才必相似。', jump: { tab: 'v2', v2Symmetric: false, v2CounterIdx: 3 }, nodeId: 'm3_sim_core', triggerId: 't_sim_diag_commute' },
    { id: 'c10', cat: 'matrix', disguise: '矩阵 $A, B$ 等价 vs 向量组等价 vs 方程组同解', core: '三等价绝不能混用！分别看同秩 / 左右拼 / 上下拼', firstStep: '矩阵等价：$r(A)=r(B)$；列向量组等价：$r(A)=r(B)=r(A,B)$；同解：$r(A)=r(B)=r\\binom{A}{B}$。', jump: { tab: 'v2', v2TriCompare: 'mv' }, nodeId: 'm2_vec_equiv', triggerId: 't_lin_dep_vec_equiv' },
    { id: 'c11', cat: 'matrix', disguise: '矩阵方程 $AX = B$ 有解（或 $B$ 的列可由 $A$ 的列表出）', core: '$r(A) = r(A, B)$（左右拼增广不增秩）', firstStep: '按列拆成 $A\\xi_j=\\beta_j$；若 $r(A)=n$（列满秩）则唯一解，否则无穷多解。', jump: { tab: 'v2', v2EqMode: 'AXB' }, nodeId: 'm1_mul_insight', triggerId: 't_lin_dep_vec_equiv' },
    { id: 'c12', cat: 'matrix', disguise: '矩阵方程 $XA = B$ 有解（未知阵在左）', core: '先两边转置为 $A^TX^T=B^T \\iff r(A) = r\\binom{A}{B}$', firstStep: '考的是 $B$ 的**行向量组**可由 $A$ 的行向量组线性表出，上下拼增广！', jump: { tab: 'v2', v2EqMode: 'XAB' }, nodeId: 'm1_mul_insight', triggerId: 't_elem_common_equiv_eq' },

    { id: 'c13', cat: 'det', disguise: '伴随矩阵 $A^* \\neq O$ 但 $|A| = 0$（$n\\ge 2$）', core: '锁死中间档：$r(A) = n - 1$ 且 $r(A^*) = 1$', firstStep: '因 $AA^*=O$，$A^*$ 的任意非零列直接就是 $Ax=0$ 的基础解系！', jump: { tab: 'v3', v3RankA: 3 }, nodeId: 'm1_inv_adj_core', triggerId: 't_adj_matrix' },
    { id: 'c14', cat: 'det', disguise: '$r(A^*) = 0$（即 $A^* = O$）', core: '$r(A) \\le n - 2$（所有 $n-1$ 阶子式全为 $0$）', firstStep: '注意不是 $r(A)=0$！此时 $Ax=0$ 基础解系至少有 $2$ 个向量。', jump: { tab: 'v3', v3RankA: 2 }, nodeId: 'm1_inv_adj_core', triggerId: 't_adj_matrix' },
    { id: 'c15', cat: 'system', disguise: '$AB = O$ 且 $B \\neq O$', core: '$B$ 的列全在 $Ax=0$ 解空间 $\\implies r(A)+r(B) \\le n$', firstStep: '千万别硬乘！立刻按列拆 $B$，若 $A$ 为方阵必有 $|A|=0$ 且 $B$ 的非零列是 $Ax=0$ 的解。', jump: { tab: 'v3', v3Chain: 'A' }, nodeId: 'm1_mul_insight', triggerId: 't_ab_zero' },
    { id: 'c16', cat: 'system', disguise: '实矩阵满足 $A^TA = O$（或 $A^TAB = O$）', core: '$r(A^TA)=r(A) \\implies A = O$（或 $AB = O$）', firstStep: '左乘 $x^T$ 或 $B^T$ 构造范数平方 $\\|Ax\\|^2=0$，直接脱掉 $A^T$！', jump: { tab: 'v3', v3Chain: 'C' }, nodeId: 'm2_equiv_eq_theorems', triggerId: 't_ab_zero' },
    { id: 'c17', cat: 'system', disguise: '齐次方程组 $Ax=0$ 与 $Bx=0$ 同解', core: '$A, B$ 行向量组等价 $\\iff r(A)=r(B)=r\\binom{A}{B}$', firstStep: '先用 $r(A)=r(B)$ 筛参数，再把 $Ax=0$ 基础解系代入 $Bx=0$ 验证。', jump: { tab: 'v3', v3Chain: 'E' }, nodeId: 'm2_sub_equiv_eq', triggerId: 't_elem_common_equiv_eq' },
    { id: 'c18', cat: 'system', disguise: '$Ax=0$ 的解均为 $Bx=0$ 的解（单向包含）', core: '$B$ 的行可由 $A$ 的行表出 $\\implies r(B) \\le r(A)$', firstStep: '解空间 $\\ker(A)\\subseteq\\ker(B) \\implies n-r(A)\\le n-r(B)$；若再知 $r(A)=r(B)$ 即同解！', jump: { tab: 'v3', v3Chain: 'E' }, nodeId: 'm2_sub_equiv_eq', triggerId: 't_elem_common_equiv_eq' },
    { id: 'c19', cat: 'matrix', disguise: '$A + B = E$ 且 $AB = O$', core: '$A^2=A,\\; B^2=B$，且 $r(A)+r(B)=n$', firstStep: '把 $B=E-A$ 代入 $AB=O$，瞬间化为幂等阵夹逼暗道！', jump: { tab: 'v3', v3Chain: 'F' }, nodeId: 'm3_diag_core', triggerId: 't_idem_invol' },

    { id: 'c20', cat: 'eigen', disguise: '求参数使含重根矩阵 $A$ 可相似对角化', core: '盯死重特征值 $\\lambda_i$，逼 $r(\\lambda_i E - A) = n - k_i$', firstStep: '单根免检！对 $k_i$ 重根写出 $\\lambda_i E - A$，做初等行变换令其秩降为 $n-k_i$。', jump: { tab: 'v4' }, nodeId: 'm3_diag_core', triggerId: 't_sim_diag_commute' },
    { id: 'c21', cat: 'eigen', disguise: '$A^2 - 3A + 2E = O$（无重根零化多项式）', core: '特征值 $\\in \\{1, 2\\}$ 且 $A$ **必可相似对角化**', firstStep: '因式分解 $(A-E)(A-2E)=O$，用 $AB=O$ 上界与次可加性下界夹逼出 $r(A-E)+r(A-2E)=n$。', jump: { tab: 'v4', v4PolyId: 'p1' }, nodeId: 'm3_diag_core', triggerId: 't_poly_nil_power' },
    { id: 'c22', cat: 'eigen', disguise: '幂等阵 $A^2 = A$（或对合阵 $A^2 = E$）', core: '必可相似对角化；幂等阵有 $\\operatorname{tr}(A) = r(A)$', firstStep: '移项得 $A(A-E)=O$，特征值只取 $0,1$，迹等于 $1$ 的个数即秩。', jump: { tab: 'v4', v4PolyId: 'p2' }, nodeId: 'm3_diag_core', triggerId: 't_idem_invol' },
    { id: 'c23', cat: 'eigen', disguise: '$(A - 2E)^2 = O$ 且 $A \\neq 2E$（重根幂零陷阱）', core: '全部特征值为 $2$，且 **绝不可相似对角化**！', firstStep: '反证法：若可对角化则 $A \\sim 2E \\implies A = 2E$ 矛盾！', jump: { tab: 'v4', v4PolyId: 'p4' }, nodeId: 'm3_sim_nondiag', triggerId: 't_poly_nil_power' },
    { id: 'c24', cat: 'eigen', disguise: '已知 $f(A) = O$，问 $f(\\lambda)=0$ 的根是否都是特征值', core: '❌ 假命题！$f(\\lambda)=0$ 只是特征值的候选池', firstStep: '秒杀反例：$A=E$ 满足 $A^2-A=O$，但 $0$ 不是 $E$ 的特征值。', jump: { tab: 'v4', v4PolyId: 'p1' }, nodeId: 'm3_eig_core', triggerId: 't_poly_nil_power' },

    { id: 'c25', cat: 'quad', disguise: '实方阵满足 $Q^TQ = E$（正交矩阵）', core: '$Q^{-1}=Q^T$，列/行标准正交，$|Q|=\\pm 1$，实特征值 $\\in\\{\\pm 1\\}$', firstStep: '保内积与模长 $\\|Qx\\|=\\|x\\|$；若 $|Q|=-1$，可证 $|E+Q|=0$（$-1$ 必是特征值）。', jump: { tab: 'v5' }, nodeId: 'm1_orthogonal', triggerId: 't_orth_rayleigh' },
    { id: 'c26', cat: 'quad', disguise: '存在可逆阵 $D$ 使 $A = D^TD$', core: '$A$ 是实对称正定矩阵', firstStep: '天生对称且 $x^TAx=\\|Dx\\|^2 > 0$，触发正定五维等价环！', jump: { tab: 'v5', v5Node: 'decomp' }, nodeId: 'm4_pos_def_core', triggerId: 't_pos_def_matrix' },
    { id: 'c27', cat: 'quad', disguise: '实对称阵顺序主子式全 $\\ge 0$，问是否半正定', core: '❌ 经典大坑！不足以判半正定，需**全部主子式** $\\ge 0$', firstStep: '秒杀反例：$A=\\begin{pmatrix}0&0\\\\0&-1\\end{pmatrix}$，顺序主子式 $\\Delta_1=0,\\Delta_2=0$，但实为半负定！', jump: { tab: 'v5' }, nodeId: 'm4_congruence_inertia', triggerId: 't_pos_def_matrix' },
    { id: 'c28', cat: 'quad', disguise: '实对称阵满足 $a_{ii} > 0$ 且 $|A| > 0$，问是否正定', core: '❌ 必要非充分！反例 $\\begin{pmatrix}-1&0\\\\0&-2\\end{pmatrix}$ 或 $\\begin{pmatrix}1&2\\\\2&1\\end{pmatrix}$', firstStep: '只能用来排除错误选项，证明正定必须验全部顺序主子式 $>0$ 或特征值全 $>0$。', jump: { tab: 'v5', v5Node: 'minor' }, nodeId: 'm4_pos_def_core', triggerId: 't_pos_def_matrix' },
    { id: 'c29', cat: 'quad', disguise: '二次型经正交变换化为 $\\sum \\lambda_i y_i^2$ vs 经配方法化为 $\\sum c_i y_i^2$', core: '正交变换系数 = **特征值**；配方法系数只保 $(p,q)$ 符号', firstStep: '求单位球面最值（瑞利商）或已知标准形反推特征值时，必须是**正交变换**！', jump: { tab: 'v5' }, nodeId: 'm4_quad_core', triggerId: 't_orth_rayleigh' },
    { id: 'c30', cat: 'quad', disguise: '$A, B$ 均正定，问 $AB$ 是否正定', core: '不一定！充要条件是 $AB = BA$（保证对称性）', firstStep: '正定第一前提是实对称：$(AB)^T = BA$，不交换连对称都不满足！', jump: { tab: 'v5', v5Node: 'def' }, nodeId: 'm4_pos_def_core', triggerId: 't_pos_def_matrix' },

    { id: 'c31', cat: 'adv', disguise: '$n$ 阶方阵满足 $r(A) + r(B) > n$', core: '由西尔维斯特不等式，$r(AB) \\ge r(A)+r(B)-n \\ge 1 \\implies AB \\neq O$', firstStep: '直接锁死 $AB$ 绝不可能是零矩阵！', jump: { tab: 'v6' }, nodeId: 'm1_rank_ineq', triggerId: 't_rank_ineq_sylvester' },
    { id: 'c32', cat: 'adv', disguise: '证明 $r(AB) + r(BC) \\le r(B) + r(ABC)$（弗罗贝尼乌斯）', core: '分块矩阵打洞大法：左上放 $B$，右下放 $ABC$', firstStep: '构造 $\\begin{pmatrix}B&O\\\\O&ABC\\end{pmatrix} \\to \\begin{pmatrix}B&BC\\\\-AB&O\\end{pmatrix}$，利用副对角下界秒杀！', jump: { tab: 'v6', v6HoleId: 'frobenius' }, nodeId: 'm1_rank_ineq', triggerId: 't_rank_ineq_sylvester' },
    { id: 'c33', cat: 'adv', disguise: '求一般分块矩阵 $\\begin{pmatrix}A&B\\\\C&D\\end{pmatrix}$ 的行列式或秩（$|A|\\neq 0$）', core: '舒尔补打洞：$R_2 - CA^{-1}R_1$ 消去左下角 $C$', firstStep: '绝不能算 $|A||D|-|B||C|$！正确结果：$|A|\\cdot|D-CA^{-1}B|$。', jump: { tab: 'v6', v6HoleId: 'schur' }, nodeId: 'm1_block_mat', triggerId: 't_special_det_struct' },

    { id: 'c34', cat: 'adv', disguise: '倍加初等阵 $E_{12}(k)$ 左乘 $PA$ vs 右乘 $AP$', core: '左行右列，但倍加操作方向反转！', firstStep: '左乘：第 2 行 $\\times k$ 加到第 1 行；右乘：第 1 列 $\\times k$ 加到第 2 列！', jump: { tab: 'v7', v7ElemType: 'add', v7OpMode: 'AP' }, nodeId: 'm1_elem_mat', triggerId: 't_elem_common_equiv_eq' },
    { id: 'c35', cat: 'adv', disguise: '合同变换 $P^TAP$ 对矩阵 $A$ 做了什么？', core: '行变换与列变换**完全同步对称**', firstStep: '对 $A$ 做某行变换的同时，做一模一样的列变换（配方法消交叉项的本质）。', jump: { tab: 'v7', v7ElemType: 'add', v7OpMode: 'cong' }, nodeId: 'm4_quad_transform', triggerId: 't_congruence_equiv_sim' },
    { id: 'c36', cat: 'adv', disguise: '非零秩 1 矩阵 $A = \\alpha\\beta^T$（求高次幂 / 判对角化）', core: '$A^k=(\\beta^T\\alpha)^{k-1}A$；特征值 $\\{\\operatorname{tr}(A),0,\\dots,0\\}$', firstStep: '立刻看迹 $\\operatorname{tr}(A)=\\beta^T\\alpha$：非零必可对角化；等于 $0$ 则 $A^2=O$，**绝不可对角化**！', jump: { tab: 'v7', v7Trace: 0 }, nodeId: 'm3_rank_one_eig', triggerId: 't_rank_one' },
  ];

  // =========================================================
  // BIDIRECTIONAL LINKAGE METADATA
  // =========================================================
  const LINKAGE_BY_TAB = {
    v1: {
      mainline: { id: 'full-rank-posdef', label: '主线 ① 满秩与正定' },
      nodes: [
        { id: 'm1_det_core', label: '行列式与可逆' },
        { id: 'm1_rank_core', label: '矩阵的秩核心' },
        { id: 'm2_lin_dep_core', label: '线性无关/表出' },
        { id: 'm2_eq_judge_core', label: '方程组解判别' },
        { id: 'm3_eig_core', label: '特征值基础' },
        { id: 'm4_pos_def_core', label: '正定矩阵' },
      ],
      triggers: [
        { id: 't_lin_dep_vec_equiv', label: '线性相关与表出' },
        { id: 't_pos_def_matrix', label: '正定矩阵判定' },
      ],
    },
    v2: {
      mainline: { id: 'equiv-sim-cong', label: '主线 ⑥ 等价相似合同' },
      nodes: [
        { id: 'm4_equiv_sim_cong', label: '三等价层级对比' },
        { id: 'm3_sim_core', label: '矩阵相似判定' },
        { id: 'm4_congruence_inertia', label: '合同与惯性定理' },
        { id: 'm2_vec_equiv', label: '向量组等价' },
        { id: 'm2_sub_equiv_eq', label: '方程组同解判据' },
      ],
      triggers: [
        { id: 't_congruence_equiv_sim', label: '等价相似合同' },
        { id: 't_real_sym_matrix', label: '实对称矩阵' },
      ],
    },
    v3: {
      mainline: { id: 'equiv-eq-sq', label: '主线 ④ 同解与平方和' },
      nodes: [
        { id: 'm1_inv_adj_core', label: '伴随矩阵全套' },
        { id: 'm1_mul_insight', label: '乘法分列视角' },
        { id: 'm2_equiv_eq_theorems', label: '三大黄金同解' },
        { id: 'm2_common_sol', label: '公共解求法' },
      ],
      triggers: [
        { id: 't_adj_matrix', label: '伴随矩阵 A*' },
        { id: 't_ab_zero', label: 'AB = O 暗道' },
        { id: 't_elem_common_equiv_eq', label: '同解与公共解' },
      ],
    },
    v4: {
      mainline: { id: 'eig-diag-commute', label: '主线 ⑤ 特征值对角化' },
      nodes: [
        { id: 'm3_diag_core', label: '相似对角化充要' },
        { id: 'm3_eig_core', label: '两重数关系' },
        { id: 'm3_sim_nondiag', label: '不可对角化相似' },
      ],
      triggers: [
        { id: 't_idem_invol', label: '幂等 / 对合阵' },
        { id: 't_poly_nil_power', label: '零化多项式 / 幂零' },
        { id: 't_sim_diag_commute', label: '对角化与交换' },
      ],
    },
    v5: {
      mainline: { id: 'real-sym-chain', label: '主线 ② 实对称黄金链' },
      nodes: [
        { id: 'm1_orthogonal', label: '正交矩阵性质' },
        { id: 'm4_pos_def_core', label: '正定五大充要' },
        { id: 'm4_congruence_inertia', label: '惯性定理 (p,q)' },
        { id: 'm4_quad_core', label: '正交 vs 配方法' },
        { id: 'm4_rayleigh_extrema', label: '瑞利商最值' },
      ],
      triggers: [
        { id: 't_pos_def_matrix', label: '正定矩阵' },
        { id: 't_orth_rayleigh', label: '正交变换与最值' },
      ],
    },
    v6: {
      mainline: { id: 'equiv-eq-sq', branchId: 'eq-rank-chain', label: '主线 ④ 分叉 · 秩不等式链' },
      nodes: [
        { id: 'm1_rank_ineq', label: '秩不等式链' },
        { id: 'm1_block_mat', label: '分块初等打洞' },
        { id: 'm1_rank_core', label: '矩阵秩核心' },
      ],
      triggers: [
        { id: 't_rank_ineq_sylvester', label: 'Sylvester 秩不等式' },
      ],
    },
    v7: {
      mainline: { id: 'mul-column-view', branchId: 'mul-rank-one', label: '主线 ③ 分叉 · 秩1分解' },
      nodes: [
        { id: 'm1_elem_mat', label: '初等矩阵运算' },
        { id: 'm1_rank_one', label: '秩1分解与高次幂' },
        { id: 'm3_rank_one_eig', label: '秩1特征值/逆' },
        { id: 'm1_mat_power', label: '高次幂计算模型' },
      ],
      triggers: [
        { id: 't_rank_one', label: '秩 1 矩阵' },
        { id: 't_elem_common_equiv_eq', label: '初等变换与同解' },
      ],
    },
  };

  // 知识库 L3 节点 -> 交互逻辑网直达预设（26+ 核心节点）
  const NODE_TO_LAB = {
    m1_det_core: { label: '放射网 · 行列式节点', tab: 'v1', patch: { v1Mode: 'full', v1Node: 'det' } },
    m1_det_abstract: { label: '特征值代入态实验', tab: 'v1', patch: { v1Mode: 'eigen', v1Node: 'det' } },
    m1_rank_core: { label: '放射网 · 满秩/降秩枢纽', tab: 'v1', patch: { v1Mode: 'full', v1Node: 'matrix' } },
    m2_lin_dep_core: { label: '放射网 · 向量线性无关', tab: 'v1', patch: { v1Mode: 'full', v1Node: 'vector' } },
    m2_eq_judge_core: { label: '放射网 · 方程组解结构', tab: 'v1', patch: { v1Mode: 'deficient', v1Node: 'system' } },
    m2_eq_solve: { label: '矩阵方程实验室', tab: 'v2', patch: { v2EqMode: 'AXB' } },
    m2_eq_struct_core: { label: '伴随阵基础解系模拟', tab: 'v3', patch: { v3RankA: 3 } },
    m4_equiv_sim_cong: { label: '三等价阶梯与实对称开关', tab: 'v2', patch: { v2Symmetric: true, v2Tier: 'ortho' } },
    m3_sim_core: { label: '相似判定与反例实验室', tab: 'v2', patch: { v2Symmetric: false, v2Tier: 'similar', v2CounterIdx: 3 } },
    m3_real_sym_prop: { label: '实对称黄金特权开关', tab: 'v2', patch: { v2Symmetric: true, v2Tier: 'ortho' } },
    m2_vec_equiv: { label: '三等价对照雷达', tab: 'v2', patch: { v2TriCompare: 'mv' } },
    m2_sub_equiv_eq: { label: '同解暗道与三等价对照', tab: 'v2', patch: { v2TriCompare: 'vs' } },
    m1_inv_adj_core: { label: '伴随阵三段跳变模拟器', tab: 'v3', patch: { v3RankA: 3 } },
    m1_mul_insight: { label: 'AB=O 与矩阵方程实验室', tab: 'v3', patch: { v3Chain: 'A' } },
    m2_equiv_eq_theorems: { label: 'A^TA 降维保秩暗道', tab: 'v3', patch: { v3Chain: 'C' } },
    m2_common_sol: { label: '公共解与同解转换暗道', tab: 'v3', patch: { v3Chain: 'E' } },
    m3_eig_core: { label: '特征值代入态放射网', tab: 'v1', patch: { v1Mode: 'eigen', v1Node: 'eigen' } },
    m3_inv_matrix_recover: { label: '特征值代入态放射网', tab: 'v1', patch: { v1Mode: 'eigen', v1Node: 'det' } },
    m3_diag_core: { label: '含参 3×3 对角化实验', tab: 'v4', patch: { v4PolyId: 'p1' } },
    m3_sim_commute: { label: '可交换与零化多项式实验', tab: 'v4', patch: { v4PolyId: 'p1' } },
    m3_sim_nondiag: { label: '重根幂零不可对角化陷阱', tab: 'v4', patch: { v4PolyId: 'p4' } },
    m1_orthogonal: { label: '正交阵 Q 全景实验室', tab: 'v5', patch: { v5Node: 'def' } },
    m3_orth_mat_eig: { label: '正交阵特征值实验室', tab: 'v5', patch: { v5Node: 'eigen' } },
    m4_pos_def_core: { label: '正定五维等价环', tab: 'v5', patch: { v5Node: 'def' } },
    m4_congruence_inertia: { label: '惯性定理 (p,q) 控制器', tab: 'v5', patch: { v5Node: 'cong' } },
    m4_quad_core: { label: '配方法 vs 正交变换对照', tab: 'v5', patch: { v5Node: 'eigen' } },
    m4_sum_of_squares: { label: 'D^TD 分解与半正定防坑', tab: 'v5', patch: { v5Node: 'decomp' } },
    m4_quad_transform: { label: '合同同步变换模拟器', tab: 'v7', patch: { v7ElemType: 'add', v7OpMode: 'cong' } },
    m1_rank_ineq: { label: '西尔维斯特探针与打洞', tab: 'v6', patch: { v6HoleId: 'sylvester', v6HoleStep: 0 } },
    m1_block_mat: { label: '舒尔补分块打洞步进器', tab: 'v6', patch: { v6HoleId: 'schur', v6HoleStep: 0 } },
    m1_elem_mat: { label: '左行右列多维联动模拟器', tab: 'v7', patch: { v7ElemType: 'add', v7OpMode: 'PA' } },
    m1_rank_one: { label: '秩1迹开关与高次幂探针', tab: 'v7', patch: { v7Trace: 2, v7Power: 4 } },
    m3_rank_one_eig: { label: '秩1对角化生死警报灯', tab: 'v7', patch: { v7Trace: 0, v7Power: 4 } },
    m1_mat_power: { label: '秩1高次幂坍缩探针', tab: 'v7', patch: { v7Trace: 2, v7Power: 4 } },
  };

  // 题眼反查台 -> 交互逻辑网直达预设（15 个核心题眼）
  const TRIGGER_TO_LAB = {
    t_ab_zero: { label: 'AB=O 暗道与逐步自测', tab: 'v3', patch: { v3Chain: 'A' } },
    t_idem_invol: { label: '幂等/对合阵多项式实验', tab: 'v4', patch: { v4PolyId: 'p2' } },
    t_poly_nil_power: { label: 'f(A)=O 无重根 vs 重根陷阱', tab: 'v4', patch: { v4PolyId: 'p4' } },
    t_eig_info_extract: { label: '特征值代入态放射网', tab: 'v1', patch: { v1Mode: 'eigen', v1Node: 'det' } },
    t_sol_struct_basis: { label: '方程降秩态与暗道 1', tab: 'v1', patch: { v1Mode: 'deficient', v1Node: 'system' } },
    t_rank_one: { label: '秩 1 矩阵迹开关探针', tab: 'v7', patch: { v7Trace: 0, v7Power: 4 } },
    t_rank_ineq_sylvester: { label: 'Sylvester 探针与打洞', tab: 'v6', patch: { v6HoleId: 'sylvester', v6HoleStep: 0 } },
    t_real_sym_matrix: { label: '实对称黄金特权开关', tab: 'v2', patch: { v2Symmetric: true, v2Tier: 'ortho' } },
    t_pos_def_matrix: { label: '正定五维等价环', tab: 'v5', patch: { v5Node: 'def' } },
    t_adj_matrix: { label: '伴随阵 A* 三段跳变模拟', tab: 'v3', patch: { v3RankA: 3 } },
    t_orth_rayleigh: { label: '正交阵 Q 与两法对比', tab: 'v5', patch: { v5Node: 'eigen' } },
    t_lin_dep_vec_equiv: { label: '三等价雷达与向量组等价', tab: 'v2', patch: { v2TriCompare: 'mv' } },
    t_elem_common_equiv_eq: { label: '初等阵左行右列联动', tab: 'v7', patch: { v7ElemType: 'add', v7OpMode: 'AP' } },
    t_sim_diag_commute: { label: '含参 3×3 对角化实验', tab: 'v4', patch: { v4ParamA: 1, v4ParamB: 1, v4ParamC: 1 } },
    t_congruence_equiv_sim: { label: '矩阵三大关系阶梯与反例', tab: 'v2', patch: { v2Symmetric: false, v2Tier: 'congruent' } },
  };

  // =========================================================
  // MODULE STATE & BRIDGE
  // =========================================================
  let bridge = null;
  let bound = false;
  let cuesHost = null;

  const labState = {
    activeTab: 'v1',
    // V1
    v1Mode: 'full',
    v1Node: 'matrix',
    // V2
    v2Symmetric: false,
    v2Tier: 'similar',
    v2CounterIdx: 0,
    v2TriCompare: 'mv',
    v2EqMode: 'AXB',
    // V3
    v3RankA: 3,
    v3Chain: 'A',
    v3SelfTest: false,
    v3RevealedSteps: 99,
    // V4
    v4ParamA: 1,
    v4ParamB: 1,
    v4ParamC: 1,
    v4PolyId: 'p1',
    // V5
    v5Node: 'def',
    v5Signs: [1, 1, 0],
    // V6
    v6N: 5,
    v6RA: 3,
    v6RB: 4,
    v6HoleId: 'sylvester',
    v6HoleStep: 0,
    // V7
    v7ElemType: 'add',
    v7OpMode: 'PA',
    v7Trace: 2,
    v7Power: 4,
    // V8
    v8Query: '',
    v8Filter: 'all',
    v8BlindMode: false,
    v8RevealedIds: {},
  };

  function rt(str, inline) {
    if (bridge && typeof bridge.formatRichText === 'function') {
      return bridge.formatRichText(str, { inline: Boolean(inline) });
    }
    return String(str || '');
  }

  function esc(str) {
    if (bridge && typeof bridge.escapeHtml === 'function') {
      return bridge.escapeHtml(str);
    }
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function math(el) {
    if (bridge && typeof bridge.renderMath === 'function') {
      bridge.renderMath(el);
    }
  }

  function toast(msg, kind) {
    if (bridge && typeof bridge.showToast === 'function') {
      bridge.showToast(msg, kind);
    }
  }

  function badgeHTML(chKey) {
    const st = CHAPTER_STYLES[chKey] || CHAPTER_STYLES.matrix;
    return `<span class="lab-ch-badge ${st.cls}"><span class="lab-ch-dot"></span>${esc(st.name)}</span>`;
  }

  function renderLinkageFooter(tabId) {
    const link = LINKAGE_BY_TAB[tabId];
    if (!link) return '';
    const mlArgs = link.mainline.branchId
      ? `data-lab-open-ml="${esc(link.mainline.id)}" data-lab-open-branch="${esc(link.mainline.branchId)}"`
      : `data-lab-open-ml="${esc(link.mainline.id)}"`;

    const nodeChips = (link.nodes || [])
      .map((n) => `<button type="button" class="lab-link-chip is-node" data-lab-open-l3="${esc(n.id)}">📖 L3 · ${esc(n.label)}</button>`)
      .join('');
    const trigChips = (link.triggers || [])
      .map((t) => `<button type="button" class="lab-link-chip is-trig" data-lab-open-trig="${esc(t.id)}">🎯 题眼 · ${esc(t.label)}</button>`)
      .join('');

    return `
      <section class="lab-linkage-bar" aria-label="知识库联动入口">
        <div class="lab-linkage-title">🔗 知识库联动 · 点击查看严谨证明、跨章脉络与配套一题多解</div>
        <div class="lab-linkage-chips">
          <button type="button" class="lab-link-chip is-ml" ${mlArgs}>🕸️ ${esc(link.mainline.label)}</button>
          ${nodeChips}
          ${trigChips}
        </div>
      </section>
    `;
  }

  // =========================================================
  // RENDERERS FOR VIEWS V1 - V8
  // =========================================================
  function renderV1() {
    const m = V1_MODES[labState.v1Mode] || V1_MODES.full;
    const activeNode = V1_NODES.find((n) => n.id === labState.v1Node) || V1_NODES[1];
    const nd = activeNode.modes[labState.v1Mode];
    const kbNodeId = V1_NODE_TO_KB[activeNode.id];

    const svgLines = V1_NODES.map((n) => {
      const isSel = n.id === labState.v1Node;
      const nst = CHAPTER_STYLES[n.ch];
      return `<line x1="50" y1="50" x2="${n.pos.x}" y2="${n.pos.y}" stroke="${isSel ? nst.stroke : 'var(--border-strong)'}" stroke-width="${isSel ? '0.9' : '0.45'}" stroke-dasharray="${isSel ? '2 1.2' : 'none'}" class="${isSel ? 'lab-animate-flow' : ''}" />`;
    }).join('');

    return `
      <div class="lab-stack">
        <div class="lab-card lab-v1-bar">
          <div class="lab-v1-bar-text">
            <div class="lab-eyebrow-row">
              <span class="lab-eyebrow">三态镜像开关</span>
              <span class="lab-mini-tag">${rt('前置：$n$ 阶方阵 $A$', true)}</span>
            </div>
            <p class="lab-lead-text">${rt(m.summary, false)}</p>
          </div>
          <div class="lab-seg-group" role="group" aria-label="三态切换">
            ${Object.values(V1_MODES)
              .map(
                (item) => `
                <button type="button" data-lab-patch='${JSON.stringify({ v1Mode: item.id })}'
                  class="lab-seg-btn ${labState.v1Mode === item.id ? `is-active is-${item.tone}` : ''}">
                  <span>${esc(item.title)}</span>
                  <span class="lab-seg-sub">${rt(item.short, true)}</span>
                </button>`
              )
              .join('')}
          </div>
        </div>

        <div class="lab-grid-12">
          <div class="lab-col-7 lab-card">
            <div class="lab-card-head">
              <div>
                <h2 class="lab-h2">六大章节放射状等价枢纽</h2>
                <p class="lab-sub">点击任意章节节点，右侧同步拆解几何直觉、互推链与边界坑</p>
              </div>
              <span class="lab-pill-badge is-${m.tone}">${esc(m.title)}</span>
            </div>

            <div class="lab-radial-stage">
              <div class="lab-radial-dots" aria-hidden="true"></div>
              <svg class="lab-radial-svg" viewBox="0 0 100 100" preserveAspectRatio="none">${svgLines}</svg>
              <div class="lab-radial-hub is-${m.tone}">
                <div class="lab-hub-l1">${rt(m.hubLine1, true)}</div>
                <div class="lab-hub-l2">${rt(m.hubLine2, true)}</div>
                <div class="lab-hub-sub">${esc(m.hubSub)}</div>
              </div>
              ${V1_NODES.map((n) => {
                const d = n.modes[labState.v1Mode];
                const nst = CHAPTER_STYLES[n.ch];
                const isSel = n.id === labState.v1Node;
                return `
                  <button type="button" data-lab-patch='${JSON.stringify({ v1Node: n.id })}'
                    style="left:${n.pos.x}%;top:${n.pos.y}%;"
                    class="lab-radial-node ${nst.cls} ${isSel ? 'is-selected' : ''}">
                    <div class="lab-node-badge-row">${badgeHTML(n.ch)}</div>
                    <div class="lab-radial-node-title">${rt(d.short, true)}</div>
                    <div class="lab-radial-node-sub">${rt(d.sub, true)}</div>
                  </button>
                `;
              }).join('')}
            </div>

            <div class="lab-radial-mobile">
              <div class="lab-radial-hub-mobile is-${m.tone}">
                <span>${rt(m.hubLine1, true)}</span> · <strong>${rt(m.hubLine2, true)}</strong>
              </div>
              <div class="lab-grid-2">
                ${V1_NODES.map((n) => {
                  const d = n.modes[labState.v1Mode];
                  const nst = CHAPTER_STYLES[n.ch];
                  const isSel = n.id === labState.v1Node;
                  return `
                    <button type="button" data-lab-patch='${JSON.stringify({ v1Node: n.id })}'
                      class="lab-mobile-node ${nst.cls} ${isSel ? 'is-selected' : ''}">
                      <div>${badgeHTML(n.ch)}</div>
                      <div class="lab-radial-node-title">${rt(d.short, true)}</div>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          </div>

          <div class="lab-col-5 lab-card lab-sticky-detail">
            <div class="lab-detail-head">
              <div class="lab-detail-badges">
                ${badgeHTML(activeNode.ch)}
                <span class="lab-muted-sm">· ${esc(m.title)}拆解</span>
              </div>
              ${
                kbNodeId
                  ? `<button type="button" class="lab-inline-kb-btn" data-lab-open-l3="${esc(kbNodeId)}">📖 知识库 L3</button>`
                  : ''
              }
            </div>
            <h3 class="lab-h3">${rt(nd.short, true)}</h3>
            <div class="lab-formula-box ${CHAPTER_STYLES[activeNode.ch].cls}">${rt(nd.exact, false)}</div>
            <div class="lab-detail-sec">
              <div class="lab-eyebrow">🧭 几何直觉</div>
              <p class="lab-body">${rt(nd.intuition, false)}</p>
            </div>
            <div class="lab-detail-sec">
              <div class="lab-eyebrow">🔗 核心互推链路</div>
              <ul class="lab-step-list">
                ${nd.chain
                  .map(
                    (c, i) => `
                  <li><span class="lab-step-num">${i + 1}</span><span>${rt(c, false)}</span></li>
                `
                  )
                  .join('')}
              </ul>
            </div>
            <div class="lab-pitfall-box">${rt(nd.boundary, false)}</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderV2() {
    const sym = labState.v2Symmetric;
    const tier = V2_TIERS[labState.v2Tier] || V2_TIERS.similar;
    const ce = V2_COUNTEREXAMPLES[labState.v2CounterIdx] || V2_COUNTEREXAMPLES[0];
    const tri = V2_TRI_COMPARE[labState.v2TriCompare] || V2_TRI_COMPARE.mv;

    return `
      <div class="lab-grid-12">
        <div class="lab-col-6 lab-stack">
          <div class="lab-card lab-sym-banner ${sym ? 'is-sym-on' : ''}">
            <div class="lab-sym-info">
              <div class="lab-eyebrow-row">
                <span class="lab-eyebrow ${sym ? 'is-amber' : ''}">矩阵三大关系阶梯</span>
                <span class="lab-mini-tag ${sym ? 'is-amber' : ''}">
                  ${sym ? rt('实对称特权 ($A^T=A$)', true) : rt('一般 $n$ 阶方阵', true)}
                </span>
              </div>
              <p class="lab-body">
                ${
                  sym
                    ? rt('实对称阵必可正交对角化 $Q^TAQ=\\Lambda$：**相似** $\\Rightarrow$ **合同**，且特征值相同 $\\iff$ 相似！', false)
                    : rt('一般方阵下相似与合同**互不蕴含**，开启开关看简化。', false)
                }
              </p>
            </div>
            <button type="button" data-lab-action="toggle-v2-sym" class="lab-switch-btn ${sym ? 'is-on' : ''}">
              <span>实对称阵？</span>
              <span class="lab-switch-track"><span class="lab-switch-thumb"></span></span>
            </button>
          </div>

          <div class="lab-card lab-stack-sm">
            <div class="lab-ladder-box">
              <div class="lab-ladder-center">
                <button type="button" data-lab-patch='{"v2Tier":"equiv"}' class="lab-tier-btn ${labState.v2Tier === 'equiv' ? 'is-sel-blue' : ''}">
                  <span class="lab-tier-title">${rt('矩阵等价 $PAQ=B$', true)}</span>
                  <span class="lab-tier-sub">最宽 · 只保秩</span>
                </button>
              </div>
              <div class="lab-ladder-arrows"><span>↑ 必蕴含</span><span>↑ 必蕴含</span></div>
              <div class="lab-ladder-mid">
                <button type="button" data-lab-patch='{"v2Tier":"similar"}' class="lab-tier-btn ${labState.v2Tier === 'similar' ? 'is-sel-amber' : ''}">
                  <div class="lab-tier-title">${rt('矩阵相似 $P^{-1}AP=B$', true)}</div>
                  <div class="lab-tier-sub ${sym ? 'is-amber' : ''}">${sym ? '充要：特征值全同' : '保特征值/迹/行列式'}</div>
                </button>
                <div class="lab-ladder-bridge">
                  ${sym ? '<span class="lab-bridge-chip is-on">⇒ 必合同</span>' : '<span class="lab-bridge-chip">⇏ ⇍</span>'}
                </div>
                <button type="button" data-lab-patch='{"v2Tier":"congruent"}' class="lab-tier-btn ${labState.v2Tier === 'congruent' ? 'is-sel-teal' : ''}">
                  <div class="lab-tier-title">${rt('矩阵合同 $C^TAC=B$', true)}</div>
                  <div class="lab-tier-sub ${sym ? 'is-teal' : ''}">${sym ? rt('充要：$(p,q)$ 相同', true) : '保对称性与秩'}</div>
                </button>
              </div>
              <div class="lab-ladder-arrows ${sym ? 'is-amber' : ''}">
                <span>${rt('↑ $Q^{-1}=Q^T$', true)}</span>
                <span>${rt('↑ $Q^{-1}=Q^T$', true)}</span>
              </div>
              <div class="lab-ladder-center">
                <button type="button" data-lab-patch='{"v2Tier":"ortho"}' class="lab-tier-btn ${labState.v2Tier === 'ortho' ? 'is-sel-amber' : ''} ${sym ? 'is-sym-bg' : ''}">
                  <span class="lab-tier-title">${rt('正交相似 $Q^TAQ=B$', true)}</span>
                  <span class="lab-tier-sub is-amber">最严 · 既是相似又合同</span>
                </button>
              </div>
            </div>

            <div class="lab-subcard lab-stack-xs">
              <div class="lab-card-head">
                <strong class="lab-h3">${rt(tier.title, true)}</strong>
                ${badgeHTML(tier.ch)}
              </div>
              <div class="lab-formula-box is-plain">${rt(tier.formula, false)}</div>
              <div class="lab-body"><strong>判定：</strong>${rt(tier.iff, false)}</div>
              <div class="lab-tip-box">🎯 ${rt(tier.tip, false)}</div>
            </div>
          </div>

          <div class="lab-card lab-stack-sm">
            <div class="lab-card-head is-bordered">
              <div>
                <div class="lab-eyebrow is-red">反例检验台</div>
                <h3 class="lab-h3">点击具体反例，当场击穿直觉漏洞</h3>
              </div>
            </div>
            <div class="lab-grid-2">
              ${V2_COUNTEREXAMPLES.map(
                (item, i) => `
                <button type="button" data-lab-patch='${JSON.stringify({ v2CounterIdx: i })}'
                  class="lab-ce-btn ${labState.v2CounterIdx === i ? 'is-active' : ''}">${rt(item.q, true)}</button>
              `
              ).join('')}
            </div>
            <div class="lab-pitfall-box lab-stack-xs">
              <div class="lab-math-white">${rt(ce.mat, false)}</div>
              <p class="lab-body">${rt(ce.desc, false)}</p>
            </div>
          </div>
        </div>

        <div class="lab-col-6 lab-stack lab-sticky-col">
          <div class="lab-card lab-stack-sm">
            <div>
              <div class="lab-eyebrow is-brand">“三个等价”对照雷达</div>
              <h3 class="lab-h3">矩阵等价 vs 向量组等价 vs 方程组同解</h3>
            </div>
            <div class="lab-grid-3">
              <div class="lab-mini-card is-blue">
                <div class="lab-mini-card-t">1. 矩阵等价</div>
                <div class="lab-mini-card-f">${rt('$PAQ=B \\iff r(A)=r(B)$', true)}</div>
                <div class="lab-mini-card-d">${rt('要求 $A,B$ **同型**；只看秩相等。', true)}</div>
              </div>
              <div class="lab-mini-card is-purple">
                <div class="lab-mini-card-t">2. 向量组等价</div>
                <div class="lab-mini-card-f">${rt('$r(A)=r(B)=r(A,B)$', true)}</div>
                <div class="lab-mini-card-d">${rt('列空间相同；**不要求向量个数相同**（维数同即可）。', true)}</div>
              </div>
              <div class="lab-mini-card is-green">
                <div class="lab-mini-card-t">3. 方程组同解</div>
                <div class="lab-mini-card-f">${rt('$r(A)=r(B)=r\\binom{A}{B}$', true)}</div>
                <div class="lab-mini-card-d">${rt('行向量组等价；**不要求方程个数相同**（未知数同即可）。', true)}</div>
              </div>
            </div>

            <div class="lab-chip-row">
              <button type="button" data-lab-patch='{"v2TriCompare":"mv"}' class="lab-tab-chip ${labState.v2TriCompare === 'mv' ? 'is-dark' : ''}">矩阵等价 vs 向量组等价</button>
              <button type="button" data-lab-patch='{"v2TriCompare":"ms"}' class="lab-tab-chip ${labState.v2TriCompare === 'ms' ? 'is-dark' : ''}">矩阵等价 vs 方程组同解</button>
              <button type="button" data-lab-patch='{"v2TriCompare":"vs"}' class="lab-tab-chip ${labState.v2TriCompare === 'vs' ? 'is-dark' : ''}">向量组等价 vs 方程组同解</button>
            </div>
            <div class="lab-pitfall-box lab-stack-xs">
              <div class="lab-bold-line">${rt(tri.verdict, false)}</div>
              <div class="lab-math-white">${rt(tri.example, false)}</div>
              <div class="lab-body">${rt(tri.reason, false)}</div>
            </div>
          </div>

          <div class="lab-card lab-stack-sm">
            <div class="lab-card-head">
              <div>
                <div class="lab-eyebrow is-green">矩阵方程实验室</div>
                <h3 class="lab-h3">${rt('$AX=B$ vs $XA=B$', true)}</h3>
              </div>
              <div class="lab-seg-group">
                <button type="button" data-lab-patch='{"v2EqMode":"AXB"}' class="lab-seg-btn ${labState.v2EqMode === 'AXB' ? 'is-active is-brand' : ''}">${rt('$AX=B$', true)}</button>
                <button type="button" data-lab-patch='{"v2EqMode":"XAB"}' class="lab-seg-btn ${labState.v2EqMode === 'XAB' ? 'is-active is-brand' : ''}">${rt('$XA=B$', true)}</button>
              </div>
            </div>

            ${
              labState.v2EqMode === 'AXB'
                ? `
              <div class="lab-stack-xs">
                <div class="lab-tip-box">
                  <div class="lab-bold-line">${rt('未知阵在右：$A_{m\\times n} X_{n\\times s} = B_{m\\times s}$', true)}</div>
                  <div>${rt('按列拆开为 $s$ 个方程组 $A\\xi_j = \\beta_j$，考的是 $B$ **的列向量组可由** $A$ **的列向量组线性表出**！', false)}</div>
                </div>
                <div class="lab-status-row is-red">${rt('**无解：**$r(A) < r(A, B)$', true)}</div>
                <div class="lab-status-row is-green">${rt('**唯一解：**$r(A) = r(A, B) = n$（$A$ 列满秩）', true)}</div>
                <div class="lab-status-row is-amber">${rt('**无穷多解：**$r(A) = r(A, B) < n$', true)}</div>
              </div>
            `
                : `
              <div class="lab-stack-xs">
                <div class="lab-warn-box">
                  <div class="lab-bold-line">${rt('未知阵在左：$X_{s\\times m} A_{m\\times n} = B_{s\\times n}$', true)}</div>
                  <div>${rt('**第一步立刻两边转置：**$A^T X^T = B^T$！考的是 $B$ **的行向量组可由** $A$ **的行向量组线性表出**！', false)}</div>
                </div>
                <div class="lab-status-row is-red">${rt('**无解：**$r(A) < r\\binom{A}{B}$', true)}</div>
                <div class="lab-status-row is-green">${rt('**唯一解：**$r(A) = r\\binom{A}{B} = m$（$A$ 行满秩）', true)}</div>
                <div class="lab-status-row is-amber">${rt('**无穷多解：**$r(A) = r\\binom{A}{B} < m$', true)}</div>
              </div>
            `
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderV3() {
    const rA = labState.v3RankA;
    const rAdj = rA === 4 ? 4 : rA === 3 ? 1 : 0;
    const adjExplain =
      rA === 4
        ? '满秩态：$|A|\\neq 0 \\implies A^* = |A|A^{-1}$ 必满秩，故 $r(A^*)=n=4$。'
        : rA === 3
          ? '临界态（考研高频！）：① 存在 $n-1=3$ 阶非零子式 $\\implies A^*\\neq O \\implies r(A^*)\\ge 1$；② $AA^*=|A|E=O \\implies r(A)+r(A^*)\\le 4 \\implies r(A^*)\\le 1$。双边夹逼得 $r(A^*)=1$！'
          : '全灭态：$r(A) \\le n-2 = 2$，意味着 $A$ 的所有 $3$ 阶余子式全部为 $0$，因此 $A^*$ 的每个元素全为 $0$，即 $A^*=O$，$r(A^*)=0$！';

    const chain = V3_CHAINS[labState.v3Chain] || V3_CHAINS.A;
    const maxSteps = chain.steps.length;
    const shown = labState.v3SelfTest ? Math.min(labState.v3RevealedSteps, maxSteps) : maxSteps;

    return `
      <div class="lab-grid-12">
        <div class="lab-col-5 lab-card lab-stack-sm lab-sticky-col">
          <div class="lab-card-head is-bordered">
            <div>
              <div class="lab-eyebrow is-red">${rt('伴随矩阵 $A^*$ 三段跳变模拟器', true)}</div>
              <h2 class="lab-h2">${rt('设 $n=4$ 阶方阵 $A$，调节 $r(A)$ 观察 $r(A^*)$', true)}</h2>
            </div>
            <div class="lab-seg-group">
              ${[4, 3, 2, 1, 0]
                .map(
                  (val) => `
                <button type="button" data-lab-patch='${JSON.stringify({ v3RankA: val })}'
                  class="lab-seg-btn ${rA === val ? 'is-active is-brand' : ''}">${rt(`$r=${val}$`, true)}</button>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="lab-subcard lab-stack-xs">
            <div class="lab-card-head">
              <strong>${rt(`当前输入：$r(A) = ${rA}$ ($n=4$)`, true)}</strong>
              <span class="lab-pill-badge ${rAdj === 4 ? 'is-success' : rAdj === 1 ? 'is-warn' : 'is-danger'}">
                ${rt(`输出：$r(A^*) = ${rAdj}$`, true)}
              </span>
            </div>
            <p class="lab-body">${rt(adjExplain, false)}</p>
            ${
              rA === 3
                ? `<div class="lab-warn-box">${rt('⚡ **高能联动已触发**（$r(A)=n-1$）：由于 $AA^*=|A|E=O$，直接接入 $AB=O$ 暗道——$A^*$ **的任意一个非零列向量，直接就是齐次方程组** $Ax=0$ **的基础解系！**', false)}</div>`
                : ''
            }
          </div>

          <div class="lab-tip-box lab-stack-xs">
            <div class="lab-bold-line">伴随矩阵高频公式与防坑</div>
            <div class="lab-grid-2">
              <div class="lab-formula-chip">${rt('$(kA)^* = k^{n-1}A^*$', true)}</div>
              <div class="lab-formula-chip">${rt('$|A^*| = |A|^{n-1}$', true)}</div>
              <div class="lab-formula-chip">${rt('$(AB)^* = B^*A^*$', true)}</div>
              <div class="lab-formula-chip">${rt('$(A^*)^* = |A|^{n-2}A$', true)}</div>
            </div>
            <div class="lab-pitfall-box">
              ${rt('⚠️ **特征值防坑：**$|A|\\neq 0$ 时，$A^*$ 特征值为 $\\frac{|A|}{\\lambda_i}$；当 $|A|=0$ 时**绝不能除以 0**！此时若 $r(A)=n-1$，则 $A^*$ 秩为 1，特征值为 $\\{\\operatorname{tr}(A^*), 0,\\dots,0\\}$；若 $r(A)\\le n-2$ 则全为 $0$。', false)}
            </div>
          </div>
        </div>

        <div class="lab-col-7 lab-card lab-stack-sm">
          <div class="lab-card-head is-bordered">
            <div>
              <div class="lab-eyebrow">6 大高频证明暗道库</div>
              <h2 class="lab-h2">把抽象矩阵乘法降维成解空间与秩夹逼</h2>
            </div>
            <button type="button" data-lab-action="toggle-v3-selftest"
              class="lab-blind-btn ${labState.v3SelfTest ? 'is-active' : ''}">
              ${labState.v3SelfTest ? '🧠 逐步自测：开' : '🧠 逐步自测模式'}
            </button>
          </div>

          <div class="lab-grid-3-chains">
            ${Object.entries(V3_CHAINS)
              .map(
                ([k, c]) => `
              <button type="button" data-lab-action="select-v3-chain" data-chain="${k}"
                class="lab-chain-btn ${labState.v3Chain === k ? 'is-active' : ''}">
                <div class="lab-chain-code">${esc(c.code)}</div>
                <div class="lab-chain-title">${rt(c.title, true)}</div>
              </button>
            `
              )
              .join('')}
          </div>

          <div class="lab-subcard lab-stack-xs">
            <div class="lab-bold-line is-brand">题眼触发：${rt(chain.trigger, true)}</div>
            ${chain.steps
              .slice(0, shown)
              .map(
                (s, idx) => `
              <div class="lab-proof-step ${idx === maxSteps - 1 ? 'is-final' : ''}">
                <div class="lab-proof-step-num ${idx === maxSteps - 1 ? 'is-final' : ''}">Step ${idx + 1}</div>
                <div class="lab-math-center">${rt(s.f, false)}</div>
                <div class="lab-body">${rt(s.t, false)}</div>
              </div>
            `
              )
              .join('')}
            ${
              shown < maxSteps
                ? `<button type="button" data-lab-patch='${JSON.stringify({ v3RevealedSteps: shown + 1 })}' class="lab-reveal-step-btn">
                    先在脑中推演一步，再点击揭示 Step ${shown + 1} →
                  </button>`
                : ''
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderV4() {
    const a = labState.v4ParamA;
    const b = labState.v4ParamB;
    const c = labState.v4ParamC;
    const rank2EA = a === 0 ? 1 : 2;
    const geoMult = 3 - rank2EA;
    const canDiag = geoMult === 2;
    const poly = V4_POLYS[labState.v4PolyId] || V4_POLYS.p1;

    return `
      <div class="lab-grid-12">
        <div class="lab-col-6 lab-stack">
          <div class="lab-card lab-stack-sm">
            <h2 class="lab-h2">对角化判定</h2>
            <div class="lab-status-row is-green lab-stack-xs">
              <div class="lab-bold-line">充要条件</div>
              <p class="lab-body">${rt('$A \\sim \\Lambda \\iff$ 有 $n$ 个线性无关特征向量。', false)}</p>
              <p class="lab-body">${rt('等价地，对每个 $k_i$ 重特征值 $\\lambda_i$，都有 $n - r(\\lambda_i E - A) = k_i$。', false)}</p>
            </div>
            <div class="lab-tip-box lab-stack-xs">
              <div class="lab-bold-line">三条充分条件</div>
              <ul class="lab-ul">
                <li>${rt('$A$ 为**实对称矩阵**（必可正交对角化）', false)}</li>
                <li>${rt('$A$ 有 $n$ **个互异特征值**', false)}</li>
                <li>${rt('$A$ 满足**无重根**零化多项式 $f(A)=O$（如 $A^2=A, A^2=E$）', false)}</li>
              </ul>
            </div>
            <div class="lab-pitfall-box">${rt('**易错点**：可逆与可相似对角化互不推出。', false)}</div>
          </div>

          <div class="lab-card lab-stack-sm">
            <div class="lab-card-head">
              <h2 class="lab-h2">含参矩阵实验</h2>
              <span class="lab-pill-badge ${canDiag ? 'is-success' : 'is-danger'}">
                ${canDiag ? '✅ 可相似对角化' : '❌ 不可相似对角化'}
              </span>
            </div>

            <div class="lab-chip-row">
              ${[
                { k: 'v4ParamA', label: 'a', val: a },
                { k: 'v4ParamB', label: 'b', val: b },
                { k: 'v4ParamC', label: 'c', val: c },
              ]
                .map(
                  (p) => `
                <button type="button" data-lab-patch='${JSON.stringify({ [p.k]: p.val === 0 ? 1 : 0 })}'
                  class="lab-param-btn ${p.val === 0 ? 'is-zero' : ''}">
                  <span>${rt(`$${p.label} = ${p.val}$`, true)}</span>
                  <span class="lab-param-sub">切换为 ${p.val === 0 ? 1 : 0}</span>
                </button>
              `
                )
                .join('')}
            </div>

            <div class="lab-grid-2">
              <div class="lab-subcard lab-math-center">
                <div class="lab-muted-sm">${rt('原矩阵 $A$（特征值 $2, 2, 3$）', true)}</div>
                <div>${rt(`$$A = \\begin{pmatrix} 2 & ${a} & ${b} \\\\ 0 & 2 & ${c} \\\\ 0 & 0 & 3 \\end{pmatrix}$$`, false)}</div>
              </div>
              <div class="lab-subcard lab-math-center">
                <div class="lab-muted-sm">${rt('重根检验矩阵 $2E - A$', true)}</div>
                <div>${rt(`$$2E - A = \\begin{pmatrix} 0 & ${a === 0 ? 0 : -a} & ${b === 0 ? 0 : -b} \\\\ 0 & 0 & ${c === 0 ? 0 : -c} \\\\ 0 & 0 & -1 \\end{pmatrix}$$`, false)}</div>
              </div>
            </div>

            <div class="${canDiag ? 'lab-status-row is-green' : 'lab-pitfall-box'}">
              <div>${rt(`**实时诊断：**第 3 行 $(0,0,-1)$ 恒能把第 3 列的 $-b, -c$ 消为 $0$！因此 $r(2E-A) = \\mathbf{${rank2EA}}$，二重根 $\\lambda=2$ 的几何重数 $g = 3 - ${rank2EA} = \\mathbf{${geoMult}}$。`, false)}</div>
              <div class="lab-mt-xs">${rt('💡 **顿悟时刻：**只有重根块内部的右上角元素 $a=0$ 才能让 $r(2E-A)$ 降为 $1$；而 $b, c$ 无论取何值都不影响对角化！', false)}</div>
            </div>
          </div>
        </div>

        <div class="lab-col-6 lab-card lab-stack-sm lab-sticky-col">
          <div class="lab-card-head is-bordered">
            <div>
              <div class="lab-eyebrow is-brand">${rt('矩阵多项式 $f(A)=O$', true)}</div>
              <h2 class="lab-h2">无重根必可对角化 vs 重根幂零陷阱</h2>
            </div>
          </div>

          <div class="lab-chip-row">
            ${Object.values(V4_POLYS)
              .map(
                (p) => `
              <button type="button" data-lab-patch='${JSON.stringify({ v4PolyId: p.id })}'
                class="lab-tab-chip ${labState.v4PolyId === p.id ? 'is-brand' : ''}">${esc(p.label)}</button>
            `
              )
              .join('')}
          </div>

          <div class="${poly.canDiag ? 'lab-status-row is-green' : 'lab-pitfall-box'} lab-stack-xs">
            <span class="lab-pill-badge ${poly.canDiag ? 'is-success' : 'is-danger'}">${esc(poly.tag)}</span>
            <div class="lab-math-white">${rt(poly.factor, false)}</div>
          </div>

          <div class="lab-warn-box">${rt(`**⚠️ 特征值候选池防坑：**${poly.candidates}`, false)}</div>

          <div class="lab-subcard lab-stack-xs">
            <div class="lab-eyebrow">核心证明逻辑</div>
            ${poly.proof
              .map(
                (step, i) => `
              <div class="lab-proof-step">
                <span class="lab-step-num is-brand">${i + 1}</span>
                <span class="lab-body">${rt(step, false)}</span>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderV5() {
    const activeNode = V5_NODES.find((n) => n.id === labState.v5Node) || V5_NODES[0];
    const p = labState.v5Signs.filter((s) => s > 0).length;
    const q = labState.v5Signs.filter((s) => s < 0).length;
    const z = labState.v5Signs.filter((s) => s === 0).length;

    let quadType = '';
    let quadCls = '';
    if (p === 3) {
      quadType = '正定二次型 (Positive Definite)';
      quadCls = 'is-success';
    } else if (q === 3) {
      quadType = '负定二次型 (Negative Definite)';
      quadCls = 'is-danger';
    } else if (p > 0 && q === 0 && z > 0) {
      quadType = '半正定二次型 (Positive Semi-Definite)';
      quadCls = 'is-teal';
    } else if (q > 0 && p === 0 && z > 0) {
      quadType = '半负定二次型 (Negative Semi-Definite)';
      quadCls = 'is-warn';
    } else if (z === 3) {
      quadType = '零二次型 ($A=O$)';
      quadCls = 'is-neutral';
    } else {
      quadType = '不定二次型 (Indefinite)';
      quadCls = 'is-purple';
    }

    return `
      <div class="lab-grid-12">
        <div class="lab-col-6 lab-stack">
          <div class="lab-card lab-stack-sm">
            <div>
              <div class="lab-eyebrow is-teal">${rt('正交阵 $Q$ 全景性质', true)}</div>
              <h2 class="lab-h2">${rt('$Q^TQ = E \\iff Q^{-1} = Q^T$', true)}</h2>
            </div>
            <div class="lab-stack-xs">
              <div class="lab-status-row is-teal">${rt('**充要等价：**列（行）向量组均为**标准正交基** $\\iff$ 保内积 $(Qx, Qy)=(x,y)$ $\\iff$ 保模长 $\\|Qx\\|=\\|x\\|$。', false)}</div>
              <div class="lab-subcard">${rt('**高频必推：**$|Q| = \\pm 1$；所有实特征值只能取 $1$ **或** $-1$；$Q^T, Q^{-1}, Q^*, Q_1Q_2$ 均为正交阵。', false)}</div>
              <div class="lab-warn-box">${rt('🎯 **压轴小技巧：**若正交阵满足 $|Q| = -1$，则 $|E+Q| = |Q^TQ+Q| = |Q||Q^T+E| = -|E+Q| \\implies |E+Q|=0$（$-1$ 必是特征值）！', false)}</div>
            </div>
            <div class="lab-pitfall-box lab-stack-xs">
              <div class="lab-bold-line is-red">⚠️ 正定“必要非充分”防坑区</div>
              <div>${rt('• $|A|>0$ 不足（反例主对角元为 $-1, -2$ 的对角阵实为负定）', false)}</div>
              <div>${rt('• $a_{ii}>0$ 不足（反例 $\\begin{pmatrix}1&2\\\\2&1\\end{pmatrix}$ 不定）', false)}</div>
              <div>${rt('• $A,B$ 正定 $\\not\\Rightarrow AB$ 正定（需补 $AB=BA$ 保对称！）', false)}</div>
            </div>
          </div>

          <div class="lab-card lab-stack-sm">
            <div>
              <div class="lab-eyebrow is-amber">核心辨析</div>
              <h3 class="lab-h3">${rt('配方法 ($x=Cy$) vs 正交变换法 ($x=Qy$)', true)}</h3>
            </div>
            <div class="lab-table-wrap">
              <table class="lab-table">
                <thead>
                  <tr>
                    <th>对比维度</th>
                    <th class="is-brand">${rt('配方法 ($C$ 可逆)', true)}</th>
                    <th class="is-teal">${rt('正交变换法 ($Q$ 正交)', true)}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>矩阵关系</strong></td>
                    <td>${rt('仅**合同** ($C^TAC=D$)', true)}</td>
                    <td class="is-teal">${rt('**既合同又相似** ($Q^TAQ=\\Lambda$)', true)}</td>
                  </tr>
                  <tr>
                    <td><strong>${rt('保秩 & 保 $(p,q)$', true)}</strong></td>
                    <td class="is-green">✓ 保持</td>
                    <td class="is-green">✓ 保持</td>
                  </tr>
                  <tr>
                    <td><strong>标准形系数 = 特征值？</strong></td>
                    <td class="is-red">✗ 不是！（仅符号相同）</td>
                    <td class="is-green">✓ 严格等于特征值！</td>
                  </tr>
                  <tr>
                    <td><strong>保几何形状 / 求最值</strong></td>
                    <td class="is-red">✗ 拉伸了坐标轴</td>
                    <td class="is-green">${rt('✓ 保 $\\|x\\|=\\|y\\|$，可求最值', true)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="lab-col-6 lab-stack lab-sticky-col">
          <div class="lab-card lab-stack-sm">
            <div class="lab-card-head">
              <div>
                <div class="lab-eyebrow is-green">${rt('正定五维等价环（前置：$A^T=A$）', true)}</div>
                <h2 class="lab-h2">点击任意节点查看最佳考场用法</h2>
              </div>
              ${badgeHTML('quad')}
            </div>
            <div class="lab-grid-3">
              ${V5_NODES.map(
                (n, i) => `
                <button type="button" data-lab-patch='${JSON.stringify({ v5Node: n.id })}'
                  class="lab-ring-btn ${labState.v5Node === n.id ? 'is-active' : ''}">
                  <div class="lab-ring-idx">充要条件 #${i + 1}</div>
                  <div class="lab-ring-short">${rt(n.short, true)}</div>
                </button>
              `
              ).join('')}
            </div>
            <div class="lab-status-row is-teal lab-stack-xs">
              <div class="lab-math-white">${rt(activeNode.exact, false)}</div>
              <div>🎯 <strong>考场首选场景：</strong>${rt(activeNode.tip, false)}</div>
            </div>
          </div>

          <div class="lab-card lab-stack-sm">
            <div>
              <div class="lab-eyebrow is-brand">${rt('非正定惯性定理 $(p,q)$ 交互控制器', true)}</div>
              <h3 class="lab-h3">调节 3 阶实对称阵的特征值符号，实时判定二次型类型</h3>
            </div>
            <div class="lab-grid-3">
              ${[0, 1, 2]
                .map((idx) => {
                  const s = labState.v5Signs[idx];
                  return `
                  <div class="lab-subcard lab-sign-col">
                    <div class="lab-bold-line">${rt(`特征值 $\\lambda_${idx + 1}$`, true)}</div>
                    <button type="button" data-lab-sign-idx="${idx}" data-lab-sign-val="1" class="lab-sign-btn ${s === 1 ? 'is-pos' : ''}">${rt('$> 0$ (正)', true)}</button>
                    <button type="button" data-lab-sign-idx="${idx}" data-lab-sign-val="0" class="lab-sign-btn ${s === 0 ? 'is-zero' : ''}">${rt('$= 0$ (零)', true)}</button>
                    <button type="button" data-lab-sign-idx="${idx}" data-lab-sign-val="-1" class="lab-sign-btn ${s === -1 ? 'is-neg' : ''}">${rt('$< 0$ (负)', true)}</button>
                  </div>
                `;
                })
                .join('')}
            </div>
            <div class="lab-subcard lab-card-head">
              <strong>${rt(`正惯性指数 $p=${p}$，负惯性指数 $q=${q}$，秩 $r=${p + q}$`, true)}</strong>
              <span class="lab-pill-badge ${quadCls}">${rt(quadType, true)}</span>
            </div>
            <div class="lab-pitfall-box">
              ${rt('🚨 **半正定高频大坑：**顺序主子式全 $\\ge 0$ **绝不足以**判半正定！反例 $A=\\begin{pmatrix}0&0\\\\0&-1\\end{pmatrix}$ 满足 $\\Delta_1=0, \\Delta_2=0$，但它是半负定！半正定的行列式充要条件是**所有主子式**（不仅是顺序主子式）全 $\\ge 0$。', false)}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function buildV6ProbeHTML() {
    const n = labState.v6N;
    const rA = Math.min(labState.v6RA, n);
    const rB = Math.min(labState.v6RB, n);
    const low = Math.max(0, rA + rB - n);
    const high = Math.min(rA, rB);
    const leftPct = (low / n) * 100;
    const widthPct = Math.max(8, ((high - low) / n) * 100);

    return `
      <div class="lab-stack-xs">
        <div class="lab-card-head">
          <strong>${rt('$r(AB)$ 合法区间：', true)}</strong>
          <span class="lab-pill-badge is-brand">${rt(`$[${low},\\; ${high}]$`, true)}</span>
        </div>
        <div class="lab-range-track">
          <div class="lab-range-fill" style="left:${leftPct}%;width:${Math.min(100 - leftPct, widthPct)}%;">
            ${low === high ? `锁死 = ${low}` : `${low} ~ ${high}`}
          </div>
        </div>
        <div class="lab-range-axis"><span>0</span><span>n = ${n}</span></div>
      </div>
      <div class="${low > 0 ? 'lab-warn-box' : 'lab-status-row is-green'}">
        ${
          low > 0
            ? rt(`⚡ **特例触发**（$r(A)+r(B) = ${rA + rB} > n$）：下界为 $${low} \\ge 1$，此时 $AB$ **绝不可能是零矩阵**！几何上，$B$ 的像空间维度太大，根本装不进 $A$ 的核空间（维数 $n-r(A)=${n - rA}$）里！`, false)
            : rt('💡 **常规态**（$r(A)+r(B) \\le n$）：下界为 $0$，允许 $AB=O$ 发生（即 $B$ 的像空间可以完全落入 $A$ 的核空间内）。', false)
        }
      </div>
    `;
  }

  function renderV6() {
    const n = labState.v6N;
    const rA = Math.min(labState.v6RA, n);
    const rB = Math.min(labState.v6RB, n);
    const hole = V6_HOLES[labState.v6HoleId] || V6_HOLES.sylvester;
    const stepIdx = Math.min(labState.v6HoleStep, hole.steps.length - 1);

    return `
      <div class="lab-grid-12">
        <div class="lab-col-6 lab-stack">
          <div class="lab-card lab-stack-sm">
            <div>
              <div class="lab-eyebrow is-brand">西尔维斯特不等式实时探针</div>
              <h2 class="lab-h2">${rt('$\\max(0,\\; r(A)+r(B)-n) \\le r(AB) \\le \\min(r(A), r(B))$', true)}</h2>
            </div>

            <div class="lab-grid-3 lab-subcard">
              <div class="lab-slider-item">
                <div class="lab-slider-head"><span>${rt('中间维数 $n$', true)}</span><span id="lab-v6-n-val" class="lab-slider-val">${n}</span></div>
                <input type="range" min="2" max="8" value="${n}" data-lab-slider="v6N" class="lab-slider" />
              </div>
              <div class="lab-slider-item">
                <div class="lab-slider-head"><span>${rt('$r(A)$', true)}</span><span id="lab-v6-ra-val" class="lab-slider-val">${rA}</span></div>
                <input id="lab-v6-ra-input" type="range" min="0" max="${n}" value="${rA}" data-lab-slider="v6RA" class="lab-slider" />
              </div>
              <div class="lab-slider-item">
                <div class="lab-slider-head"><span>${rt('$r(B)$', true)}</span><span id="lab-v6-rb-val" class="lab-slider-val">${rB}</span></div>
                <input id="lab-v6-rb-input" type="range" min="0" max="${n}" value="${rB}" data-lab-slider="v6RB" class="lab-slider" />
              </div>
            </div>

            <div id="lab-v6-probe-output" class="lab-stack-xs">
              ${buildV6ProbeHTML()}
            </div>
          </div>

          <div class="lab-card lab-stack-sm">
            <div class="lab-eyebrow">秩不等式全景速查卡</div>
            <div class="lab-stack-xs">
              <div class="lab-subcard">${rt('**次可加性：**$r(A+B) \\le r(A) + r(B)$', true)}</div>
              <div class="lab-subcard">${rt('**并列分块：**$\\max(r(A),r(B)) \\le r(A,B) \\le r(A)+r(B)$', true)}</div>
              <div class="lab-subcard">${rt('**乘可逆阵：**$P,Q$ 可逆 $\\implies r(PAQ) = r(A)$', true)}</div>
              <div class="lab-subcard">${rt('**格拉姆保秩：**实阵 $r(A^TA)=r(AA^T)=r(A)$', true)}</div>
              <div class="lab-tip-box">${rt('**弗罗贝尼乌斯：**$r(AB)+r(BC) \\le r(B)+r(ABC)$', true)}</div>
            </div>
          </div>
        </div>

        <div class="lab-col-6 lab-card lab-stack-sm lab-sticky-col">
          <div class="lab-card-head is-bordered">
            <div>
              <div class="lab-eyebrow is-amber">分块矩阵“打洞”交互步进推演器</div>
              <h2 class="lab-h2">${esc(hole.title)}</h2>
              <p class="lab-sub">${rt(hole.goal, true)}</p>
            </div>
          </div>

          <div class="lab-chip-row">
            <button type="button" data-lab-patch='{"v6HoleId":"sylvester","v6HoleStep":0}' class="lab-tab-chip ${labState.v6HoleId === 'sylvester' ? 'is-brand' : ''}">1. 西尔维斯特</button>
            <button type="button" data-lab-patch='{"v6HoleId":"frobenius","v6HoleStep":0}' class="lab-tab-chip ${labState.v6HoleId === 'frobenius' ? 'is-brand' : ''}">2. 弗罗贝尼乌斯</button>
            <button type="button" data-lab-patch='{"v6HoleId":"schur","v6HoleStep":0}' class="lab-tab-chip ${labState.v6HoleId === 'schur' ? 'is-brand' : ''}">3. 舒尔补降阶</button>
          </div>

          <div class="lab-subcard lab-stack-sm">
            <div class="lab-card-head">
              <strong class="is-brand">${rt(hole.steps[stepIdx].label, true)}（第 ${stepIdx + 1} / ${hole.steps.length} 步）</strong>
              <div class="lab-chip-row">
                <button type="button" data-lab-patch='${JSON.stringify({ v6HoleStep: Math.max(0, stepIdx - 1) })}' ${stepIdx === 0 ? 'disabled' : ''} class="action-btn">← 上一步</button>
                <button type="button" data-lab-patch='${JSON.stringify({ v6HoleStep: Math.min(hole.steps.length - 1, stepIdx + 1) })}' ${stepIdx === hole.steps.length - 1 ? 'disabled' : ''} class="lab-primary-sm-btn">下一步 →</button>
                <button type="button" data-lab-patch='{"v6HoleStep":0}' class="action-btn">重置</button>
              </div>
            </div>
            <div class="lab-math-white">${rt(hole.steps[stepIdx].mat, false)}</div>
            <p class="lab-body">${rt(hole.steps[stepIdx].note, false)}</p>
          </div>
        </div>
      </div>
    `;
  }

  function buildV7ProbeOutputHTML() {
    const tr = labState.v7Trace;
    const k = labState.v7Power;
    const trPow = k === 1 ? 1 : Math.pow(tr, k - 1);
    const isZeroTr = tr === 0;

    return `
      <div class="lab-grid-2">
        <div class="lab-subcard">
          <div class="lab-eyebrow">幂次坍缩公式</div>
          <div class="lab-bold-line">${rt(`$A^{${k}} = (${tr})^{${k - 1}} A = ${trPow === 0 ? 'O' : `${trPow}A`}$`, true)}</div>
        </div>
        <div class="lab-subcard">
          <div class="lab-eyebrow">${rt('特征值谱（$n$ 阶）', true)}</div>
          <div class="lab-bold-line">${rt(`$\\{${tr},\\; 0,\\; \\dots,\\; 0\\}$`, true)}</div>
        </div>
        <div class="lab-subcard">
          <div class="lab-eyebrow">满足的零化多项式</div>
          <div class="lab-bold-line">${isZeroTr ? rt('$A^2 = O$（幂零阵！）', true) : rt(`$A(A - ${tr}E) = O$`, true)}</div>
        </div>
        <div class="${isZeroTr ? 'lab-pitfall-box' : 'lab-status-row is-green'}">
          <div class="lab-eyebrow">对角化诊断</div>
          <div class="lab-bold-line">${isZeroTr ? rt('$0$ 为 $n$ 重根但 $g=n-1 < n$，不可对角化！', true) : rt('$0$ 的重数与几何重数均为 $n-1$，必可对角化！', true)}</div>
        </div>
      </div>
    `;
  }

  function renderV7() {
    const et = labState.v7ElemType;
    const op = labState.v7OpMode;
    const pInfo = V7_P_MATS[et] || V7_P_MATS.add;
    const opInfo = (V7_OP_RESULTS[et] || V7_OP_RESULTS.add)[op] || V7_OP_RESULTS.add.PA;
    const tr = labState.v7Trace;
    const k = labState.v7Power;
    const isZeroTr = tr === 0;

    return `
      <div class="lab-grid-12">
        <div class="lab-col-6 lab-card lab-stack-sm">
          <div class="lab-card-head is-bordered">
            <div>
              <div class="lab-eyebrow is-brand">“左行右列”初等矩阵多维联动模拟器</div>
              <h2 class="lab-h2">看透左乘、右乘、相似、合同、逆阵与伴随阵联动</h2>
            </div>
          </div>

          <div class="lab-chip-row">
            ${Object.entries(V7_P_MATS)
              .map(
                ([key, item]) => `
              <button type="button" data-lab-patch='${JSON.stringify({ v7ElemType: key })}'
                class="lab-tab-chip ${et === key ? 'is-brand' : ''}">${rt(item.name, true)}</button>
            `
              )
              .join('')}
          </div>

          <div class="lab-chip-row">
            ${[
              { id: 'PA', label: '左乘 $PA$' },
              { id: 'AP', label: '右乘 $AP$' },
              { id: 'sim', label: '相似 $P^{-1}AP$' },
              { id: 'cong', label: '合同 $P^TAP$' },
              { id: 'inv', label: '逆阵 $(PA)^{-1}$' },
              { id: 'adj', label: '伴随 $(PA)^*$' },
            ]
              .map(
                (m) => `
              <button type="button" data-lab-patch='${JSON.stringify({ v7OpMode: m.id })}'
                class="lab-tab-chip ${op === m.id ? 'is-dark' : ''}">${rt(m.label, true)}</button>
            `
              )
              .join('')}
          </div>

          <div class="lab-subcard lab-math-center lab-stack-xs">
            <div class="lab-eyebrow">当前初等阵 ${rt(pInfo.name, true)}</div>
            <div class="lab-math-white">${rt(pInfo.mat, false)}</div>
            <div class="lab-inline-pair"><span>${rt(pInfo.inv, true)}</span><span>|</span><span>${rt(pInfo.trans, true)}</span></div>
          </div>

          <div class="lab-tip-box lab-stack-sm">
            <div class="lab-math-white">${rt(opInfo.res, false)}</div>
            <div class="lab-body">${rt(opInfo.msg, false)}</div>
          </div>
        </div>

        <div class="lab-col-6 lab-card lab-stack-sm lab-sticky-col">
          <div class="lab-card-head is-bordered">
            <div>
              <div class="lab-eyebrow is-amber">${rt('秩 1 矩阵 $A = \\alpha\\beta^T \\neq O$ 迹开关探针', true)}</div>
              <h2 class="lab-h2">${rt('滑动 $\\operatorname{tr}(A)=\\beta^T\\alpha$，观察生死警报灯与高次幂', true)}</h2>
            </div>
            <div id="lab-v7-lamp" class="lab-lamp-badge ${isZeroTr ? 'is-red' : 'is-green'}">
              ${isZeroTr ? '🔴 红灯：绝不可对角化！' : '🟢 绿灯：必可对角化'}
            </div>
          </div>

          <div class="lab-subcard lab-stack-sm">
            <div class="lab-slider-item">
              <div class="lab-slider-head">
                <span>${rt('迹 $\\operatorname{tr}(A) = \\beta^T\\alpha$', true)}</span>
                <div class="lab-chip-row">
                  <span id="lab-v7-tr-val" class="lab-slider-val">${tr}</span>
                  <button type="button" data-lab-patch='{"v7Trace":0}' class="lab-zero-btn">一键归零</button>
                </div>
              </div>
              <input id="lab-v7-tr-input" type="range" min="-3" max="5" value="${tr}" data-lab-slider="v7Trace" class="lab-slider" />
            </div>
            <div class="lab-slider-item">
              <div class="lab-slider-head">
                <span>${rt('幂次 $k$', true)}</span>
                <span id="lab-v7-pow-val" class="lab-slider-val">${k}</span>
              </div>
              <input id="lab-v7-pow-input" type="range" min="1" max="6" value="${k}" data-lab-slider="v7Power" class="lab-slider" />
            </div>
          </div>

          <div id="lab-v7-probe-output">
            ${buildV7ProbeOutputHTML()}
          </div>
        </div>
      </div>
    `;
  }

  function getFilteredV8Cues() {
    const q = labState.v8Query.trim().toLowerCase();
    return V8_CUES.filter((c) => {
      const matchCat = labState.v8Filter === 'all' || c.cat === labState.v8Filter;
      if (!matchCat) return false;
      if (!q) return true;
      return `${c.disguise} ${c.core} ${c.firstStep}`.toLowerCase().includes(q);
    });
  }

  function buildV8GridHTML(filtered) {
    if (!filtered.length) {
      return `<div class="lab-card lab-empty-box">没有找到匹配的暗语，试试缩短关键词或切换分类。</div>`;
    }
    return `
      <div class="lab-grid-2">
        ${filtered
          .map((item) => {
            const isHidden = labState.v8BlindMode && !labState.v8RevealedIds[item.id];
            return `
            <div class="lab-card lab-cue-card">
              <div class="lab-cue-top">
                ${badgeHTML(item.cat)}
                <div class="lab-cue-actions">
                  ${
                    item.nodeId
                      ? `<button type="button" class="lab-cue-kb-btn" data-lab-open-l3="${esc(item.nodeId)}" title="打开知识库 L3 严谨证明">📖 L3</button>`
                      : ''
                  }
                  ${
                    item.triggerId
                      ? `<button type="button" class="lab-cue-kb-btn" data-lab-open-trig="${esc(item.triggerId)}" title="在题眼反查台查看 4 模块条件反射">🎯 题眼</button>`
                      : ''
                  }
                  <button type="button" class="lab-cue-jump-btn" data-lab-jump-cue="${esc(item.id)}">定位逻辑网 →</button>
                </div>
              </div>
              <div class="lab-cue-disguise">“${rt(item.disguise, false)}”</div>
              ${
                isHidden
                  ? `<button type="button" data-lab-reveal-cue="${esc(item.id)}" class="lab-reveal-step-btn">
                      🙈 先在脑中默想翻译与起手第一步，点击揭晓答案
                    </button>`
                  : `
                  <div class="lab-tip-box">
                    <span class="lab-bold-line is-brand">底层本质：</span><span>${rt(item.core, false)}</span>
                  </div>
                  <div class="lab-body">
                    <strong>起手第一步：</strong>${rt(item.firstStep, false)}
                  </div>
                `
              }
            </div>
          `;
          })
          .join('')}
      </div>
    `;
  }

  function renderV8() {
    const filtered = getFilteredV8Cues();
    const cats = [
      { id: 'all', label: `全部 (${V8_CUES.length})` },
      { id: 'det', label: '行列式与伴随' },
      { id: 'matrix', label: '矩阵与三等价' },
      { id: 'vector', label: '向量组' },
      { id: 'system', label: '方程组暗道' },
      { id: 'eigen', label: '特征值与多项式' },
      { id: 'quad', label: '正交与二次型' },
      { id: 'adv', label: '打洞/初等/秩1' },
    ];

    return `
      <div class="lab-v8-split">
        <aside class="lab-v8-sidebar lab-card lab-stack-sm" aria-label="36 条题眼速查筛选栏">
          <div class="lab-card-head">
            <strong class="lab-h3">⚡ 36 条题眼速查</strong>
            <span class="lab-muted-sm">匹配 <strong id="lab-v8-count">${filtered.length}</strong> 条</span>
          </div>
          <div class="lab-search-wrap">
            <input
              id="lab-v8-search"
              type="text"
              value="${esc(labState.v8Query)}"
              placeholder="搜暗语（AB=O、同解、秩1…）"
              class="lab-search-input"
            />
            <button id="lab-v8-clear" type="button" data-lab-action="clear-v8-search" class="lab-search-clear ${labState.v8Query ? '' : 'hidden'}" aria-label="清空搜索">✕</button>
          </div>
          <button type="button" data-lab-action="toggle-v8-blind" class="lab-blind-btn ${labState.v8BlindMode ? 'is-active' : ''}">
            ${labState.v8BlindMode ? '🙈 盲测中（点卡揭晓）' : '👁️ 开启盲测自查'}
          </button>
          <div class="lab-v8-cats" role="group" aria-label="题眼分类筛选">
            ${cats
              .map(
                (c) => `
              <button type="button" data-lab-patch='${JSON.stringify({ v8Filter: c.id })}'
                class="lab-v8-cat-btn ${labState.v8Filter === c.id ? 'is-brand' : ''}">${esc(c.label)}</button>
            `
              )
              .join('')}
          </div>
        </aside>

        <div class="lab-v8-main" id="lab-v8-results">${buildV8GridHTML(filtered)}</div>
      </div>
    `;
  }

  // =========================================================
  // SHELL RENDER & EVENT DELEGATION
  // =========================================================
  function renderQuickCues(targetEl) {
    const host = targetEl || cuesHost;
    if (!host) return;
    cuesHost = host;
    host.innerHTML = renderV8();
    math(host);
  }

  function bindQuickCuesEvents(host) {
    if (!host || host.dataset.labCuesBound === '1') return;
    host.dataset.labCuesBound = '1';

    host.addEventListener('click', (e) => {
      const patchEl = e.target.closest('[data-lab-patch]');
      if (patchEl) {
        try {
          const patch = JSON.parse(patchEl.dataset.labPatch);
          Object.assign(labState, patch);
          renderQuickCues(host);
        } catch (_) {}
        return;
      }

      const actEl = e.target.closest('[data-lab-action]');
      if (actEl) {
        const act = actEl.dataset.labAction;
        if (act === 'toggle-v8-blind') {
          labState.v8BlindMode = !labState.v8BlindMode;
          labState.v8RevealedIds = {};
          renderQuickCues(host);
        } else if (act === 'clear-v8-search') {
          labState.v8Query = '';
          const inp = document.getElementById('lab-v8-search');
          if (inp) inp.value = '';
          refreshV8Results();
        }
        return;
      }

      const revealCue = e.target.closest('[data-lab-reveal-cue]');
      if (revealCue) {
        labState.v8RevealedIds[revealCue.dataset.labRevealCue] = true;
        refreshV8Results();
        return;
      }

      const jumpCue = e.target.closest('[data-lab-jump-cue]');
      if (jumpCue) {
        const cue = V8_CUES.find((c) => c.id === jumpCue.dataset.labJumpCue);
        if (cue && cue.jump) {
          const { tab, ...rest } = cue.jump;
          if (bridge && typeof bridge.openLab === 'function') {
            bridge.openLab(tab, rest);
          } else {
            openTab(tab, rest);
          }
          toast('已定位至交互逻辑网对应实验室');
        }
        return;
      }

      const openL3 = e.target.closest('[data-lab-open-l3]');
      if (openL3 && bridge && typeof bridge.openL3 === 'function') {
        bridge.openL3(openL3.dataset.labOpenL3);
        return;
      }

      const openTrig = e.target.closest('[data-lab-open-trig]');
      if (openTrig && bridge && typeof bridge.openTrigger === 'function') {
        bridge.openTrigger(openTrig.dataset.labOpenTrig);
      }
    });

    host.addEventListener('input', (e) => {
      if (e.target && e.target.id === 'lab-v8-search') {
        labState.v8Query = e.target.value;
        refreshV8Results();
      }
    });
  }

  function mountQuickCues(hostEl) {
    if (!hostEl) return;
    cuesHost = hostEl;
    bindQuickCuesEvents(hostEl);
    renderQuickCues(hostEl);
  }

  function setQuickCuesState(patch) {
    if (!patch || typeof patch !== 'object') return;
    if (typeof patch.v8Query === 'string') labState.v8Query = patch.v8Query;
    if (typeof patch.v8Filter === 'string') labState.v8Filter = patch.v8Filter;
    if (typeof patch.v8BlindMode === 'boolean') labState.v8BlindMode = patch.v8BlindMode;
    if (patch.v8RevealedIds && typeof patch.v8RevealedIds === 'object') {
      labState.v8RevealedIds = { ...patch.v8RevealedIds };
    }
    if (cuesHost && document.body.contains(cuesHost)) {
      renderQuickCues(cuesHost);
    }
  }

  function render() {
    const pane = document.getElementById('view-lab');
    if (!pane) return;

    const map = {
      v1: renderV1,
      v2: renderV2,
      v3: renderV3,
      v4: renderV4,
      v5: renderV5,
      v6: renderV6,
      v7: renderV7,
    };
    const renderBody = map[labState.activeTab] || renderV1;

    pane.innerHTML = `
      <div class="lab-shell">
        <div class="lab-header-bar">
          <div class="lab-subtabs" role="tablist" aria-label="交互逻辑网 7 大专题实验">
            ${TABS.map(
              (t, idx) => `
              <button type="button" role="tab" aria-selected="${labState.activeTab === t.id ? 'true' : 'false'}"
                data-lab-tab="${t.id}"
                class="lab-subtab ${labState.activeTab === t.id ? 'is-active' : ''}">
                <span class="lab-subtab-num">${idx + 1}.</span>
                <span>${esc(t.label)}</span>
                <span class="lab-subtab-short">${esc(t.short)}</span>
              </button>
            `
            ).join('')}
          </div>
          <div class="lab-quick-jump">
            <input id="lab-header-cue-input" type="text" class="lab-quick-input" placeholder="快搜暗语直达 36 条速查…" aria-label="快搜暗语直达 36 条速查" />
            <button type="button" id="lab-header-cue-btn" class="lab-primary-sm-btn">反查</button>
          </div>
        </div>

        <div class="lab-stage" id="lab-stage">
          ${renderBody()}
          ${renderLinkageFooter(labState.activeTab)}
        </div>
      </div>
    `;

    math(pane);
  }

  function bindLabEvents() {
    if (bound) return;
    const pane = document.getElementById('view-lab');
    if (!pane) return;
    bound = true;

    pane.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('[data-lab-tab]');
      if (tabBtn) {
        openTab(tabBtn.dataset.labTab);
        return;
      }

      if (e.target.closest('#lab-header-cue-btn')) {
        const inp = document.getElementById('lab-header-cue-input');
        const query = (inp && inp.value) || '';
        if (bridge && typeof bridge.openQuickCues === 'function') {
          bridge.openQuickCues(query, 'all');
        }
        return;
      }

      const patchEl = e.target.closest('[data-lab-patch]');
      if (patchEl) {
        try {
          const patch = JSON.parse(patchEl.dataset.labPatch);
          Object.assign(labState, patch);
          render();
        } catch (_) {}
        return;
      }

      const signBtn = e.target.closest('[data-lab-sign-idx]');
      if (signBtn) {
        const idx = Number(signBtn.dataset.labSignIdx);
        const val = Number(signBtn.dataset.labSignVal);
        const next = [...labState.v5Signs];
        next[idx] = val;
        labState.v5Signs = next;
        render();
        return;
      }

      const actEl = e.target.closest('[data-lab-action]');
      if (actEl) {
        const act = actEl.dataset.labAction;
        if (act === 'toggle-v2-sym') {
          labState.v2Symmetric = !labState.v2Symmetric;
          render();
          toast(labState.v2Symmetric ? '已开启实对称特权：相似 ⇒ 合同！' : '已切回一般方阵');
        } else if (act === 'toggle-v3-selftest') {
          labState.v3SelfTest = !labState.v3SelfTest;
          labState.v3RevealedSteps = labState.v3SelfTest ? 0 : 99;
          render();
        } else if (act === 'select-v3-chain') {
          labState.v3Chain = actEl.dataset.chain || 'A';
          labState.v3RevealedSteps = labState.v3SelfTest ? 0 : 99;
          render();
        } else if (act === 'toggle-v8-blind') {
          labState.v8BlindMode = !labState.v8BlindMode;
          labState.v8RevealedIds = {};
          render();
        } else if (act === 'clear-v8-search') {
          labState.v8Query = '';
          const inp = document.getElementById('lab-v8-search');
          if (inp) inp.value = '';
          refreshV8Results();
        }
        return;
      }

      const revealCue = e.target.closest('[data-lab-reveal-cue]');
      if (revealCue) {
        labState.v8RevealedIds[revealCue.dataset.labRevealCue] = true;
        refreshV8Results();
        return;
      }

      const jumpCue = e.target.closest('[data-lab-jump-cue]');
      if (jumpCue) {
        const cue = V8_CUES.find((c) => c.id === jumpCue.dataset.labJumpCue);
        if (cue && cue.jump) {
          const { tab, ...rest } = cue.jump;
          openTab(tab, rest);
          toast('已定位至对应逻辑网视图');
        }
        return;
      }

      const openL3 = e.target.closest('[data-lab-open-l3]');
      if (openL3 && bridge && typeof bridge.openL3 === 'function') {
        bridge.openL3(openL3.dataset.labOpenL3);
        return;
      }

      const openTrig = e.target.closest('[data-lab-open-trig]');
      if (openTrig && bridge && typeof bridge.openTrigger === 'function') {
        bridge.openTrigger(openTrig.dataset.labOpenTrig);
        return;
      }

      const openMl = e.target.closest('[data-lab-open-ml]');
      if (openMl && bridge && typeof bridge.openMainline === 'function') {
        bridge.openMainline(openMl.dataset.labOpenMl, openMl.dataset.labOpenBranch || undefined);
      }
    });

    pane.addEventListener('keydown', (e) => {
      if (e.target && e.target.id === 'lab-header-cue-input' && e.key === 'Enter') {
        e.preventDefault();
        if (bridge && typeof bridge.openQuickCues === 'function') {
          bridge.openQuickCues(e.target.value || '', 'all');
        }
      }
    });

    pane.addEventListener('input', (e) => {
      const target = e.target;
      if (!target) return;

      if (target.id === 'lab-v8-search') {
        labState.v8Query = target.value;
        refreshV8Results();
        return;
      }

      const sliderKey = target.dataset.labSlider;
      if (sliderKey) {
        const val = Number(target.value);
        if (sliderKey === 'v6N') {
          labState.v6N = val;
          labState.v6RA = Math.min(labState.v6RA, val);
          labState.v6RB = Math.min(labState.v6RB, val);
          const nVal = document.getElementById('lab-v6-n-val');
          const raVal = document.getElementById('lab-v6-ra-val');
          const rbVal = document.getElementById('lab-v6-rb-val');
          const raInp = document.getElementById('lab-v6-ra-input');
          const rbInp = document.getElementById('lab-v6-rb-input');
          if (nVal) nVal.textContent = String(val);
          if (raVal) raVal.textContent = String(labState.v6RA);
          if (rbVal) rbVal.textContent = String(labState.v6RB);
          if (raInp) { raInp.max = String(val); raInp.value = String(labState.v6RA); }
          if (rbInp) { rbInp.max = String(val); rbInp.value = String(labState.v6RB); }
          refreshV6Probe();
        } else if (sliderKey === 'v6RA' || sliderKey === 'v6RB') {
          labState[sliderKey] = val;
          const el = document.getElementById(sliderKey === 'v6RA' ? 'lab-v6-ra-val' : 'lab-v6-rb-val');
          if (el) el.textContent = String(val);
          refreshV6Probe();
        } else if (sliderKey === 'v7Trace' || sliderKey === 'v7Power') {
          labState[sliderKey] = val;
          const el = document.getElementById(sliderKey === 'v7Trace' ? 'lab-v7-tr-val' : 'lab-v7-pow-val');
          if (el) el.textContent = String(val);
          refreshV7Probe();
        }
      }
    });
  }

  function refreshV6Probe() {
    const box = document.getElementById('lab-v6-probe-output');
    if (!box) return;
    box.innerHTML = buildV6ProbeHTML();
    math(box);
  }

  function refreshV7Probe() {
    const box = document.getElementById('lab-v7-probe-output');
    const lamp = document.getElementById('lab-v7-lamp');
    if (lamp) {
      const isZero = labState.v7Trace === 0;
      lamp.className = `lab-lamp-badge ${isZero ? 'is-red' : 'is-green'}`;
      lamp.textContent = isZero ? '🔴 红灯警报：绝不可相似对角化！' : '🟢 绿灯通行：必可相似对角化';
    }
    if (!box) return;
    box.innerHTML = buildV7ProbeOutputHTML();
    math(box);
  }

  function refreshV8Results() {
    const filtered = getFilteredV8Cues();
    const box = document.getElementById('lab-v8-results');
    const countEl = document.getElementById('lab-v8-count');
    const clearBtn = document.getElementById('lab-v8-clear');
    if (countEl) countEl.textContent = String(filtered.length);
    if (clearBtn) clearBtn.classList.toggle('hidden', !labState.v8Query);
    if (box) {
      box.innerHTML = buildV8GridHTML(filtered);
      math(box);
    }
  }

  // =========================================================
  // PUBLIC API
  // =========================================================
  function init(appBridge) {
    bridge = appBridge || {};
    if (bridge.initialTab && TABS.some((t) => t.id === bridge.initialTab)) {
      labState.activeTab = bridge.initialTab;
    }
    bindLabEvents();
  }

  function openTab(tabId, patch) {
    if (tabId === 'v8') {
      if (bridge && typeof bridge.openQuickCues === 'function') {
        bridge.openQuickCues(patch && patch.v8Query, patch && patch.v8Filter);
      }
      return;
    }
    if (tabId && TABS.some((t) => t.id === tabId)) {
      labState.activeTab = tabId;
    }
    if (patch && typeof patch === 'object') {
      Object.assign(labState, patch);
    }
    if (bridge && typeof bridge.onTabChange === 'function') {
      bridge.onTabChange(labState.activeTab);
    }
    render();
    const stage = document.getElementById('main-stage');
    if (stage) stage.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function getSearchEntries() {
    const entries = [];
    TABS.forEach((t, idx) => {
      entries.push({
        kind: 'lab',
        id: `lab_tab_${t.id}`,
        tab: t.id,
        patch: null,
        badge: `逻辑网 ${idx + 1}`,
        title: `${t.label}（${t.short}）`,
        sub: '交互实验室',
        searchText: `${t.label} ${t.short} ${t.keywords.join(' ')}`.toLowerCase(),
      });
    });
    V8_CUES.forEach((c) => {
      entries.push({
        kind: 'lab',
        id: `lab_cue_${c.id}`,
        tab: c.jump.tab,
        patch: Object.fromEntries(Object.entries(c.jump).filter(([k]) => k !== 'tab')),
        badge: (CHAPTER_STYLES[c.cat] || CHAPTER_STYLES.matrix).name,
        title: c.disguise,
        sub: `暗语直达 ${c.jump.tab.toUpperCase()}`,
        searchText: `${c.disguise} ${c.core} ${c.firstStep}`.toLowerCase(),
      });
    });
    return entries;
  }

  function getNodeLabEntry(nodeId) {
    return NODE_TO_LAB[nodeId] || null;
  }

  function getTriggerLabEntry(triggerId) {
    return TRIGGER_TO_LAB[triggerId] || null;
  }

  window.LA_LOGIC_LAB = {
    init,
    render,
    openTab,
    mountQuickCues,
    renderQuickCues,
    setQuickCuesState,
    getState: () => ({ ...labState }),
    getSearchEntries,
    getNodeLabEntry,
    getTriggerLabEntry,
  };
})();

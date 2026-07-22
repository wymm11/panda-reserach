(function () {
  "use strict";

  const STORAGE_KEY = "ai-market-vercel-demo-v1";
  const THEME_KEY = "ai-market-demo-theme-v1";
  const DAY_MS = 86_400_000;
  const modeLabels = { fast: "快速", standard: "标准", deep: "深度" };
  const modeDurations = { fast: 1300, standard: 2100, deep: 2900 };

  const sourcePool = [
    {
      id: "S1",
      title: "SK Hynix 2026Q1 财报：HBM市占56.4%",
      publisher: "SK Hynix Investor Relations",
      publishedAt: "2026-04",
      kind: "web",
      sourceLevel: "L1",
      excerpt: "SK Hynix 2026Q1营收356亿美元，营业利润同比+60.3%，HBM季度市占56.4%，韩国半导体出口+199.5%。公司市值超越三星成为韩国市值第一。",
    },
    {
      id: "S2",
      title: "TrendForce: Q3 2026存储芯片合约价调查",
      publisher: "TrendForce",
      publishedAt: "2026-07-03",
      kind: "web",
      sourceLevel: "L2",
      excerpt: "Q3 2026常规DRAM合约价环比+13-18%、NAND+10-15%，涨速较前季明显放缓。服务器DRAM受LTA锁定，Client SSD因OEM库存高企议价拉长。AI推理需求仍是NAND主要驱动力。",
    },
    {
      id: "S3",
      title: "Goldman Sachs: AI内存短缺延续至2028年",
      publisher: "Goldman Sachs Insights",
      publishedAt: "2026-06",
      kind: "web",
      sourceLevel: "L2",
      excerpt: "高盛预测2026年AI将消耗超50% DRAM产能，DRAM-NAND-HBM超级周期才刚开始。AI内存需求24倍增长，但供给五年才翻倍，短缺预计延续至2028年。",
    },
    {
      id: "S4",
      title: "Micron FY26 Q2: 营收创历史新高，Capex上调",
      publisher: "Micron Investor Relations",
      publishedAt: "2026-03",
      kind: "web",
      sourceLevel: "L1",
      excerpt: "Micron FY26 Q2营收238.6亿美元(YoY+196%)，毛利率75%，EPS超预期39%。FY26资本开支上调至超250亿美元，HBM 2026年已售罄。",
    },
    {
      id: "S5",
      title: "Morgan Stanley: 内存价格可能在Q4 2026见顶",
      publisher: "Morgan Stanley Research",
      publishedAt: "2026-07-17",
      kind: "web",
      sourceLevel: "L2",
      excerpt: "大摩预警内存价格可能在今年第四季度见顶，AI资本开支增速放缓和消费端需求走弱是主要风险因素。建议关注库存变化和供给端扩产节奏。",
    },
    {
      id: "S6",
      title: "Samsung Q2 2026: 利润同比+1810%",
      publisher: "Samsung Electronics IR",
      publishedAt: "2026-07",
      kind: "web",
      sourceLevel: "L1",
      excerpt: "三星Q2 2026利润同比+1810%，常规DRAM利润反超HBM。HBM4良率约70%加速追赶，与SK Hynix的HBM4E份额差距2027年或缩至5个百分点。",
    },
    {
      id: "S7",
      title: "潘大团队存储行业投研框架",
      publisher: "潘大团队历史资料",
      publishedAt: "历史资料",
      kind: "knowledge",
      excerpt: "存储周期判断需区分IDM原厂、IDH设计厂和模组厂的商业模式差异。先判断需求处于训练、云推理还是端侧阶段，再检查产能、价格、需求、库存和良率五个维度。",
    },
    {
      id: "S8",
      title: "TrendForce: HBM市场份额全景分析",
      publisher: "TrendForce",
      publishedAt: "2026-06",
      kind: "web",
      sourceLevel: "L2",
      excerpt: "2026年HBM市场份额：SK Hynix约52%领跑，三星约33%份额承压，Micron约15%从20%提升。HBM4良率竞赛加速，三巨头全部通过Nvidia Vera Rubin认证。",
    },
    {
      id: "S9",
      title: "Bank of America: AI五年创造1万亿美元芯片需求",
      publisher: "Bank of America Institute",
      publishedAt: "2026-06",
      kind: "web",
      sourceLevel: "L2",
      excerpt: "美银预测未来5年AI将创造新增1万亿美元芯片销售额。AI数据中心资本开支持续扩张，通用服务器出货量预计2027年前保持强劲，RDIMM仍是Agentic AI主要内存平台。",
    },
    {
      id: "S10",
      title: "潘大团队周期判断方法论",
      publisher: "潘大团队历史资料",
      publishedAt: "历史资料",
      kind: "knowledge",
      excerpt: "先判断需求是短期补库还是终端真实增长，再用库存、价格和供给响应做交叉验证。单一价格信号不足以确认完整周期。供需周期按因果链判断：需求→库存与交期→价格→资本开支→新产能→供需再平衡。",
    },
  ];

  const referenceSlots = ["K1", "K2", "W1", "W2"];
  let activeSources = [];
  let sourceMap = {};

  function daysAgo(days, hours) {
    return new Date(Date.now() - days * DAY_MS - hours * 3_600_000).toISOString();
  }

  function getDefaultConversations() {
    return [
      { id: "storage-cycle", title: "存储周期的关键验证指标", lastActivityAt: daysAgo(0, 1), draft: false },
      { id: "nvidia-earnings", title: "英伟达财报后的长期逻辑", lastActivityAt: daysAgo(1, 3), draft: false },
      { id: "industry-framework", title: "如何判断一个行业进入上行周期", lastActivityAt: daysAgo(5, 2), draft: false },
      { id: "valuation-discipline", title: "高成长公司的估值纪律", lastActivityAt: daysAgo(19, 4), draft: false },
    ];
  }

  function loadState() {
    const fallback = getDefaultConversations();
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!parsed || !Array.isArray(parsed.conversations)) throw new Error("invalid state");
      const conversations = parsed.conversations
        .filter((item) => item && typeof item.id === "string" && typeof item.title === "string")
        .map((item) => ({
          id: item.id,
          title: item.title.slice(0, 40),
          lastActivityAt: item.lastActivityAt || new Date().toISOString(),
          draft: Boolean(item.draft),
        }));
      return {
        conversations,
        activeId: conversations.some((item) => item.id === parsed.activeId)
          ? parsed.activeId
          : conversations[0]?.id || null,
      };
    } catch (_) {
      return { conversations: fallback, activeId: fallback[0].id };
    }
  }

  const storedState = loadState();
  const state = {
    conversations: storedState.conversations,
    activeId: storedState.activeId,
    editingId: null,
    query: "",
    mode: "standard",
    isRunning: false,
    runTimers: [],
  };

  const elements = {
    historyPanel: document.querySelector("#historyPanel"),
    sourcePanel: document.querySelector("#sourcePanel"),
    drawerScrim: document.querySelector("#drawerScrim"),
    conversationGroups: document.querySelector("#conversationGroups"),
    conversationSearch: document.querySelector("#conversationSearch"),
    sourcePreviewList: document.querySelector("#sourcePreviewList"),
    sourceDialog: document.querySelector("#sourceDialog"),
    sourceDialogTitle: document.querySelector("#sourceDialogTitle"),
    sourceDialogMeta: document.querySelector("#sourceDialogMeta"),
    sourceDialogExcerpt: document.querySelector("#sourceDialogExcerpt"),
    themeToggleBtns: document.querySelectorAll(".theme-toggle-btn"),
    themeColor: document.querySelector('meta[name="theme-color"]'),
    previewBanner: document.querySelector("#previewBanner"),
    previewText: document.querySelector("#previewText"),
    runProgress: document.querySelector("#runProgress"),
    progressBar: document.querySelector("#runProgress span"),
    modeSummary: document.querySelector("#modeSummary"),
    timeSummary: document.querySelector("#timeSummary"),
    validationSummary: document.querySelector("#validationSummary"),
    emptyResearch: document.querySelector("#emptyResearch"),
    answerDocument: document.querySelector("#answerDocument"),
    answerTitle: document.querySelector("#answer-title"),
    composer: document.querySelector("#researchComposer"),
    question: document.querySelector("#researchQuestion"),
    sendButton: document.querySelector("#sendButton"),
    sendIconUse: document.querySelector("#sendButton use"),
    composerHelper: document.querySelector("#composerHelper"),
    toastRegion: document.querySelector("#toastRegion"),
    userMenu: document.querySelector("#userMenu"),
  };

  function icon(name) {
    return `<svg aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>'"]/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "'": "&#039;",
      '"': "&quot;",
    })[character]);
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        conversations: state.conversations,
        activeId: state.activeId,
      }));
    } catch (_) {}
  }

  function toast(message) {
    const node = document.createElement("div");
    node.className = "toast";
    node.textContent = message;
    elements.toastRegion.append(node);
    window.setTimeout(() => {
      node.classList.add("is-leaving");
      window.setTimeout(() => node.remove(), 180);
    }, 2500);
  }

  function groupConversations(conversations) {
    const groups = [
      { label: "今天", items: [] },
      { label: "近7天", items: [] },
      { label: "近30天", items: [] },
    ];
    conversations.forEach((conversation) => {
      const ageDays = Math.max(0, Math.floor((Date.now() - new Date(conversation.lastActivityAt).getTime()) / DAY_MS));
      if (ageDays >= 30) return;
      groups[ageDays < 1 ? 0 : ageDays < 7 ? 1 : 2].items.push(conversation);
    });
    return groups.filter((group) => group.items.length > 0);
  }

  function conversationMarkup(conversation) {
    const active = conversation.id === state.activeId;
    if (state.editingId === conversation.id) {
      return `<li data-active="${active}">
        <form class="rename-form" data-conversation-id="${escapeHtml(conversation.id)}">
          <label class="sr-only" for="rename-${escapeHtml(conversation.id)}">会话标题</label>
          <input id="rename-${escapeHtml(conversation.id)}" value="${escapeHtml(conversation.title)}" maxlength="40" autocomplete="off" />
          <button type="submit" aria-label="保存标题">${icon("check")}</button>
          <button type="button" class="rename-cancel" aria-label="取消重命名">${icon("x")}</button>
        </form>
      </li>`;
    }
    return `<li data-active="${active}">
      <button class="conversation-link" data-action="select" data-id="${escapeHtml(conversation.id)}" type="button" ${active ? 'aria-current="page"' : ""}>
        <span>${escapeHtml(conversation.title)}</span><small>潘大团队 AI 投研分身</small>
      </button>
      <details class="conversation-menu">
        <summary aria-label="管理会话：${escapeHtml(conversation.title)}">${icon("more")}</summary>
        <div>
          <button class="rename-trigger" data-id="${escapeHtml(conversation.id)}" type="button">${icon("pencil")}重命名</button>
          <button class="delete-trigger" data-id="${escapeHtml(conversation.id)}" type="button">${icon("trash")}删除</button>
        </div>
      </details>
    </li>`;
  }

  function renderConversations() {
    const query = state.query.trim().toLocaleLowerCase("zh-CN");
    const filtered = query
      ? state.conversations.filter((item) => item.title.toLocaleLowerCase("zh-CN").includes(query))
      : state.conversations;
    const groups = groupConversations(filtered);
    if (!groups.length) {
      elements.conversationGroups.innerHTML = '<div class="empty-history"><strong>没有匹配的会话</strong><span>尝试其他标题或问题关键词。</span></div>';
      return;
    }
    elements.conversationGroups.innerHTML = groups.map((group) => `
      <section><h2>${group.label}</h2><ul>${group.items.map(conversationMarkup).join("")}</ul></section>
    `).join("");
  }

  function selectRandomSources() {
    const count = 2 + Math.floor(Math.random() * 5);
    const shuffled = [...sourcePool].sort(() => Math.random() - 0.5);
    activeSources = shuffled.slice(0, count);
    sourceMap = {};
    referenceSlots.forEach((slot, i) => {
      sourceMap[slot] = activeSources[i % count].id;
    });
  }

  function updateSourceReferences() {
    document.querySelectorAll(".source-reference").forEach((btn) => {
      if (!btn.dataset.originalSlot) btn.dataset.originalSlot = btn.dataset.sourceId;
      const newId = sourceMap[btn.dataset.originalSlot];
      if (newId) {
        btn.dataset.sourceId = newId;
        btn.textContent = newId;
      }
    });
  }

  const defaultAnswerHtml = elements.answerDocument.innerHTML;

  const answerTemplates = {
    "当前存储周期最值得跟踪的三个变量是什么？": defaultAnswerHtml,
    "如何区分短期补库与终端真实需求？": `<header class="answer-title-block"><p class="answer-kicker">结构化研究回答</p><h1 id="answer-title">如何区分短期补库与终端真实需求</h1><div class="answer-meta-row"><span class="semantic-badge" data-tone="info"><svg><use href="#i-circle-dot"></use></svg>需求分化</span><span>按潘大团队投研体系推演</span><span id="sourceCount">4项采用来源</span></div></header><section class="conclusion-callout" data-tone="info"><div class="conclusion-status"><svg><use href="#i-check"></use></svg><span>结论先行</span><small>AI驱动属真实需求，消费级涨价含补库成分</small></div><p>当前存储价格反弹中，AI驱动的HBM、服务器DRAM和企业级SSD属于终端结构性需求；但消费级DRAM和Client SSD涨价更多受AI排产挤压产能和OEM渠道补库驱动，终端出货量并未同步走强。区分两者需跟踪原厂出货结构、渠道库存天数和终端出货量三个维度的交叉验证。</p><span class="source-reference-list" aria-label="引用来源"><button class="source-reference" data-source-id="K1" type="button">K1</button><button class="source-reference" data-source-id="K2" type="button">K2</button><button class="source-reference" data-source-id="W1" type="button">W1</button><button class="source-reference" data-source-id="W2" type="button">W2</button></span></section><section class="research-section"><header class="section-heading"><span class="section-icon"><svg><use href="#i-circle-dot"></use></svg></span><div><p>区分补库与真实需求的三个维度</p><h2>关键变量</h2></div></header><div class="key-variable-grid"><article class="variable-card"><p>渠道库存位置</p><strong>PC端高企</strong><span>TrendForce显示PC OEM在H1 2026激进建库存，Client SSD因OEM库存高企议价拉长，对涨价接受度下降——补库驱动特征明显。</span><span class="source-reference-list"><button class="source-reference" data-source-id="K2" type="button">K2</button></span></article><article class="variable-card"><p>终端出货量</p><strong>结构性分化</strong><span>AI服务器出货持续增长支撑HBM和企业级SSD真实需求；但PC和手机出货量未见显著回暖，消费级存储涨价缺乏终端支撑。</span><span class="source-reference-list"><button class="source-reference" data-source-id="K1" type="button">K1</button><button class="source-reference" data-source-id="W1" type="button">W1</button></span></article><article class="variable-card"><p>原厂出货结构</p><strong>AI优先排产</strong><span>SK Hynix HBM市占56.4%、Micron HBM 2026售罄，原厂将产能优先分配给AI相关产品，挤压消费级产能造成结构性涨价而非需求驱动。</span><span class="source-reference-list"><button class="source-reference" data-source-id="W2" type="button">W2</button></span></article></div></section><section class="research-section"><header class="section-heading"><span class="section-icon"><svg><use href="#i-file"></use></svg></span><div><p>事实与推演分开呈现</p><h2>事实依据</h2></div></header><div class="facts-table" role="table" aria-label="事实依据"><div class="facts-row" role="row"><span class="facts-index">01</span><p>TrendForce Q3调查：Client SSD因OEM库存高企议价拉长，NAND wafer涨价大幅收敛——消费端补库驱动的涨价正在见顶。</p><span><span class="source-reference-list"><button class="source-reference" data-source-id="K2" type="button">K2</button><button class="source-reference" data-source-id="W2" type="button">W2</button></span></span></div><div class="facts-row" role="row"><span class="facts-index">02</span><p>Micron FY26 Q2营收238.6亿美元YoY+196%，HBM 2026年已售罄——AI相关需求属于终端真实增长，与消费级补库性质不同。</p><span><span class="source-reference-list"><button class="source-reference" data-source-id="W1" type="button">W1</button></span></span></div></div></section><section class="research-section"><header class="section-heading"><span class="section-icon"><svg><use href="#i-file"></use></svg></span><div><p>历史资料与当前适用性</p><h2>潘大团队历史研究</h2></div></header><div class="analysis-copy"><p>潘大团队历史框架强调：先判断需求是短期补库还是终端真实增长，再用库存、价格和供给响应做交叉验证。供需周期按因果链判断：需求→库存与交期→价格→资本开支→新产能→供需再平衡。当前AI驱动的HBM和企业级SSD需求属于结构性增长，但消费级DRAM和Client SSD涨价受产能挤压和渠道补库驱动，终端需求并未同步走强。</p><span class="source-reference-list"><button class="source-reference" data-source-id="K1" type="button">K1</button><button class="source-reference" data-source-id="K2" type="button">K2</button></span></div></section><section class="research-section"><header class="section-heading"><span class="section-icon"><svg><use href="#i-arrow-right"></use></svg></span><div><p>区分补库与真实需求的三步验证法</p><h2>方法论分析</h2></div></header><div class="analysis-copy"><p>第一步看出货量：原厂HBM和服务器DRAM出货量增长是终端需求，消费级出货量停滞但价格涨是补库驱动。第二步看库存：渠道库存下降且终端出货增长是真实需求，渠道库存上升且价格涨是补库信号。第三步看持续性：补库驱动的涨价通常2-3个季度见顶，终端需求支撑的涨价可持续4个季度以上。当前消费级存储已出现出货量停滞+渠道库存上升+价格涨的组合，补库特征明显。</p><span class="source-reference-list"><button class="source-reference" data-source-id="K1" type="button">K1</button><button class="source-reference" data-source-id="W1" type="button">W1</button><button class="source-reference" data-source-id="W2" type="button">W2</button></span></div></section><section class="research-section"><header class="section-heading"><span class="section-icon"><svg><use href="#i-eye"></use></svg></span><div><p>条件变化，而不是点位预测</p><h2>情景分析</h2></div></header><div class="scenario-grid"><article class="scenario-card"><div class="scenario-title"><span>01</span><h3>乐观</h3></div><ul><li>AI需求扩散至通用服务器</li><li>消费端需求回暖</li><li>补库与真实需求共振</li></ul><p>价格上行周期延续，消费级存储从补库驱动切换为终端需求驱动，涨价可持续性显著提高。</p><span class="source-reference-list"><button class="source-reference" data-source-id="K1" type="button">K1</button><button class="source-reference" data-source-id="W1" type="button">W1</button></span></article><article class="scenario-card"><div class="scenario-title"><span>02</span><h3>基准</h3></div><ul><li>AI需求强劲但消费分化</li><li>补库驱动的消费级涨价Q4见顶</li><li>AI相关品类维持高景气</li></ul><p>行业维持分化修复，AI存储持续景气，消费级存储涨价见顶后进入震荡。</p><span class="source-reference-list"><button class="source-reference" data-source-id="K2" type="button">K2</button><button class="source-reference" data-source-id="W2" type="button">W2</button></span></article><article class="scenario-card"><div class="scenario-title"><span>03</span><h3>悲观</h3></div><ul><li>补库结束叠加消费端未见回暖</li><li>OEM库存去化失败</li><li>价格全面回调</li></ul><p>消费级存储率先走弱，补库驱动的涨价快速回落，可能拖累整体存储板块估值。</p><span class="source-reference-list"><button class="source-reference" data-source-id="W2" type="button">W2</button></span></article></div></section><section class="research-section"><header class="section-heading"><span class="section-icon"><svg><use href="#i-shield-alert"></use></svg></span><div><p>不能被默认折叠</p><h2>风险与反方证据</h2></div></header><div class="risk-panel"><ul class="statement-list"><li>PC OEM在H1 2026激进建库存是最大补库风险信号，当前对涨价的接受度已下降，若库存去化失败消费级存储可能率先走弱。<span class="source-reference-list"><button class="source-reference" data-source-id="W2" type="button">W2</button></span></li><li>NAND wafer涨价大幅收敛表明补库驱动的涨价正在见顶，需警惕消费级存储价格拐点先于AI相关品类出现。<span class="source-reference-list"><button class="source-reference" data-source-id="K2" type="button">K2</button></span></li></ul></div></section><section class="research-section"><header class="section-heading"><span class="section-icon"><svg><use href="#i-alert"></use></svg></span><div><p>什么事实会改变当前判断</p><h2>逻辑失效条件</h2></div></header><ul class="statement-list"><li>连续两个月渠道库存上升同时终端出货量下降，且价格仍在涨——确认补库驱动而非真实需求。<span class="source-reference-list"><button class="source-reference" data-source-id="K2" type="button">K2</button><button class="source-reference" data-source-id="W2" type="button">W2</button></span></li></ul></section><section class="research-section"><header class="section-heading"><span class="section-icon"><svg><use href="#i-eye"></use></svg></span><div><p>把研究结论转换成跟踪清单</p><h2>后续观察</h2></div></header><ul class="statement-list"><li>渠道库存天数变化（TrendForce季度调查）<span class="source-reference-list"><button class="source-reference" data-source-id="K2" type="button">K2</button></span></li><li>PC/手机终端出货量季度数据与AI服务器出货量对比<span class="source-reference-list"><button class="source-reference" data-source-id="W1" type="button">W1</button></span></li><li>原厂出货结构中AI相关产品占比变化<span class="source-reference-list"><button class="source-reference" data-source-id="W2" type="button">W2</button></span></li></ul></section><footer class="answer-disclaimer">本回答由AI基于潘大团队投研体系生成，引用来源均已标注；不代表团队任何成员的实时发言，不构成投资建议。</footer>`,
    "哪些反方证据会使当前判断失效？": `<header class="answer-title-block"><p class="answer-kicker">结构化研究回答</p><h1 id="answer-title">哪些反方证据会使当前判断失效</h1><div class="answer-meta-row"><span class="semantic-badge" data-tone="danger"><svg><use href="#i-alert"></use></svg>反方预警</span><span>按潘大团队投研体系推演</span><span id="sourceCount">4项采用来源</span></div></header><section class="conclusion-callout" data-tone="danger"><div class="conclusion-status"><svg><use href="#i-check"></use></svg><span>结论先行</span><small>三大反方风险：价格拐点、供给加速、需求分化</small></div><p>当前AI驱动的存储超级周期判断面临三大反方风险：价格拐点（大摩预警Q4 2026见顶）、供给加速（三星HBM4良率70%追赶+Micron capex上调至250亿美元）、需求分化（消费端走弱+OEM库存高企）。任一风险兑现都将削弱周期延续的置信度，三项同时恶化则判断应转弱。</p><span class="source-reference-list" aria-label="引用来源"><button class="source-reference" data-source-id="K1" type="button">K1</button><button class="source-reference" data-source-id="K2" type="button">K2</button><button class="source-reference" data-source-id="W1" type="button">W1</button><button class="source-reference" data-source-id="W2" type="button">W2</button></span></section><section class="research-section"><header class="section-heading"><span class="section-icon"><svg><use href="#i-circle-dot"></use></svg></span><div><p>削弱当前判断的三大反方信号</p><h2>关键变量</h2></div></header><div class="key-variable-grid"><article class="variable-card"><p>价格拐点</p><strong>Q4见顶预警</strong><span>大摩预警内存价格可能在Q4 2026见顶，AI资本开支增速放缓和消费端需求走弱是主要触发因素。TrendForce Q3涨速已放缓至DRAM+13-18%、NAND+10-15%。</span><span class="source-reference-list"><button class="source-reference" data-source-id="W1" type="button">W1</button><button class="source-reference" data-source-id="W2" type="button">W2</button></span></article><article class="variable-card"><p>供给加速</p><strong>良率追赶+扩产</strong><span>三星HBM4良率约70%加速追赶SK Hynix，差距2027年或缩至5个百分点；Micron FY26资本开支上调至超250亿美元。供给瓶颈一旦突破，涨价逻辑将弱化。</span><span class="source-reference-list"><button class="source-reference" data-source-id="K2" type="button">K2</button></span></article><article class="variable-card"><p>需求分化</p><strong>消费端走弱</strong><span>PC OEM在H1 2026激进建库存后对涨价接受度下降，Client SSD议价拉长。AI需求强劲但消费端走弱的分化格局若持续，整体周期判断需下调。</span><span class="source-reference-list"><button class="source-reference" data-source-id="W2" type="button">W2</button></span></article></div></section><section class="research-section"><header class="section-heading"><span class="section-icon"><svg><use href="#i-file"></use></svg></span><div><p>事实与推演分开呈现</p><h2>事实依据</h2></div></header><div class="facts-table" role="table" aria-label="事实依据"><div class="facts-row" role="row"><span class="facts-index">01</span><p>Morgan Stanley 2026年7月17日预警：内存价格可能在Q4 2026见顶，AI资本开支增速放缓叠加消费端需求走弱是核心风险。这是当前最重要的反方信号。</p><span><span class="source-reference-list"><button class="source-reference" data-source-id="W1" type="button">W1</button></span></span></div><div class="facts-row" role="row"><span class="facts-index">02</span><p>三星Q2 2026利润同比+1810%，HBM4良率约70%加速追赶；Micron FY26资本开支上调至超250亿美元——供给端加速扩张的信号正在累积。</p><span><span class="source-reference-list"><button class="source-reference" data-source-id="K2" type="button">K2</button><button class="source-reference" data-source-id="W2" type="button">W2</button></span></span></div></div></section><section class="research-section"><header class="section-heading"><span class="section-icon"><svg><use href="#i-file"></use></svg></span><div><p>历史资料与当前适用性</p><h2>潘大团队历史研究</h2></div></header><div class="analysis-copy"><p>潘大团队框架强调不能把单一价格信号外推为完整周期。历史存储周期的典型失效模式是：价格上涨→产能加速扩张→库存累积→价格崩跌。当前需警惕供给端加速追赶的信号——三星良率提升和Micron扩产正在重复历史模式中的"供给加速"阶段。</p><span class="source-reference-list"><button class="source-reference" data-source-id="K1" type="button">K1</button><button class="source-reference" data-source-id="K2" type="button">K2</button></span></div></section><section class="research-section"><header class="section-heading"><span class="section-icon"><svg><use href="#i-arrow-right"></use></svg></span><div><p>反方证据跟踪框架</p><h2>方法论分析</h2></div></header><div class="analysis-copy"><p>建立反方证据跟踪清单需从三个方向交叉监控：价格信号（环比涨幅是否收窄转负——Q3已从H1的高速增长放缓至+13-18%）、供给信号（良率提升速度和新产能投放时间——三星HBM4良率从50%提升至70%）、需求信号（AI capex实际兑现和消费端出货量——大摩预警AI capex增速可能放缓）。三个方向同时恶化时，当前判断应转弱；仅一个方向恶化时，判断维持但需标注风险。</p><span class="source-reference-list"><button class="source-reference" data-source-id="K1" type="button">K1</button><button class="source-reference" data-source-id="W1" type="button">W1</button><button class="source-reference" data-source-id="W2" type="button">W2</button></span></div></section><section class="research-section"><header class="section-heading"><span class="section-icon"><svg><use href="#i-eye"></use></svg></span><div><p>条件变化，而不是点位预测</p><h2>情景分析</h2></div></header><div class="scenario-grid"><article class="scenario-card"><div class="scenario-title"><span>01</span><h3>乐观</h3></div><ul><li>AI需求持续扩张</li><li>供给端维持纪律</li><li>消费端需求回暖</li></ul><p>反方风险全部消退，价格上行周期延续，存储超级周期判断进一步确认。</p><span class="source-reference-list"><button class="source-reference" data-source-id="K1" type="button">K1</button><button class="source-reference" data-source-id="W1" type="button">W1</button></span></article><article class="scenario-card"><div class="scenario-title"><span>02</span><h3>基准</h3></div><ul><li>AI需求强劲但供给加速</li><li>价格涨速放缓</li><li>消费端维持疲弱</li></ul><p>反方风险部分兑现，行业进入分化阶段，AI存储维持景气但整体涨速下行。</p><span class="source-reference-list"><button class="source-reference" data-source-id="K2" type="button">K2</button><button class="source-reference" data-source-id="W2" type="button">W2</button></span></article><article class="scenario-card"><div class="scenario-title"><span>03</span><h3>悲观</h3></div><ul><li>价格Q4见顶兑现</li><li>供给加速叠加需求走弱</li><li>AI capex增速放缓</li></ul><p>三大反方风险同时兑现，价格修复提前结束，周期判断全面转弱，模组厂盈利快速回落。</p><span class="source-reference-list"><button class="source-reference" data-source-id="W2" type="button">W2</button></span></article></div></section><section class="research-section"><header class="section-heading"><span class="section-icon"><svg><use href="#i-shield-alert"></use></svg></span><div><p>不能被默认折叠</p><h2>风险与反方证据</h2></div></header><div class="risk-panel"><ul class="statement-list"><li>供给端加速是最大反方风险：三星HBM4良率从50%提升至70%，与SK Hynix差距2027年或缩至5个百分点，供给瓶颈突破将削弱涨价逻辑。<span class="source-reference-list"><button class="source-reference" data-source-id="K2" type="button">K2</button></span></li><li>大摩Q4见顶预警若兑现，叠加AI capex增速放缓，涨价周期可能提前结束——这是当前置信度最高的反方信号。<span class="source-reference-list"><button class="source-reference" data-source-id="W1" type="button">W1</button></span></li></ul></div></section><section class="research-section"><header class="section-heading"><span class="section-icon"><svg><use href="#i-alert"></use></svg></span><div><p>什么事实会改变当前判断</p><h2>逻辑失效条件</h2></div></header><ul class="statement-list"><li>DRAM合约价连续两季环比下降超5%，同时HBM订单交付周期缩短——供给紧张缓解+价格拐点确认，超级周期判断应转弱。<span class="source-reference-list"><button class="source-reference" data-source-id="K2" type="button">K2</button><button class="source-reference" data-source-id="W2" type="button">W2</button></span></li><li>AI hyperscaler资本开支连续两季低于指引，且通用服务器出货量增速转负——AI需求增长逻辑动摇。<span class="source-reference-list"><button class="source-reference" data-source-id="W1" type="button">W1</button></span></li></ul></section><section class="research-section"><header class="section-heading"><span class="section-icon"><svg><use href="#i-eye"></use></svg></span><div><p>把反方证据转换成跟踪清单</p><h2>后续观察</h2></div></header><ul class="statement-list"><li>DRAM/NAND合约价环比变化——关注是否从涨幅收窄转为环比下降<span class="source-reference-list"><button class="source-reference" data-source-id="K2" type="button">K2</button></span></li><li>三星HBM4良率提升速度与SK Hynix份额差距变化<span class="source-reference-list"><button class="source-reference" data-source-id="W2" type="button">W2</button></span></li><li>AI hyperscaler资本开支实际兑现与指引对比<span class="source-reference-list"><button class="source-reference" data-source-id="W1" type="button">W1</button></span></li></ul></section><footer class="answer-disclaimer">本回答由AI基于潘大团队投研体系生成，引用来源均已标注；不代表团队任何成员的实时发言，不构成投资建议。</footer>`,
  };

  const conversationQuestionMap = {
    "存储周期的关键验证指标": "当前存储周期最值得跟踪的三个变量是什么？",
  };

  function renderAnswerForQuestion(question) {
    const template = answerTemplates[question] || defaultAnswerHtml;
    elements.answerDocument.innerHTML = template;
    elements.answerTitle = document.querySelector("#answer-title");
  }

  function updateCoverageStats() {
    const total = activeSources.length;
    const primary = activeSources.filter((s) => s.sourceLevel === "L1").length;
    const team = activeSources.filter((s) => s.kind === "knowledge").length;
    const dds = document.querySelectorAll(".coverage-grid dd");
    if (dds[0]) dds[0].textContent = String(total);
    if (dds[1]) dds[1].textContent = String(primary);
    if (dds[2]) dds[2].textContent = String(team);
    const countSpan = document.querySelector("#sourceCount");
    if (countSpan) countSpan.textContent = `${total}项采用来源`;
  }

  function renderSources() {
    elements.sourcePreviewList.innerHTML = activeSources.map((source) => `
      <li id="source-${source.id}" data-source-card="${source.id}">
        <div class="source-card-topline">
          <span class="source-id">${icon(source.kind === "knowledge" ? "file" : "globe")}${source.id}</span>
          ${source.sourceLevel ? `<span>${source.sourceLevel}</span>` : ""}
        </div>
        <strong>${escapeHtml(source.title)}</strong>
        <p>${escapeHtml(source.publisher)} · ${escapeHtml(source.publishedAt)}</p>
        <button type="button" data-source-detail="${source.id}">查看证据片段${icon("external")}</button>
      </li>
    `).join("");
  }

  function getActiveConversation() {
    return state.conversations.find((item) => item.id === state.activeId) || null;
  }

  function updateResearchView() {
    const active = getActiveConversation();
    const showEmpty = !active || active.draft;
    elements.emptyResearch.hidden = !showEmpty;
    elements.answerDocument.hidden = showEmpty;
    if (active && !active.draft) elements.answerTitle.textContent = active.title;
  }

  function closeDrawers() {
    elements.historyPanel.classList.remove("is-open");
    elements.sourcePanel.classList.remove("is-open");
    elements.drawerScrim.hidden = true;
  }

  function openDrawer(kind) {
    closeDrawers();
    const panel = kind === "history" ? elements.historyPanel : elements.sourcePanel;
    const isOverlay = kind === "history" ? window.innerWidth < 1280 : window.innerWidth < 1024;
    panel.classList.add("is-open");
    elements.drawerScrim.hidden = !isOverlay;
    if (isOverlay) {
      const closeButton = panel.querySelector(".drawer-close");
      window.setTimeout(() => closeButton?.focus(), 230);
    }
  }

  function createConversation() {
    if (state.isRunning) cancelResearchRun(false);
    const conversation = {
      id: `draft-${Date.now()}`,
      title: "新研究",
      lastActivityAt: new Date().toISOString(),
      draft: true,
    };
    state.conversations.unshift(conversation);
    state.activeId = conversation.id;
    state.editingId = null;
    saveState();
    renderConversations();
    updateResearchView();
    closeDrawers();
    elements.question.value = "";
    resizeTextarea();
    elements.composerHelper.textContent = "已创建新会话；输入问题即可开始研究。";
    window.setTimeout(() => elements.question.focus(), 50);
  }

  function selectConversation(id) {
    state.activeId = id;
    state.editingId = null;
    saveState();
    renderConversations();
    updateResearchView();
    closeDrawers();
    const active = getActiveConversation();
    if (active && !active.draft) {
      const question = conversationQuestionMap[active.title] || "";
      renderAnswerForQuestion(question);
      if (elements.answerTitle) elements.answerTitle.textContent = active.title;
    }
    selectRandomSources();
    updateSourceReferences();
    renderSources();
    updateCoverageStats();
    elements.previewText.textContent = "当前会话的研究结论与来源引用如下。";
  }

  function deleteConversation(id) {
    const conversation = state.conversations.find((item) => item.id === id);
    if (!conversation || !window.confirm(`删除「${conversation.title}」？此操作无法撤销。`)) return;
    state.conversations = state.conversations.filter((item) => item.id !== id);
    if (state.activeId === id) state.activeId = state.conversations[0]?.id || null;
    state.editingId = null;
    saveState();
    renderConversations();
    updateResearchView();
    toast("会话已从当前浏览器删除");
  }

  function clearHistory() {
    if (!window.confirm("清除当前浏览器中的全部历史？此操作无法撤销。")) return;
    state.conversations = [];
    state.activeId = null;
    state.editingId = null;
    saveState();
    renderConversations();
    updateResearchView();
    elements.userMenu.open = false;
    toast("历史已清除");
  }

  function focusSource(id) {
    const card = document.querySelector(`[data-source-card="${id}"]`);
    if (!card) return;
    if (window.innerWidth < 1024) openDrawer("sources");
    document.querySelectorAll("[data-source-card]").forEach((item) => item.classList.remove("is-highlighted"));
    window.setTimeout(() => {
      card.classList.add("is-highlighted");
      elements.sourcePreviewList.scrollTo({ top: Math.max(0, card.offsetTop - 14), behavior: "smooth" });
      window.setTimeout(() => card.classList.remove("is-highlighted"), 2200);
    }, window.innerWidth < 1024 ? 230 : 0);
  }

  function showSourceDetail(id) {
    const source = activeSources.find((item) => item.id === id);
    if (!source) return;
    elements.sourceDialogMeta.textContent = `${source.id} · ${source.publisher}${source.sourceLevel ? ` · ${source.sourceLevel}` : ""}`;
    elements.sourceDialogTitle.textContent = source.title;
    elements.sourceDialogExcerpt.textContent = source.excerpt;
    if (typeof elements.sourceDialog.showModal === "function") elements.sourceDialog.showModal();
    else elements.sourceDialog.setAttribute("open", "");
  }

  function resolveTheme(preference) {
    return preference === "system"
      ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : preference;
  }

  function applyTheme(preference, persist) {
    const theme = resolveTheme(preference);
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.themePreference = preference;
    document.documentElement.style.colorScheme = theme;
    elements.themeColor.setAttribute("content", theme === "dark" ? "#080b11" : "#f4f5f8");
    elements.themeToggleBtns.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.themePref === preference);
    });
    if (persist) {
      try { localStorage.setItem(THEME_KEY, preference); } catch (_) {}
    }
  }

  function resizeTextarea() {
    elements.question.style.height = "auto";
    elements.question.style.height = `${Math.min(elements.question.scrollHeight, 210)}px`;
  }

  function setRunStage(text, progress) {
    elements.previewText.textContent = text;
    elements.progressBar.style.width = `${progress}%`;
  }

  function updateSendButton(running) {
    elements.sendButton.classList.toggle("is-running", running);
    elements.sendButton.setAttribute("aria-label", running ? "停止研究" : "发送研究问题");
    elements.sendIconUse.setAttribute("href", running ? "#i-square" : "#i-arrow-up");
  }

  function cancelResearchRun(showNotice) {
    state.runTimers.forEach(window.clearTimeout);
    state.runTimers = [];
    state.isRunning = false;
    updateSendButton(false);
    elements.previewBanner.classList.remove("is-running");
    elements.runProgress.classList.remove("is-visible");
    elements.progressBar.style.width = "12%";
    elements.previewText.textContent = "当前会话的研究结论与来源引用如下。";
    elements.timeSummary.textContent = "研究 · 已停止";
    elements.validationSummary.textContent = "等待重新提交";
    if (showNotice) {
      elements.composerHelper.textContent = "已停止本次研究，问题仍保留在输入框中。";
      toast("研究已停止");
    }
  }

  function completeResearch(question, startedAt) {
    state.isRunning = false;
    state.runTimers = [];
    const active = getActiveConversation();
    if (active) {
      active.lastActivityAt = new Date().toISOString();
      if (active.draft) {
        active.draft = false;
        active.title = question.length > 24 ? `${question.slice(0, 24)}…` : question;
      }
    }
    state.conversations.sort((a, b) => new Date(b.lastActivityAt) - new Date(a.lastActivityAt));
    saveState();
    renderConversations();
    elements.emptyResearch.hidden = true;
    elements.answerDocument.hidden = false;
    renderAnswerForQuestion(question);
    if (elements.answerTitle) elements.answerTitle.textContent = question;
    elements.answerDocument.classList.remove("is-refreshing");
    void elements.answerDocument.offsetWidth;
    elements.answerDocument.classList.add("is-refreshing");
    selectRandomSources();
    updateSourceReferences();
    renderSources();
    updateCoverageStats();
    setRunStage("回答已生成；所有来源编号均可点击定位。", 100);
    elements.timeSummary.textContent = `研究 · ${((performance.now() - startedAt) / 1000).toFixed(1)}秒`;
    elements.validationSummary.textContent = "来源ID已校验";
    elements.composerHelper.textContent = "回答已更新。可继续追问，或点击来源编号核验证据。";
    elements.question.value = "";
    resizeTextarea();
    updateSendButton(false);
    elements.previewBanner.classList.remove("is-running");
    window.setTimeout(() => {
      elements.runProgress.classList.remove("is-visible");
      elements.progressBar.style.width = "12%";
    }, 650);
    toast("结构化回答已生成");
  }

  function startResearch(question) {
    if (!getActiveConversation()) createConversation();
    state.isRunning = true;
    const startedAt = performance.now();
    const duration = modeDurations[state.mode];
    updateSendButton(true);
    elements.previewBanner.classList.add("is-running");
    elements.runProgress.classList.add("is-visible");
    elements.validationSummary.textContent = "校验中";
    elements.timeSummary.textContent = "研究 · 进行中";
    elements.composerHelper.textContent = "正在检索证据并组织结构化回答；点击发送按钮可停止。";
    setRunStage("正在拆解问题并识别需要验证的关键变量…", 14);
    state.runTimers = [
      window.setTimeout(() => setRunStage("正在匹配团队历史框架与可用证据…", 42), duration * 0.3),
      window.setTimeout(() => setRunStage("正在检查反方证据与逻辑失效条件…", 72), duration * 0.62),
      window.setTimeout(() => setRunStage("正在组织结构化回答与来源引用…", 90), duration * 0.82),
      window.setTimeout(() => completeResearch(question, startedAt), duration),
    ];
  }

  elements.conversationGroups.addEventListener("click", (event) => {
    const target = event.target.closest("button");
    if (!target) return;
    if (target.matches('[data-action="select"]')) selectConversation(target.dataset.id);
    if (target.matches(".rename-trigger")) {
      state.editingId = target.dataset.id;
      renderConversations();
      const input = elements.conversationGroups.querySelector(".rename-form input");
      input?.focus();
      input?.select();
    }
    if (target.matches(".delete-trigger")) deleteConversation(target.dataset.id);
    if (target.matches(".rename-cancel")) {
      state.editingId = null;
      renderConversations();
    }
  });

  elements.conversationGroups.addEventListener("submit", (event) => {
    const form = event.target.closest(".rename-form");
    if (!form) return;
    event.preventDefault();
    const conversation = state.conversations.find((item) => item.id === form.dataset.conversationId);
    const input = form.querySelector("input");
    const title = input.value.trim();
    if (!conversation || !title) {
      input.focus();
      return;
    }
    conversation.title = title;
    state.editingId = null;
    saveState();
    renderConversations();
    updateResearchView();
    toast("会话标题已更新");
  });

  elements.conversationSearch.addEventListener("input", (event) => {
    state.query = event.target.value;
    renderConversations();
  });

  document.querySelector("#openHistory").addEventListener("click", () => openDrawer("history"));
  document.querySelector("#openSources").addEventListener("click", () => openDrawer("sources"));
  document.querySelector("#closeHistory").addEventListener("click", closeDrawers);
  document.querySelector("#closeSources").addEventListener("click", closeDrawers);
  elements.drawerScrim.addEventListener("click", closeDrawers);
  document.querySelector("#headerNewResearch").addEventListener("click", createConversation);
  document.querySelector("#sidebarNewResearch").addEventListener("click", createConversation);
  document.querySelector("#clearHistory").addEventListener("click", clearHistory);

  document.querySelectorAll("[data-suggestion]").forEach((button) => {
    button.addEventListener("click", () => {
      elements.question.value = button.dataset.suggestion;
      resizeTextarea();
      elements.composer.requestSubmit();
    });
  });

  document.addEventListener("click", (event) => {
    const reference = event.target.closest(".source-reference");
    if (reference) {
      event.preventDefault();
      focusSource(reference.dataset.sourceId);
    }
    const sourceDetail = event.target.closest("[data-source-detail]");
    if (sourceDetail) showSourceDetail(sourceDetail.dataset.sourceDetail);
    if (!event.target.closest("#userMenu")) elements.userMenu.open = false;
  });

  document.querySelector("#closeSourceDialog").addEventListener("click", () => elements.sourceDialog.close());
  elements.sourceDialog.addEventListener("click", (event) => {
    const bounds = elements.sourceDialog.getBoundingClientRect();
    const outside = event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom;
    if (outside) elements.sourceDialog.close();
  });

  elements.themeToggleBtns.forEach((btn) => {
    btn.addEventListener("click", () => applyTheme(btn.dataset.themePref, true));
  });
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (document.documentElement.dataset.themePreference === "system") applyTheme("system", false);
  });

  document.querySelector("#modeSelector").addEventListener("change", (event) => {
    state.mode = event.target.value;
    elements.modeSummary.textContent = `${modeLabels[state.mode]}模式`;
    elements.composerHelper.textContent = `${modeLabels[state.mode]}模式已选择；提交后将按对应深度展开研究。`;
  });

  const skillDropdown = document.querySelector("#skillDropdown");
  const skillTrigger = document.querySelector("#skillSelector");
  const skillCurrent = skillTrigger.querySelector(".skill-dropdown-current");

  function closeSkillDropdown() {
    skillDropdown.classList.remove("is-open");
    skillTrigger.setAttribute("aria-expanded", "false");
  }

  skillTrigger.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = skillDropdown.classList.toggle("is-open");
    skillTrigger.setAttribute("aria-expanded", String(open));
  });

  skillDropdown.querySelectorAll(".skill-dropdown-menu li").forEach((item) => {
    item.addEventListener("click", () => {
      skillDropdown.querySelectorAll(".skill-dropdown-menu li").forEach((li) => li.classList.remove("is-selected"));
      item.classList.add("is-selected");
      const label = item.textContent.trim();
      const value = item.dataset.value;
      skillCurrent.textContent = label;
      const brandCopy = document.querySelector(".brand-copy strong");
      if (brandCopy) brandCopy.textContent = label.split(" · ")[0].replace("潘大团队 AI 投研分身", "AI 投研分身");
      closeSkillDropdown();
      toast(`已切换到「${label}」`);
    });
  });

  document.addEventListener("click", (e) => {
    if (!skillDropdown.contains(e.target)) closeSkillDropdown();
  });

  elements.question.addEventListener("input", resizeTextarea);
  elements.question.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      elements.composer.requestSubmit();
    }
  });

  elements.composer.addEventListener("submit", (event) => {
    event.preventDefault();
    if (state.isRunning) {
      cancelResearchRun(true);
      return;
    }
    const question = elements.question.value.trim();
    if (!question) {
      elements.composerHelper.textContent = "请输入需要研究的问题。";
      elements.question.focus();
      return;
    }
    startResearch(question);
  });

  document.addEventListener("keydown", (event) => {
    const tag = document.activeElement?.tagName;
    const isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    if (event.key === "/" && !isTyping) {
      event.preventDefault();
      if (window.innerWidth < 1280) openDrawer("history");
      window.setTimeout(() => elements.conversationSearch.focus(), 230);
    }
    if (event.key === "Escape") closeDrawers();
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth >= 1280) elements.historyPanel.classList.remove("is-open");
    if (window.innerWidth >= 1024) elements.sourcePanel.classList.remove("is-open");
    const historyOverlayOpen = window.innerWidth < 1280 && elements.historyPanel.classList.contains("is-open");
    const sourceOverlayOpen = window.innerWidth < 1024 && elements.sourcePanel.classList.contains("is-open");
    elements.drawerScrim.hidden = !(historyOverlayOpen || sourceOverlayOpen);
  }, { passive: true });

  selectRandomSources();
  updateSourceReferences();
  renderConversations();
  renderSources();
  updateCoverageStats();
  updateResearchView();
  resizeTextarea();
  applyTheme(document.documentElement.dataset.themePreference || "light", false);
})();

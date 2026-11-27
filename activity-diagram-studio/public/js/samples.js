/*
 * Unified Sample Library (6 curated real-world Activity Diagrams from both
 * projects + seeded random 30-node / 40-edge / 4-lane generator).
 * All samples contain ONLY logical topology (no x/y coordinates), with
 * deliberately scrambled swimlane orders so Smart Initial Placement is tested.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ActivitySamples = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function build(def) {
    const nodes = def.nodes.map(([id, lane, label, type]) => ({ id, lane, label, type: type || 'action' }));
    const edges = def.edges.map(([from, to, label], i) => Object.assign({ id: 'E' + (i + 1), from, to }, label ? { label } : {}));
    return {
      name: def.name,
      title: def.title,
      lanes: def.lanes.map(([id, name]) => ({ id, name })),
      nodes,
      edges,
    };
  }

  // 1. Order Fulfilment (4 lanes, Fork/Join + backorder loop, scrambled input lanes)
  const orderFulfilment = build({
    name: 'order-fulfilment',
    title: '1. 訂單履約 Order Fulfilment（4 泳道 · 平行分叉與補貨迴圈）',
    lanes: [['finance', 'Finance'], ['warehouse', 'Warehouse'], ['customer', 'Customer'], ['sales', 'Sales']],
    nodes: [
      ['start', 'customer', '', 'initial'],
      ['browse', 'customer', 'Browse catalogue'],
      ['place', 'customer', 'Place order'],
      ['receive', 'sales', 'Receive order'],
      ['check', 'sales', 'In stock?', 'decision'],
      ['backorder', 'sales', 'Create back-order'],
      ['notify', 'customer', 'Receive delay notice'],
      ['confirm', 'sales', 'Confirm order'],
      ['fork', 'sales', '', 'fork'],
      ['invoice', 'finance', 'Issue invoice'],
      ['pay', 'customer', 'Pay invoice'],
      ['record', 'finance', 'Record payment'],
      ['pick', 'warehouse', 'Pick items'],
      ['pack', 'warehouse', 'Pack parcel'],
      ['ship', 'warehouse', 'Ship parcel'],
      ['join', 'sales', '', 'join'],
      ['getparcel', 'customer', 'Receive parcel'],
      ['close', 'sales', 'Close order'],
      ['end', 'sales', '', 'final'],
    ],
    edges: [
      ['start', 'browse'], ['browse', 'place'], ['place', 'receive'], ['receive', 'check'],
      ['check', 'confirm', '[yes]'], ['check', 'backorder', '[no]'], ['backorder', 'notify'],
      ['notify', 'check'], ['confirm', 'fork'], ['fork', 'invoice'], ['fork', 'pick'],
      ['invoice', 'pay'], ['pay', 'record'], ['record', 'join'], ['pick', 'pack'],
      ['pack', 'ship'], ['ship', 'getparcel'], ['ship', 'join'], ['join', 'close'],
      ['getparcel', 'close'], ['close', 'end'],
    ],
  });

  // 2. Loan Application (4 lanes, CJK labels, 2 loops including decision re-evaluation)
  const loanApplication = build({
    name: 'loan-application',
    title: '2. 貸款申請審核 Loan Application（4 泳道 · 雙迴圈與決策）',
    lanes: [['manager', 'Branch Manager'], ['applicant', 'Applicant'], ['credit', 'Credit Dept.'], ['clerk', 'Bank Clerk']],
    nodes: [
      ['s', 'applicant', '', 'initial'],
      ['fill', 'applicant', '填寫申請表'],
      ['submit', 'applicant', '提交文件'],
      ['recv', 'clerk', '受理申請'],
      ['docs', 'clerk', '文件齊全?', 'decision'],
      ['ask', 'clerk', '通知補件'],
      ['supply', 'applicant', '補交文件'],
      ['enter', 'clerk', '建檔'],
      ['score', 'credit', '信用評分'],
      ['risk', 'credit', '風險等級?', 'decision'],
      ['collateral', 'credit', '評估擔保品'],
      ['review', 'manager', '主管審核'],
      ['approve', 'manager', '核准?', 'decision'],
      ['reject', 'clerk', '寄送婉拒通知'],
      ['contract', 'clerk', '準備合約'],
      ['sign', 'applicant', '簽署合約'],
      ['disburse', 'clerk', '撥款'],
      ['getmoney', 'applicant', '收到款項'],
      ['merge', 'clerk', '', 'merge'],
      ['archive', 'clerk', '歸檔'],
      ['e', 'clerk', '', 'final'],
    ],
    edges: [
      ['s', 'fill'], ['fill', 'submit'], ['submit', 'recv'], ['recv', 'docs'],
      ['docs', 'ask', '[缺件]'], ['ask', 'supply'], ['supply', 'docs'], ['docs', 'enter', '[齊全]'],
      ['enter', 'score'], ['score', 'risk'], ['risk', 'collateral', '[高]'], ['risk', 'review', '[低]'],
      ['collateral', 'review'], ['review', 'approve'], ['approve', 'reject', '[否]'],
      ['approve', 'contract', '[是]'], ['approve', 'score', '[重新評估]'], ['contract', 'sign'], ['sign', 'disburse'],
      ['disburse', 'getmoney'], ['getmoney', 'merge'], ['reject', 'merge'], ['merge', 'archive'], ['archive', 'e'],
    ],
  });

  // 3. E-Commerce Order & Incident Handling (5 lanes, 18 nodes, 22 edges — from Project A)
  const orderIncident = build({
    name: 'order-incident',
    title: '3. 電商物流與異常處理 Order & Incident（5 泳道 · 雙重試迴圈）',
    lanes: [
      ['warehouse', 'Warehouse'],
      ['support', 'Customer Support'],
      ['billing', 'Billing Service'],
      ['customer', 'Customer'],
      ['shipping', 'Shipping Carrier'],
    ],
    nodes: [
      ['n1', 'customer', 'Submit Order'],
      ['n2', 'customer', 'Validate Cart & Address'],
      ['n3', 'billing', 'Authorize Payment'],
      ['n4', 'customer', 'Request Retry Method'],
      ['n5', 'warehouse', 'Check Stock Levels'],
      ['n6', 'support', 'Notify Backorder'],
      ['n7', 'warehouse', 'Restock & Confirm'],
      ['n8', 'billing', 'Fork Parallel Prep', 'fork'],
      ['n9', 'billing', 'Capture Funds'],
      ['n10', 'billing', 'Issue Receipt'],
      ['n11', 'warehouse', 'Pick & Pack Items'],
      ['n12', 'warehouse', 'Print Shipping Label'],
      ['n13', 'customer', 'Send Order Confirmation'],
      ['n14', 'shipping', 'Synchronize Dispatch', 'join'],
      ['n15', 'shipping', 'In-Transit Tracking'],
      ['n16', 'shipping', 'Attempt Delivery'],
      ['n17', 'support', 'Reschedule Delivery'],
      ['n18', 'customer', 'Confirm Receipt'],
    ],
    edges: [
      ['n1', 'n2'], ['n2', 'n3'],
      ['n3', 'n4', '[declined]'], ['n4', 'n3', '[retry]'],
      ['n3', 'n5', '[approved]'],
      ['n5', 'n6', '[out of stock]'], ['n6', 'n7'], ['n7', 'n8'],
      ['n5', 'n8', '[in stock]'],
      ['n8', 'n9'], ['n8', 'n11'], ['n8', 'n13'],
      ['n9', 'n10'], ['n11', 'n12'],
      ['n10', 'n14'], ['n12', 'n14'], ['n13', 'n14'],
      ['n14', 'n15'], ['n15', 'n16'],
      ['n16', 'n17', '[missed]'], ['n17', 'n16', '[re-attempt]'],
      ['n16', 'n18', '[delivered]'],
    ],
  });

  // 4. ITG Concurrent Handshake & Recovery (4 lanes — from Project A)
  const itgProtocol = build({
    name: 'itg-protocol',
    title: '4. 分散式並行交握協定 ITG Handshake（4 泳道 · 3 分支匯合）',
    lanes: [
      ['worker_b', 'Worker B'],
      ['client', 'Client'],
      ['worker_a', 'Worker A'],
      ['broker', 'Message Broker'],
    ],
    nodes: [
      ['c1', 'client', 'Init Session'],
      ['b1', 'broker', 'Route Request'],
      ['b2', 'broker', 'Select Mode', 'decision'],
      ['wa1', 'worker_a', 'Acquire Shard A'],
      ['wa2', 'worker_a', 'Compute Slice A'],
      ['wb1', 'worker_b', 'Acquire Shard B'],
      ['wb2', 'worker_b', 'Compute Slice B'],
      ['b3', 'broker', 'Fast Cache Hit'],
      ['b4', 'broker', 'Join & Verify'],
      ['c2', 'client', 'Audit Failure'],
      ['c3', 'client', 'Commit Ack'],
    ],
    edges: [
      ['c1', 'b1'], ['b1', 'b2'],
      ['b2', 'wa1', '[parallel]'], ['b2', 'wb1', '[parallel]'], ['b2', 'b3', '[cached]'],
      ['wa1', 'wa2'], ['wb1', 'wb2'],
      ['wa2', 'b4'], ['wb2', 'b4'], ['b3', 'b4'],
      ['b4', 'c2', '[mismatch]'], ['c2', 'b1', '[re-dispatch]'],
      ['b4', 'c3', '[valid]'],
    ],
  });

  // 5. Software Release Pipeline (4 lanes, 2 rollback/fix loops — from Project A)
  const releasePipeline = build({
    name: 'release-pipeline',
    title: '5. 軟體發佈與回滾流水線 Release Pipeline（4 泳道 · 金絲雀回滾）',
    lanes: [
      ['ops', 'Operations'],
      ['qa', 'QA Team'],
      ['product', 'Product'],
      ['eng', 'Engineering'],
    ],
    nodes: [
      ['p1', 'product', 'Approve Scope'],
      ['e1', 'eng', 'Freeze Release Branch'],
      ['e2', 'eng', 'Build Artifacts'],
      ['e3', 'eng', 'Run Security Scan'],
      ['p2', 'product', 'Prepare Release Notes'],
      ['q1', 'qa', 'Deploy to QA Env'],
      ['q2', 'qa', 'Run Regression Suite'],
      ['e4', 'eng', 'Fix Blocking Defect'],
      ['o1', 'ops', 'Stage Canary Rollout'],
      ['o2', 'ops', 'Rollback Canary'],
      ['o3', 'ops', 'Promote to Production'],
      ['p3', 'product', 'Announce Release'],
    ],
    edges: [
      ['p1', 'e1'], ['e1', 'e2'], ['e1', 'e3'], ['e1', 'p2'],
      ['e2', 'q1'], ['e3', 'q1'], ['q1', 'q2'],
      ['q2', 'e4', '[failed]'], ['e4', 'e2', '[rebuild]'],
      ['q2', 'o1', '[passed]'], ['p2', 'o1'],
      ['o1', 'o2', '[alert]'], ['o2', 'e4'],
      ['o1', 'o3', '[healthy]'], ['o3', 'p3'],
    ],
  });

  // 6. Small 2-Lane Login Flow (reversed 2-lane input order `[System, Student]` so 2-lane optimization flips Student left!)
  const small = build({
    name: 'small',
    title: '6. 簡易登入驗證 Small（2 泳道 · 驗證雙泳道自動左右矯正）',
    lanes: [['b', 'System'], ['a', 'Student']],
    nodes: [
      ['s', 'a', '', 'initial'],
      ['login', 'a', 'Log in'],
      ['auth', 'b', 'Authenticate'],
      ['ok', 'b', 'Valid?', 'decision'],
      ['menu', 'b', 'Show menu'],
      ['e', 'a', '', 'final'],
    ],
    edges: [
      ['s', 'login'], ['login', 'auth'], ['auth', 'ok'],
      ['ok', 'menu', '[yes]'], ['ok', 'login', '[no]'], ['menu', 'e'],
    ],
  });

  // --------------------------------------------------- random generator --
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randomDiagram(o) {
    o = Object.assign({ nodes: 30, edges: 40, lanes: 4, loops: 2, seed: 1 }, o || {});
    const rnd = mulberry32(o.seed);
    const laneNames = ['Customer', 'Sales', 'Warehouse', 'Finance', 'Shipping', 'Support', 'Manager', 'IT', 'Legal', 'QA'];
    const lanes = [];
    for (let i = 0; i < o.lanes; i++) {
      lanes.push({ id: 'L' + (i + 1), name: laneNames[i % laneNames.length] + (i >= laneNames.length ? ' ' + i : '') });
    }
    const nodes = [];
    let lane = 0;
    for (let i = 0; i < o.nodes; i++) {
      if (i > 0) {
        const r = rnd();
        if (r > 0.55) lane = Math.max(0, Math.min(o.lanes - 1, lane + (rnd() < 0.5 ? -1 : 1)));
        else if (r > 0.45) lane = Math.floor(rnd() * o.lanes);
      }
      nodes.push({
        id: 'N' + (i + 1),
        lane: lanes[lane].id,
        label: 'Step ' + (i + 1),
        type: i === 0 ? 'initial' : i === o.nodes - 1 ? 'final' : 'action',
      });
    }
    const edges = [];
    const key = new Set();
    const add = (a, b) => {
      const k = a + '>' + b;
      if (a === b || key.has(k)) return false;
      key.add(k);
      edges.push({ id: 'E' + (edges.length + 1), from: nodes[a].id, to: nodes[b].id });
      return true;
    };
    for (let i = 0; i + 1 < o.nodes; i++) add(i, i + 1);
    let loops = 0, guard = 0;
    while (loops < o.loops && guard++ < 1000) {
      const a = 3 + Math.floor(rnd() * (o.nodes - 5));
      const b = a - 1 - Math.floor(rnd() * 3);
      if (b > 0 && add(a, b)) loops++;
    }
    guard = 0;
    while (edges.length < o.edges && guard++ < 5000) {
      const a = 1 + Math.floor(rnd() * (o.nodes - 2));
      const b = a + 2 + Math.floor(rnd() * 4);
      if (b < o.nodes) add(a, b);
    }
    const shuffled = lanes.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return {
      name: `random-${o.nodes}n-${edges.length}e-${o.lanes}l-s${o.seed}`,
      title: `隨機 ${o.nodes} 節點 / ${edges.length} 連線 / ${o.lanes} 泳道 (seed ${o.seed})`,
      lanes: shuffled,
      nodes,
      edges,
    };
  }

  const list = [orderFulfilment, loanApplication, orderIncident, itgProtocol, releasePipeline, small];
  return {
    list,
    get(name) {
      return JSON.parse(JSON.stringify(list.find(s => s.name === name) || list[0]));
    },
    randomDiagram,
  };
}));

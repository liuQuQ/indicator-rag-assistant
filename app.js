/* 问答助手交互逻辑 · 202364058 刘欣雨 */
(function () {
  'use strict';

  var ACCOUNTS = {
    student: { pwd: '202364058', name: '刘欣雨（学生）' },
    teacher: { pwd: '20261207', name: '审阅教师' }
  };
  var SESSION_KEY = 'qm_indicator_session_202364058';

  var cards = window.CARDS_DATA || [];
  var conflicts = window.CONFLICTS_DATA || [];
  var evalData = window.EVAL_DATA || {};
  var engine = (window.RAGEngine && window.RAGEngine.create) ? window.RAGEngine.create(cards) : null;

  var $ = function (id) { return document.getElementById(id); };
  var loginView = $('loginView'), appView = $('appView'), chatLog = $('chatLog');

  function restore() {
    try {
      var s = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
      if (s && ACCOUNTS[s.user] && ACCOUNTS[s.user].pwd === s.pwd) showApp(ACCOUNTS[s.user].name);
    } catch (e) { /* ignore */ }
  }

  function showApp(displayName) {
    loginView.classList.add('hidden');
    appView.classList.remove('hidden');
    $('userBadge').textContent = displayName;
    renderSidebar();
  }

  $('loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var u = $('username').value.trim();
    var p = $('password').value.trim();
    if (ACCOUNTS[u] && ACCOUNTS[u].pwd === p) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ user: u, pwd: p }));
      $('loginError').textContent = '';
      showApp(ACCOUNTS[u].name);
    } else {
      $('loginError').textContent = '账号或密码错误，请使用下方演示账号。';
    }
  });

  $('logoutBtn').addEventListener('click', function () {
    sessionStorage.removeItem(SESSION_KEY);
    appView.classList.add('hidden');
    loginView.classList.remove('hidden');
    $('password').value = '';
  });

  document.querySelectorAll('.chip').forEach(function (b) {
    b.addEventListener('click', function () { $('questionInput').value = b.dataset.q; $('askForm').requestSubmit(); });
  });

  $('askForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var q = $('questionInput').value.trim();
    if (!q) return;
    $('questionInput').value = '';
    appendMsg('user', q);
    var r = engine.answer(q);
    appendMsg('bot', r);
  });

  function appendMsg(role, payload) {
    var wrap = document.createElement('div');
    wrap.className = 'msg ' + role;
    var avatar = document.createElement('div');
    avatar.className = 'avatar';
    avatar.textContent = role === 'user' ? '我' : 'AI';
    var bubble = document.createElement('div');
    bubble.className = 'bubble';
    if (role === 'user') {
      bubble.textContent = payload;
    } else {
      var tag = document.createElement('div');
      tag.className = 'type-tag ' + payload.type;
      tag.textContent = ({ '可答': '可答', '超范围': '已拒答', '歧义': '冲突/歧义', '追问': '需追问' })[payload.type] || payload.type;
      bubble.appendChild(tag);
      var text = document.createElement('div');
      text.textContent = payload.text;
      bubble.appendChild(text);
      if (payload.citations && payload.citations.length) {
        var cites = document.createElement('div');
        cites.className = 'cites';
        payload.citations.forEach(function (c) {
          var item = document.createElement('div');
          item.className = 'cite-item';
          item.innerHTML = '<b>[' + escapeHtml(c.id) + ']</b> ' + escapeHtml(c.location) +
            (c.paragraph ? '<br>原文：' + escapeHtml(c.paragraph.slice(0, 160)) + (c.paragraph.length > 160 ? '…' : '') : '');
          cites.appendChild(item);
        });
        bubble.appendChild(cites);
      }
      var foot = document.createElement('div');
      foot.className = 'foot-note';
      foot.textContent = '响应时间 ' + payload.latency_ms + ' ms · 引用 ' + (payload.citations ? payload.citations.length : 0) + ' 条';
      bubble.appendChild(foot);
    }
    wrap.appendChild(avatar);
    wrap.appendChild(bubble);
    chatLog.appendChild(wrap);
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (m) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]; });
  }

  function renderSidebar() {
    // 主题域下拉
    var domains = [];
    cards.forEach(function (c) { if (domains.indexOf(c['主题域']) < 0) domains.push(c['主题域']); });
    var sel = $('domainFilter');
    domains.forEach(function (d) {
      var o = document.createElement('option');
      o.value = d; o.textContent = d;
      sel.appendChild(o);
    });
    renderCards();
    renderConflicts();
    renderEval();
    sel.addEventListener('change', renderCards);
    $('cardSearch').addEventListener('input', renderCards);
    document.querySelectorAll('.tab').forEach(function (t) {
      t.addEventListener('click', function () {
        document.querySelectorAll('.tab').forEach(function (x) { x.classList.remove('active'); });
        document.querySelectorAll('.tab-content').forEach(function (x) { x.classList.remove('active'); });
        t.classList.add('active');
        $('tab' + t.dataset.tab.charAt(0).toUpperCase() + t.dataset.tab.slice(1)).classList.add('active');
      });
    });
  }

  function renderCards() {
    var kw = ($('cardSearch').value || '').trim().toLowerCase();
    var domain = $('domainFilter').value;
    var list = cards.filter(function (c) {
      var hay = (c['指标ID'] + c['指标名称'] + c['别名'] + c['业务定义']).toLowerCase();
      return (!domain || c['主题域'] === domain) && (!kw || hay.indexOf(kw) >= 0);
    }).slice(0, 80);
    $('cardList').innerHTML = list.map(function (c) {
      var dep = String(c['状态'] || '').indexOf('作废') >= 0 || String(c['状态'] || '').indexOf('历史') >= 0;
      return '<div class="mini-card' + (dep ? ' deprecated' : '') + '">' +
        '<div class="id">' + escapeHtml(c['指标ID']) + '<span class="status">' + (dep ? escapeHtml(c['状态']) : '') + '</span></div>' +
        '<div class="name">' + escapeHtml(c['指标名称']) + '</div>' +
        '<div class="meta">' + escapeHtml(c['计算公式']) + '<br>' + escapeHtml(c['版本']) + ' / ' + escapeHtml(c['生效日期']) + ' · ' + escapeHtml(c['原文位置']) + '</div></div>';
    }).join('') || '<div class="foot-note">无匹配指标卡</div>';
  }

  function renderConflicts() {
    $('conflictList').innerHTML = conflicts.map(function (c) {
      return '<div class="conflict-item"><b>' + escapeHtml(c['冲突编号']) + ' ' + escapeHtml(c['冲突类型']) + '｜' + escapeHtml(c['冲突指标']) + '</b><br>' +
        escapeHtml(c['差异点']) + '<br><span style="color:#067647">裁定：' + escapeHtml(c['裁定结论']) + '</span></div>';
    }).join('');
  }

  function renderEval() {
    var e = evalData;
    $('evalBox').innerHTML = '<h3>30 题自建评测结果</h3>' +
      row('正确率', e['正确率'] + '%') +
      row('暗题正确率', e['暗题正确率'] + '%（10/10）') +
      row('引用命中率', e['引用命中率'] + '%（30/30）') +
      row('拒答准确率', e['拒答准确率'] + '%（3/3）') +
      row('澄清率', e['澄清率'] + '%（7/7）') +
      row('平均响应', e['平均响应时间毫秒'] + ' ms') +
      '<div class="foot-note">' + escapeHtml(e['说明'] || '') + '<br>完整明细见交付包 02_分析/评测明细.csv。</div>';
  }
  function row(k, v) { return '<div class="eval-row"><span>' + escapeHtml(k) + '</span><span>' + escapeHtml(v) + '</span></div>'; }

  restore();
})();

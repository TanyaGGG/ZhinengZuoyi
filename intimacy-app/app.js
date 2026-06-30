/* ============================================================
   心跳同频 · 异地恋亲密日记
   - 单页 App，localStorage 持久化
   - 双方视角（我 / TA）通过 role 切换
   - 每天可打卡无数次，每次一个状态
   ============================================================ */

// ===== 状态定义 =====
const STATUS_DEFS = {
  male: [
    { id: 'm-real',    label: '真人插入',  symbol: 'logo-m-real',    tag: '现实', desc: '与对方真实结合' },
    { id: 'm-solo',    label: '打飞机',    symbol: 'logo-m-solo',    tag: '自我', desc: '自己解决一次' },
    { id: 'm-served',  label: '被打飞机',  symbol: 'logo-m-served',  tag: '互动', desc: '被对方手帮忙' },
    { id: 'm-fantasy', label: '纯幻想',    symbol: 'logo-m-fantasy', tag: '幻想', desc: '只是想想 TA' },
  ],
  female: [
    { id: 'f-real',    label: '真人纳入',  symbol: 'logo-f-real',    tag: '现实', desc: '与对方真实结合' },
    { id: 'f-toy',     label: '棒棒纳入',  symbol: 'logo-f-toy',     tag: '玩具', desc: '玩具带来的高潮' },
    { id: 'f-clit',    label: '阴蒂',      symbol: 'logo-f-clit',    tag: '自我', desc: '阴蒂带来的高潮' },
    { id: 'f-fantasy', label: '纯幻想',    symbol: 'logo-f-fantasy', tag: '幻想', desc: '只是想想 TA' },
  ],
};

// 用 symbol 查 label
const SYMBOL_TO_DEF = {};
['male', 'female'].forEach(g => STATUS_DEFS[g].forEach(d => SYMBOL_TO_DEF[d.id] = d));

// ===== 数据层 =====
const STORE_KEY = 'intimacy-tracker-v1';

const defaultState = () => ({
  self:    { gender: 'male',   entries: [] },
  partner: { gender: 'female', entries: [] },
  view:    'self',
  calendarCursor: todayISO(),
});

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaultState();
    const s = JSON.parse(raw);
    return {
      self:    s.self    || { gender: 'male',   entries: [] },
      partner: s.partner || { gender: 'female', entries: [] },
      view:    s.view    || 'self',
      calendarCursor: s.calendarCursor || todayISO(),
    };
  } catch (e) {
    console.warn('恢复数据失败，重置', e);
    return defaultState();
  }
}
function saveState() {
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
}

const state = loadState();

// ===== 工具 =====
function todayISO(d = new Date()) {
  const y = d.getFullYear(), m = String(d.getMonth()+1).padStart(2,'0'), day = String(d.getDate()).padStart(2,'0');
  return `${y}-${m}-${day}`;
}
function dateKey(ts) { return todayISO(new Date(ts)); }
function formatTime(ts) {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}
function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
function svgUse(symbolId) {
  return `<svg viewBox="0 0 64 64"><use href="#${symbolId}"/></svg>`;
}

// ===== 渲染 =====

function render() {
  renderCheckinGrid();
  renderHeroCards();
  renderCalendar();
  renderStats();
}

function renderCheckinGrid() {
  const role = state.view;
  const gender = state[role].gender;
  const defs = STATUS_DEFS[gender];
  const grid = document.getElementById('logo-grid');
  grid.innerHTML = '';
  const todayCounts = countsForDay(role, todayISO());
  defs.forEach(def => {
    const c = todayCounts[def.id] || 0;
    const btn = el(`
      <button class="logo-btn" data-id="${def.id}" title="${def.desc}">
        ${svgUse(def.symbol)}
        <span class="lbl">${def.label}</span>
        <span class="count-badge ${c > 0 ? 'show' : ''}">${c}</span>
      </button>
    `);
    btn.addEventListener('click', (ev) => onCheckin(def.id, ev));
    grid.appendChild(btn);
  });

  // 描述更新
  const sub = document.getElementById('checkin-sub');
  sub.textContent = role === 'self'
    ? '此刻属于「我」的状态'
    : '帮 TA 替打一卡？（也能在 TA 那边自己打）';
}

function renderHeroCards() {
  // 性别标签
  document.getElementById('my-gender-tag').textContent = state.self.gender === 'male' ? '男' : '女';
  document.getElementById('partner-gender-tag').textContent = state.partner.gender === 'male' ? '男' : '女';

  // 今天次数
  const today = todayISO();
  const myToday = state.self.entries.filter(e => dateKey(e.ts) === today);
  const parToday = state.partner.entries.filter(e => dateKey(e.ts) === today);
  document.getElementById('my-today-count').textContent = myToday.length;
  document.getElementById('partner-today-count').textContent = parToday.length;

  // 今日最近 logo（最多 6 个）
  const myRow = document.getElementById('my-recent');
  const parRow = document.getElementById('partner-recent');
  myRow.innerHTML  = myToday.slice(-6).map(e => svgUse(SYMBOL_TO_DEF[e.id].symbol)).join('');
  parRow.innerHTML = parToday.slice(-6).map(e => svgUse(SYMBOL_TO_DEF[e.id].symbol)).join('');

  // TA 的氛围
  const mood = document.getElementById('partner-mood');
  if (parToday.length === 0) {
    mood.textContent = 'TA 还没打卡，发条消息问问？';
  } else {
    const last = parToday[parToday.length - 1];
    const def = SYMBOL_TO_DEF[last.id];
    mood.innerHTML = `最近一次：<b>${def.label}</b> · ${formatTime(last.ts)} · ${def.desc}`;
  }
}

function renderCalendar() {
  const cursor = new Date(state.calendarCursor);
  const y = cursor.getFullYear(), m = cursor.getMonth();
  document.getElementById('calendar-title').textContent = `${y} 年 ${m+1} 月`;

  const grid = document.getElementById('calendar-grid');
  grid.innerHTML = '';
  const firstDay = new Date(y, m, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(y, m+1, 0).getDate();
  for (let i = 0; i < firstDay; i++) grid.appendChild(el('<div class="cal-cell empty"></div>'));

  const today = todayISO();
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const mineEntries = state.self.entries.filter(e => dateKey(e.ts) === iso);
    const parEntries  = state.partner.entries.filter(e => dateKey(e.ts) === iso);
    const all = [
      ...mineEntries.map(e => ({...e, who:'me'})),
      ...parEntries.map(e => ({...e, who:'partner'})),
    ];
    const visible = all.slice(0, 6);
    const more = all.length - visible.length;
    const isToday = iso === today;
    const cell = el(`
      <div class="cal-cell ${isToday ? 'today' : ''}" data-iso="${iso}">
        <div class="date">${d}</div>
        <div class="logos">
          ${visible.map(e => `<span class="logo-wrap ${e.who}">${svgUse(SYMBOL_TO_DEF[e.id].symbol)}</span>`).join('')}
          ${more > 0 ? `<span class="more">+${more}</span>` : ''}
        </div>
      </div>
    `);
    cell.addEventListener('click', () => openDay(iso));
    grid.appendChild(cell);
  }
}

function renderStats() {
  const cursor = new Date(state.calendarCursor);
  const y = cursor.getFullYear(), m = cursor.getMonth();
  const inMonth = (e) => {
    const d = new Date(e.ts);
    return d.getFullYear() === y && d.getMonth() === m;
  };
  const my = state.self.entries.filter(inMonth);
  const par = state.partner.entries.filter(inMonth);
  const realIds = ['m-real', 'f-real'];
  const realTogether = my.filter(e => realIds.includes(e.id)).length
                     + par.filter(e => realIds.includes(e.id)).length;
  const days = new Set([...my, ...par].map(e => dateKey(e.ts))).size;

  const grid = document.getElementById('stats-grid');
  grid.innerHTML = '';
  const items = [
    { sym: 'logo-m-real',  lbl: '我的本月次数', val: my.length },
    { sym: 'logo-f-real',  lbl: 'TA 的本月次数', val: par.length },
    { sym: 'logo-f-real',  lbl: '真人相聚（合计）', val: realTogether },
    { sym: 'logo-m-fantasy', lbl: '本月活跃天数', val: days },
  ];
  items.forEach(it => {
    grid.appendChild(el(`
      <div class="stat-item">
        ${svgUse(it.sym)}
        <div class="info"><span class="lbl">${it.lbl}</span><span class="val">${it.val}</span></div>
      </div>
    `));
  });
}

// ===== 行为 =====

function countsForDay(role, iso) {
  const c = {};
  state[role].entries.forEach(e => {
    if (dateKey(e.ts) === iso) c[e.id] = (c[e.id] || 0) + 1;
  });
  return c;
}

function onCheckin(statusId, ev) {
  const role = state.view;
  const entry = { id: statusId, ts: Date.now() };
  state[role].entries.push(entry);
  saveState();
  render();
  flyHeart(ev);
  const btn = document.querySelector(`.logo-btn[data-id="${statusId}"]`);
  if (btn) {
    btn.classList.remove('pop');
    void btn.offsetWidth;
    btn.classList.add('pop');
  }
}

function flyHeart(ev) {
  if (!ev) return;
  const x = ev.clientX || (ev.touches && ev.touches[0]?.clientX) || window.innerWidth/2;
  const y = ev.clientY || (ev.touches && ev.touches[0]?.clientY) || window.innerHeight/2;
  const heart = document.createElement('div');
  heart.className = 'float-heart';
  heart.textContent = ['💗','💖','💕','✨','🌸'][Math.floor(Math.random()*5)];
  heart.style.left = x + 'px';
  heart.style.top  = y + 'px';
  document.body.appendChild(heart);
  setTimeout(() => heart.remove(), 1100);
}

function setRole(role) {
  state.view = role;
  saveState();
  document.querySelectorAll('.role-btn').forEach(b => {
    const active = b.dataset.role === role;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', active);
  });
  render();
}

function toggleGender() {
  const role = state.view;
  state[role].gender = state[role].gender === 'male' ? 'female' : 'male';
  saveState();
  render();
}

function shiftMonth(delta) {
  const c = new Date(state.calendarCursor);
  c.setMonth(c.getMonth() + delta);
  state.calendarCursor = todayISO(c);
  saveState();
  renderCalendar();
  renderStats();
}

function gotoToday() {
  state.calendarCursor = todayISO();
  saveState();
  renderCalendar();
  renderStats();
}

// ===== 日详情弹层 =====
function openDay(iso) {
  const modal = document.getElementById('day-modal');
  const title = document.getElementById('modal-title');
  const body  = document.getElementById('modal-body');
  const d = new Date(iso);
  const wk = ['日','一','二','三','四','五','六'][d.getDay()];
  title.textContent = `${d.getMonth()+1} 月 ${d.getDate()} 日 · 周${wk}`;

  body.innerHTML = '';
  body.appendChild(daySection('me',      iso, '我的记录'));
  body.appendChild(daySection('partner', iso, 'TA 的记录'));
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
}
function daySection(who, iso, title) {
  const role = who === 'me' ? 'self' : 'partner';
  const entries = state[role].entries
    .map((e, idx) => ({ e, idx }))
    .filter(({e}) => dateKey(e.ts) === iso)
    .sort((a, b) => a.e.ts - b.e.ts);
  const wrap = el(`
    <div class="day-section">
      <h4><span class="dot dot-${who}"></span>${title}<span style="margin-left:auto;font-size:11px;color:var(--ink-soft);">${entries.length} 次</span></h4>
      <div class="day-entries"></div>
    </div>
  `);
  const list = wrap.querySelector('.day-entries');
  if (entries.length === 0) {
    list.innerHTML = '<div class="empty-hint">这天还没有记录</div>';
    return wrap;
  }
  entries.forEach(({e, idx}) => {
    const def = SYMBOL_TO_DEF[e.id];
    const item = el(`
      <div class="day-entry">
        ${svgUse(def.symbol)}
        <span>${def.label}</span>
        <span class="time">${formatTime(e.ts)}</span>
        <button title="删除">×</button>
      </div>
    `);
    item.querySelector('button').addEventListener('click', () => {
      state[role].entries.splice(idx, 1);
      saveState();
      render();
      openDay(iso);
    });
    list.appendChild(item);
  });
  return wrap;
}

function closeModal() {
  const modal = document.getElementById('day-modal');
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
}

// ===== 绑定 =====

function init() {
  document.querySelectorAll('.role-btn').forEach(b => {
    b.addEventListener('click', () => setRole(b.dataset.role));
  });
  document.getElementById('switch-gender').addEventListener('click', toggleGender);
  document.getElementById('cal-prev').addEventListener('click', () => shiftMonth(-1));
  document.getElementById('cal-next').addEventListener('click', () => shiftMonth(1));
  document.getElementById('cal-today').addEventListener('click', gotoToday);
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('day-modal').addEventListener('click', (e) => {
    if (e.target.id === 'day-modal') closeModal();
  });

  // 恢复角色
  setRole(state.view);
  render();

  // 首次进入留个种子提示（如果完全空，无任何记录）
  const total = state.self.entries.length + state.partner.entries.length;
  if (total === 0) {
    console.log('💞 第一次使用？点一下下面的图标试试看吧～');
  }
}

document.addEventListener('DOMContentLoaded', init);

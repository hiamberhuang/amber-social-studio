'use strict';

const STORAGE_KEY = 'amber-studio-v1';
const NAV = {
  desk: ['工作台', '◈'], inspiration: ['选题库', '✧'], production: ['内容生产', '▤'], home: ['发布日历', '▦'],
  matrix: ['账号管理', '▣'], review: ['数据复盘', '▥']
};
const RECORDS = {
  trend: ['大众情绪', '读者在聊什么、有什么问题'],
  benchmark: ['对标账号', '记录一条具体作品的表达方式'],
  personal: ['我的蒸馏', '原稿、口述、截图、观点与日常输入输出'],
  brief: ['客户 brief', '受众、诉求、交付要求和可公开范围']
};
const FORMATS = ['视频笔记', '图文笔记'];
const STATUSES = ['待制作', '制作中', '待审核', '已定稿', '已发布'];
const PROJECT_TYPES = ['个人选题', '商单'];
const INSPIRATION_SOURCES = ['来自我的关注', '对标账号', '读者留言', '其他'];
const PLATFORMS = ['小红书', '抖音', 'B站', '公众号', 'LinkedIn', 'X', 'TikTok', 'Instagram'];
const PLATFORM_META = {
  '小红书': {title:20,body:1000,images:9,topics:5,publish:'https://creator.xiaohongshu.com/publish/publish'},
  '抖音': {title:30,body:1000,images:12,topics:5,publish:'https://creator.douyin.com/creator-micro/content/upload'},
  'B站': {title:79,body:249,images:0,topics:null,publish:'https://member.bilibili.com/platform/upload/video/frame'},
  '公众号': {title:64,body:20000,images:20,topics:0,publish:'https://mp.weixin.qq.com/'},
  'LinkedIn': {title:200,body:3000,images:9,topics:0,publish:'https://www.linkedin.com/feed/'},
  'X': {title:null,body:280,images:4,topics:null,publish:'https://x.com/compose/post'},
  'TikTok': {title:null,body:2200,images:35,topics:null,publish:'https://www.tiktok.com/creator-center/upload'},
  'Instagram': {title:null,body:2200,images:10,topics:30,publish:'https://www.instagram.com/'}
};
const ACCOUNT_STATUS = ['正常','需重新登录'];
const LANGUAGE = ['中文', '英文', '双语'];
const GRAPHIC_TEMPLATES = {
  thread: {name:'推文体',pages:['开场','一个发现','下一个发现']},
  editorial: {name:'白底长文',pages:['标题与导语','原文与批注','展开观点']},
  evidence: {name:'工具实测',pages:['封面','工具与用法','实测截图']},
  poster: {name:'大字封面轮播',pages:['封面大标题','第一步','下一步']}
};
const NOTE_REFERENCES = {
  '6affd46800000000160331b4': {layout:'evidence',title:'DSH 插件区也太好逛了吧',author:'数字生命卡兹克',images:32,
    cover:'https://sns-i11-ae.rednotecdn.com/spectrum/1040g34o327pgpgjhme705om9gsr5bo3lk3ic7l0',pattern:'插画封面，内页用截图逐个讲工具。'},
  '6a5c6ef700000000010313b8': {layout:'thread',title:'WAIC 第三天！快速盘点AI 硬件从夯到拉',author:'加七个七（AI 创业中）',images:8,
    cover:'https://sns-i11-ae.rednotecdn.com/1040g2sg322r82285noe04a1cp60o9ic3lgeuq9g',pattern:'署名、短段落和现场图，一页讲一个观察。'},
  '6b06ab9b000000002b03b8ff': {layout:'editorial',title:'浅浅聊一下爆火的小豆和Muse',author:'丝诺姐姐',images:14,
    cover:'https://sns-i11-ae.rednotecdn.com/1040g2sg32806m0m26ae0415tc2gajdkm48c265g',pattern:'白底长文，穿插引文、截图和小标题。'}
};
const noteUrl = id => `https://www.xiaohongshu.com/explore/${id}`;
const profileUrl = id => `https://www.xiaohongshu.com/user/profile/${id}`;
const BENCHMARK_CANDIDATES = [
  {id:'62c98736000000001501e075',name:'数字生命卡兹克',focus:'AI 工具实测',reason:'把长教程拆成封面、截图和能跟做的步骤。',example:noteUrl('6affd46800000000160331b4')},
  {id:'5a7ec184e8ac2b2c764cc983',name:'加七个七（AI 创业中）',focus:'AI 硬件与创业现场',reason:'用推文体串起展会现场、产品图和个人判断。',example:noteUrl('6a5c6ef700000000010313b8')},
  {id:'55f920a9c2bdeb18338ab696',name:'丝诺姐姐',focus:'AI 产品体验',reason:'从自己使用产品的场景切入，把观点和体验截图写成图文。',example:noteUrl('6b06ab9b000000002b03b8ff')},
  {id:'5c696b98000000001003043b',name:'歸藏',focus:'AI 创作与设计',reason:'把工具、使用场景和作品成图一起展示。',example:'https://github.com/op7418/guizang-social-card-skill'},
  {id:'qiaomu',name:'向阳乔木',focus:'AI 工作流 · 跨平台',reason:'把具体工具和工作流整理成可操作的步骤。',profile:'https://www.qiaomu.ai/'},
  {id:'xiaohu',name:'小互',focus:'AI 资讯解读 · 跨平台',reason:'用图和短解读讲清新工具、新功能能用来做什么。',profile:'https://xiaohu.ai/'}
];

const base = { records: [], topics: [], projects: [], files: [], style: {voice: '', visual: '', samples: ''} };
let data = structuredClone(base);
let storageError = '';
try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) data = JSON.parse(saved);
} catch {
  storageError = '当前浏览器未能读取本机数据，可尝试用网页预览打开。';
}

function applyDefaults() {
  data.publications ||= [];
  data.accounts ||= [];
  data.replicas ||= {};
  data.ipReplicas ||= [];
}
applyDefaults();
window.addEventListener('storage', event => {
  if (event.key !== STORAGE_KEY || !event.newValue) return;
  try { data = JSON.parse(event.newValue); } catch { return; }
  applyDefaults();
  const typing = document.activeElement?.matches?.('input, textarea, select');
  if (!dialog.open && !typing) render();
});
const content = document.querySelector('#content');
const dialog = document.querySelector('#dialog');
const toast = document.querySelector('#toast');
let toastTimeout;
let view = {page: 'desk', filter: '', id: '', tab: 'draft'};
let dbPromise;
let calendarMonth = '';
let selectedDay = '';
let weeklyFeed = null;
let weeklyState = 'loading';
let benchmarkGrowth = null;
let mediaPreviewUrl = '';

const esc = (value = '') => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
const id = () => globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);
const project = () => data.projects.find(item => item.id === view.id);
const newest = items => [...items].sort((a,b) => b.time - a.time);
const checked = value => value ? 'checked' : '';
const options = (items, value) => items.map(item => `<option ${item === value ? 'selected' : ''}>${esc(item)}</option>`).join('');
const btn = (label, action, cls = '', extra = '') => `<button type="button" class="button ${cls}" data-action="${action}" ${extra}>${label}</button>`;
const recordOrder = items => items.sort((a, b) => b.time - a.time);
const badge = (label, neutral = false) => `<span class="pill ${neutral ? 'neutral' : ''}">${esc(label)}</span>`;
const safeLink = value => {
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : ''; }
  catch { return ''; }
};
const editField = (label, name, value, type = 'text', extra = '') => `<label class="field">${label}${type === 'textarea'
  ? `<textarea name="${name}" ${extra}>${esc(value)}</textarea>`
  : `<input name="${name}" type="${type}" value="${esc(value)}" ${extra}>`}</label>`;
const selectField = (label, name, values, value, extra = '') => `<label class="field">${label}<select name="${name}" ${extra}>${options(values,value)}</select></label>`;
const section = (title, body, action = '') => `<section class="card card-pad"><div class="section-head"><h2>${title}</h2>${action}</div>${body}</section>`;
const row = (title, detail, action, extra = '', tail = '') => `<div class="row"><div class="row-main"><button class="row-link" data-action="${action}" ${extra}>${esc(title)}</button>${detail ? `<small>${esc(detail)}</small>` : ''}</div>${tail}</div>`;
const empty = (message, action = '') => `<div class="empty"><p>${message}</p>${action}</div>`;
const head = (title, desc, actions = '') => `<div class="page-head"><div><h1>${esc(title)}</h1><p class="lead">${esc(desc)}</p></div><div class="actions">${actions}</div></div>`;
const fileSize = bytes => bytes < 1024 * 1024 ? Math.ceil(bytes / 1024) + ' KB' : (bytes / 1024 / 1024).toFixed(1) + ' MB';

function alertUser(message, error = false) {
  clearTimeout(toastTimeout);
  toast.textContent = message;
  toast.classList.toggle('error', error);
  toast.hidden = false;
  toastTimeout = setTimeout(() => { toast.hidden = true; }, 5100);
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    storageError = '';
    document.querySelectorAll('[data-save-status]').forEach(el => el.textContent = '已保存到本机');
    queueBackup();
    return true;
  } catch {
    storageError = '保存失败。请检查浏览器存储空间，并先导出当前文稿。';
    alertUser(storageError, true);
    document.querySelectorAll('[data-save-status]').forEach(el => el.textContent = '保存失败');
    return false;
  }
}

function go(page, params = {}) {
  if (mediaPreviewUrl) { URL.revokeObjectURL(mediaPreviewUrl); mediaPreviewUrl = ''; }
  view = {page, filter: '', id: '', tab: 'draft', ...params};
  render();
  window.scrollTo(0, 0);
}

function render() {
  const active = {editor:'production',assets:'production',style:'production',projects:'home'}[view.page] || view.page;
  document.querySelector('#navigation').innerHTML = Object.entries(NAV).map(([key, [label, icon]]) =>
    `<button class="nav-item" data-nav="${key}" ${key === active ? 'aria-current="page"' : ''}><span class="nav-icon" aria-hidden="true">${icon}</span>${label}</button>`
  ).join('');
  const pages = {desk, home, inspiration, production, matrix, review, assets, projects, style, editor};
  content.innerHTML = (storageError ? `<p class="note" role="alert">${esc(storageError)}</p>` : '') + pages[view.page]();
}

function todayKey() {
  const parts = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  return parts.filter(part => part.type !== 'literal').map(part => part.value).join('-');
}

function monthOffset(key, delta) {
  const [year, month] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1 + delta, 1)).toISOString().slice(0,7);
}

function planningItems() {
  const projectsById = new Set(data.projects.map(item => item.id));
  return [...data.projects.map(item => ({...item,source:'project'})),
    ...data.topics.filter(item => !projectsById.has(item.projectId)).map(item => ({...item,source:'topic',status:'选题中'}))]
    .map(item => ({...item,kind:item.projectKind || '个人选题',date:item.expectedDate || ''}))
    .sort((a,b) => (a.date || '9999').localeCompare(b.date || '9999') || b.time-a.time);
}

function dateLabel(date) {
  const [, month, day] = date.split('-').map(Number);
  return `${month}月${day}日`;
}
function planningRow(item, today) {
  const detail = [item.kind === '商单' ? item.client || '商单' : '个人选题',
    item.date ? `预计 ${dateLabel(item.date)}` : '未定日期',
    item.status, item.date && item.date < today && item.status !== '已发布' ? '已过预计日期' : ''].filter(Boolean).join(' · ');
  return row(item.title,detail,item.source === 'project' ? 'open-project' : 'edit-topic',
    `data-id="${esc(item.id)}"`,btn(item.date ? '改排期' : '设日期','edit-schedule','small',
    `data-id="${esc(item.id)}" data-source="${item.source}"`));
}

function monthGrid(month, today, entries) {
  const [year, number] = month.split('-').map(Number);
  const firstColumn = (new Date(Date.UTC(year,number-1,1)).getUTCDay()+6)%7;
  const days = new Date(Date.UTC(year,number,0)).getUTCDate();
  const cells = Array.from({length:Math.ceil((firstColumn+days)/7)*7},(_,index) => {
    const day = index-firstColumn+1;
    if (day<1 || day>days) return '<div class="day blank" aria-hidden="true"></div>';
    const key = month + '-' + String(day).padStart(2,'0');
    const sameDay = entries.filter(item => item.date === key);
    const title = sameDay.map(item => item.title).join('；');
    return `<button type="button" class="day ${key === today ? 'today' : ''} ${key === selectedDay ? 'selected' : ''}" data-action="calendar-day" data-day="${key}" aria-label="${dateLabel(key)}，${sameDay.length}条排期" aria-pressed="${key === selectedDay}" ${title ? `title="${esc(title)}"` : ''}>
      <span class="day-number">${day}</span>
      ${sameDay.slice(0,2).map(item => `<span class="calendar-chip ${item.kind === '商单' ? 'commercial' : ''} ${item.status === '已发布' ? 'published' : ''}">${esc(item.title)}</span>`).join('')}
      ${sameDay.length>2 ? `<small class="subtle">另 ${sameDay.length-2} 项</small>` : ''}
    </button>`;
  });
  return `<div class="calendar-grid">${['一','二','三','四','五','六','日'].map(day => `<span class="day-heading">周${day}</span>`).join('')}${cells.join('')}</div>`;
}

let deskStore = null, deskLoading = false;
async function loadDesk() {
  if (deskLoading) return;
  deskLoading = true;
  try {
    const [notes,ip] = await Promise.all([bridge('/warehouse/notes?status=candidate'),bridge('/warehouse/benchmarks')]);
    deskStore = {counts:notes.counts,batch:notes.batches[0],profile:ip.profile,benchmarks:ip.benchmarks.length};
    ipStore = ip;
  } catch { deskStore = {offline:true}; }
  deskLoading = false;
  if (['desk','matrix'].includes(view.page) && !dialog.open) render();
}
function desk() {
  if (!deskStore) loadDesk();
  const today = todayKey(), month = today.slice(0,7), live = deskStore && !deskStore.offline;
  const all = planningItems();
  const due = all.filter(item => item.date.startsWith(month+'-') && item.status !== '已发布');
  const byStatus = status => data.projects.filter(item => item.status === status).length;
  const replicas = [...Object.values(data.replicas),...data.ipReplicas];
  const running = replicas.filter(item => item.status === 'pending').length, waiting = replicas.filter(item => item.status === 'waiting').length;
  const unsaved = replicas.filter(item => item.status === 'done' && !item.topicId).length;
  const freeTopics = data.topics.filter(item => !item.projectId).length;
  const candidates = live ? deskStore.counts.candidate || 0 : null, library = live ? deskStore.counts.library || 0 : null;
  const number = value => value === null ? '—' : value;
  const jump = (label,page,filter,style = 'small') => btn(label,'goto',style,`data-page="${page}" data-to="${filter || ''}"`);
  const profile = live ? deskStore.profile : null;
  const who = `<section class="card desk-who"><div><small class="subtle">我的 IP</small>
      <h2>${esc(profile?.identity || '还没写身份句')}</h2>
      <p class="subtle">${esc(profile?.identity ? ['母题：'+(profile.motifs.join(' / ') || '未填'),'可用经历 '+profile.proof.length+' 条',deskStore.benchmarks+' 个对标'].join(' · ') : live ? '写一句别人能复述的身份句，复刻和选题都会围着它转。' : '本机服务没连上，候选池、对标和照片库暂时读不到。')}</p></div>
      <div class="actions">${live ? jump(profile?.identity ? '看对标与档案' : '去写档案','inspiration','benchmark',profile?.identity ? 'small' : 'small primary') : btn('重试','reload-desk','small')}</div></section>`;
  const tiles = `<div class="calendar-summary desk-tiles">
      <div><span>候选待筛</span><strong>${number(candidates)}</strong></div>
      <div><span>等你处理的复刻稿</span><strong>${waiting + unsaved}</strong></div>
      <div><span>待审核</span><strong>${byStatus('待审核')}</strong></div>
      <div><span>本月待发布</span><strong>${due.length}</strong></div></div>`;
  const step = (index,title,lines,actions) => `<section class="card flow-step"><div class="flow-head"><span class="flow-index">${index}</span><h3>${title}</h3></div>
      <ul>${lines.filter(Boolean).map(line => `<li>${line}</li>`).join('')}</ul><div class="actions">${actions}</div></section>`;
  const batch = live && deskStore.batch ? `最近一批 ${esc(deskStore.batch.day)}：采集 ${deskStore.batch.collected}，进候选 ${deskStore.batch.kept}` : '';
  const flow = `<div class="flow">${[
    step(1,'找选题',[`候选 <strong>${number(candidates)}</strong> 条待筛 · 爆文库 <strong>${number(library)}</strong> 条`,batch,'想补一批，跟 Claude 说「跑采集」'],
      jump('筛候选','inspiration','candidate','small primary')+jump('热点','inspiration','radar')),
    step(2,'复刻成稿',[`复刻中 <strong>${running}</strong> · 等你补材料 <strong>${waiting}</strong> · 出稿未存 <strong>${unsaved}</strong>`,`还没开做的选题 <strong>${freeTopics}</strong> 个`,running ? '有任务在排队，跟 Claude 说「跑复刻」' : ''],
      jump('个人 IP 复刻','inspiration','benchmark','small primary')+jump('爆文库','inspiration','library')+jump('我的选题','inspiration','topics')),
    step(3,'制作与审核',[`待制作 <strong>${byStatus('待制作')}</strong> · 制作中 <strong>${byStatus('制作中')}</strong> · 待审核 <strong>${byStatus('待审核')}</strong>`,'配图从照片库里挑'],
      jump('内容生产','production','','small primary')+jump('照片库','assets','photos')),
    step(4,'发布与复盘',[`已定稿待发 <strong>${byStatus('已定稿')}</strong> · 本月待发布 <strong>${due.length}</strong>`,`已发布 <strong>${byStatus('已发布')}</strong> 条，回填数据后看原创和复刻哪个好`],
      jump('发布日历','home','','small primary')+jump('数据复盘','review',''))].join('')}</div>`;
  const next = due.filter(item => item.date >= today).slice(0,5).map(item => planningRow(item,today)).join('');
  const late = due.filter(item => item.date < today).slice(0,5).map(item => planningRow(item,today)).join('');
  return head('工作台','从找选题到复盘，今天先做哪一步。',btn('＋ 记一个灵感','new-topic','primary')) + who + tiles + flow +
    `<div class="calendar-layout"><div class="stack">${section('接下来要发的',next || empty('本月没有排了日期的内容。',jump('去排期','home','')))}</div>
      <div class="stack">${late ? section('已过预计日期',late) : section('最近的复刻稿',newest(data.ipReplicas).slice(0,4).map(item => row(item.topic || '按我的档案出题',[item.benchmark,item.status === 'done' ? '已出稿' : item.status === 'waiting' ? '等你补材料' : '复刻中'].join(' · '),'goto','data-page="inspiration" data-to="benchmark"')).join('') || empty('还没有复刻稿。'))}</div></div>`;
}

function home() {
  const today = todayKey();
  const month = calendarMonth || today.slice(0,7);
  const [year, number] = month.split('-').map(Number);
  const activeMonth = month === today.slice(0,7);
  const prefix = activeMonth ? '本月' : number + '月';
  const all = planningItems();
  const entries = all.filter(item => item.date.startsWith(month+'-'));
  const pending = entries.filter(item => item.status !== '已发布');
  const personal = pending.filter(item => item.kind !== '商单');
  const ads = pending.filter(item => item.kind === '商单');
  const unscheduled = all.filter(item => !item.date && item.status !== '已发布');
  const rows = (items,message) => items.map(item => planningRow(item,today)).join('') || empty(message);
  const selected = entries.filter(item => item.date === selectedDay);
  const quickAdd = btn('项目总览','projects','ghost') + btn('＋ 新增排期','new-project','primary',selectedDay ? `data-day="${selectedDay}"` : '');
  return head('发布日历','安排预计发布日期，查看个人选题和商单的进度。',quickAdd) +
    `<div class="calendar-summary">
      <div><span>${prefix}待发布选题</span><strong>${personal.length}</strong></div>
      <div><span>${prefix}待发布商单</span><strong>${ads.length}</strong></div>
      <div><span>未定发布日期</span><strong>${unscheduled.length}</strong></div>
    </div>
    <div class="calendar-layout"><div class="stack">
      <section class="card calendar-card">
        <div class="section-head"><h2>${year} 年 ${number} 月</h2><div class="actions">
          ${btn('上月','calendar-prev','small')}${btn('本月','calendar-now','small')}${btn('下月','calendar-next','small')}
        </div></div>
        ${monthGrid(month,today,entries)}
        <div class="calendar-legend"><span>${badge('个人选题')}</span><span class="calendar-chip commercial">商单</span><span class="subtle">点击日期查看当天计划</span></div>
      </section>
      ${selectedDay ? section(dateLabel(selectedDay)+'排期',rows(selected,'这一天还没有排期。'),btn('安排这一天','new-project','small',`data-day="${selectedDay}"`)) : ''}
    </div><div class="stack">
      ${section(prefix+'待发布选题',rows(personal,'暂无已定日期的选题。'))}
      ${section(prefix+'待发布商单',rows(ads,'暂无已定日期的商单。'),btn('添加商单','new-project','small','data-kind="商单"'))}
      ${section('未定发布日期',rows(unscheduled,'没有未排期的项目。'))}
    </div></div>`;
}

function tabs(items, current, attribute) {
  return `<div class="tabs">${items.map(([key,label]) => `<button class="tab ${key === current ? 'active' : ''}" aria-pressed="${key === current}" ${attribute}="${key}">${label}</button>`).join('')}</div>`;
}

const WEEKLY_GROUPS = [['topics','AI 热点话题'],['x','X 海外热帖'],['images','小红书热门图文'],['videos','小红书热门视频']];
const BRIDGE_URL = 'http://127.0.0.1:8792';
const feedUrl = name => location.protocol === 'file:' ? 'https://hiamberhuang.github.io/amber-social-studio/'+name : './'+name;

function weeklyBoard() {
  const summary = weeklyFeed
    ? weeklyFeed.start + ' 至 ' + weeklyFeed.end
    : weeklyState === 'loading' ? '正在读取周榜…' : weeklyState === 'error' ? '周榜读取失败，请稍后刷新。' : '首期采样尚未取得可核验的榜单数据。';
  return `<p class="weekly-period subtle" role="status">${esc(summary)}</p><div class="weekly-grid">${WEEKLY_GROUPS.map(([key,label]) => {
    const items = weeklyFeed?.[key] || [];
    return section(label,items.map((item,index) => {
      const link = safeLink(item.url);
      return `<div class="row weekly-row"><span class="rank">${index+1}</span><div class="row-main">${link ? `<a href="${esc(link)}" target="_blank" rel="noopener noreferrer">${esc(item.title)}</a>` : `<strong>${esc(item.title)}</strong>`}
      <small>${esc([item.author,item.metric,item.detail].filter(Boolean).join(' · '))}</small></div>${btn('收藏','save-weekly','small',`data-group="${key}" data-index="${index}"`)}</div>`;
    }).join('') || empty('本期暂无可展示条目。'),badge('Top 5',true));
  }).join('')}</div>`;
}

async function loadWeekly() {
  try {
    const response = await fetch(feedUrl('weekly-ai.json'),{cache:'no-cache',credentials:'omit'});
    if (!response.ok) throw new Error('周榜无法读取');
    const candidate = await response.json();
    if (candidate.status === 'ready' && WEEKLY_GROUPS.every(([k]) => candidate[k] === undefined || Array.isArray(candidate[k]))) {
      for (const [k] of WEEKLY_GROUPS) candidate[k] = (candidate[k] || []).slice(0,5);
      weeklyFeed = candidate;
    }
    weeklyState = weeklyFeed ? 'ready' : 'empty';
  } catch { weeklyState = 'error'; }
  if (view.page === 'inspiration' && view.filter === 'radar') render();
}

async function loadBenchmarkGrowth() {
  try {
    const response = await fetch(feedUrl('benchmark-growth.json'),{cache:'no-cache',credentials:'omit'});
    if (!response.ok) return;
    const feed = await response.json();
    if (feed.status !== 'ready' || !/^\d{4}-\d\d-\d\d$/.test(feed.end || '') || !Array.isArray(feed.candidates)) return;
    const compared = (Date.parse(feed.end) - Date.parse(feed.start)) / 86400000 === 7;
    const count = n => Number.isSafeInteger(n) && n >= 0;
    const verified = new Map();
    for (const item of feed.candidates) {
      if (typeof item.name !== 'string' || !item.name.trim() || !/^[a-f\d]{24}$/.test(item.id) || !count(item.after)) continue;
      const notes = (Array.isArray(item.notes) ? item.notes : []).filter(note => typeof note?.title === 'string' && note.title.trim()).slice(0,3)
        .map(note => ({title:note.title.trim().slice(0,80),url:safeLink(note.url),likes:count(note.likes) ? note.likes : null,date:typeof note.date === 'string' ? note.date.slice(0,10) : ''}));
      verified.set(item.id,{id:item.id,name:item.name,focus:item.focus || 'AI 内容',reason:item.reason || '',after:item.after,
        before:compared && count(item.before) ? item.before : null,avatar:safeLink(item.avatar),liked:count(item.liked) ? item.liked : null,notes});
    }
    const gain = item => item.before === null ? -Infinity : item.after-item.before;
    benchmarkGrowth = {...feed,compared,candidates:[...verified.values()].sort((a,b) => gain(b)-gain(a) || b.after-a.after).slice(0,30)};
    if (view.page === 'inspiration' && view.filter === 'benchmark' && !content.querySelector('[name="candidate"]:checked')) render();
  } catch { /* The editorial shortlist remains usable without a growth edition. */ }
}

function recommendedAccounts() {
  const initial = new Map(BENCHMARK_CANDIDATES.map(item => [item.id,item]));
  const ranked = (benchmarkGrowth?.candidates || []).map(item => ({...initial.get(item.id),...item}));
  const rankedIds = new Set(ranked.map(item => item.id));
  return [...ranked,...BENCHMARK_CANDIDATES.filter(item => !rankedIds.has(item.id))];
}

function creatorCard(item, lead = '', tail = '') {
  const avatar = safeLink(item.avatar);
  const gain = typeof item.before === 'number' && typeof item.after === 'number' ? item.after-item.before : null;
  const figures = [typeof item.after === 'number' ? `<span>${item.after.toLocaleString('zh-CN')} 粉丝</span>` : '',
    gain === null ? '' : `<strong class="growth-value">近 7 天 ${gain >= 0 ? '+' : ''}${gain.toLocaleString('zh-CN')}</strong>`,
    typeof item.liked === 'number' ? `<span>${item.liked.toLocaleString('zh-CN')} 赞藏</span>` : ''].filter(Boolean).join('');
  const notes = (item.notes || []).map(note => `<li>${note.url ? `<a href="${esc(note.url)}" target="_blank" rel="noopener noreferrer">${esc(note.title)}</a>` : esc(note.title)}
    <small>${esc([note.date,typeof note.likes === 'number' ? note.likes.toLocaleString('zh-CN')+' 赞' : ''].filter(Boolean).join(' · '))}</small></li>`).join('');
  const links = [`<a href="${esc(item.profile || profileUrl(item.id))}" target="_blank" rel="noopener noreferrer">主页 ↗</a>`,
    item.example ? `<a href="${esc(item.example)}" target="_blank" rel="noopener noreferrer">代表作 ↗</a>` : ''].join('');
  return `<div class="creator">${lead}${avatar ? `<img class="avatar" src="${esc(avatar)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="avatar">${esc(item.name.slice(0,1))}</span>`}
    <div class="creator-main"><div class="creator-head"><strong>${esc(item.name)}</strong><span class="benchmark-links">${links}${tail}</span></div>
      <small>${esc([item.focus,item.reason].filter(Boolean).join(' · '))}</small>
      ${figures ? `<div class="creator-data">${figures}</div>` : ''}${notes ? `<ul class="creator-notes">${notes}</ul>` : ''}</div></div>`;
}

function benchmarkPanel() {
  const saved = newest(data.records.filter(item => item.kind === 'benchmark'));
  const added = new Set(saved.map(item => item.candidateId));
  const all = recommendedAccounts();
  const byId = new Map(all.map(item => [item.id,item]));
  const candidates = all.filter(item => !added.has(item.id));
  const link = safeLink(benchmarkGrowth?.sourceUrl);
  const source = benchmarkGrowth?.candidates.length ? `<p class="subtle">${benchmarkGrowth.compared ? esc(benchmarkGrowth.start)+' 至 '+esc(benchmarkGrowth.end)+' · 按净增粉丝排序' : esc(benchmarkGrowth.end)+' 首期快照 · 下周起按 7 天净增粉丝排序'}${link ? ` · <a href="${esc(link)}" target="_blank" rel="noopener noreferrer">数据来源</a>` : ''}</p>` :
    '<p class="subtle">首批按内容方向推荐。有两期可比粉丝数后，这里会优先显示近 7 天涨粉候选。</p>';
  const candidateRows = candidates.map(item => creatorCard(item,`<input type="checkbox" name="candidate" value="${esc(item.id)}" aria-label="选择 ${esc(item.name)}">`)).join('');
  const watching = saved.map(item => {
    const live = byId.get(item.candidateId);
    const edit = btn('备注','edit-record','small',`data-id="${esc(item.id)}"`);
    return live ? creatorCard({...live,reason:item.notes || live.reason},'',edit) :
      row(item.title,[item.account === item.title ? '' : item.account,item.format,item.notes].filter(Boolean).join(' · '),'edit-record',`data-id="${esc(item.id)}"`);
  }).join('');
  return section('长期关注',watching || empty('在下面勾选觉得不错的博主，每周会更新他们的粉丝数和近期笔记。')) +
    `<div class="production-list">${section('本周涨粉候选',source+(candidateRows ? `<form data-form="benchmark-picks" class="benchmark-picks">${candidateRows}<div class="actions"><button type="submit" class="button primary" disabled>加入长期关注</button></div></form>` : empty('本期候选已全部加入长期关注。')))}</div>`;
}

function inspiration() {
  const filter = view.filter || 'topics';
  const choices = tabs([['topics','我的选题'],['candidate','候选'],['library','爆文库'],['radar','热点雷达'],['benchmark','对标账号']],filter,'data-filter');
  if (filter === 'candidate') {
    return head('选题库','采集回来的高互动笔记先到这里。留下值得学的，其余的划掉。') + choices + candidatePanel();
  }
  if (filter === 'library') {
    return head('选题库','收下来的好内容。挑一篇复刻成自己的选题。',btn('＋ 手动收录','new-note','primary')) + choices + libraryPanel();
  }
  if (filter === 'topics') {
    return head('选题库','有想法先说出来存下，想做的时候一键开始制作。',btn('＋ 记一个灵感','new-topic','primary')) + choices + topics();
  }
  if (filter === 'benchmark') {
    return head('选题库','每周看 AI 赛道涨粉快的博主，觉得不错的加入长期关注。',btn('＋ 手动添加','new-record','primary','data-kind="benchmark"')) + choices + ipPanel() + benchmarkPanel();
  }
  return head('选题库','看小红书和 X 上近 7 天的 AI 营销热点，收藏值得继续研究的话题和作品。') + choices + weeklyBoard();
}

function assets() {
  const filter = view.filter || 'personal';
  const kinds = tabs([['personal','我的蒸馏'],['brief','客户 brief'],['photos','照片库']],filter,'data-filter');
  if (filter === 'photos') return head('原始素材','你在「照片」里收藏的照片。只在这台电脑上看得到，不会上传。',btn('重新同步','sync-photos','ghost')) + kinds + photoPanel();
  const list = newest(data.records.filter(item => item.kind === filter));
  return head('原始素材','把素材、原话和出处留在一起，后面写稿和剪视频都找得到。',btn('＋ 添加素材','new-record','primary',`data-kind="${filter}"`)) +
    kinds +
    section(RECORDS[filter][0], list.map(item => row(item.title, [item.notes, item.fileId ? '有附件' : ''].filter(Boolean).join(' · '), 'edit-record', `data-id="${esc(item.id)}"`, badge(item.visibility || '待确认公开范围',true))).join('') ||
    empty(filter === 'personal' ? '先存一段口述、一条观点，或一份值得复用的录屏。' : '添加原始 brief，记下对方要解决的问题和可公开范围。'));
}

function topics() {
  const list = format => newest(data.topics.filter(item => (item.format || FORMATS[0]) === format)).map(item => {
    const video = format === FORMATS[0];
    const next = item.projectId ? btn('打开项目','open-project','small',`data-id="${esc(item.projectId)}" data-tab="draft"`) :
      btn(video ? '开始做视频' : '开始写图文','topic-project','small',`data-id="${esc(item.id)}"`);
    return `<div class="row topic-row"><div class="row-main"><button class="row-link" data-action="edit-topic" data-id="${esc(item.id)}">${esc(item.title || '未命名选题')}</button>
      <small class="clamp">${esc(item.rawIdea || item.angle || '')}</small></div>${next}</div>`;
  }).join('');
  return `<section class="card card-pad capture"><form data-form="topic-quick">
      <label class="field">今天想讲什么？<textarea name="rawIdea" maxlength="8000" class="idea-input" placeholder="直接口述或打字，原话会按文本存下来。"></textarea></label>
      <div class="capture-actions"><div class="actions">${btn('开始口述','dictate-topic','small')}<span class="subtle topic-status" data-topic-status aria-live="polite"></span></div>
        <div class="actions"><button class="button" type="submit" value="${FORMATS[1]}">存为图文选题</button><button class="button primary" type="submit" value="${FORMATS[0]}">存为视频选题</button></div></div>
    </form></section>
    <div class="today-layout production-list">
      ${section('视频选题',list(FORMATS[0]) || empty('还没有视频选题。'))}
      ${section('图文选题',list(FORMATS[1]) || empty('还没有图文选题。'))}
    </div>`;
}

const ORIGINS = ['原创','工作台产出','商单'];
const figure = value => value === null || value === undefined ? '—' : Number(value).toLocaleString('zh-CN');
let noteStore = {candidate:null,library:null}, noteError = '', noteLoading = '', replicaTimer = 0, backupTimer = 0, backupList = null, fanTrend = null;

async function bridge(path, body) {
  const response = await fetch(BRIDGE_URL+path,body === undefined ? {} : {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || '本机服务没有响应');
  return result;
}
async function loadNotes(status, force) {
  if (noteLoading === status || (noteStore[status] && !force)) return;
  noteLoading = status;
  try { noteStore[status] = await bridge('/warehouse/notes?status='+status); noteError = ''; }
  catch { noteStore[status] = null; noteError = 'offline'; }
  noteLoading = '';
  if (view.page === 'inspiration' && view.filter === status && !dialog.open) render();
}
function notePanel(status) {
  if (noteError) return section(status === 'library' ? '爆文库' : '候选',empty('连不上本机服务，暂时读不到数仓。',btn('重试','reload-notes','small')));
  if (!noteStore[status]) { loadNotes(status); return section(status === 'library' ? '爆文库' : '候选','<p class="subtle">正在读取…</p>'); }
  return '';
}
function noteCard(note, tail) {
  const link = safeLink(note.url);
  const ratio = note.likes && note.saves != null ? (note.saves / note.likes).toFixed(2) : '';
  const facts = [note.author,note.published,note.kind === 'video' ? '视频' : note.kind === 'image' ? '图文' : '',
    note.keywords?.length ? '关键词：'+note.keywords.join('、') : '',note.source].filter(Boolean).join(' · ');
  return `<div class="row note-row"><div class="row-main">${link ? `<a href="${esc(link)}" target="_blank" rel="noopener noreferrer">${esc(note.title)}</a>` : `<strong>${esc(note.title)}</strong>`}
    <small>${esc(facts)}</small>
    <div class="creator-data"><span>赞 ${figure(note.likes)}</span><span>藏 ${figure(note.saves)}</span><span>评 ${figure(note.comments)}</span>${ratio ? `<span>藏赞比 ${ratio}</span>` : ''}<strong class="growth-value">评分 ${figure(note.score)}</strong></div>
    </div><div class="actions note-actions">${tail}</div></div>`;
}
function candidatePanel() {
  const waiting = notePanel('candidate');
  if (waiting) return waiting;
  const {notes,counts,batches,floor} = noteStore.candidate;
  const latest = batches[0];
  const basis = latest ? `<p class="subtle">最近一批 ${esc(latest.day)} · ${esc(latest.source || '')}${latest.keywords.length ? ' · 关键词「'+esc(latest.keywords.join('、'))+'」' : ''}：采集 ${latest.collected} → 新增 ${latest.fresh} → 剔除 ${latest.filtered} → 进候选 ${latest.kept}</p>
    <p class="subtle">选稿依据：${esc(latest.rule || '')}。已剔除的 ${counts.rejected || 0} 条仍留在数仓里，没有删除。</p>` :
    `<p class="subtle">入选门槛：赞藏不低于 ${floor}，剔除软文和招募。</p>`;
  const rows = notes.map(note => noteCard(note,btn('加入爆文库','note-status','small primary',`data-id="${esc(note.id)}" data-status="library"`)+btn('不要','note-status','small ghost',`data-id="${esc(note.id)}" data-status="rejected"`))).join('');
  return section('候选池',basis+(rows || empty('候选池是空的。跟 Claude 说「跑采集」，会按你的赛道关键词采一批高互动笔记进来。')),badge((counts.candidate || 0)+' 条',true));
}
function libraryPanel() {
  const waiting = notePanel('library');
  if (waiting) return waiting;
  const all = noteStore.library.notes;
  const mode = view.replica || 'all';
  const state = note => data.replicas[note.id]?.status === 'done' || note.replica === 'done' ? 'done' : data.replicas[note.id] || note.replica === 'queued' ? 'queued' : 'none';
  const shown = all.filter(note => mode === 'all' || (mode === 'done') === (state(note) === 'done'));
  const rows = shown.map(note => {
    const current = state(note), mine = data.replicas[note.id];
    const action = current === 'done' && mine?.text ? btn('看复刻稿','view-replica','small primary',`data-id="${esc(note.id)}"`) :
      current === 'queued' ? badge(mine?.status === 'waiting' ? '等你确认' : '复刻中',true) :
      btn('复刻成选题','replica-note','small primary',`data-id="${esc(note.id)}"`);
    return noteCard(note,badge(current === 'done' ? '已复刻' : '未复刻',current !== 'done')+action+btn('移出','note-status','small ghost',`data-id="${esc(note.id)}" data-status="candidate"`));
  }).join('');
  if (Object.values(data.replicas).some(item => ['pending','waiting'].includes(item.status))) watchReplicas();
  const filter = `<div class="tabs">${[['all','全部 '+all.length],['none','未复刻 '+all.filter(note => state(note) !== 'done').length],['done','已复刻 '+all.filter(note => state(note) === 'done').length]]
    .map(([key,label]) => `<button class="tab ${key === mode ? 'active' : ''}" aria-pressed="${key === mode}" data-action="library-filter" data-mode="${key}">${label}</button>`).join('')}</div>`;
  return section('我的内容参考',filter+(rows || empty(all.length ? '这个筛选下没有笔记。' : '还没有收录。从「候选」里挑，或点右上角手动收录一篇。')));
}
function noteForm() {
  openDialog('手动收录一篇',`<form data-form="manual-note">
    ${editField('标题','title','','text','required maxlength="120"')}
    ${editField('原文链接','url','','url','placeholder="https://"')}
    <div class="columns">${editField('作者','author','')}${editField('发布日期','published','','date')}</div>
    <div class="columns">${editField('点赞','likes','','number','min="0"')}${editField('收藏','saves','','number','min="0"')}${editField('评论','comments','','number','min="0"')}</div>
    ${editField('正文（复刻时会用到）','body','','textarea','maxlength="8000"')}
    <p class="subtle">数字按你看到的填，没有的留空。</p>${actions('收录')}</form>`);
}
function replicaForm(note) {
  openDialog('复刻成选题',`<form data-form="replica" data-id="${esc(note.id)}">
    <p class="subtle">参考：${esc(note.title)}。会拆出它的标题公式、正文结构和每一屏画面，再用你的观点重写一篇，不照抄原文。</p>
    ${editField('你想讲什么（选填）','brief','','textarea','maxlength="4000" placeholder="你的观点、亲身案例或要带的产品。留空就按账号定位来写。"')}
    ${actions('开始复刻')}</form>`);
}
function watchReplicas() {
  clearTimeout(replicaTimer);
  replicaTimer = setTimeout(async () => {
    let changed = false;
    for (const [noteId,item] of Object.entries(data.replicas)) {
      if (!['pending','waiting'].includes(item.status)) continue;
      try {
        const result = (await bridge('/jobs/'+item.jobId)).results.replica;
        if (result.status !== item.status || result.note !== item.note) { Object.assign(item,{status:result.status,text:result.text || '',note:result.note || ''}); changed = true; }
      } catch { /* the bridge may be offline; the next visit tries again */ }
    }
    if (changed) { save(); noteStore.library = null; }
    const onPane = view.page === 'inspiration' && view.filter === 'library';
    if (changed && onPane && !dialog.open) render();
    else if (onPane && Object.values(data.replicas).some(item => ['pending','waiting'].includes(item.status))) watchReplicas();
  },5000);
}
function replicaTitle(item) {
  const found = (item.text || '').match(/【标题备选】[\s\S]*?(?:\d[.、)]\s*|[-•]\s*)([^\n]+)/);
  return (found ? found[1] : item.title || '').replace(/[「」"“”]/g,'').trim().slice(0,52);
}
// ---- 照片库 ----
let photoStore = null, photoError = '', photoLoading = false, ipStore = null, ipError = '', ipTimer = 0;
const photoUrls = new Map();
const photoKey = () => (view.kind || '')+'|'+(view.q || '');
async function loadPhotos(more) {
  if (photoLoading) return;
  photoLoading = true;
  const key = photoKey(), offset = more && photoStore?.key === key ? photoStore.photos.length : 0;
  try {
    const result = await bridge('/warehouse/photos?kind='+encodeURIComponent(view.kind || '')+'&q='+encodeURIComponent(view.q || '')+'&offset='+offset);
    photoStore = offset ? {...photoStore,photos:[...photoStore.photos,...result.photos]} : {...result,key};
    photoError = '';
  } catch { photoStore = null; photoError = 'offline'; }
  photoLoading = false;
  if (view.page === 'assets' && view.filter === 'photos' && !dialog.open) render();
}
async function hydratePhotos() {
  for (const image of document.querySelectorAll('img[data-photo]:not([src])')) {
    const ident = image.dataset.photo;
    try {
      if (!photoUrls.has(ident)) {
        const response = await fetch(BRIDGE_URL+'/warehouse/photo/'+ident);
        if (!response.ok) throw new Error('missing');
        photoUrls.set(ident,URL.createObjectURL(await response.blob()));
      }
      image.src = photoUrls.get(ident);
    } catch { image.alt = '读不到这张'; image.classList.add('photo-missing'); }
  }
}
const photoTag = (ident, extra = '') => `<img data-photo="${esc(ident)}" alt="" loading="lazy" ${extra}>`;
function photoPanel() {
  if (photoError) return section('照片库',empty('连不上本机服务，暂时读不到照片库。',btn('重试','reload-photos','small')));
  if (!photoStore || photoStore.key !== photoKey()) { loadPhotos(); return section('照片库','<p class="subtle">正在读取…</p>'); }
  const {photos,total,counts,kinds} = photoStore;
  const all = Object.values(counts).reduce((sum,value) => sum+value,0);
  const chips = `<div class="tabs">${[['','全部 '+all],...Object.entries(kinds).map(([key,label]) => [key,label+' '+(counts[key] || 0)])]
    .map(([key,label]) => `<button class="tab ${key === (view.kind || '') ? 'active' : ''}" aria-pressed="${key === (view.kind || '')}" data-action="photo-kind" data-kind="${esc(key)}">${esc(label)}</button>`).join('')}</div>
    <form data-form="photo-search" class="photo-search"><input name="q" value="${esc(view.q || '')}" placeholder="搜场景、地点、备注或年份，例如：海边 2025" aria-label="搜索照片"><button class="button small" type="submit">搜索</button></form>`;
  const grid = photos.map(item => `<button class="photo-cell" data-action="open-photo" data-id="${esc(item.id)}" title="${esc(item.taken.slice(0,10)+' '+item.labels.slice(0,4).join('、'))}">${photoTag(item.id)}${item.note ? '<span class="photo-note">有备注</span>' : ''}</button>`).join('');
  setTimeout(hydratePhotos,0);
  return section('我收藏的照片',chips+(grid ? `<div class="photo-grid">${grid}</div>` : empty('这个筛选下没有照片。'))+
    (photos.length < total ? `<div class="actions">${btn(photoLoading ? '读取中…' : '再看 60 张','more-photos','small')}</div>` : ''),badge(total+' 张',true));
}
function photoDialog(item) {
  const facts = [item.taken.slice(0,16),item.width+'×'+item.height,photoStore?.kinds[item.kind],item.place,item.app].filter(Boolean).join(' · ');
  openDialog('照片',`<form data-form="photo-note" data-id="${esc(item.id)}"><div class="photo-large">${photoTag(item.id)}</div>
    <p class="subtle">${esc(facts)}</p><p class="subtle">${esc(item.labels.join('、') || '没有自动标签')}</p>
    ${editField('备注（哪次活动、适合配什么内容）','note',item.note,'text','maxlength="300"')}
    ${item.hasOriginal ? '' : '<p class="subtle">原图在 iCloud，这里是预览图。要用原图时在「照片」里导出。</p>'}
    ${actions('保存备注',btn('复制编号','copy-photo','ghost',`data-id="${esc(item.id)}"`)+btn('不再显示','hide-photo','ghost',`data-id="${esc(item.id)}"`))}</form>`);
  setTimeout(hydratePhotos,0);
}

// ---- 个人 IP 复刻 ----
async function loadIp(force) {
  if (ipStore && !force) return;
  try { ipStore = await bridge('/warehouse/benchmarks'); ipError = ''; } catch { ipStore = null; ipError = 'offline'; }
  if (view.page === 'inspiration' && view.filter === 'benchmark' && !dialog.open) render();
}
const listHtml = items => items?.length ? `<ul class="creator-notes">${items.map(text => `<li>${esc(text)}</li>`).join('')}</ul>` : '';
function ipPanel() {
  if (ipError) return section('个人 IP 复刻',empty('连不上本机服务，暂时读不到对标蒸馏。',btn('重试','reload-ip','small')));
  if (!ipStore) { loadIp(); return section('个人 IP 复刻','<p class="subtle">正在读取…</p>'); }
  const {benchmarks,profile} = ipStore;
  const ready = Boolean(profile.identity);
  const mine = `<div class="row note-row"><div class="row-main"><strong>${esc(profile.identity || '还没写身份句')}</strong>
    <small>${esc(ready ? ['母题：'+(profile.motifs.join(' / ') || '未填'),'可用经历 '+profile.proof.length+' 条',profile.audience ? '写给：'+profile.audience : ''].filter(Boolean).join(' · ') : '先写一句别人能复述的身份句，再列几条真实经历。复刻时只会用这里的事实，不会替你编。')}</small></div>
    <div class="actions note-actions">${btn(ready ? '改档案' : '写档案','edit-profile','small '+(ready ? '' : 'primary'))}</div></div>`;
  const cards = benchmarks.map(item => `<div class="row note-row"><div class="row-main">${safeLink(item.url) ? `<a href="${esc(safeLink(item.url))}" target="_blank" rel="noopener noreferrer">${esc(item.name)}</a>` : `<strong>${esc(item.name)}</strong>`}
    <small>${esc([item.platform,item.form,item.fans ? figure(item.fans)+' 粉' : '',item.updated ? '蒸馏于 '+item.updated : ''].filter(Boolean).join(' · '))}</small>
    <p class="ip-persona">${esc(item.persona)}</p>
    <details class="topic-details"><summary>母题、公式和依据</summary>
      ${item.motifs.length ? '<small>反复讲的母题</small>'+listHtml(item.motifs) : ''}${item.formulas.length ? '<small>标题公式</small>'+listHtml(item.formulas) : ''}
      ${item.structure ? `<small>内容结构</small><p class="subtle">${esc(item.structure)}</p>` : ''}${item.evidence.length ? '<small>数据依据</small>'+listHtml(item.evidence) : ''}
      ${item.borrow.length ? '<small>可以照搬</small>'+listHtml(item.borrow) : ''}${item.avoid ? `<small>不要学</small><p class="subtle">${esc(item.avoid)}</p>` : ''}</details></div>
    <div class="actions note-actions">${btn('照 TA 的方式复刻','ip-replica','small primary',`data-id="${esc(item.id)}"`)}</div></div>`).join('');
  const drafts = newest(data.ipReplicas).map(item => {
    const state = item.status === 'done' ? btn('看复刻稿','view-ip','small primary',`data-id="${esc(item.jobId)}"`) : badge(item.status === 'waiting' ? '等你补材料' : item.status === 'error' ? '出错了' : '复刻中',true);
    return row(item.topic || '按我的档案出题',[item.benchmark,item.form,item.note].filter(Boolean).join(' · '),'view-ip',`data-id="${esc(item.jobId)}"`,state);
  }).join('');
  if (data.ipReplicas.some(item => ['pending','waiting'].includes(item.status))) watchIp();
  return section('我的 IP 档案',mine) + section('对标蒸馏',cards || empty('还没有蒸馏过的对标。跟 Claude 说「蒸馏这个账号」并贴上主页链接。'),badge(benchmarks.length+' 个',true)) +
    (drafts ? section('复刻稿',drafts) : '');
}
function profileForm(profile) {
  openDialog('我的 IP 档案',`<form data-form="ip-profile">
    ${editField('身份句（一句别人能复述的话）','identity',profile.identity,'text','required maxlength="200" placeholder="例如：在 AI 公司带市场部，同时自己做号的人"')}
    ${editField('我要反复讲的母题（每行一个，最多 6 个）','motifs',profile.motifs.join('\n'),'textarea','maxlength="1200"')}
    ${editField('可以用的真实经历和数字（每行一条）','proof',profile.proof.join('\n'),'textarea','maxlength="6000" placeholder="例如：2026 年带团队做了 X 发布，拿到 Y 结果"')}
    ${editField('写给谁看','audience',profile.audience,'text','maxlength="200"')}
    ${editField('不讲什么','avoid',profile.avoid,'text','maxlength="300"')}
    ${actions('保存档案')}</form>`);
}
function ipReplicaForm(item) {
  openDialog('照 TA 的方式复刻',`<form data-form="ip-replica" data-id="${esc(item.id)}">
    <p class="subtle">对标：${esc(item.name)}。会先把 TA 的母题对应到你的母题，同一件事出经历、方法、观点三个版本，写出推荐版全文，并从照片库里挑配图。</p>
    ${editField('这次想讲的事（选填）','topic','','text','maxlength="150" placeholder="留空就从你的档案里挑一条经历出题"')}
    ${selectField('做成','form',[FORMATS[1],FORMATS[0]],FORMATS[1])}
    ${editField('补充说明（选填）','brief','','textarea','maxlength="4000" placeholder="具体经过、数字、想表达的态度。"')}
    ${actions('开始复刻')}</form>`);
}
function watchIp() {
  clearTimeout(ipTimer);
  ipTimer = setTimeout(async () => {
    let changed = false;
    for (const item of data.ipReplicas) {
      if (!['pending','waiting'].includes(item.status)) continue;
      try {
        const result = (await bridge('/jobs/'+item.jobId)).results.replica;
        if (result.status !== item.status || result.note !== item.note) { Object.assign(item,{status:result.status,text:result.text || '',note:result.note || ''}); changed = true; }
      } catch { /* the bridge may be offline; the next visit tries again */ }
    }
    if (changed) save();
    const onPane = view.page === 'inspiration' && view.filter === 'benchmark';
    if (changed && onPane && !dialog.open) render();
    else if (onPane && data.ipReplicas.some(item => ['pending','waiting'].includes(item.status))) watchIp();
  },5000);
}
const ipText = text => esc(text).replace(/\[照片[:：]\s*([0-9A-F]{8}(?:-[0-9A-F]{4}){3}-[0-9A-F]{12})\]/g,(_, ident) => `</pre><div class="photo-pick">${photoTag(ident)}</div><pre class="script-text replica-text">`);

function originOf(receipt) {
  if (ORIGINS.includes(receipt.origin)) return receipt.origin;
  const source = data.projects.find(item => item.id === receipt.projectId);
  return source?.projectKind === '商单' ? '商单' : source?.origin === '工作台产出' ? '工作台产出' : '原创';
}
function originTable(list) {
  const mean = (items,key) => { const values = items.map(item => item.metrics?.[key]).filter(Number.isInteger); return values.length ? Math.round(values.reduce((a,b) => a+b,0) / values.length) : null; };
  const rows = ORIGINS.map(origin => {
    const items = list.filter(item => originOf(item) === origin);
    const measured = items.filter(item => METRIC_FIELDS.some(([key]) => Number.isInteger(item.metrics?.[key])));
    return `<tr><th scope="row">${origin}</th><td>${items.length}</td><td>${measured.length}</td><td>${figure(mean(measured,'likes'))}</td><td>${figure(mean(measured,'saves'))}</td><td>${figure(mean(measured,'comments'))}</td></tr>`;
  }).join('');
  return `<div class="table-scroll"><table class="review-table"><thead><tr><th scope="col">内容来源</th><th scope="col">已发布</th><th scope="col">有数据</th><th scope="col">均赞</th><th scope="col">均藏</th><th scope="col">均评</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="subtle">均值只算录入了数据的作品。工作台产出指从爆文库复刻出来的选题。</p>`;
}
async function loadReviewExtras(force) {
  if (fanTrend && backupList && !force) return;
  try { [fanTrend,backupList] = await Promise.all([bridge('/warehouse/accounts'),bridge('/warehouse/backups')]); }
  catch { fanTrend = {offline:true,accounts:[]}; backupList = {backups:[]}; }
  if (['review','matrix'].includes(view.page) && !dialog.open) render();
}
function fanSection() {
  if (!fanTrend) { loadReviewExtras(); return section('账号粉丝走势','<p class="subtle">正在读取…</p>'); }
  if (fanTrend.offline) return section('账号粉丝走势',empty('连不上本机服务，暂时读不到数仓。',btn('重试','reload-review','small')));
  const rows = fanTrend.accounts.map(item => {
    const points = item.points.filter(point => point.fans != null), first = points[0], last = points.at(-1);
    const gain = points.length > 1 ? last.fans-first.fans : null;
    return `<tr><th scope="row">${esc(item.nickname || '未命名')}<small>${esc(LINK_NAMES[item.platform] || item.platform)}</small></th><td>${figure(last?.fans)}</td>
      <td>${gain === null ? '—' : (gain >= 0 ? '+' : '')+gain.toLocaleString('zh-CN')}</td><td>${esc(first?.day || '—')}</td><td>${item.points.length}</td></tr>`;
  }).join('');
  return section('账号粉丝走势',rows ? `<div class="table-scroll"><table class="review-table"><thead><tr><th scope="col">账号</th><th scope="col">最新粉丝</th><th scope="col">较首次记录</th><th scope="col">首次记录</th><th scope="col">记录天数</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="subtle">每次打开账号管理会记一次当天的粉丝数，存在本机数仓里。</p>` : empty('还没有记录。打开一次账号管理就会开始记。'));
}
function backupSection() {
  if (!backupList) return '';
  const rows = backupList.backups.slice(0,7).map(item => row(item.day.replace('-shrunk','（内容骤减，单独留存）'),
    `选题 ${item.summary.topics} · 项目 ${item.summary.projects} · 素材 ${item.summary.records} · 发布记录 ${item.summary.publications} · ${new Date(item.savedAt*1000).toLocaleString('zh-CN',{hour12:false})}`,
    'restore-backup',`data-day="${esc(item.day)}"`,btn('恢复到这一份','restore-backup','small',`data-day="${esc(item.day)}"`))).join('');
  return section('本机备份',rows || empty('还没有备份。在正式地址使用时，每次保存后会自动备份一份到本机数仓。'));
}
function queueBackup() {
  if (location.hostname !== 'hiamberhuang.github.io' || !(data.topics.length || data.projects.length)) return;
  clearTimeout(backupTimer);
  backupTimer = setTimeout(() => bridge('/warehouse/backup',data).then(() => { backupList = null; }).catch(() => {}),15000);
}

function scriptSegments(text) {
  let parts = String(text || '').split(/\n+/).map(part => part.trim()).filter(Boolean);
  if (parts.length === 1 && parts[0].length > 120) {
    const sentences = parts[0].match(/[^。！？!?]+[。！？!?]*/g) || parts;
    parts = [];
    for (const sentence of sentences) {
      const piece = sentence.trim();
      if (!piece) continue;
      if (parts.length && (parts.at(-1)+piece).length <= 90) parts[parts.length-1] += piece; else parts.push(piece);
    }
  }
  return parts;
}

function segmentsToShots(rows) {
  return rows.map((item,index) => ({id:id(),title:'第 '+(index+1)+' 段',narration:item.narration || '',visual:item.visual || '',timing:item.timing || ''}));
}

const EXPERTS = {xhs:['小红书版','GrowX · 小红书爆款专家'],douyin:['抖音版','豆包工作 · 抖音爆款专家']};
function polishRows(text) {
  const body = (String(text).split('【口播脚本】')[1] || String(text)).split(/\n\s*【/)[0];
  const rows = [];
  let timing = '';
  body.split(/\n+/).map(line => line.trim()).filter(Boolean).forEach(line => {
    const mark = line.match(/^[（(]\s*([\d.]+\s*[–—\-~～]\s*[\d.]+)\s*秒?\s*[）)]$/);
    if (mark) { timing = mark[1].replace(/\s/g,''); return; }
    if (timing || !rows.length) rows.push({narration:line,visual:'',timing:timing ? timing+' 秒' : ''});
    else rows.at(-1).narration += '\n'+line;
    timing = '';
  });
  return rows;
}
function polishCard(p,key) {
  const result = p.polish?.[key] || {};
  const [name,source] = EXPERTS[key];
  const chosen = p.polish?.chosen === key;
  const body = result.status === 'done' ? `<pre class="script-text">${esc(result.text)}</pre>` :
    result.status === 'error' ? `<p class="note" role="alert">${esc(result.note || '这一版没有跑成功。')}</p>` :
    result.status ? `<p class="subtle polish-wait">${esc(result.note || '已发给'+source.split(' · ')[0]+'，正在等它返回…')}</p>` :
    `<p class="subtle">点「脚本润色」后，${esc(source.split(' · ')[1])}给的脚本会出现在这里。</p>`;
  return `<section class="card card-pad polish-card"><div class="polish-head"><div><h3>${name}${chosen ? ' '+badge('已选用') : ''}</h3><p class="subtle">${esc(source)}</p></div>
    ${result.status === 'done' ? `<div class="actions">${btn('复制','copy-polish','small',`data-id="${key}"`)}${btn(chosen ? '重新生成分镜' : '用这版做分镜','use-polish','primary small',`data-id="${key}"`)}</div>` : ''}</div>${body}</section>`;
}
function polishPane(p) {
  const running = ['xhs','douyin'].some(key => ['pending','waiting'].includes(p.polish?.[key]?.status));
  if (running) watchPolish(p.id);
  return `<div class="polish-bar"><p class="subtle">原始语料会分别发给两个平台的爆款专家，各返回一版脚本；选一版进入分镜。</p>
    ${btn(running ? '润色中…' : p.polish ? '重新润色' : '脚本润色','polish-script','primary',running ? 'disabled' : '')}</div>
    <div class="polish-grid">${polishCard(p,'xhs')}${polishCard(p,'douyin')}</div>`;
}
let polishTimer = 0;
function watchPolish(projectId) {
  clearTimeout(polishTimer);
  polishTimer = setTimeout(async () => {
    const target = data.projects.find(entry => entry.id === projectId);
    if (!target?.polish?.jobId) return;
    let changed = false;
    try {
      const response = await fetch(BRIDGE_URL+'/jobs/'+target.polish.jobId);
      const job = response.ok ? await response.json() : null;
      for (const key of ['xhs','douyin']) {
        const next = job?.results?.[key];
        if (!next || JSON.stringify(next) === JSON.stringify(target.polish[key])) continue;
        target.polish[key] = {status:String(next.status || 'pending'),text:String(next.text || ''),note:String(next.note || ''),
          rows:Array.isArray(next.rows) ? next.rows.map(row => ({narration:String(row.narration || ''),visual:String(row.visual || ''),timing:String(row.timing || '')})) : []};
        changed = true;
      }
    } catch { /* bridge offline: keep waiting */ }
    if (changed) save();
    const onPane = view.page === 'editor' && view.id === projectId && view.tab === 'polish';
    if (changed && onPane) render();
    else if (onPane && ['xhs','douyin'].some(key => ['pending','waiting'].includes(target.polish[key]?.status))) watchPolish(projectId);
  }, 5000);
}

function scriptTable(p) {
  const shots = p.shots || [];
  if (!shots.length) return empty(p.script?.trim() ? '先在「脚本优化」里选一版脚本，分镜会生成在这里。' : '先在「原始语料」里写下或口述内容。',p.script?.trim() ? btn('不润色，直接按原始语料拆段','split-script','small') : '');
  return `<div class="table-scroll"><table class="script-table"><thead><tr><th scope="col">镜号</th><th scope="col">口播脚本</th><th scope="col">画面</th><th scope="col">时长</th><th scope="col"></th></tr></thead><tbody>
    ${shots.map((item,index) => {
      const idAttr = `data-id="${esc(item.id)}"`;
      return `<tr><td class="index">${index+1}</td><td>${esc(item.narration) || '<span class="subtle">待写口播</span>'}</td>
        <td>${esc(item.visual) || '<span class="subtle">待配画面</span>'}${item.fileId ? `<div>${btn('预览片段','preview-piece','small',idAttr)}</div>` : ''}</td>
        <td class="timing">${esc(item.timing)}</td><td class="tools">${btn('编辑','edit-piece','small',idAttr)}${index ? btn('↑','move-piece','small',`${idAttr} data-delta="-1" aria-label="上移"`) : ''}${index < shots.length-1 ? btn('↓','move-piece','small',`${idAttr} data-delta="1" aria-label="下移"`) : ''}</td></tr>`;
    }).join('')}</tbody></table></div>`;
}

function noteTemplates() {
  return `<div class="template-grid">${Object.entries(NOTE_REFERENCES).map(([key,item]) => `<article class="card template-note">
    <button class="template-cover" data-action="preview-template" data-id="${key}" aria-label="预览笔记：${esc(item.title)}">
      <img src="${esc(item.cover)}" referrerpolicy="no-referrer" loading="lazy" alt="${esc(item.title)}的原笔记封面"><span class="template-count">${item.images} 张</span>
    </button>
    <div class="template-caption"><h3><a href="${noteUrl(key)}" target="_blank" rel="noopener noreferrer">${esc(item.title)}</a></h3>
      <p class="template-author">${esc(item.author)}</p>
      <p>${esc(GRAPHIC_TEMPLATES[item.layout].name)} · ${esc(item.pattern)}</p>
      ${btn('引用模板','quote-template','small',`data-id="${key}" aria-label="引用${esc(GRAPHIC_TEMPLATES[item.layout].name)}模板"`)}</div>
  </article>`).join('')}</div>`;
}

function previewTemplate(key) {
  const note = NOTE_REFERENCES[key];
  if (!note) return;
  openDialog(note.title,`<p class="subtle reference-info">${esc(note.author)} · ${note.images} 张</p>
    <figure class="template-preview"><img src="${esc(note.cover)}" referrerpolicy="no-referrer" alt="${esc(note.title)}的原笔记封面"></figure>
    <p class="reference-info">${esc(note.pattern)}</p>
    <div class="template-footer"><a href="${noteUrl(key)}" target="_blank" rel="noopener noreferrer">打开小红书原笔记 ↗</a>
    ${btn('引用模板','quote-template','primary',`data-id="${key}"`)}</div>`);
}

function production() {
  const graphic = view.filter === 'graphic';
  const chosenFormat = graphic ? FORMATS[1] : FORMATS[0];
  const items = newest(data.projects.filter(item => item.format === chosenFormat));
  const templates = graphic ? `<section class="note-library"><h2>图文模板</h2>${noteTemplates()}</section>` : '';
  const action = btn(graphic ? '＋ 空白图文' : '＋ 新建口播','new-project','primary',`data-format="${chosenFormat}"`);
  return head('内容生产',graphic ? '从真实笔记里选一个版式，引用到自己的图文。' : '先写口播，再拆分镜和整理原片。',
    btn('原始素材','open-assets','ghost') + btn('我的风格','open-style','ghost') + action) +
    tabs([['video','视频'],['graphic','图文']],graphic ? 'graphic' : 'video','data-filter') + templates +
    `<div class="production-list">${section(graphic ? '图文项目' : '口播项目',items.map(item => row(item.title,
        [item.status,item.premise].filter(Boolean).join(' · '),'open-project',`data-id="${esc(item.id)}" data-tab="${graphic ? 'production' : 'draft'}"`,
        btn(graphic ? '打开分页' : '编辑口播','open-project','small',`data-id="${esc(item.id)}" data-tab="${graphic ? 'production' : 'draft'}"`))).join('') ||
        empty(graphic ? '从模板或空白项目开始。' : '新建一份口播稿，或从选题库把选题转成视频。',btn('打开选题库','go-topic-bank','small')))}</div>`;
}

function projects() {
  const today = todayKey();
  const filter = view.filter || 'all';
  const items = planningItems().filter(item =>
    filter === 'all' || (filter === 'published' ? item.status === '已发布' :
      filter === 'unscheduled' ? !item.date && item.status !== '已发布' : item.kind === filter));
  return head('项目总览','查看全部选题和商单，修改预计发布日期和制作状态。',btn('＋ 新建项目','new-project','primary')) +
    tabs([['all','全部'],['个人选题','个人选题'],['商单','商单'],['unscheduled','未排期'],['published','已发布']],filter,'data-filter') +
    section('项目与选题', items.map(item => planningRow(item,today)).join('') || empty('这个分类暂时没有项目。'));
}

function matrixProject() {
  return project() || newest(data.projects)[0];
}

function platformDraft(p,platform) {
  return p.variants.find(item => item.platform === platform) || {
    platform,language:'中文',format:p.format,title:p.postTitle || p.title,
    caption:p.caption,script:p.script,cover:p.cover,expectedDate:p.expectedDate
  };
}

function savedPublication(projectId,platform) {
  return data.publications.find(item => item.projectId === projectId && item.platform === platform);
}

function limitIssues(draft,platform) {
  const meta = PLATFORM_META[platform];
  const title = (draft.title || '').trim(), body = draft.caption || '';
  const tags = (body.match(/#[^\s#]+/g) || []).length;
  const issues = [];
  if (meta.title && title.length > meta.title) issues.push(`标题 ${title.length}/${meta.title} 字`);
  if (body.length > meta.body) issues.push(`正文 ${body.length}/${meta.body} 字`);
  if (meta.topics === 0 && tags) issues.push('这个平台不支持话题标签');
  else if (meta.topics && tags > meta.topics) issues.push(`话题 ${tags}/${meta.topics} 个`);
  return issues;
}
function limitSummary(platform) {
  const meta = PLATFORM_META[platform];
  return [meta.title ? '标题 '+meta.title+' 字' : '无标题','正文 '+meta.body+' 字',meta.images ? '图 '+meta.images+' 张' : '仅视频',
    meta.topics === 0 ? '不支持话题' : meta.topics ? '话题 '+meta.topics+' 个' : ''].filter(Boolean).join(' · ');
}
function publishState(p,platform) {
  if (savedPublication(p.id,platform)) return '已发布';
  if (p.handoff?.[platform]) return '等待本人发布';
  return p.variants.some(item => item.platform === platform) ? '草稿就绪' : '待准备';
}

const LINK_NAMES = {xhs:'小红书',douyin:'抖音',bilibili:'B站',wxGzh:'公众号',wxSph:'视频号',KWAI:'快手',linkedin:'LinkedIn',twitter:'X',tiktok:'TikTok',instagram:'Instagram',youtube:'YouTube',facebook:'Facebook',threads:'Threads',pinterest:'Pinterest'};
let linked = null, linkedError = '', linkedLoading = false, authTimer = 0;
async function loadLinked(force) {
  if (linkedLoading || (linked && !force)) return;
  linkedLoading = true;
  try {
    const response = await fetch(BRIDGE_URL+'/aitoearn/accounts');
    if (!response.ok) throw new Error();
    linked = await response.json(); linkedError = '';
  } catch { linked = null; linkedError = 'offline'; }
  linkedLoading = false;
  if (view.page === 'matrix' && !dialog.open) render();
}
function connectedSection() {
  if (!linked && !linkedError) { loadLinked(); return section('已连接的账号','<p class="subtle">正在读取…</p>'); }
  if (linkedError) return section('已连接的账号',empty('连不上本机服务，暂时读不到已连接的账号。',btn('重试','reload-linked','small')));
  if (!linked.sites.length) return section('已连接的账号',empty('还没有接入 AiToEarn。在终端保存 API Key 后，这里会显示真实账号。',btn('我已保存，重新读取','reload-linked','small')));
  const problems = Object.entries(linked.errors || {}).map(([site,message]) => `<p class="note" role="alert">${site === 'cn' ? '国内站' : '国际站'}：${esc(message)}</p>`).join('');
  const rows = linked.accounts.map(item => {
    const ok = item.status === 1;
    const avatar = safeLink(item.avatar);
    return `<div class="row account-row ${ok ? '' : 'expired'}">${avatar ? `<img class="avatar" src="${esc(avatar)}" referrerpolicy="no-referrer" alt="">` : `<span class="avatar">${esc(String(item.nickname || '?').slice(0,1))}</span>`}
      <div class="row-main"><strong>${esc(item.nickname || item.uid || '未命名账号')}</strong>
      <small>${esc([LINK_NAMES[item.platform] || item.platform,item.fans == null ? '' : Number(item.fans).toLocaleString('zh-CN')+' 粉丝',item.works == null ? '' : item.works+' 个作品',item.statsTime ? '数据更新于 '+String(item.statsTime).slice(0,10) : ''].filter(Boolean).join(' · '))}</small></div>
      ${badge(ok ? '授权正常' : '需重新授权',ok)}</div>`;
  }).join('');
  const connect = linked.platforms.map(item => btn('＋ '+item.name,'connect-account','small',`data-site="${esc(item.site)}" data-platform="${esc(item.platform)}" data-name="${esc(item.name)}"`)).join('');
  return section('已连接的账号',problems + (rows || empty('AiToEarn 里还没有授权任何账号。')) +
    (connect ? `<div class="account-add"><span class="subtle">连接账号：</span>${connect}</div>` : '') +
    (linked.sites.length < 2 ? `<p class="subtle">只接入了${linked.sites[0] === 'cn' ? '国内站，海外平台需要另存国际站的 Key' : '国际站，国内平台需要另存国内站的 Key'}。</p>` : ''),btn('刷新','reload-linked','small'));
}
function watchAuth(site,platform,sessionId) {
  clearTimeout(authTimer);
  authTimer = setTimeout(async () => {
    const status = dialog.querySelector('[data-auth-status]');
    if (!dialog.open || !status) return;
    try {
      const response = await fetch(`${BRIDGE_URL}/aitoearn/auth/${site}/${platform}/${sessionId}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      status.textContent = '授权状态：'+result.status;
      if (/success|done|complete|authorized/i.test(result.status)) { dialog.close(); alertUser('账号已连接'); loadLinked(true); return; }
      if (/fail|expire|cancel/i.test(result.status)) return;
    } catch (error) { status.textContent = error.message || '暂时查不到授权状态'; }
    watchAuth(site,platform,sessionId);
  }, 3000);
}

function accountCards() {
  const stats = platform => {
    const posts = data.publications.filter(item => item.platform === platform);
    const waiting = data.projects.filter(item => !savedPublication(item.id,platform) &&
      (item.variants.some(v => v.platform === platform) || (item.matrixTargets || []).includes(platform))).length;
    return {posts:posts.length,waiting,last:posts.map(item => item.publishedDate).sort().pop()};
  };
  const rows = PLATFORMS.flatMap(platform => data.accounts.filter(item => item.platform === platform).map(item => {
    const {posts,waiting,last} = stats(platform);
    const link = safeLink(item.url);
    const expired = item.status === ACCOUNT_STATUS[1];
    const fans = item.followers === '' || item.followers == null ? '' : Number(item.followers).toLocaleString('zh-CN')+' 粉丝'+(item.followersAt ? '（'+dateLabel(item.followersAt)+'更新）' : '');
    return `<div class="row account-row ${expired ? 'expired' : ''}"><span class="avatar">${esc(item.name.slice(0,1))}</span><div class="row-main">
      <button type="button" class="row-link" data-action="edit-account" data-id="${esc(item.id)}">${esc(item.name)}</button>
      <small>${esc([platform,item.handle,fans,item.note].filter(Boolean).join(' · '))}</small></div>
      ${badge(expired ? '需重新登录' : '正常',!expired)}
      <div class="account-stats"><span><strong>${waiting}</strong>待发</span><span><strong>${posts}</strong>已发</span><span><strong>${last ? esc(dateLabel(last)) : '—'}</strong>最近发布</span></div>
      <div class="actions">${link ? `<a class="button small" href="${esc(link)}" target="_blank" rel="noopener noreferrer">主页 ↗</a>` : ''}${posts ? btn('看数据','review-platform','small',`data-platform="${platform}"`) : ''}</div></div>`;
  })).join('');
  const missing = PLATFORMS.filter(platform => !data.accounts.some(item => item.platform === platform));
  return connectedSection() + section('手动登记的账号',(rows || empty('没接入的平台可以先手动登记。')) + (missing.length ? `<div class="account-add"><span class="subtle">还没添加：</span>${missing.map(platform =>
    btn('＋ '+platform,'new-account','small',`data-platform="${platform}"`)).join('')}</div>` : ''));
}

function accountForm(item = {}) {
  openDialog(item.id ? '编辑账号' : '添加账号',`<form data-form="account" data-id="${esc(item.id)}">
    <div class="columns">${selectField('平台','platform',PLATFORMS,item.platform)}${editField('账号名称','name',item.name,'text','required maxlength="60"')}</div>
    <div class="columns">${editField('账号 ID','handle',item.handle,'text','maxlength="60"')}${editField('粉丝数','followers',item.followers,'number','min="0" step="1"')}</div>
    <div class="columns">${selectField('登录状态','status',ACCOUNT_STATUS,item.status || ACCOUNT_STATUS[0])}${editField('主页链接','url',item.url,'url')}</div>
    ${editField('定位与备注','note',item.note,'text','maxlength="120"')}
    ${actions('保存账号',item.id ? btn('删除账号','delete-account','danger small',`data-id="${esc(item.id)}"`) : '')}</form>`);
}

function matrix() {
  const p = matrixProject();
  const introduction = head('账号管理','一份内容，按各平台的限制改成各自的版本；发布由你在平台上完成，发完回填链接。',btn('＋ 添加账号','new-account','primary')) + diagnosisSection() + accountCards() + '<h2 class="block-title">多平台发布</h2>';
  if (!p) return introduction + section('发布准备',empty('还没有内容项目，写完一条再来分发。',btn('发一条','new-project','primary')));
  const picked = new Set(p.matrixTargets || ['小红书']);
  const shown = PLATFORMS.filter(platform => picked.has(platform) || savedPublication(p.id,platform) || p.variants.some(item => item.platform === platform));
  return introduction + section('内容与平台',`<form data-form="matrix" data-project-id="${esc(p.id)}">
      <label class="field">内容项目<select id="matrix-project">${newest(data.projects).map(item =>
        `<option value="${esc(item.id)}" ${item.id === p.id ? 'selected' : ''}>${esc(item.title)}</option>`).join('')}</select></label>
      <fieldset class="platform-pick"><legend>发布平台</legend><div class="platform-grid">
        ${PLATFORMS.map(platform => `<label class="platform-choice"><input type="checkbox" name="platforms" value="${platform}" ${checked(picked.has(platform))}>
          <span><strong>${platform}</strong><small>${esc(limitSummary(platform))}</small></span></label>`).join('')}
      </div></fieldset>
      <div class="actions"><button class="button primary" type="submit" value="drafts">生成各平台版本</button>
        <button class="button" type="submit" value="export">导出所选平台发布包</button></div>
    </form>`) +
    section('各平台版本',shown.map(platform => {
      const receipt = savedPublication(p.id,platform);
      const draft = platformDraft(p,platform);
      const state = publishState(p,platform);
      const issues = receipt ? [] : limitIssues(draft,platform);
      const attrs = `data-project-id="${esc(p.id)}" data-platform="${platform}"`;
      return `<div class="row matrix-row"><div class="row-main"><strong>${platform}</strong> ${badge(state,state === '待准备' || state === '已发布')}
        <small>${esc(draft.title)}${draft.expectedDate ? ' · 预计 '+esc(dateLabel(draft.expectedDate)) : ''}</small>
        ${issues.length ? `<small class="limit-warn">超出限制：${esc(issues.join('；'))}</small>` : ''}
        ${receipt ? `<a class="subtle" href="${esc(receipt.url)}" target="_blank" rel="noopener noreferrer">作品链接 · ${esc(receipt.publishedDate)}</a>` : ''}
      </div><div class="actions">${btn('编辑','matrix-edit','small',attrs)}${receipt ? '' : btn('复制并去发布','handoff-publish','small',attrs)}${btn(receipt ? '改链接' : '回填链接','log-publication',receipt ? 'small' : state === '等待本人发布' ? 'primary small' : 'small',attrs)}</div></div>`;
    }).join('') || empty('先选择准备发布的平台。'));
}

function publicationForm(p,platform) {
  const receipt = savedPublication(p.id,platform);
  openDialog(receipt ? '编辑发布记录' : '记录发布',`<form data-form="publication" data-project-id="${esc(p.id)}" data-platform="${platform}">
    <p>${esc(p.title)} · ${platform}</p>
    ${editField('实际发布日期','publishedDate',receipt?.publishedDate || todayKey(),'date',`required max="${todayKey()}"`)}
    ${editField('已发布作品链接','url',receipt?.url,'url','required')}
    ${actions('保存发布记录')}</form>`);
}

const METRIC_FIELDS = [
  ['views','阅读 / 播放'],['likes','点赞'],['comments','评论'],['saves','收藏'],['shares','分享']
];
const displayedNumber = value => value === null || value === undefined ? '—' : value.toLocaleString('zh-CN');

function review() {
  const filter = view.reviewPlatform || '全部平台';
  const all = data.publications.filter(item => filter === '全部平台' || item.platform === filter);
  const ordered = [...all].sort((a,b) => b.publishedDate.localeCompare(a.publishedDate));
  const totals = [['已记录发布',all.length],['已录入指标',all.filter(item => METRIC_FIELDS.some(([key]) => Number.isInteger(item.metrics?.[key]))).length],
    ['已有复盘笔记',all.filter(item => item.insight).length]];
  const summary = `<div class="calendar-summary">${totals.map(([label,count]) => `<div><span>${label}</span><strong>${count}</strong></div>`).join('')}</div>`;
  const table = ordered.length ? `<div class="table-scroll"><table class="review-table">
    <thead><tr><th scope="col">作品</th>${METRIC_FIELDS.map(([,label]) => `<th scope="col">${label}</th>`).join('')}<th scope="col">数据截至</th><th scope="col">操作</th></tr></thead>
    <tbody>${ordered.map(item => {
      const name = data.projects.find(p => p.id === item.projectId)?.title || '已归档作品';
      return `<tr><th scope="row"><a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a>
        <small>${esc(item.platform)} · ${esc(item.publishedDate)} 发布 · ${originOf(item)}</small>${item.insight ? `<small>${esc(item.insight)}</small>` : ''}</th>
        ${METRIC_FIELDS.map(([key]) => `<td>${displayedNumber(item.metrics?.[key])}</td>`).join('')}
        <td>${esc(item.observedAt || '—')}</td><td>${btn('录入数据','edit-review','small',`data-id="${esc(item.id)}"`)}</td></tr>`;
    }).join('')}</tbody></table></div>` : empty('先在账号管理里记录一条已发布作品。',btn('打开账号管理','open-matrix','small'));
  return head('数据复盘','按平台记录作品表现，留下值得复用的做法。') + summary +
    section('作品表现',table,selectField('筛选平台','reviewPlatform',['全部平台',...PLATFORMS],filter,'id="review-platform"')) +
    `<div class="production-list">${section('原创、工作台产出、商单对比',originTable(all))}${fanSection()}${backupSection()}</div>`;
}

function reviewForm(receipt) {
  openDialog('录入复盘数据',`<form data-form="review" data-id="${esc(receipt.id)}">
    ${editField('数据统计日期','observedAt',receipt.observedAt || todayKey(),'date',`required min="${esc(receipt.publishedDate)}" max="${todayKey()}"`)}
    <div class="columns">${METRIC_FIELDS.map(([key,label]) => editField(label,key,receipt.metrics?.[key],'number','min="0" step="1"')).join('')}</div>
    ${selectField('内容来源','origin',ORIGINS,originOf(receipt))}
    ${editField('复盘笔记与下一步','insight',receipt.insight,'textarea')}
    <p class="subtle">按平台后台口径填写，缺失的指标可留空。</p>
    ${actions('保存复盘')}</form>`);
}

function style() {
  return head('我的风格','把自己喜欢的表达、视觉和作品记录下来。') + section('写作与视觉偏好',`<form id="style-form">
    ${editField('我的表达习惯','voice',data.style.voice,'textarea','data-style')}
    ${editField('视觉偏好','visual',data.style.visual,'textarea','data-style')}
    ${editField('代表作与参考链接','samples',data.style.samples,'textarea','data-style')}
    <p class="subtle" data-save-status>自动保存到本机</p></form>`);
}

function editor() {
  const p = project();
  if (!p) return empty('找不到这个项目。', btn('返回内容生产','open-production'));
  const video = p.format === '视频笔记';
  const steps = video ? [['draft','① 原始语料'],['polish','② 脚本优化'],['production','③ 分镜脚本'],['record','④ 录制视频'],['edit','⑤ 剪辑包装'],['detail','⑥ 发布']] :
    [['draft','文案与大纲'],['production','图文分页'],['variants','平台版本']];
  const pane = {draft: draftPane, polish: polishPane, production: productionPane, record: recordPane, edit: editPane, detail: detailPane, variants: variantsPane};
  if (!steps.some(([key]) => key === view.tab)) view.tab = 'draft';
  return head(p.title, '小红书 · ' + p.format + '　/　' + p.status,
    btn('返回内容生产','open-production','ghost') + btn('编辑排期','edit-schedule','', `data-id="${esc(p.id)}" data-source="project"`) + btn('导出制作包','export','primary')) +
    tabs(steps,view.tab,'data-editor-tab') +
    pane[view.tab](p);
}

const auto = name => `data-project="${name}"`;
function draftPane(p) {
  if (p.format === '视频笔记') return `<section class="card card-pad raw-pane"><form>
    <textarea name="script" aria-label="原始语料" ${auto('script')} class="raw-input" placeholder="口述或粘贴的原话放这里。">${esc(p.script)}</textarea>
    <p class="subtle" data-save-status>自动保存到本机</p></form>
    <div class="actions step-next">${btn('下一步：脚本润色','polish-script','primary')}</div></section>`;
  return detailPane(p);
}

function detailPane(p) {
  const video = p.format === '视频笔记';
  const scriptField = editField(video ? '原始语料' : '母稿','script',p.script,'textarea',auto('script')+' class="tall"'+(video ? ' placeholder="口述或粘贴的原话放这里，优化后的脚本在「口播与画面」里。"' : ''));
  return `<div class="editor-grid"><div class="stack">
    ${section(video ? '项目信息' : '选题与文案',`<form>
      ${editField('项目名称','title',p.title,'text',auto('title'))}
      ${video ? '' : editField('个人观点与切入角度','premise',p.premise,'text',auto('premise'))+editField('内容大纲','outline',p.outline,'textarea',auto('outline'))}
      <div class="columns">${selectField('笔记类型','format',FORMATS,p.format,auto('format'))}${selectField('制作状态','status',STATUSES,p.status,auto('status'))}</div>
      ${p.expectedDate || p.projectKind === '商单' ? `<p class="subtle">${esc(p.projectKind || '个人选题')}${p.client ? ' · ' + esc(p.client) : ''} · ${p.expectedDate ? '预计 ' + dateLabel(p.expectedDate) : '日期待定'}</p>` : ''}
      ${video ? '' : scriptField}
      <p class="subtle" data-save-status>自动保存到本机</p>
    </form>`)}
    ${section('发布文案',`<form>
      ${editField('发布标题','postTitle',p.postTitle,'text',auto('postTitle'))}
      ${editField('笔记正文','caption',p.caption,'textarea',auto('caption')+' class="tall"')}
    </form>`,btn('复制正文','copy-caption','small'))}</div>
    <div class="stack">${video ? variantsPane(p) : section('制作清单',checklist(p),btn('添加事项','new-check','small'))+reviewSection(p)+coverSection(p)}</div></div>`;
}

function coverSection(p) {
  return section('封面',`<div class="preview cover"><strong data-preview="cover">${esc(p.cover || '封面主标题')}</strong><p data-preview="coverSub">${esc(p.coverSub)}</p></div>
    <form style="margin-top:14px">${editField('封面主标题','cover',p.cover,'text',auto('cover'))}${editField('副标题','coverSub',p.coverSub,'text',auto('coverSub'))}</form>`,btn('下载 PNG','cover-download','small'));
}

const REVIEW_ITEMS = [['标题与正文','像我说的话，信息完整'],['图片与文字对应','逐张看，封面是我自己的照片或自己做的图'],
  ['时间、数字与事实','只写真实发生的事，数字能说出出处'],['发布说明与标签','AI 生成、商单合作等标注保留，标签不堆砌']];
const VERDICTS = ['可直接用','需调整','不采用'];
function reviewSection(p) {
  const saved = p.selfReview || {checks:[],verdict:'',note:''};
  const done = REVIEW_ITEMS.filter((_, index) => saved.checks[index]).length + (saved.verdict ? 1 : 0);
  return section('发布前审核',`<form data-form="self-review" class="self-review">
    ${REVIEW_ITEMS.map(([title,hint],index) => `<label class="review-item"><input type="checkbox" name="c${index}" ${checked(saved.checks[index])}><span><strong>${index+1}　${title}</strong><small>${hint}</small></span></label>`).join('')}
    <div class="review-item review-last"><span><strong>5　这篇我怎么看</strong><small>写一句优化意见。下一次复刻会先读它。</small></span></div>
    <input name="note" value="${esc(saved.note)}" maxlength="200" placeholder="例如：开头太慢，下次第一句就给结论" aria-label="优化意见">
    <div class="verdicts">${VERDICTS.map(item => `<label><input type="radio" name="verdict" value="${item}" ${checked(saved.verdict === item)} required>${item}</label>`).join('')}</div>
    <div class="actions"><button type="submit" class="button small primary">提交审核</button>${saved.time ? `<span class="subtle">上次审核 ${esc(new Date(saved.time).toLocaleDateString('zh-CN'))} · ${esc(saved.verdict)}</span>` : ''}</div></form>`,badge(done+' / 5',done < 5));
}
const reviewNotes = () => newest(data.projects.filter(item => item.selfReview?.note).map(item => ({...item,time:item.selfReview.time}))).slice(0,5)
  .map(item => `- 《${item.title}》（${item.selfReview.verdict}）：${item.selfReview.note}`).join('\n');
const withReviewNotes = brief => { const notes = reviewNotes(); return notes ? (brief ? brief+'\n\n' : '')+'【最近的审稿意见】\n'+notes : brief; };

// ---- 账号诊断：只用工作台里已有的数据，不联网 ----
function diagnosisFacts() {
  const live = deskStore && !deskStore.offline, profile = live ? deskStore.profile : null;
  const today = todayKey(), dayGap = date => Math.round((Date.parse(today)-Date.parse(date))/864e5);
  const posts = data.publications.filter(item => item.publishedDate), recent = posts.filter(item => dayGap(item.publishedDate) <= 30);
  const last = posts.map(item => item.publishedDate).sort().pop();
  const measured = posts.filter(item => Number.isInteger(item.metrics?.likes));
  const mean = (items,key) => { const values = items.map(item => item.metrics?.[key]).filter(Number.isInteger); return values.length ? Math.round(values.reduce((a,b) => a+b,0)/values.length) : null; };
  const byOrigin = ORIGINS.map(origin => { const items = measured.filter(item => originOf(item) === origin); return {origin,count:items.length,likes:mean(items,'likes'),saves:mean(items,'saves')}; });
  const best = [...measured].sort((a,b) => (b.metrics.likes+(b.metrics.saves || 0))-(a.metrics.likes+(a.metrics.saves || 0)))[0];
  const bestTitle = best ? data.projects.find(item => item.id === best.projectId)?.title || best.title || '' : '';
  const fans = (fanTrend?.accounts || []).map(item => { const points = item.points.filter(point => point.fans != null); return {name:item.nickname,platform:LINK_NAMES[item.platform] || item.platform,fans:points.at(-1)?.fans,gain:points.length > 1 ? points.at(-1).fans-points[0].fans : null,since:points[0]?.day}; }).filter(item => item.fans != null);
  const reviews = data.projects.filter(item => item.selfReview?.verdict);
  return {live,profile,benchmarks:live ? deskStore.benchmarks : null,candidates:live ? deskStore.counts.candidate || 0 : null,library:live ? deskStore.counts.library || 0 : null,
    posts:posts.length,recent:recent.length,lastGap:last ? dayGap(last) : null,measured:measured.length,likes:mean(measured,'likes'),saves:mean(measured,'saves'),byOrigin,bestTitle,
    bestLikes:best?.metrics.likes ?? null,fans,waitingReview:data.projects.filter(item => item.status === '待审核').length,
    verdicts:VERDICTS.map(item => [item,reviews.filter(entry => entry.selfReview.verdict === item).length]),notes:reviewNotes()};
}
function diagnosisRows(f) {
  const rows = [];
  const add = (area,ok,finding,next,page,filter) => rows.push({area,ok,finding,next,page,filter});
  if (!f.live) add('定位',false,'本机服务没连上，读不到 IP 档案和对标。','启动本机服务后重试','','');
  else if (!f.profile.identity) add('定位',false,'还没写身份句。对标账号都有一句能重复的身份句，你的内容现在没有锚点。','去写 IP 档案','inspiration','benchmark');
  else add('定位',f.profile.motifs.length >= 2 && f.profile.proof.length >= 5,`身份句：${f.profile.identity}。母题 ${f.profile.motifs.length} 个，可用经历 ${f.profile.proof.length} 条${f.profile.motifs.length < 2 || f.profile.proof.length < 5 ? '，偏少：母题至少 2 个、经历至少 5 条，复刻才有东西可写' : ''}。`,'补档案','inspiration','benchmark');
  add('节奏',f.recent >= 4 && f.lastGap !== null && f.lastGap <= 10,f.posts ? `近 30 天登记发布 ${f.recent} 条，最近一条在 ${f.lastGap} 天前。${f.recent < 4 ? '少于每周 1 条，爆款后也接不上后续。' : ''}` : '还没有登记过发布记录，节奏无从判断。',f.posts ? '去排期' : '去登记发布','home','');
  if (f.measured < 5) add('数据',false,`录了数据的作品只有 ${f.measured} 条，不够下结论。先把已发布作品的赞藏评回填。`,'去回填','review','');
  else {
    const mine = f.byOrigin.find(item => item.origin === '原创'), made = f.byOrigin.find(item => item.origin === '工作台产出');
    const compare = mine.count >= 3 && made.count >= 3 ? `原创均赞 ${mine.likes}，复刻产出均赞 ${made.likes}。` : '原创和复刻各自不足 3 条，暂不比较。';
    add('数据',true,`${f.measured} 条有数据：均赞 ${f.likes}、均藏 ${f.saves ?? '—'}${f.likes && f.saves != null ? '，藏赞比 '+(f.saves/f.likes).toFixed(2) : ''}。表现最好的是《${f.bestTitle}》（赞 ${f.bestLikes}）。${compare}`,'看复盘','review','');
  }
  if (f.fans.length) { const main = [...f.fans].sort((a,b) => b.fans-a.fans)[0]; add('粉丝',main.gain === null || main.gain >= 0,`${main.platform}「${main.name}」${main.fans.toLocaleString('zh-CN')} 粉${main.gain === null ? '，只有一天的记录，还看不出走势' : `，自 ${main.since} 起 ${main.gain >= 0 ? '+' : ''}${main.gain}`}。`,'看走势','review',''); }
  if (f.live) add('选题储备',f.candidates <= 30 && f.library >= 5,`候选 ${f.candidates} 条待筛，爆文库 ${f.library} 条，对标蒸馏 ${f.benchmarks} 个。${f.candidates > 30 ? '候选积压，先筛一轮。' : ''}${f.library < 5 ? '爆文库不到 5 条，复刻没有参考。' : ''}`,'筛候选','inspiration','candidate');
  const reviewed = f.verdicts.reduce((sum,[,count]) => sum+count,0);
  add('审稿',f.waitingReview === 0 && reviewed > 0,reviewed ? `审过 ${reviewed} 篇：${f.verdicts.map(([name,count]) => name+' '+count).join('、')}。${f.waitingReview ? f.waitingReview+' 篇还在待审核。' : ''}` : '还没有用过发布前审核。每篇过一遍 5 项清单，意见会带进下一次复刻。','去内容生产','production','');
  return rows;
}
function diagnosisSection() {
  if (!deskStore) loadDesk();
  if (!fanTrend) loadReviewExtras();
  const rows = diagnosisRows(diagnosisFacts());
  const todo = rows.filter(item => !item.ok).length;
  const report = data.diagnosis;
  if (report && ['pending','waiting'].includes(report.status)) watchDiagnosis();
  const deep = report?.status === 'done' ? btn('看深度诊断','view-diagnosis','small primary') : report && report.status !== 'error' ? badge('深度诊断进行中',true) : '';
  return section('账号诊断',rows.map(item => `<div class="row note-row"><div class="row-main"><strong>${esc(item.area)}</strong><small>${esc(item.finding)}</small></div>
    <div class="actions note-actions">${badge(item.ok ? '正常' : '要处理',item.ok)}${item.page ? btn(item.next,'goto','small',`data-page="${item.page}" data-to="${item.filter}"`) : ''}</div></div>`).join('') +
    `<p class="subtle">只根据工作台里已有的记录判断，不联网。数据不够的地方会直接说不够。</p><div class="actions">${deep}${btn(report?.status === 'done' ? '重新诊断' : '让 Claude 写深度诊断','ask-diagnosis','small')}</div>`,badge(todo ? todo+' 项要处理' : '都正常',!todo));
}
let diagnosisTimer = 0;
function watchDiagnosis() {
  clearTimeout(diagnosisTimer);
  diagnosisTimer = setTimeout(async () => {
    const report = data.diagnosis;
    if (!report || !['pending','waiting'].includes(report.status)) return;
    try {
      const result = (await bridge('/jobs/'+report.jobId)).results.report;
      if (result.status !== report.status) { Object.assign(report,{status:result.status,text:result.text || '',note:result.note || ''}); save(); if (view.page === 'matrix' && !dialog.open) render(); return; }
    } catch { /* the bridge may be offline */ }
    if (view.page === 'matrix') watchDiagnosis();
  },5000);
}

function checklist(p) {
  return p.checks.length ? `<div class="checklist">${p.checks.map((item,i) => `<label><input type="checkbox" data-check="${i}" ${checked(item.done)}>${esc(item.text)}</label>`).join('')}</div>` : empty('还没有待办。');
}

const filesSection = (p,hint) => section('项目附件',data.files.filter(file => p.fileIds.includes(file.id)).map(file => row(file.name, [fileSize(file.size),p.finalVideoId===file.id ? '成片' : ''].filter(Boolean).join(' · '),'file-download',
  `data-id="${esc(file.id)}"`, isVideoFile(file) ? `<div class="actions">${btn('预览','preview-file','small',`data-id="${file.id}"`)}${p.finalVideoId === file.id ? '' : btn('设为成片','set-final','small',`data-id="${file.id}"`)}</div>` : '')).join('') || empty(hint),btn('添加文件','attach-project','small'));
const linkedSection = p => section('引用素材',data.records.filter(item => p.assetIds.includes(item.id)).map(item => row(item.title,RECORDS[item.kind][0],'edit-record',`data-id="${esc(item.id)}"`)).join('') || empty('项目还没有引用素材。'),btn('关联素材','link-assets','small'));

function storyboardPane(p) {
  return section('分镜脚本',scriptTable(p),btn('＋ 添加一镜','add-piece','small')) +
    (p.story ? section('分镜总纲',`<form>${editField('时间、画面与字幕','story',p.story,'textarea',auto('story'))}<p class="subtle" data-save-status>自动保存到本机</p></form>`) : '');
}
function recordPane(p) {
  const lines = (p.shots || []).map(item => item.narration).filter(Boolean);
  return `<div class="editor-grid"><div class="stack">
    ${section('提词稿',lines.length ? `<pre class="script-text prompter">${esc(lines.join('\n\n'))}</pre>` : empty('分镜脚本定下来后，口播稿会汇总在这里，方便照着录。'),lines.length ? btn('复制','copy-prompter','small') : '')}
    ${filesSection(p,'录完把口播原片和录屏放到这里。')}</div>
    <div class="stack">${section('制作清单',checklist(p),btn('添加事项','new-check','small'))+reviewSection(p)}</div></div>`;
}
function editPane(p) {
  return `<div class="editor-grid"><div class="stack">${filesSection(p,'剪好的成片放这里，并设为成片。')}${linkedSection(p)}</div>
    <div class="stack">${coverSection(p)}</div></div>`;
}

function productionPane(p) {
  const video = p.format === '视频笔记';
  if (video) return storyboardPane(p);
  const collection = video ? p.shots || [] : p.pages || [];
  const label = video ? '镜头' : '页面';
  const rows = collection.map((item,index) => {
    const idAttr = `data-id="${esc(item.id)}"`;
    const move = (label,delta) => btn(label,'move-piece','small',`${idAttr} data-delta="${delta}"`);
    const detail = video ? [item.timing,item.visual,item.narration].filter(Boolean).join(' · ') : item.body;
    return `<div class="row story-row"><div class="row-main"><button class="row-link" data-action="edit-piece" ${idAttr}>${index+1}. ${esc(item.title)}</button><small>${esc(detail)}</small></div><div class="actions">
      ${index ? move('上移',-1) : ''}${index<collection.length-1 ? move('下移',1) : ''}
      ${video ? (item.fileId ? btn('预览片段','preview-piece','small',idAttr) : '') : btn('预览','preview-page','small',idAttr)+btn('PNG','page-png','small',idAttr)}</div></div>`;
  }).join('');
  return `<div class="editor-grid"><div class="stack">
    ${section('图文分页',projectLayoutPicker(p) + (rows || empty('添加封面或内页，调整顺序后逐页导出。')),btn('＋ 添加'+label,'add-piece','small'))}
    ${p.story ? section('排版笔记',`<form>
      ${editField('版式与素材要求','story',p.story,'textarea',auto('story'))}
      <p class="subtle" data-save-status>自动保存到本机</p></form>`) : ''}
    ${filesSection(p,'可添加图片或截图。')}</div>
    <div class="stack">${linkedSection(p)}
    ${section('制作清单',checklist(p),btn('添加事项','new-check','small'))+reviewSection(p)}</div></div>`;
}

function isVideoFile(file) {
  return file.type?.startsWith('video/') || /\.(mp4|mov|webm|m4v|ogv)$/i.test(file.name);
}
function pieces(p) {
  const key = p.format === '视频笔记' ? 'shots' : 'pages';
  return p[key] ||= [];
}
const layoutOptions = layout => `<option value="" ${layout ? '' : 'selected'}>经典文字卡</option>${Object.entries(GRAPHIC_TEMPLATES).map(([key,template]) => `<option value="${key}" ${key === layout ? 'selected' : ''}>${esc(template.name)}</option>`).join('')}`;
const projectLayoutPicker = p => `<label class="field project-layout">整篇笔记版式<select id="graphic-layout">${layoutOptions(p.graphicTemplate)}</select></label>${
  NOTE_REFERENCES[p.templateReference] ? `<p class="reference-info"><a href="${noteUrl(p.templateReference)}" target="_blank" rel="noopener noreferrer">查看引用的原笔记 ↗</a></p>` : ''}`;

function pieceForm(p,item = {}) {
  const video = p.format === '视频笔记';
  const files = data.files.filter(file => p.fileIds.includes(file.id) && isVideoFile(file));
  const images = data.files.filter(file => p.fileIds.includes(file.id) && file.type?.startsWith('image/'));
  openDialog((item.id ? '编辑' : '添加')+(video ? '一段' : '页面'),`<form data-form="piece" data-id="${esc(item.id)}">
    ${video ? `<input type="hidden" name="title" value="${esc(item.title || '第 '+((p.shots || []).length+1)+' 段')}">` : editField('页面标题','title',item.title,'text','required maxlength="60"')}
    ${video ? `    ${editField('口播','narration',item.narration,'textarea')}
    ${editField('对应画面','visual',item.visual,'textarea')}
    ${editField('时长或时间段','timing',item.timing,'text','placeholder="例如 7 秒"')}
    <label class="field">使用的视频素材<select name="fileId"><option value="">待选择</option>${files.map(file => `<option value="${file.id}" ${item.fileId === file.id ? 'selected' : ''}>${esc(file.name)}</option>`).join('')}</select></label>
    <div class="columns">${editField('原片起点（秒）','inTime',item.inTime,'number','min="0" step="0.1"')}${editField('原片终点（秒）','outTime',item.outTime,'number','min="0" step="0.1"')}</div>`
    : `${editField('页面正文','body',item.body,'textarea','maxlength="260"')}
    <div class="columns"><label class="field">页面版式<select name="layout">${layoutOptions(item.layout ?? p.graphicTemplate)}</select></label>
    ${selectField('经典文字卡配色','theme',['暖白','深紫'],item.theme)}</div>
    <label class="field">图片或截图<select name="imageId"><option value="">无配图</option>${images.map(file => `<option value="${esc(file.id)}" ${item.imageId === file.id ? 'selected' : ''}>${esc(file.name)}</option>`).join('')}</select></label>
    <label class="field">上传配图<input type="file" name="imageUpload" accept="image/png,image/jpeg,image/webp,image/gif"></label>`}
    ${actions('保存',item.id ? btn('移除','remove-piece','danger small',`data-id="${esc(item.id)}"`) : '')}</form>`);
}

async function showVideo(file,item = {}) {
  if (!file) throw new Error('找不到这段视频素材。');
  const blob = await fileTransaction('readonly',store => store.get(file.id));
  if (!blob) throw new Error('这段视频未保存在当前浏览器。');
  openDialog(file.name,'<video class="video-preview" controls playsinline preload="metadata"></video>');
  const video = dialog.querySelector('video');
  mediaPreviewUrl = URL.createObjectURL(blob);
  video.src = mediaPreviewUrl;
  const start = Math.max(0,Number(item.inTime) || 0);
  const end = Number(item.outTime);
  video.addEventListener('loadedmetadata',() => { video.currentTime = Math.min(start,video.duration || start); },{once:true});
  if (end > start) video.addEventListener('timeupdate',() => { if (video.currentTime >= end) video.pause(); });
}

function variantsPane(p) {
  return section('其他平台版本',p.variants.length ? p.variants.map(item => row(item.platform, [item.language,item.format,item.expectedDate ? '预计 '+dateLabel(item.expectedDate) : '',item.title || '待拟标题'].filter(Boolean).join(' · '), 'edit-variant', `data-id="${esc(item.id)}"`, badge('可编辑',true))).join('') :
    empty('从当前笔记复制文案作为起点，再按各平台的受众调整。'),btn('＋ 新建版本','new-variant','small'));
}

function openDialog(title, body) {
  if (mediaPreviewUrl) { URL.revokeObjectURL(mediaPreviewUrl); mediaPreviewUrl = ''; }
  if (dialog.open) dialog.close();
  dialog.innerHTML = `<div class="dialog-body"><div class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2>${btn('×','close','ghost small dismiss','aria-label="关闭"')}</div>${body}</div>`;
  dialog.showModal();
}

function actions(saveLabel, left = '') {
  return `<div class="dialog-actions">${left}${btn('取消','close','ghost')}<button class="button primary" type="submit">${saveLabel}</button></div>`;
}

function recordForm(kind, item = {}) {
  const trend = kind === 'trend';
  const benchmark = kind === 'benchmark';
  const material = !trend && !benchmark;
  const url = safeLink(item.url);
  const file = data.files.find(file => file.id === item.fileId);
  openDialog((item.id ? '编辑' : '添加') + RECORDS[kind][0],`<form data-form="record" data-kind="${kind}" data-id="${esc(item.id)}">
    ${editField(trend ? '话题' : benchmark ? '作品标题' : '素材标题','title',item.title,'text','required maxlength="150"')}
    ${benchmark ? `<div class="columns">${editField('对标账号','account',item.account)}${selectField('作品形式','format',FORMATS,item.format)}</div>` : ''}
    ${trend || benchmark ? selectField('灵感来源','sourceName',['请选择来源',...INSPIRATION_SOURCES],item.sourceName || (benchmark ? '对标账号' : '请选择来源')) : ''}
    ${editField('原始链接','url',item.url,'url')}
    ${url ? `<a class="link-text" href="${esc(url)}" target="_blank" rel="noopener noreferrer">打开原始链接</a>` : ''}
    ${trend ? `<div class="columns">${editField('本期讨论量','current',item.current,'number','min="0" step="1"')}${editField('上期讨论量','previous',item.previous,'number','min="0" step="1"')}</div>
    ${editField('两个时间窗及数据口径','window',item.window,'text','placeholder="例如 11.30–12.06 对比 11.23–11.29，笔记数"')}` : ''}
    ${editField(trend ? '读者在聊什么' : benchmark ? '想借鉴的表达方式' : '内容与使用说明','notes',item.notes,'textarea')}
    ${material ? selectField('公开范围','visibility',['待确认公开范围','仅内部使用','可公开引用'],item.visibility) : ''}
    ${material ? `<label class="field">${file ? '更换附件' : '添加附件'}<input type="file" name="attachment"></label>` : ''}
    ${file ? btn('下载现有附件','file-download','small',`data-id="${esc(file.id)}"`) : ''}
    ${actions('保存记录',item.id ? btn('删除记录','delete-record','danger small',`data-id="${esc(item.id)}"`) + btn('转成选题','record-topic','small',`data-id="${esc(item.id)}"`) : '')}</form>`);
}

function topicForm(item = {}) {
  openDialog(item.id ? '编辑选题' : '新建选题',`<form data-form="topic" data-id="${esc(item.id)}">
    ${editField('你想讲什么？','rawIdea',item.rawIdea || item.angle,'textarea','autofocus maxlength="8000" class="idea-input"')}
    ${editField('标题（可留空，自动取第一句）','title',item.title,'text','maxlength="150"')}
    ${selectField('选题类型','format',FORMATS,item.format)}
    ${item.id ? '' : (item.links || []).map(key => `<input type="hidden" name="links" value="${esc(key)}">`).join('')}
    ${item.projectId ? '<p class="subtle">此选题已进入制作，口播和排期请在项目里改。</p>' : ''}
    ${actions('保存选题',item.id && !item.projectId ? btn('删除选题','delete-topic','danger small',`data-id="${esc(item.id)}"`) : '')}
  </form>`);
}

function topicDraft(raw) {
  const filler = /^(?:(?:那个|然后呢?|就是说|嗯+|呃+|啊+|就是|其实吧|我想说一下)[，,、\s]*)+/;
  const parts = [...new Set((raw.match(/[^。！？!?；;\r\n]+[！？!?]?/g) || [])
    .map(part => part.trim().replace(/^[-•\s]+/,'').replace(filler,'').trim())
    .filter(part => part.length > 1))];
  const audience = raw.match(/(?:想讲给|主要给|给谁看[：:]?)\s*([^。！？；，,\n]{2,28}?)(?:看|听|[。！？；，,\n]|$)/)?.[1]?.trim() || '';
  const title = parts[0]?.replace(/^(?:我想(?:讲|聊)(?:个|一件|一下)?|选题[：:])\s*/,'').split(/[，,]/)[0].trim() || raw.trim();
  const highlights = parts.map((part,index) => ({part,index,weight:(index === 0 ? 3 : 0)+
    (/(?:发现|关键|结论|因为|所以|但|结果|想讲|我觉得|最难|问题|可以|先|最后)/.test(part) ? 2 : 0)+Math.min(part.length,42)/42}));
  const points = highlights.sort((a,b) => b.weight-a.weight || a.index-b.index).slice(0,6).sort((a,b) => a.index-b.index);
  return {title:title.slice(0,52), points:points.map(({part}) => '• '+part).join('\n'), audience};
}

let topicRecognition = null;
function dictateTopic(button) {
  if (topicRecognition) { topicRecognition.stop(); return; }
  const form = button.form;
  const text = form.elements.rawIdea;
  const status = form.querySelector('[data-topic-status]');
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Speech) {
    text.focus();
    status.textContent = '当前浏览器不能直接口述，可在文本框用系统听写，或粘贴转写稿。';
    return;
  }
  const recognition = new Speech();
  recognition.lang = 'zh-CN';
  recognition.continuous = true;
  recognition.onstart = () => { button.textContent = '结束口述'; status.textContent = '正在听写…'; };
  recognition.onresult = event => {
    if (topicRecognition !== recognition || !form.isConnected) return;
    const addition = Array.from(event.results).slice(event.resultIndex).filter(result => result.isFinal).map(result => result[0].transcript.trim()).join('。');
    if (addition) text.value = [text.value,addition].filter(Boolean).join('\n').slice(0,text.maxLength);
  };
  recognition.onerror = () => { status.textContent = '语音听写未完成，可在文本框用系统听写或粘贴文字。'; };
  recognition.onend = () => {
    if (topicRecognition === recognition) topicRecognition = null;
    button.textContent = '开始口述';
    if (status.textContent === '正在听写…') status.textContent = text.value.trim() ? '口述已结束。' : '没有识别到内容，可以再试一次。';
  };
  try { recognition.start(); topicRecognition = recognition; }
  catch { status.textContent = '无法开启听写，可直接输入或粘贴文字。'; }
}

function sourcePicker(selected, onlyMaterial) {
  const items = newest(data.records.filter(item => !onlyMaterial || ['personal','brief'].includes(item.kind)));
  return items.length ? `<div class="checklist source-list">${items.map(item => `<label><input type="checkbox" name="links" value="${esc(item.id)}" ${checked(selected.includes(item.id))}>${esc(item.title)} · ${RECORDS[item.kind][0]}</label>`).join('')}</div>` : '<p class="subtle">先在灵感或原始素材里添加记录。</p>';
}

function planningFields(item, status = false) {
  return `<div class="columns">${selectField('项目类型','projectKind',PROJECT_TYPES,item.projectKind || PROJECT_TYPES[0])}
    ${editField('预计发布日期','expectedDate',item.expectedDate,'date','min="1900-01-01" max="9999-12-31"')}</div>
    ${editField('客户 / 品牌（商单选填）','client',item.client,'text','maxlength="100"')}
    ${status ? selectField('制作状态','status',STATUSES,item.status) : ''}`;
}

function scheduleForm(item, source) {
  openDialog('编辑排期',`<form data-form="schedule" data-source="${source}" data-id="${esc(item.id)}">
    <p>${esc(item.title)}</p>${planningFields(item,source === 'project')}${actions('保存排期')}</form>`);
}

function applySchedule(item, fields) {
  item.projectKind = PROJECT_TYPES.includes(fields.projectKind) ? fields.projectKind : PROJECT_TYPES[0];
  item.expectedDate = fields.expectedDate || '';
  item.client = item.projectKind === '商单' ? (fields.client || '').trim() : '';
  if (STATUSES.includes(fields.status)) item.status = fields.status;
}

function newProjectForm(preset = {}) {
  const template = GRAPHIC_TEMPLATES[preset.template];
  const reference = NOTE_REFERENCES[preset.reference];
  openDialog(template ? '引用模板 · '+template.name : preset.format === FORMATS[0] ? '新建口播项目' : '新建创作项目',
    `<form data-form="new-project" data-template="${template ? esc(preset.template) : ''}" data-reference="${reference ? esc(preset.reference) : ''}">
    ${reference ? `<p class="subtle">参考笔记 · ${esc(reference.title)}</p>` : ''}
    ${editField('你想讲什么？','rawIdea','','textarea','autofocus maxlength="8000" class="idea-input" placeholder="直接说，或粘贴一段想法。说完就进稿子，标题可以先不填。"')}
    <div class="actions">${btn('开始口述','dictate-topic','small')}</div>
    <p class="subtle topic-status" data-topic-status aria-live="polite"></p>
    ${editField('标题（可留空，自动取第一句）','title','','text','maxlength="150"')}
    ${template ? `<input type="hidden" name="format" value="图文笔记">` : selectField('笔记类型','format',FORMATS,preset.format)}
    <details class="topic-details" ${preset.expectedDate || preset.projectKind ? 'open' : ''}><summary>排期与商单</summary>${planningFields(preset)}</details>
    ${actions('开始写')}</form>`);
}

function createProject(fields, topic) {
  const item = {
    id: id(), topicId: topic?.id || '', title: fields.title, premise: fields.premise || '',
    format: fields.format, status: '待制作', script: '', story: '', cover: '', coverSub: '',
    caption: '', postTitle: '', fileIds: [], assetIds: [...(topic?.links || [])],
    checks: [], variants: [], time: Date.now()
  };
  if (topic?.origin) item.origin = topic.origin;
  if (!topic && fields.rawIdea) {
    item.script = fields.rawIdea;
    item.outline = fields.outline || '';
  }
  if (topic?.rawIdea) {
    item.script = topic.rawIdea;
    item.outline = topic.angle || '';
    item.premise = (topic.angle || '').split('\n')[0].replace(/^•\s*/, '');
  }
  const template = GRAPHIC_TEMPLATES[fields.template];
  if (template && item.format === FORMATS[1]) {
    item.graphicTemplate = fields.template;
    if (NOTE_REFERENCES[fields.reference]) item.templateReference = fields.reference;
    item.pages = template.pages.map((title,index) => ({id:id(),title:index === 0 ? fields.title.slice(0,60) : title,body:'',layout:fields.template,theme:'暖白'}));
  }
  applySchedule(item, topic || fields);
  if (topic) topic.projectId = item.id;
  data.projects.push(item);
  save();
  if (dialog.open) dialog.close();
  go('editor',{id:item.id,tab:template ? 'production' : 'draft'});
}

function variantHint(platform,draft) {
  if (!PLATFORM_META[platform]) return '';
  const issues = limitIssues(draft,platform);
  return platform+'：'+limitSummary(platform)+(issues.length ? '　超出：'+issues.join('；') : '　都在限制内');
}
function variantForm(item, selectedProject = project()) {
  const p = selectedProject;
  const current = item || {platform:'抖音',language:'中文',format:p.format,title:p.postTitle || p.title,caption:p.caption,script:p.script,cover:p.cover};
  openDialog(item?.id ? '编辑平台版本' : '新建平台版本',`<form data-form="variant" data-project-id="${esc(p.id)}" data-id="${esc(item?.id)}">
    <div class="columns">${selectField('平台','platform',PLATFORMS,current.platform)}${selectField('语言','language',LANGUAGE,current.language)}</div>
    <div class="columns">${selectField('版本形式','format',[...FORMATS,'长文','短帖'],current.format || p.format)}${editField('预计发布日期','expectedDate',current.expectedDate,'date')}</div>
    ${editField('平台标题','title',current.title,'text','required')}
    ${editField('平台封面文案','cover',current.cover)}
    ${editField('平台正文','caption',current.caption,'textarea')}
    <p class="subtle" data-limit-hint>${esc(variantHint(current.platform,current))}</p>
    ${editField('视频口播或图文改稿','script',current.script,'textarea')}
    ${actions('保存此版本')}</form>`);
}

function openSearch() {
  openDialog('搜索工作台',`<label class="field">搜索关键词<input id="search-input" autocomplete="off" placeholder="项目、选题、素材或灵感"></label><div class="search-results" id="search-results"></div>`);
  search('');
}

function search(query) {
  const q = query.trim().toLowerCase();
  const all = [...data.projects.map(item => ({...item, type:'项目',action:'open-project'})),
    ...data.topics.map(item => ({...item,type:'选题',action:'edit-topic'})),
    ...data.records.map(item => ({...item,type:RECORDS[item.kind][0],action:'edit-record'}))];
  const results = newest(all).filter(item => [item.title,item.notes,item.angle,item.premise,item.script].some(value => (value || '').toLowerCase().includes(q))).slice(0,15);
  document.querySelector('#search-results').innerHTML = results.map(item => row(item.title,item.type,item.action,`data-id="${esc(item.id)}"`)).join('') || empty('没有找到匹配的内容。');
}

dialog.addEventListener('close',() => {
  if (topicRecognition) { topicRecognition.abort(); topicRecognition = null; }
  if (!dialog.open && mediaPreviewUrl) { URL.revokeObjectURL(mediaPreviewUrl); mediaPreviewUrl = ''; }
});

function database() {
  if (!dbPromise) dbPromise = new Promise((resolve,reject) => {
    const request = indexedDB.open('amber-studio-assets',1);
    request.onupgradeneeded = () => request.result.createObjectStore('files');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { dbPromise = null; reject(request.error); };
  });
  return dbPromise;
}

async function fileTransaction(mode, perform) {
  const db = await database();
  return new Promise((resolve,reject) => {
    const transaction = db.transaction('files',mode);
    const request = perform(transaction.objectStore('files'));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error || new Error('文件操作已中止'));
  });
}

async function storeFile(file) {
  const meta = {id:id(),name:file.name,type:file.type,size:file.size};
  await fileTransaction('readwrite',store => store.put(file,meta.id));
  data.files.push(meta);
  return meta.id;
}

async function removeFile(fileId) {
  if (!fileId || data.records.some(item => item.fileId === fileId) || data.projects.some(item => item.fileIds.includes(fileId))) return;
  await fileTransaction('readwrite',store => store.delete(fileId));
  data.files = data.files.filter(file => file.id !== fileId);
  save();
}

function download(blob, name) {
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 60000);
}

function validName(name) {
  return (name || '未命名').replace(/[/\\:*?"<>|\u0000-\u001f]/g,'-').slice(0,100);
}

function coverImage(p) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1440;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#5b21b6';
  ctx.fillRect(0,0,1080,1440);
  ctx.strokeStyle = '#ede9fe3b';
  ctx.lineWidth = 2;
  for (let radius = 70; radius < 800; radius += 31) {
    ctx.beginPath();
    ctx.arc(1090,100,radius,0,Math.PI*2);
    ctx.stroke();
  }
  const makeLines = (value, width) => {
    const lines = [];
    let line = '';
    for (const char of value) {
      if (char === '\n' || (line && ctx.measureText(line + char).width > width)) {
        lines.push(line);
        line = char === '\n' ? '' : char;
      } else line += char;
    }
    if (line) lines.push(line);
    return lines;
  };
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#faf9f7';
  const family = '-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.font = `700 106px ${family}`;
  const main = makeLines((p.cover || p.postTitle || p.title).slice(0,50),880);
  ctx.font = `450 48px ${family}`;
  const secondary = makeLines((p.coverSub || '').slice(0,92),880);
  const origin = (1440 - main.length * 123 - (secondary.length ? 34 + secondary.length * 71 : 0)) / 2;
  ctx.font = `700 106px ${family}`;
  main.forEach((line,index) => ctx.fillText(line,100,origin+index*123));
  ctx.fillStyle = '#ede9fe';
  ctx.font = `450 48px ${family}`;
  secondary.forEach((line,index) => ctx.fillText(line,100,origin+main.length*123+34+index*71));
  return new Promise((resolve,reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('封面未能生成，请重试。')),'image/png'));
}

function markdown(p) {
  const chunks = [
    ['内容角度',p.premise], ['内容大纲',p.outline], ['发布标题',p.postTitle], ['笔记正文',p.caption],
    ['封面', [p.cover,p.coverSub].filter(Boolean).join('\n')], ['口播或母稿',p.script], ['分镜或分页',p.story],
    ['制作清单',p.checks.map(item => `- [${item.done ? 'x' : ' '}] ${item.text}`).join('\n')],
    ['图文分页',(p.pages || []).map((item,i) => `### ${i+1}. ${item.title}\n\n${item.body || ''}`).join('\n\n')],
    ['视频镜头',(p.shots || []).map((item,i) => `### ${i+1}. ${item.title}\n\n${[item.timing,item.visual,item.narration].filter(Boolean).join('\n\n')}${item.fileId ? '\n\n素材：'+(data.files.find(file => file.id === item.fileId)?.name || '')+' '+(item.inTime || '0')+'–'+(item.outTime || '结尾') : ''}`).join('\n\n')],
    ['平台版本',p.variants.map(item => `### ${item.platform} · ${item.language}\n\n${[item.format,item.expectedDate,item.title,item.cover,item.caption,item.script].filter(Boolean).join('\n\n')}`).join('\n\n')]
  ];
  return `# ${p.title}\n\n小红书 · ${p.format} · ${p.status}\n\n${chunks.filter(([,value]) => value).map(([label,value]) => `## ${label}\n\n${value}`).join('\n\n')}\n`;
}

function paintNote(canvas,item,index,total,image) {
  const ctx = canvas.getContext('2d');
  const layout = item.layout;
  const dark = layout === 'poster' && index === 0;
  const accent = dark ? '#dccafb' : '#5b21b6';
  const ink = dark ? '#ffffff' : '#1f1730';
  const muted = dark ? '#ede5fb' : '#5e556d';
  const font = '-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
  const left = 88;
  const width = 904;
  const rect = (x,y,w,h,color) => { ctx.fillStyle = color; ctx.fillRect(x,y,w,h); };
  function textBlock(value,y,size,weight,color,maxHeight = 900,x = left,span = width) {
    let lines;
    do {
      ctx.font = `${weight} ${size}px ${font}`;
      lines = [''];
      for (const char of value || '') {
        const line = lines.length - 1;
        if (char === '\n') lines.push('');
        else if (lines[line] && ctx.measureText(lines[line] + char).width > span) lines.push(char);
        else lines[line] += char;
      }
      if (lines.length * size * 1.4 <= maxHeight) break;
      size -= 2;
    } while (size >= 18);
    if (size < 18) throw new Error('这页文字太密，请分成两张再导出。');
    ctx.fillStyle = color;
    lines.forEach((line,i) => ctx.fillText(line,x,y+i*size*1.4));
    return y + lines.length * size * 1.4;
  }

  function media(y,height) {
    const scale = Math.min(width/image.width,height/image.height);
    const w = image.width*scale, h = image.height*scale;
    rect(left,y,width,height,layout === 'evidence' ? '#eeebf4' : '#f6f1fc');
    ctx.drawImage(image,left+(width-w)/2,y+(height-h)/2,w,h);
  }

  ctx.textBaseline = 'top';
  rect(0,0,1080,1440,dark ? '#492381' : layout === 'thread' ? '#ffffff' : '#fdfcfb');
  let y = 142;
  if (layout === 'thread') {
    ctx.fillStyle = '#efe7fb';
    ctx.beginPath(); ctx.arc(139,160,49,0,Math.PI*2); ctx.fill();
    textBlock('A',137,43,750,'#5b21b6',90,123,65);
    textBlock('Amber',111,39,740,ink,80,218,570);
    textBlock('创作笔记',164,28,500,muted,64,218,570);
    rect(left,246,width,2,'#e7e0ed');
    y = 307;
  } else if (layout === 'poster') {
    rect(left,125,113,9,accent);
    y = dark ? 289 : 225;
  } else if (layout === 'editorial') {
    rect(left,117,width,3,'#d6c6ea');
    y = 177;
  }

  const titleSize = dark ? 104 : layout === 'thread' ? 68 : 72;
  if (layout === 'evidence' && image && index === 0) {
    media(y,495);
    y += 535;
  }
  y = textBlock(item.title,y,titleSize,780,ink,dark ? 670 : 310) + 45;
  if (layout === 'evidence' && image && index !== 0) {
    const height = Math.min(520,1150-y);
    media(y,height);
    y += height+43;
  }
  const beneath = image && layout !== 'evidence';
  const bottom = 1282;
  y = textBlock(item.body,y,layout === 'thread' ? 51 : 44,470,dark ? muted : ink,bottom-y-(beneath ? 310 : 0));
  if (beneath) media(y+30,Math.min(360,bottom-y-30));
  rect(left,1331,width,2,dark ? '#ffffff52' : '#e7deed');
  textBlock('Amber Studio',1360,26,650,muted,62);
  textBlock(`${index+1} / ${total}`,1360,26,650,muted,62,925,67);
}

function renderClassicPage(canvas,item) {
  const ctx = canvas.getContext('2d');
  const dark = item.theme === '深紫';
  ctx.fillStyle = dark ? '#5b21b6' : '#faf9f7';
  ctx.fillRect(0,0,1080,1440);
  ctx.fillStyle = dark ? '#ede9fe' : '#5b21b6';
  ctx.fillRect(88,130,72,9);
  ctx.textBaseline = 'top';
  const family = '-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
  const wrap = (value,size,weight) => {
    ctx.font = `${weight} ${size}px ${family}`;
    const lines = [''];
    for (const char of value) {
      const i = lines.length-1;
      if (char === '\n') lines.push('');
      else if (lines[i] && ctx.measureText(lines[i]+char).width > 904) lines.push(char);
      else lines[i] += char;
    }
    return lines;
  };
  const titleLines = wrap(item.title,66,720);
  const titleBottom = 210 + titleLines.length*86;
  ctx.fillStyle = dark ? '#faf9f7' : '#0f1419';
  titleLines.forEach((line,i) => ctx.fillText(line,88,210+i*86));
  const body = (item.body || '').replace(/\n{3,}/g,'\n\n');
  let size = 38, lines = wrap(body,size,430);
  while (lines.length*size*1.52 > 1280-titleBottom && size>16) {
    size -= 2;
    lines = wrap(body,size,430);
  }
  if (lines.length*size*1.52 > 1280-titleBottom) throw new Error('这一页的换行过多，请拆成两页后导出。');
  lines.forEach((line,i) => ctx.fillText(line,88,titleBottom+20+i*size*1.52));
}

async function drawProjectPage(canvas,p,item) {
  let image;
  try {
    if (item.imageId) {
      const blob = await fileTransaction('readonly',store => store.get(item.imageId));
      if (!blob) throw new Error('当前浏览器缺少这张配图，请重新上传。');
      image = await createImageBitmap(blob);
    }
    if (GRAPHIC_TEMPLATES[item.layout] || image) {
      const index = p.pages.findIndex(page => page.id === item.id);
      const layout = GRAPHIC_TEMPLATES[item.layout] ? item.layout : 'editorial';
      paintNote(canvas,{...item,layout},index,p.pages.length,image);
    } else renderClassicPage(canvas,item);
  } finally { image?.close(); }
}

async function pageImage(p,item) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080; canvas.height = 1440;
  await drawProjectPage(canvas,p,item);
  return new Promise((resolve,reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('图文页生成失败。')),'image/png'));
}

const crcTable = Uint32Array.from({length:256},(_,entry) => {
  let value = entry;
  for (let bit=0;bit<8;bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value;
});

async function zipFiles(entries) {
  const encode = new TextEncoder();
  const payload = [], directory = [];
  let offset = 0, dirSize = 0;
  for (const entry of entries) {
    const name = encode.encode(entry.name);
    const bytes = new Uint8Array(await entry.blob.arrayBuffer());
    let crc = 0xffffffff;
    for (const byte of bytes) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
    crc = (crc ^ 0xffffffff) >>> 0;
    const local = new Uint8Array(30 + name.length);
    const record = new Uint8Array(46 + name.length);
    const l = new DataView(local.buffer);
    const c = new DataView(record.buffer);
    l.setUint32(0,0x04034b50,true); l.setUint16(4,20,true); l.setUint16(6,0x800,true);
    l.setUint16(12,33,true); l.setUint32(14,crc,true);
    l.setUint32(18,bytes.length,true); l.setUint32(22,bytes.length,true); l.setUint16(26,name.length,true);
    local.set(name,30);
    c.setUint32(0,0x02014b50,true); c.setUint16(4,20,true); c.setUint16(6,20,true); c.setUint16(8,0x800,true);
    c.setUint16(14,33,true); c.setUint32(16,crc,true);
    c.setUint32(20,bytes.length,true); c.setUint32(24,bytes.length,true); c.setUint16(28,name.length,true);
    c.setUint32(42,offset,true); record.set(name,46);
    payload.push(local,bytes); directory.push(record);
    offset += local.length + bytes.length; dirSize += record.length;
  }
  const end = new Uint8Array(22);
  const footer = new DataView(end.buffer);
  footer.setUint32(0,0x06054b50,true); footer.setUint16(8,entries.length,true); footer.setUint16(10,entries.length,true);
  footer.setUint32(12,dirSize,true); footer.setUint32(16,offset,true);
  return new Blob([...payload,...directory,end],{type:'application/zip'});
}

async function exportProject(p) {
  const fileIds = [...new Set([...p.fileIds, ...data.records.filter(item => p.assetIds.includes(item.id) && item.visibility === '可公开引用').map(item => item.fileId).filter(Boolean)])];
  const attachments = data.files.filter(item => fileIds.includes(item.id));
  if (attachments.reduce((total,item) => total + item.size,0) > 500 * 1024 * 1024) {
    download(new Blob([markdown(p)],{type:'text/markdown;charset=utf-8'}),validName(p.title)+'.md');
    alertUser('已导出文稿。附件总大小超过 500 MB，请在制作页逐个下载。',true);
    return;
  }
  const entries = [{name:'制作稿.md',blob:new Blob([markdown(p)])}];
  if (p.cover.trim()) entries.push({name:'封面.png',blob:await coverImage(p)});
  if (p.format === '图文笔记') {
    for (const [index,item] of (p.pages || []).entries()) {
      entries.push({name:`图文/${String(index+1).padStart(2,'0')}-${validName(item.title)}.png`,blob:await pageImage(p,item)});
    }
  }
  for (const [index, file] of attachments.entries()) {
    const blob = await fileTransaction('readonly',store => store.get(file.id));
    if (!blob) throw new Error(`缺少附件「${file.name}」。重新添加后再导出。`);
    const folder = file.id === p.finalVideoId ? '成片' : '附件';
    entries.push({name:`${folder}/${index+1}-${validName(file.name)}`,blob});
  }
  download(await zipFiles(entries),validName(p.title)+'-制作包.zip');
  alertUser('制作包已导出');
}

async function exportMatrix(p,platforms) {
  const entries = [];
  const drafts = platforms.map(platform => platformDraft(p,platform));
  const shared = [];
  const instructions = [
    '# ' + p.title, '',
    '按对应平台文件夹核对标题、正文和内容形式，再到平台完成上传。', ''
  ];
  for (const draft of drafts) {
    const body = ['# '+draft.title,'','平台：'+draft.platform,'语言：'+draft.language,'形式：'+draft.format,
      draft.expectedDate ? '预计发布日期：'+draft.expectedDate : '',
      '','## 正文',draft.caption,'','## 口播稿或图文母稿',draft.script,'','## 封面文案',draft.cover].join('\n');
    entries.push({name:validName(draft.platform)+'/发布文案.md',blob:new Blob([body])});
    instructions.push('- '+draft.platform+' · '+draft.format);
  }
  if (p.cover) shared.push({name:'共用素材/封面.png',blob:await coverImage(p)});
  if (drafts.some(draft => draft.format === FORMATS[1])) {
    for (const [index,page] of (p.pages || []).entries()) {
      shared.push({name:'共用素材/图文/'+String(index+1).padStart(2,'0')+'-'+validName(page.title)+'.png',blob:await pageImage(p,page)});
    }
  }
  if (drafts.some(draft => draft.format === FORMATS[0])) {
    const final = data.files.find(item => item.id === p.finalVideoId && p.fileIds.includes(item.id));
    if (final) {
      if (final.size > 500 * 1024 * 1024) throw new Error('成片超过 500 MB。请在内容生产中单独下载，或选择其他格式再导出。');
      const blob = await fileTransaction('readonly',store => store.get(final.id));
      if (!blob) throw new Error('成片在当前浏览器不可用，请重新添加。');
      shared.push({name:'共用素材/成片/'+validName(final.name),blob});
    } else {
      instructions.push('', '工作台还没有标记成片，视频版需要另行上传成片。');
    }
  }
  entries.push({name:'发布说明.md',blob:new Blob([instructions.join('\n')])},...shared);
  download(await zipFiles(entries),validName(p.title)+'-矩阵发布包.zip');
}

document.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button) return;
  const d = button.dataset;
  if (d.nav) { if (dialog.open) dialog.close(); go(d.nav); return; }
  if (d.filter) { view.filter = d.filter; render(); return; }
  if (d.editorTab) { view.tab = d.editorTab; render(); return; }
  if (!d.action) return;
  const item = data.records.find(record => record.id === d.id);
  const topic = data.topics.find(record => record.id === d.id);
  const p = project();
  try {
    switch (d.action) {
      case 'projects': go('projects'); break;
      case 'go-topic-bank': go('inspiration',{filter:'topics'}); break;
      case 'open-production': go('production',{filter:p?.format === FORMATS[1] ? 'graphic' : 'video'}); break;
      case 'open-assets': go('assets'); break;
      case 'open-style': go('style'); break;
      case 'new-account': accountForm({platform:d.platform}); break;
      case 'edit-account': { const account = data.accounts.find(entry => entry.id === d.id); if (account) accountForm(account); break; }
      case 'delete-account':
        if (confirm('删除这个账号？已记录的发布不受影响。')) { data.accounts = data.accounts.filter(entry => entry.id !== d.id); dialog.close(); save(); render(); }
        break;
      case 'review-platform': go('review',{reviewPlatform:d.platform}); break;
      case 'open-matrix': go('matrix',p ? {id:p.id} : {}); break;
      case 'matrix-edit': {
        const chosen = data.projects.find(item => item.id === d.projectId);
        if (chosen && PLATFORMS.includes(d.platform)) variantForm(platformDraft(chosen,d.platform),chosen);
        break;
      }
      case 'reload-linked': linked = null; linkedError = ''; render(); break;
      case 'connect-account': {
        const response = await fetch(BRIDGE_URL+'/aitoearn/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({site:d.site,platform:d.platform})}).catch(() => null);
        const result = response ? await response.json().catch(() => ({})) : {};
        const url = safeLink(result.url);
        if (!response?.ok || !url || !result.sessionId) throw new Error(result.error || '没能发起授权，请稍后再试。');
        openDialog('连接'+d.name,`<p>${esc(result.authInstructions?.['zh-CN'] || '打开授权页，用这个平台的账号完成授权。')}</p>
          <p><a class="button primary" href="${esc(url)}" target="_blank" rel="noopener noreferrer">打开授权页 ↗</a></p>
          <p class="subtle" data-auth-status>等待你完成授权…</p>`);
        watchAuth(d.site,d.platform,result.sessionId);
        break;
      }
      case 'handoff-publish': {
        const chosen = data.projects.find(item => item.id === d.projectId);
        if (!chosen || !PLATFORMS.includes(d.platform)) break;
        const draft = platformDraft(chosen,d.platform);
        window.open(PLATFORM_META[d.platform].publish,'_blank','noopener');
        await navigator.clipboard.writeText([PLATFORM_META[d.platform].title ? draft.title : '',draft.caption].filter(Boolean).join('\n\n')).catch(() => {});
        (chosen.handoff ||= {})[d.platform] = Date.now();
        save(); render(); alertUser('文案已复制，发完回来回填链接');
        break;
      }
      case 'log-publication': {
        const chosen = data.projects.find(item => item.id === d.projectId);
        if (chosen && PLATFORMS.includes(d.platform)) publicationForm(chosen,d.platform);
        break;
      }
      case 'edit-review': {
        const receipt = data.publications.find(item => item.id === d.id);
        if (receipt) reviewForm(receipt);
        break;
      }
      case 'close': dialog.close(); break;
      case 'search': openSearch(); break;
      case 'quick':
        openDialog('新建',`<div class="stack">${btn('发一条视频','new-project','primary','data-format="视频笔记"')}${btn('发一篇图文','new-project','','data-format="图文笔记"')}${btn('记一个灵感','new-topic')}
          <details class="topic-details"><summary>存素材</summary><div class="stack">${btn('添加个人素材','new-record','', 'data-kind="personal"')}${btn('录入客户 brief','new-record','', 'data-kind="brief"')}${btn('添加对标作品','new-record','', 'data-kind="benchmark"')}${btn('收集大众情绪','new-record','', 'data-kind="trend"')}</div></details></div>`);
        break;
      case 'reload-notes': noteStore = {candidate:null,library:null}; noteError = ''; render(); break;
      case 'reload-review': fanTrend = null; backupList = null; render(); break;
      case 'library-filter': view.replica = d.mode; render(); break;
      case 'new-note': noteForm(); break;
      case 'ask-diagnosis': {
        const facts = diagnosisFacts();
        const job = await bridge('/jobs',{kind:'diagnosis',facts:JSON.stringify({...facts,rows:diagnosisRows(facts)})});
        data.diagnosis = {jobId:job.id,status:'pending',time:Date.now()};
        save(); alertUser('已交给 Claude，跟它说一声「跑诊断」'); render(); break;
      }
      case 'view-diagnosis':
        openDialog('深度诊断',`<p class="subtle">${esc(new Date(data.diagnosis.time).toLocaleDateString('zh-CN'))} 生成</p><pre class="script-text replica-text">${esc(data.diagnosis.text)}</pre>`);
        break;
      case 'goto': go(d.page,{filter:d.to || ''}); break;
      case 'reload-desk': deskStore = null; render(); break;
      case 'reload-photos': photoStore = null; photoError = ''; render(); break;
      case 'photo-kind': view.kind = d.kind; render(); break;
      case 'more-photos': loadPhotos(true); break;
      case 'sync-photos': {
        alertUser('正在同步收藏的照片…');
        const result = await bridge('/warehouse/photos-sync',{});
        photoStore = null; alertUser(`已同步 ${result.photos} 张`); render(); break;
      }
      case 'open-photo': {
        const item = photoStore?.photos.find(entry => entry.id === d.id);
        if (item) photoDialog(item);
        break;
      }
      case 'copy-photo': await navigator.clipboard.writeText('[照片:'+d.id+']'); alertUser('已复制编号'); break;
      case 'hide-photo':
        await bridge('/warehouse/photos/'+d.id,{hidden:true});
        photoStore = null; dialog.close(); alertUser('已隐藏，照片本身没有动'); render(); break;
      case 'reload-ip': ipStore = null; ipError = ''; render(); break;
      case 'edit-profile': if (ipStore) profileForm(ipStore.profile); break;
      case 'ip-replica': {
        const item = ipStore?.benchmarks.find(entry => entry.id === d.id);
        if (!item) break;
        if (!ipStore.profile.identity) { alertUser('先写好你的 IP 档案，再复刻。',true); profileForm(ipStore.profile); break; }
        ipReplicaForm(item);
        break;
      }
      case 'view-ip': {
        const mine = data.ipReplicas.find(entry => entry.jobId === d.id);
        if (!mine) break;
        if (mine.status !== 'done') { alertUser(mine.status === 'waiting' ? '要你先补：'+(mine.note || '材料') : '还在复刻，跟 Claude 说一声「跑复刻」'); break; }
        openDialog('个人 IP 复刻稿',`<p class="subtle">对标：${esc(mine.benchmark)} · ${esc(mine.form)}${mine.note ? ' · '+esc(mine.note) : ''}</p><pre class="script-text replica-text">${ipText(mine.text)}</pre>
          <div class="dialog-actions">${btn('复制','copy-ip','ghost',`data-id="${esc(d.id)}"`)}${mine.topicId ? badge('已存为选题',true) : btn('存为选题','ip-topic','primary',`data-id="${esc(d.id)}"`)}</div>`);
        setTimeout(hydratePhotos,0);
        break;
      }
      case 'copy-ip': await navigator.clipboard.writeText(data.ipReplicas.find(entry => entry.jobId === d.id)?.text || ''); alertUser('已复制'); break;
      case 'ip-topic': {
        const mine = data.ipReplicas.find(entry => entry.jobId === d.id);
        if (!mine || mine.topicId) break;
        const created = {id:id(),projectId:'',rawIdea:mine.text,title:replicaTitle(mine) || mine.topic,angle:'个人 IP 复刻，对标：'+mine.benchmark,audience:'',format:FORMATS.includes(mine.form) ? mine.form : FORMATS[1],links:[],origin:'工作台产出',time:Date.now()};
        data.topics.push(created); mine.topicId = created.id;
        if (save()) { dialog.close(); alertUser('已存进我的选题'); go('inspiration',{filter:'topics'}); }
        break;
      }
      case 'note-status':
        await bridge('/warehouse/notes/'+d.id,{status:d.status});
        noteStore = {candidate:null,library:null};
        alertUser(d.status === 'library' ? '已加入爆文库' : d.status === 'rejected' ? '已划掉，数仓里仍留着' : '已移回候选');
        render(); break;
      case 'replica-note': {
        const note = noteStore.library?.notes.find(entry => entry.id === d.id);
        if (note) replicaForm(note);
        break;
      }
      case 'view-replica': {
        const mine = data.replicas[d.id];
        if (!mine) break;
        openDialog('复刻稿',`<p class="subtle">参考：${esc(mine.title)}${mine.note ? ' · '+esc(mine.note) : ''}</p><pre class="script-text replica-text">${esc(mine.text)}</pre>
          <div class="dialog-actions">${btn('复制','copy-replica','ghost',`data-id="${esc(d.id)}"`)}${mine.topicId ? badge('已存为选题',true) : btn('存为图文选题','replica-topic','',`data-id="${esc(d.id)}" data-format="${FORMATS[1]}"`)+btn('存为视频选题','replica-topic','primary',`data-id="${esc(d.id)}" data-format="${FORMATS[0]}"`)}</div>`);
        break;
      }
      case 'copy-replica': await navigator.clipboard.writeText(data.replicas[d.id]?.text || ''); alertUser('已复制'); break;
      case 'replica-topic': {
        const mine = data.replicas[d.id];
        if (!mine || mine.topicId) break;
        const created = {id:id(),projectId:'',rawIdea:mine.text,title:replicaTitle(mine),angle:'复刻自：'+mine.title,audience:'',format:FORMATS.includes(d.format) ? d.format : FORMATS[0],links:[],origin:'工作台产出',sourceNote:{id:d.id,title:mine.title,url:mine.url || ''},time:Date.now()};
        data.topics.push(created); mine.topicId = created.id;
        if (save()) { dialog.close(); alertUser('已存进我的选题'); go('inspiration',{filter:'topics'}); }
        break;
      }
      case 'restore-backup': {
        const picked = backupList?.backups.find(entry => entry.day === d.day);
        if (!picked || !confirm(`用 ${picked.day} 的备份替换当前内容？\n备份里有选题 ${picked.summary.topics} 条、项目 ${picked.summary.projects} 个。当前页面上的内容会被覆盖。`)) break;
        data = (await bridge('/warehouse/backup/'+d.day)).state;
        applyDefaults();
        if (save()) { alertUser('已恢复'); render(); }
        break;
      }
      case 'save-weekly': {
        const entry = weeklyFeed?.[d.group]?.[Number(d.index)];
        if (entry) recordForm('trend',{title:entry.title,url:entry.url,notes:entry.detail,sourceName:'其他'});
        break;
      }
      case 'new-record': recordForm(d.kind); break;
      case 'edit-record': if (item) recordForm(item.kind,item); break;
      case 'record-topic': if (item) topicForm({title:item.title,links:[item.id]}); break;
      case 'delete-record':
        if (item && confirm('删除这条记录及其关联？')) {
          data.records = data.records.filter(record => record.id !== item.id);
          data.projects.forEach(record => {record.assetIds = record.assetIds.filter(key => key !== item.id);});
          data.topics.forEach(record => {record.links = record.links.filter(key => key !== item.id);});
          dialog.close(); save(); render();
          await removeFile(item.fileId);
        }
        break;
      case 'new-topic': topicForm(); break;
      case 'edit-topic': if (topic) topicForm(topic); break;
      case 'dictate-topic': dictateTopic(button); break;
      case 'organize-topic': {
        const form = button.form;
        const raw = form.elements.rawIdea.value.trim();
        if (!raw) { form.elements.rawIdea.focus(); throw new Error('先说几句或输入一段想法。'); }
        const {title,points,audience} = topicDraft(raw);
        form.elements.title.value ||= title;
        form.elements.angle.value = points;
        form.elements.audience.value ||= audience;
        const summary = form.querySelector('[data-topic-summary]');
        summary.hidden = false;
        summary.open = true;
        break;
      }
      case 'delete-topic':
        if (topic && !topic.projectId && confirm('删除这条选题？')) {
          data.topics = data.topics.filter(record => record.id !== topic.id);
          dialog.close(); save(); render();
        }
        break;
      case 'topic-project': if (topic && !topic.projectId) createProject({title:topic.title,premise:topic.angle,format:topic.format},topic); break;
      case 'preview-template': previewTemplate(d.id); break;
      case 'quote-template':
        if (NOTE_REFERENCES[d.id]) newProjectForm({template:NOTE_REFERENCES[d.id].layout,reference:d.id});
        break;
      case 'new-project': newProjectForm({expectedDate:d.day,projectKind:d.kind,format:d.format,template:d.template}); break;
      case 'edit-schedule': {
        const target = d.source === 'topic' ? topic : data.projects.find(record => record.id === d.id);
        if (target) scheduleForm(target,d.source);
        break;
      }
      case 'calendar-prev':
      case 'calendar-next':
      case 'calendar-now': {
        const currentMonth = todayKey().slice(0,7);
        calendarMonth = d.action === 'calendar-now' ? currentMonth : monthOffset(calendarMonth || currentMonth,d.action === 'calendar-prev' ? -1 : 1);
        selectedDay = '';
        render();
        break;
      }
      case 'calendar-day': selectedDay = selectedDay === d.day ? '' : d.day; render(); break;
      case 'open-project': if (dialog.open) dialog.close(); go('editor',{id:d.id,tab:d.tab || 'draft'}); break;
      case 'add-piece': pieceForm(p); break;
      case 'edit-piece': pieceForm(p,pieces(p).find(item => item.id === d.id)); break;
      case 'remove-piece': {
        const list = pieces(p);
        const index = list.findIndex(item => item.id === d.id);
        if (index >= 0) { list.splice(index,1); save(); dialog.close(); render(); }
        break;
      }
      case 'move-piece': {
        const list = pieces(p);
        const index = list.findIndex(item => item.id === d.id);
        const next = index + Number(d.delta);
        if (index >= 0 && next >= 0 && next < list.length) {
          [list[index],list[next]] = [list[next],list[index]];
          save(); render();
        }
        break;
      }
      case 'split-script':
        if (!pieces(p).length && p.script?.trim()) { p.shots = segmentsToShots(scriptSegments(p.script).map(narration => ({narration}))); save(); render(); }
        break;
      case 'polish-script': {
        const raw = (p.script || '').trim();
        if (!raw) throw new Error('先在「原始语料」里写下或口述内容。');
        let response;
        try { response = await fetch(BRIDGE_URL+'/jobs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:p.title,raw})}); }
        catch { throw new Error('连不上本机的润色服务，请先让 Claude 把它启动。'); }
        const job = await response.json().catch(() => ({}));
        if (!response.ok || !job.id) throw new Error(job.error || '没能提交润色任务。');
        p.polish = {jobId:job.id,requestedAt:Date.now(),xhs:{status:'pending'},douyin:{status:'pending'}};
        save(); view.tab = 'polish'; render();
        break;
      }
      case 'use-polish': {
        const result = p.polish?.[d.id];
        if (result?.status !== 'done') break;
        if (pieces(p).length && !confirm('会替换现有的分镜脚本，继续吗？')) break;
        const rows = result.rows?.length ? result.rows : polishRows(result.text);
        if (!rows.length) throw new Error('这一版里没有读到口播段落。');
        p.shots = segmentsToShots(rows);
        p.polish.chosen = d.id;
        const title = result.text.split('【标题备选】')[1]?.split(/\n\s*【/)[0].split('\n').map(line => line.replace(/^\s*\d+[.、]\s*/,'').trim()).find(Boolean);
        if (title && !p.postTitle) p.postTitle = title.slice(0,60);
        save(); view.tab = 'production'; render();
        break;
      }
      case 'copy-polish': case 'copy-prompter': {
        const text = d.action === 'copy-polish' ? p.polish?.[d.id]?.text || '' : (p.shots || []).map(item => item.narration).filter(Boolean).join('\n\n');
        await navigator.clipboard.writeText(text); alertUser('已复制');
        break;
      }
      case 'split-shots':
        if (!pieces(p).length) {
          p.shots = p.story.split('\n').filter(line => line.trim()).map((line,index) => {
            const [timing,...visual] = line.trim().split('　');
            return {id:id(),title:'镜头 '+(index+1),timing:visual.length ? timing : '',visual:visual.length ? visual.join('　') : timing};
          });
          save(); render();
        }
        break;
      case 'preview-file': await showVideo(data.files.find(file => file.id === d.id)); break;
      case 'preview-piece': {
        const item = pieces(p).find(item => item.id === d.id);
        await showVideo(data.files.find(file => file.id === item?.fileId),item);
        break;
      }
      case 'set-final': p.finalVideoId = d.id; save(); render(); break;
      case 'preview-page': {
        const page = p.pages.find(item => item.id === d.id);
        openDialog(page.title,`<figure class="template-preview"><canvas width="1080" height="1440" role="img" aria-label="${esc([page.title,page.body].filter(Boolean).join('。'))}"></canvas></figure>`);
        await drawProjectPage(dialog.querySelector('canvas'),p,page);
        break;
      }
      case 'page-png': {
        const item = pieces(p).find(item => item.id === d.id);
        download(await pageImage(p,item),validName(item.title)+'.png');
        alertUser('图文页已下载');
        break;
      }
      case 'new-variant': variantForm(); break;
      case 'edit-variant': variantForm(p.variants.find(item => item.id === d.id)); break;
      case 'link-assets':
        openDialog('关联原始素材',`<form data-form="link-assets">${sourcePicker(p.assetIds,true)}${actions('保存关联')}</form>`); break;
      case 'attach-project':
        openDialog('上传项目附件',`<form data-form="attach-project"><label class="field">文件仅保存在当前浏览器<input type="file" name="files" multiple required></label>${actions('添加文件')}</form>`); break;
      case 'new-check':
        openDialog('添加制作事项',`<form data-form="new-check">${editField('事项','text','','text','required maxlength="180"')}${actions('添加')}</form>`); break;
      case 'file-download': {
        const file = data.files.find(item => item.id === d.id);
        const blob = file && await fileTransaction('readonly',store => store.get(file.id));
        if (!blob) throw new Error('这份文件在当前浏览器中不可用。');
        download(blob,file.name);
        break;
      }
      case 'copy-caption':
        if (!p.caption.trim()) { alertUser('笔记正文还没有内容。'); break; }
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(p.caption);
        else {
          const field = content.querySelector('[data-project="caption"]');
          field.select();
          if (!document.execCommand('copy')) throw new Error('请选中正文手动复制。');
        }
        alertUser('已复制笔记正文'); break;
      case 'cover-download':
        download(await coverImage(p),validName(p.title)+'-封面.png');
        alertUser('封面 PNG 已下载'); break;
      case 'export':
        button.disabled = true;
        button.textContent = '正在打包…';
        try { await exportProject(p); }
        finally {button.disabled = false; button.textContent = '导出制作包';}
        break;
    }
  } catch (error) { alertUser(error.message || '操作失败，请重试。',true); }
});

document.addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.target;
  if (!form.dataset.form) return;
  const submit = event.submitter || form.querySelector('[type="submit"]');
  if (submit.disabled) return;
  submit.disabled = true;
  const values = new FormData(form);
  const fields = Object.fromEntries(values);
  const p = project();
  let replacedFile = '';
  try {
    for (const field of ['title','text']) {
      if (typeof fields[field] !== 'string' || ['topic','new-project'].includes(form.dataset.form)) continue;
      fields[field] = fields[field].trim();
      if (!fields[field]) throw new Error('请填写名称或事项。');
    }
    switch (form.dataset.form) {
      case 'benchmark-picks': {
        const chosen = new Set(values.getAll('candidate'));
        const saved = new Set(data.records.filter(item => item.kind === 'benchmark').map(item => item.candidateId));
        const added = recommendedAccounts().filter(item => chosen.has(item.id) && !saved.has(item.id));
        for (const item of added) {
          data.records.push({id:id(),kind:'benchmark',candidateId:item.id,account:item.name,title:item.name,
            url:item.example || item.profile || profileUrl(item.id),notes:item.reason,sourceName:'对标账号',time:Date.now()});
        }
        if (save()) alertUser(`已加入长期关注：${added.length} 个账号`);
        render();
        return;
      }
      case 'record': {
        const current = data.records.find(item => item.id === form.dataset.id);
        const {attachment, ...rest} = fields;
        if (rest.sourceName === '请选择来源') rest.sourceName = '';
        if (rest.url && !safeLink(rest.url)) throw new Error('请输入 http 或 https 链接。');
        if ((rest.current || rest.previous) && !rest.window?.trim()) throw new Error('请为讨论量填写时间窗及统计口径。');
        const record = {...current,...rest,kind:form.dataset.kind,id:current?.id || id(),time:Date.now()};
        if (attachment?.size) {
          record.fileId = await storeFile(attachment);
          replacedFile = current?.fileId;
        }
        if (current) Object.assign(current,record); else data.records.push(record);
        break;
      }
      case 'topic': {
        if (topicRecognition) throw new Error('请先结束口述，再保存选题。');
        const current = data.topics.find(item => item.id === form.dataset.id);
        const rawIdea = fields.rawIdea.trim();
        const draft = topicDraft(rawIdea);
        const title = fields.title.trim() || draft.title;
        if (!title) throw new Error('先口述或输入一段选题想法。');
        const record = {...fields,title,rawIdea,angle:draft.points,audience:current?.audience || draft.audience,links:values.getAll('links').length ? values.getAll('links') : current?.links || [],time:Date.now()};
        if (current) Object.assign(current,record); else data.topics.push({...record,id:id(),projectId:''});
        break;
      }
      case 'self-review': {
        const p = project();
        if (!p) throw new Error('找不到这个项目。');
        const checks = REVIEW_ITEMS.map((_, index) => values.get('c'+index) === 'on');
        if (fields.verdict === VERDICTS[0] && checks.includes(false)) throw new Error('前 4 项都核对过，才能选「可直接用」。');
        p.selfReview = {checks,verdict:fields.verdict,note:(fields.note || '').trim(),time:Date.now()};
        if (p.status !== '已发布') p.status = fields.verdict === VERDICTS[0] ? '已定稿' : fields.verdict === VERDICTS[1] ? '制作中' : p.status;
        save(); alertUser(fields.verdict === VERDICTS[0] ? '已定稿，可以排期发布' : fields.verdict === VERDICTS[1] ? '已退回制作中' : '已记为不采用'); render();
        return;
      }
      case 'photo-search': view.q = (fields.q || '').trim(); render(); return;
      case 'photo-note': {
        const saved = await bridge('/warehouse/photos/'+form.dataset.id,{note:fields.note || ''});
        const current = photoStore?.photos.find(entry => entry.id === saved.id);
        if (current) current.note = saved.note;
        dialog.close(); alertUser('已保存备注'); render();
        return;
      }
      case 'ip-profile':
        ipStore.profile = await bridge('/warehouse/profile',fields);
        dialog.close(); alertUser('档案已保存'); render();
        return;
      case 'ip-replica': {
        const item = ipStore?.benchmarks.find(entry => entry.id === form.dataset.id);
        if (!item) throw new Error('找不到这个对标，请刷新后再试。');
        const job = await bridge('/jobs',{kind:'ip-replica',benchmarkId:item.id,topic:fields.topic || '',form:fields.form,brief:withReviewNotes(fields.brief || '')});
        data.ipReplicas.push({jobId:job.id,status:'pending',benchmark:item.name,topic:fields.topic || '',form:fields.form,time:Date.now()});
        save(); dialog.close(); alertUser('已交给 Claude 复刻，跟它说一声「跑复刻」'); render();
        return;
      }
      case 'manual-note':
        await bridge('/warehouse/note',fields);
        noteStore.library = null; dialog.close(); alertUser('已收进爆文库'); render();
        return;
      case 'replica': {
        const note = noteStore.library?.notes.find(entry => entry.id === form.dataset.id);
        if (!note) throw new Error('找不到这篇笔记，请刷新后再试。');
        const job = await bridge('/jobs',{kind:'replica',noteId:note.id,brief:withReviewNotes(fields.brief || '')});
        data.replicas[note.id] = {jobId:job.id,status:'pending',title:note.title,url:note.url || '',brief:fields.brief || '',time:Date.now()};
        save(); noteStore.library = null; dialog.close();
        alertUser('已交给 Claude 复刻，跟它说一声「跑复刻」');
        render();
        return;
      }
      case 'topic-quick': {
        if (topicRecognition) throw new Error('请先结束口述，再保存。');
        const rawIdea = (fields.rawIdea || '').trim();
        if (!rawIdea) throw new Error('先说几句或输入一段想法。');
        const draft = topicDraft(rawIdea);
        const format = FORMATS.includes(submit.value) ? submit.value : FORMATS[0];
        data.topics.push({id:id(),projectId:'',rawIdea,title:draft.title,angle:draft.points,audience:draft.audience,format,links:[],time:Date.now()});
        alertUser('已存为'+(format === FORMATS[0] ? '视频' : '图文')+'选题');
        break;
      }
      case 'schedule': {
        const items = form.dataset.source === 'topic' ? data.topics : data.projects;
        const target = items.find(item => item.id === form.dataset.id);
        if (!target) throw new Error('找不到该排期。');
        applySchedule(target,fields);
        break;
      }
      case 'new-project': {
        if (topicRecognition) throw new Error('请先结束口述，再开始写。');
        const rawIdea = (fields.rawIdea || '').trim();
        const draft = rawIdea ? topicDraft(rawIdea) : null;
        const title = (fields.title || '').trim() || draft?.title || '';
        if (!title) throw new Error('先说几句，或填一个标题。');
        createProject({...fields,title,rawIdea,outline:draft?.points || '',premise:(draft?.points || '').split('\n')[0].replace(/^•\s*/,''),
          template:form.dataset.template,reference:form.dataset.reference});
        return;
      }
      case 'piece': {
        if (fields.outTime && Number(fields.outTime) <= Number(fields.inTime || 0)) throw new Error('原片终点必须晚于起点。');
        const collection = pieces(p);
        const current = collection.find(item => item.id === form.dataset.id);
        const {imageUpload, ...piece} = fields;
        if (imageUpload?.size) {
          if (!['image/png','image/jpeg','image/webp','image/gif'].includes(imageUpload.type)) throw new Error('请选择 PNG、JPEG、WebP 或 GIF 图片。');
          const image = await createImageBitmap(imageUpload);
          image.close();
          piece.imageId = await storeFile(imageUpload);
          p.fileIds.push(piece.imageId);
        }
        if (current) Object.assign(current,piece); else collection.push({...piece,id:id()});
        break;
      }
      case 'variant': {
        const target = data.projects.find(item => item.id === form.dataset.projectId);
        if (!target || !PLATFORMS.includes(fields.platform)) throw new Error('找不到项目或平台。');
        const existing = target.variants.find(item => item.id === form.dataset.id);
        if (target.variants.some(item => item !== existing && item.platform === fields.platform)) throw new Error('此平台已有草稿，请打开已有版本。');
        if (existing) Object.assign(existing,fields); else target.variants.push({...fields,id:id()});
        break;
      }
      case 'account': {
        if (fields.url && !safeLink(fields.url)) throw new Error('请输入 http 或 https 链接。');
        if (!PLATFORMS.includes(fields.platform)) throw new Error('请选择平台。');
        const current = data.accounts.find(entry => entry.id === form.dataset.id);
        const account = {...current,platform:fields.platform,name:fields.name.trim(),handle:fields.handle.trim(),url:fields.url.trim(),
          followers:fields.followers,note:fields.note.trim(),id:current?.id || id(),time:Date.now(),status:ACCOUNT_STATUS.includes(fields.status) ? fields.status : ACCOUNT_STATUS[0],
          followersAt:fields.followers !== '' && fields.followers !== String(current?.followers ?? '') ? todayKey() : current?.followersAt || ''};
        if (!account.name) throw new Error('请填写账号名称。');
        if (current) Object.assign(current,account); else data.accounts.push(account);
        break;
      }
      case 'matrix': {
        const target = data.projects.find(item => item.id === form.dataset.projectId);
        const selected = PLATFORMS.filter(platform => values.getAll('platforms').includes(platform));
        if (!target || !selected.length) throw new Error('请先选择内容项目和至少一个平台。');
        target.matrixTargets = selected;
        if (submit.value === 'export') {
          await exportMatrix(target,selected);
          save(); render(); alertUser('所选平台发布包已导出'); return;
        }
        let created = 0;
        for (const platform of selected) {
          if (target.variants.some(item => item.platform === platform)) continue;
          target.variants.push({...platformDraft(target,platform),id:id()});
          created++;
        }
        save(); render();
        alertUser(created ? '已生成 '+created+' 份平台草稿' : '所选平台已有草稿');
        return;
      }
      case 'publication': {
        const {projectId,platform} = form.dataset;
        const url = safeLink(fields.url);
        if (!url || !fields.publishedDate || fields.publishedDate > todayKey()) throw new Error('请填写有效的发布链接与实际日期。');
        const current = savedPublication(projectId,platform);
        if (current?.observedAt && current.observedAt < fields.publishedDate) throw new Error('发布日期晚于已有数据记录。请先核对统计日期。');
        if (current) Object.assign(current,{url,publishedDate:fields.publishedDate});
        else data.publications.push({id:id(),projectId,platform,url,publishedDate:fields.publishedDate});
        if (platform === '小红书') {
          const source = data.projects.find(item => item.id === projectId);
          if (source) source.status = '已发布';
        }
        break;
      }
      case 'review': {
        const current = data.publications.find(item => item.id === form.dataset.id);
        if (!current || !fields.observedAt || fields.observedAt < current.publishedDate || fields.observedAt > todayKey()) throw new Error('统计日期应在发布日至今天之间。');
        const metrics = {};
        for (const [key] of METRIC_FIELDS) {
          const value = fields[key] === '' ? null : Number(fields[key]);
          if (value !== null && (!Number.isSafeInteger(value) || value < 0)) throw new Error('指标应为非负整数，缺失数据可留空。');
          metrics[key] = value;
        }
        Object.assign(current,{observedAt:fields.observedAt,insight:fields.insight.trim(),metrics,origin:ORIGINS.includes(fields.origin) ? fields.origin : originOf(current)});
        break;
      }
      case 'link-assets': {
        const inspirationIds = p.assetIds.filter(key => data.records.some(item => item.id === key && ['trend','benchmark'].includes(item.kind)));
        p.assetIds = [...inspirationIds,...values.getAll('links')]; break;
      }
      case 'attach-project':
        for (const file of values.getAll('files')) {
          if (!file.size) continue;
          p.fileIds.push(await storeFile(file));
          save();
        }
        break;
      case 'new-check': p.checks.push({text:fields.text,done:false}); break;
    }
    const saved = save();
    dialog.close();
    render();
    if (saved) alertUser('已保存');
    await removeFile(replacedFile);
  } catch (error) { alertUser(error.message || '保存失败，请重试。',true); }
  finally { submit.disabled = false; }
});

document.addEventListener('input', event => {
  const input = event.target;
  if (input.id === 'search-input') search(input.value);
  if (input.hasAttribute('data-style')) { data.style[input.name] = input.value; save(); }
  if (input.dataset.project) {
    const p = project();
    const key = input.dataset.project;
    if (key === 'title' && !input.value.trim()) return;
    p[key] = input.value;
    p.time = Date.now();
    const preview = content.querySelector(`[data-preview="${key}"]`);
    if (preview) preview.textContent = input.value || (key === 'cover' ? '封面主标题' : '');
    save();
  }
});
function refreshVariantHint(el) {
  const form = el.form;
  const hint = form?.dataset.form === 'variant' && form.querySelector('[data-limit-hint]');
  if (hint) hint.textContent = variantHint(form.elements.platform.value,{title:form.elements.title.value,caption:form.elements.caption.value});
}
document.addEventListener('input', event => refreshVariantHint(event.target));
document.addEventListener('change', event => {
  const el = event.target;
  refreshVariantHint(el);
  if (el.name === 'candidate' && el.form?.dataset.form === 'benchmark-picks') {
    el.form.querySelector('[type="submit"]').disabled = !el.form.querySelector('[name="candidate"]:checked');
    return;
  }
  if (el.id === 'matrix-project') { view.id = el.value; render(); return; }
  if (el.id === 'review-platform') { view.reviewPlatform = el.value; render(); return; }
  if (el.id === 'graphic-layout') {
    const p = project();
    p.graphicTemplate = el.value;
    for (const page of p.pages || []) page.layout = el.value;
    if (save()) alertUser('笔记版式已应用');
    return;
  }
  if (el.hasAttribute('data-check')) {
    project().checks[Number(el.dataset.check)].done = el.checked;
    save();
  }
  if (el.dataset.project === 'title' && !el.value.trim()) el.value = project().title;
  if (['title','format','status'].includes(el.dataset.project)) {
    const p = project();
    content.querySelector('h1').textContent = p.title;
    content.querySelector('.lead').textContent = '小红书 · ' + p.format + '　/　' + p.status;
    if (el.dataset.project === 'format') render();
  }
});
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openSearch();
  }
});
render();
loadWeekly();
loadBenchmarkGrowth();

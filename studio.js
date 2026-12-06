'use strict';

const STORAGE_KEY = 'amber-studio-v1';
const NAV = {
  home: ['发布日历', '▦'], inspiration: ['灵感来源', '✧'], assets: ['原始素材', '▤'],
  topics: ['选题板', '☷'], projects: ['项目总览', '▣'], style: ['我的风格', '◇']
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
const LANGUAGE = ['中文', '英文', '双语'];
const base = { records: [], topics: [], projects: [], files: [], style: {voice: '', visual: '', samples: ''} };
let data = structuredClone(base);
let storageError = '';
try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) data = JSON.parse(saved);
} catch {
  storageError = '当前浏览器未能读取本机数据，可尝试用网页预览打开。';
}

const content = document.querySelector('#content');
const dialog = document.querySelector('#dialog');
const toast = document.querySelector('#toast');
let toastTimeout;
let view = {page: 'home', filter: '', id: '', tab: 'draft'};
let dbPromise;
let calendarMonth = '';
let selectedDay = '';
let weeklyFeed = null;
let weeklyState = location.protocol === 'file:' ? 'empty' : 'loading';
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
  const active = view.page === 'editor' ? 'projects' : view.page;
  document.querySelector('#navigation').innerHTML = Object.entries(NAV).map(([key, [label, icon]]) =>
    `<button class="nav-item" data-nav="${key}" ${key === active ? 'aria-current="page"' : ''}><span class="nav-icon" aria-hidden="true">${icon}</span>${label}</button>`
  ).join('');
  const pages = {home, inspiration, assets, topics, projects, style, editor};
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
  const quickAdd = btn('＋ 新增排期','new-project','primary',selectedDay ? `data-day="${selectedDay}"` : '');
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

function growth(item) {
  return Number(item.previous) > 0 && item.current !== '' ? (Number(item.current) - Number(item.previous)) / Number(item.previous) : null;
}

const WEEKLY_GROUPS = [['topics','AI 热点话题'],['images','AI 热点图文'],['videos','AI 热点视频']];

function weeklyBoard() {
  const summary = weeklyFeed
    ? [weeklyFeed.start + ' 至 ' + weeklyFeed.end, weeklyFeed.method].filter(Boolean).join(' · ')
    : weeklyState === 'loading' ? '正在读取周榜…' : weeklyState === 'error' ? '周榜读取失败，请稍后刷新。' : '等待首期数据。';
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
  if (location.protocol === 'file:') return;
  try {
    const response = await fetch('./weekly-ai.json',{cache:'no-cache'});
    if (!response.ok) throw new Error('周榜无法读取');
    const candidate = await response.json();
    if (candidate.status === 'ready' && WEEKLY_GROUPS.every(([k]) => Array.isArray(candidate[k]))) {
      for (const [k] of WEEKLY_GROUPS) candidate[k] = candidate[k].slice(0,5);
      weeklyFeed = candidate;
    }
    weeklyState = weeklyFeed ? 'ready' : 'empty';
  } catch { weeklyState = 'error'; }
  if (view.page === 'inspiration' && (!view.filter || view.filter === 'weekly')) render();
}

function inspiration() {
  const filter = view.filter || 'weekly';
  const choices = tabs([['weekly','AI 热点周榜'],['trend','大众情绪'],['benchmark','对标账号']],filter,'data-filter');
  if (filter === 'weekly') {
    return head('灵感来源','查看小红书 AI 周榜，收藏值得研究的内容。') + choices + weeklyBoard();
  }
  const rows = data.records.filter(item => item.kind === filter);
  const isTrend = filter === 'trend';
  const sorted = isTrend && view.sort === 'growth'
    ? [...rows].sort((a,b) => (growth(b) ?? -Infinity) - (growth(a) ?? -Infinity))
    : isTrend && view.sort === 'volume'
      ? [...rows].sort((a,b) => (b.current === '' ? -1 : Number(b.current)) - (a.current === '' ? -1 : Number(a.current)))
      : recordOrder(rows);
  const desc = isTrend ? '记录 AI 赛道话题、读者问题和可核对的增长数据。' : '收藏达人代表作，留下值得借鉴的开场、节奏和图文结构。';
  return head('灵感来源',desc,btn('＋ 添加灵感','new-record','primary',`data-kind="${filter}"`)) +
    choices +
    (isTrend ? tabs([['recent','最近记录'],['volume','讨论量'],['growth','爬升幅度']],view.sort || 'recent','data-sort') : '') +
    section(isTrend ? 'AI 赛道观察' : '代表作收藏',
      sorted.map(item => {
        const rate = growth(item);
        const detail = isTrend
          ? [item.sourceName, item.window, item.current !== '' ? '本期 ' + item.current : '', item.previous !== '' ? '上期 ' + item.previous : '', item.notes].filter(Boolean).join(' · ')
          : [item.account, item.format, item.sourceName, item.notes].filter(Boolean).join(' · ');
        return row(item.title, detail, 'edit-record', `data-id="${esc(item.id)}"`, rate === null ? '' : `<span class="metric">${rate > 0 ? '+' : ''}${(rate * 100).toFixed(1)}%</span>`);
      }).join('') || empty(isTrend ? '添加一条观察开始。填写两个同口径时间窗后，可按讨论量或爬升幅度排序。' : '还没有对标作品。先收藏一条你愿意反复看的内容。'));
}

function assets() {
  const filter = view.filter || 'personal';
  const list = newest(data.records.filter(item => item.kind === filter));
  return head('原始素材','把素材、原话和出处留在一起，后面写稿和剪视频都找得到。',btn('＋ 添加素材','new-record','primary',`data-kind="${filter}"`)) +
    tabs([['personal','我的蒸馏'],['brief','客户 brief']],filter,'data-filter') +
    section(RECORDS[filter][0], list.map(item => row(item.title, [item.notes, item.fileId ? '有附件' : ''].filter(Boolean).join(' · '), 'edit-record', `data-id="${esc(item.id)}"`, badge(item.visibility || '待确认公开范围',true))).join('') ||
    empty(filter === 'personal' ? '先存一段口述、一条观点，或一份值得复用的录屏。' : '添加原始 brief，记下对方要解决的问题和可公开范围。'));
}

function topics() {
  return head('选题板','选定读者、切入角度和可用素材，再开始制作。',btn('＋ 新建选题','new-topic','primary')) +
    section('我的选题', newest(data.topics).map(item => row(item.title, [item.audience,item.angle].filter(Boolean).join(' · '), 'edit-topic', `data-id="${esc(item.id)}"`,
      btn(item.projectId ? '打开项目' : '制作笔记',item.projectId ? 'open-project' : 'topic-project','small',`data-id="${esc(item.projectId || item.id)}"`))).join('') || empty('还没有选题。'));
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

function style() {
  return head('我的风格','把自己喜欢的表达、视觉和作品记录下来。') + section('写作与视觉偏好',`<form id="style-form">
    ${editField('我的表达习惯','voice',data.style.voice,'textarea','data-style')}
    ${editField('视觉偏好','visual',data.style.visual,'textarea','data-style')}
    ${editField('代表作与参考链接','samples',data.style.samples,'textarea','data-style')}
    <p class="subtle" data-save-status>自动保存到本机</p></form>`);
}

function editor() {
  const p = project();
  if (!p) return empty('找不到这个项目。', btn('返回创作项目','projects'));
  const pane = {draft: draftPane, production: productionPane, variants: variantsPane};
  return head(p.title, '小红书 · ' + p.format + '　/　' + p.status,
    btn('返回项目','projects','ghost') + btn('编辑排期','edit-schedule','', `data-id="${esc(p.id)}" data-source="project"`) + btn('导出制作包','export','primary')) +
    tabs([['draft','文案与大纲'],['production','制作与素材'],['variants','平台版本']],view.tab,'data-editor-tab') +
    pane[view.tab](p);
}

const auto = name => `data-project="${name}"`;
function draftPane(p) {
  return `<div class="editor-grid"><div class="stack">
    ${section('选题与口播',`<form>
      ${editField('项目名称','title',p.title,'text',auto('title'))}
      ${editField('个人观点与切入角度','premise',p.premise,'text',auto('premise'))}
      ${editField('内容大纲','outline',p.outline,'textarea',auto('outline'))}
      <div class="columns">${selectField('笔记类型','format',FORMATS,p.format,auto('format'))}${selectField('制作状态','status',STATUSES,p.status,auto('status'))}</div>
      ${p.expectedDate || p.projectKind === '商单' ? `<p class="subtle">${esc(p.projectKind || '个人选题')}${p.client ? ' · ' + esc(p.client) : ''} · ${p.expectedDate ? '预计 ' + dateLabel(p.expectedDate) : '日期待定'}</p>` : ''}
      ${editField(p.format === '视频笔记' ? '口播稿' : '母稿','script',p.script,'textarea',auto('script')+' class="tall"')}
      <p class="subtle" data-save-status>自动保存到本机</p>
    </form>`)}
    ${section('发布文案',`<form>
      ${editField('发布标题','postTitle',p.postTitle,'text',auto('postTitle'))}
      ${editField('笔记正文','caption',p.caption,'textarea',auto('caption')+' class="tall"')}
    </form>`,btn('复制正文','copy-caption','small'))}</div>
    <div class="stack">${section('制作清单',checklist(p),btn('添加事项','new-check','small'))}
    ${section('封面',`<div class="preview cover"><strong data-preview="cover">${esc(p.cover || '封面主标题')}</strong><p data-preview="coverSub">${esc(p.coverSub)}</p></div>
    <form style="margin-top:14px">${editField('封面主标题','cover',p.cover,'text',auto('cover'))}${editField('副标题','coverSub',p.coverSub,'text',auto('coverSub'))}</form>`,btn('下载 PNG','cover-download','small'))}</div></div>`;
}

function checklist(p) {
  return p.checks.length ? `<div class="checklist">${p.checks.map((item,i) => `<label><input type="checkbox" data-check="${i}" ${checked(item.done)}>${esc(item.text)}</label>`).join('')}</div>` : empty('还没有待办。');
}

function productionPane(p) {
  const linked = data.records.filter(item => p.assetIds.includes(item.id));
  const files = data.files.filter(file => p.fileIds.includes(file.id));
  const video = p.format === '视频笔记';
  const collection = video ? p.shots || [] : p.pages || [];
  const label = video ? '镜头' : '页面';
  const rows = collection.map((item,index) => {
    const idAttr = `data-id="${esc(item.id)}"`;
    const move = (label,delta) => btn(label,'move-piece','small',`${idAttr} data-delta="${delta}"`);
    const detail = video ? [item.timing,item.visual,item.narration].filter(Boolean).join(' · ') : item.body;
    return `<div class="row story-row"><div class="row-main"><button class="row-link" data-action="edit-piece" ${idAttr}>${index+1}. ${esc(item.title)}</button><small>${esc(detail)}</small></div><div class="actions">
      ${index ? move('上移',-1) : ''}${index<collection.length-1 ? move('下移',1) : ''}
      ${video ? (item.fileId ? btn('预览片段','preview-piece','small',idAttr) : '') : btn('PNG','page-png','small',idAttr)}</div></div>`;
  }).join('');
  const filesList = files.map(file => row(file.name, [fileSize(file.size),p.finalVideoId===file.id ? '成片' : ''].filter(Boolean).join(' · '),'file-download',
    `data-id="${esc(file.id)}"`, isVideoFile(file) ? `<div class="actions">${btn('预览','preview-file','small',`data-id="${file.id}"`)}${p.finalVideoId === file.id ? '' : btn('设为成片','set-final','small',`data-id="${file.id}"`)}</div>` : '')).join('');
  return `<div class="editor-grid"><div class="stack">
    ${section(video ? '视频分镜' : '图文分页',rows || empty(video ? '添加镜头，填写画面、口播和选用的素材。' : '添加封面或内页，调整顺序后逐页导出。'),btn('＋ 添加'+label,'add-piece','small'))}
    ${p.story || video ? section(video ? '分镜总纲' : '排版笔记',`<form>
      ${editField(video ? '时间、画面与字幕' : '版式与素材要求','story',p.story,'textarea',auto('story'))}
      <p class="subtle" data-save-status>自动保存到本机</p></form>`,video && p.story && !collection.length ? btn('拆成分镜','split-shots','small') : '') : ''}
    ${section('项目附件',filesList || empty('可添加真实录屏、口播原片、成片或图片。'),btn('添加文件','attach-project','small'))}</div>
    <div class="stack">${section('引用素材',linked.map(item => row(item.title,RECORDS[item.kind][0],'edit-record',`data-id="${esc(item.id)}"`)).join('') || empty('项目还没有引用素材。'),btn('关联素材','link-assets','small'))}
    ${section('制作清单',checklist(p),btn('添加事项','new-check','small'))}</div></div>`;
}

function isVideoFile(file) {
  return file.type?.startsWith('video/') || /\.(mp4|mov|webm|m4v|ogv)$/i.test(file.name);
}
function pieces(p) {
  const key = p.format === '视频笔记' ? 'shots' : 'pages';
  return p[key] ||= [];
}
function pieceForm(p,item = {}) {
  const video = p.format === '视频笔记';
  const files = data.files.filter(file => p.fileIds.includes(file.id) && isVideoFile(file));
  openDialog((item.id ? '编辑' : '添加')+(video ? '镜头' : '页面'),`<form data-form="piece" data-id="${esc(item.id)}">
    ${editField(video ? '镜头名称' : '页面标题','title',item.title,'text','required maxlength="60"')}
    ${video ? `${editField('成片时间段','timing',item.timing,'text','placeholder="例如 0–7 秒"')}
    ${editField('画面和剪辑','visual',item.visual,'textarea')}
    ${editField('口播或字幕','narration',item.narration,'textarea')}
    <label class="field">使用的视频素材<select name="fileId"><option value="">待选择</option>${files.map(file => `<option value="${file.id}" ${item.fileId === file.id ? 'selected' : ''}>${esc(file.name)}</option>`).join('')}</select></label>
    <div class="columns">${editField('原片起点（秒）','inTime',item.inTime,'number','min="0" step="0.1"')}${editField('原片终点（秒）','outTime',item.outTime,'number','min="0" step="0.1"')}</div>`
    : `${editField('页面正文','body',item.body,'textarea','maxlength="260"')}${selectField('版式','theme',['暖白','深紫'],item.theme)}`}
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
    ${editField('选题名称','title',item.title,'text','required maxlength="150"')}
    ${editField('给谁看','audience',item.audience)}
    ${editField('切入角度与个人判断','angle',item.angle,'textarea')}
    ${selectField('制作形式','format',FORMATS,item.format)}
    ${item.projectId ? '<p class="subtle">此选题已进入制作，请在项目里管理排期。</p>' : planningFields(item)}
    <label class="field">关联灵感与素材</label>${sourcePicker(item.links || [],false)}
    ${actions('保存选题',item.id && !item.projectId ? btn('删除选题','delete-topic','danger small',`data-id="${esc(item.id)}"`) : '')}
  </form>`);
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
  openDialog('新建创作项目',`<form data-form="new-project">
    ${editField('项目名称','title','','text','required maxlength="150"')}
    ${editField('要讲什么','premise','','textarea')}
    ${selectField('笔记类型','format',FORMATS)}
    ${planningFields(preset)}
    ${actions('创建项目')}</form>`);
}

function createProject(fields, topic) {
  const item = {
    id: id(), topicId: topic?.id || '', title: fields.title, premise: fields.premise || '',
    format: fields.format, status: '待制作', script: '', story: '', cover: '', coverSub: '',
    caption: '', postTitle: '', fileIds: [], assetIds: [...(topic?.links || [])],
    checks: [], variants: [], time: Date.now()
  };
  applySchedule(item, topic || fields);
  if (topic) topic.projectId = item.id;
  data.projects.push(item);
  save();
  if (dialog.open) dialog.close();
  go('editor',{id:item.id});
}

function variantForm(item) {
  const p = project();
  const current = item || {platform:'抖音',language:'中文',format:p.format,title:p.postTitle || p.title,caption:p.caption,script:p.script,cover:p.cover};
  openDialog(item ? '编辑平台版本' : '新建平台版本',`<form data-form="variant" data-id="${esc(item?.id)}">
    <div class="columns">${selectField('平台','platform',PLATFORMS,current.platform)}${selectField('语言','language',LANGUAGE,current.language)}</div>
    <div class="columns">${selectField('版本形式','format',[...FORMATS,'长文','短帖'],current.format || p.format)}${editField('预计发布日期','expectedDate',current.expectedDate,'date')}</div>
    ${editField('平台标题','title',current.title,'text','required')}
    ${editField('平台封面文案','cover',current.cover)}
    ${editField('平台正文','caption',current.caption,'textarea')}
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

function pageImage(item) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080; canvas.height = 1440;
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
      entries.push({name:`图文/${String(index+1).padStart(2,'0')}-${validName(item.title)}.png`,blob:await pageImage(item)});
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

document.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button) return;
  const d = button.dataset;
  if (d.nav) { if (dialog.open) dialog.close(); go(d.nav); return; }
  if (d.filter) { view.filter = d.filter; render(); return; }
  if (d.sort) { view.sort = d.sort; render(); return; }
  if (d.editorTab) { view.tab = d.editorTab; render(); return; }
  if (!d.action) return;
  const item = data.records.find(record => record.id === d.id);
  const topic = data.topics.find(record => record.id === d.id);
  const p = project();
  try {
    switch (d.action) {
      case 'projects': go('projects'); break;
      case 'close': dialog.close(); break;
      case 'search': openSearch(); break;
      case 'quick':
        openDialog('新建',`<div class="stack">${btn('收集大众情绪','new-record','', 'data-kind="trend"')}${btn('添加对标作品','new-record','', 'data-kind="benchmark"')}${btn('添加个人素材','new-record','', 'data-kind="personal"')}${btn('录入客户 brief','new-record','', 'data-kind="brief"')}${btn('新建选题','new-topic')}${btn('开始创作项目','new-project','primary')}</div>`);
        break;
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
      case 'delete-topic':
        if (topic && !topic.projectId && confirm('删除这条选题？')) {
          data.topics = data.topics.filter(record => record.id !== topic.id);
          dialog.close(); save(); render();
        }
        break;
      case 'topic-project': if (topic && !topic.projectId) createProject({title:topic.title,premise:topic.angle,format:topic.format},topic); break;
      case 'new-project': newProjectForm({expectedDate:d.day,projectKind:d.kind}); break;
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
      case 'open-project': if (dialog.open) dialog.close(); go('editor',{id:d.id}); break;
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
      case 'page-png': {
        const item = pieces(p).find(item => item.id === d.id);
        download(await pageImage(item),validName(item.title)+'.png');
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
  const submit = form.querySelector('[type="submit"]');
  if (submit.disabled) return;
  submit.disabled = true;
  const values = new FormData(form);
  const fields = Object.fromEntries(values);
  const p = project();
  let replacedFile = '';
  try {
    for (const field of ['title','text']) {
      if (typeof fields[field] !== 'string') continue;
      fields[field] = fields[field].trim();
      if (!fields[field]) throw new Error('请填写名称或事项。');
    }
    switch (form.dataset.form) {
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
        const current = data.topics.find(item => item.id === form.dataset.id);
        const record = {...fields,links:values.getAll('links'),time:Date.now()};
        if (!current?.projectId) applySchedule(record,fields);
        if (current) Object.assign(current,record); else data.topics.push({...record,id:id(),projectId:''});
        break;
      }
      case 'schedule': {
        const items = form.dataset.source === 'topic' ? data.topics : data.projects;
        const target = items.find(item => item.id === form.dataset.id);
        if (!target) throw new Error('找不到该排期。');
        applySchedule(target,fields);
        break;
      }
      case 'new-project': createProject(fields); return;
      case 'piece': {
        if (fields.outTime && Number(fields.outTime) <= Number(fields.inTime || 0)) throw new Error('原片终点必须晚于起点。');
        const collection = pieces(p);
        const current = collection.find(item => item.id === form.dataset.id);
        if (current) Object.assign(current,fields); else collection.push({...fields,id:id()});
        break;
      }
      case 'variant': {
        const current = p.variants.find(item => item.id === form.dataset.id);
        if (current) Object.assign(current,fields); else p.variants.push({...fields,id:id()});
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
document.addEventListener('change', event => {
  const el = event.target;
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

// Seed records are illustrative. Subsequent timings belong only to this browser.
const recipes = {
  ethiopia: { name: '埃塞俄比亚 · 水洗', clicks: 24, temp: 93, dose: 15, targets: [45, 105, 150, 225], ends: [30, 57, 86, 119, 151] },
  colombia: { name: '哥伦比亚 · 日晒', clicks: 22, temp: 91, dose: 16, targets: [48, 112, 176, 240], ends: [35, 65, 94, 127, 160] }
};
const steps = ['闷蒸', '第一段注水', '第二段注水', '第三段注水', '等待滴滤'];
const instructions = ['轻柔注水，让粉层充分湿润。', '从中心向外绕圈，均匀注水。', '继续绕圈，保持水流平稳。', '完成最后一段注水。', '等待滴滤，移走滤杯后结束计时。'];
const el = id => document.getElementById(id);
const mem = new Map();
let bean = 'ethiopia';
let baseline, source, phase = -1, start = 0, ends = [], saved = false;
function clock(sec) {
  return [Math.floor(sec / 60), sec % 60].map(n => String(n).padStart(2,'0')).join(':');
}
function key() { return 'brewlog.pour-demo.v1.' + bean; }
function loadPrevious() {
  let previous = mem.get(bean);
  if (!previous) {
    try { previous = JSON.parse(localStorage.getItem(key())); } catch { /* Storage may be unavailable. */ }
  }
  const valid = Array.isArray(previous) && previous.length === steps.length &&
    previous.every((n,i) => Number.isSafeInteger(n) && n >= 0 && (i === 0 || n >= previous[i-1]));
  baseline = valid ? previous.slice() : recipes[bean].ends.slice();
  source = valid ? '本机演示记录' : '示例记录';
}
function reset() {
  phase = -1; start = 0; ends = []; saved = false;
  el('bean').disabled = false;
  el('notice').textContent = '';
  loadPrevious();
  const r = recipes[bean];
  el('origin').textContent = source;
  el('bean-name').textContent = r.name;
  el('parameters').replaceChildren();
  for (const [name,value] of [['C40 研磨度',r.clicks+' 格'],['水温',r.temp+' °C'],['粉量 / 注水',r.dose+' g / '+r.targets.at(-1)+' g'],['总用时',clock(baseline.at(-1))]]) {
    const entry = document.createElement('div');
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = name; dd.textContent = value; entry.append(dt,dd); el('parameters').append(entry);
  }
  el('timeline').replaceChildren();
  for (const [i,name] of steps.entries()) {
    const li = document.createElement('li'), time = document.createElement('time');
    li.className = 'timeline-row'; li.append(name); time.textContent = clock(baseline[i]);
    li.append(time); el('timeline').append(li);
  }
  updatePhase();
}
function elapsed() { return Math.max(0, Math.floor((performance.now()-start)/1000)); }
function updateTime() {
  if (phase < 0 || phase >= steps.length) return;
  const now = elapsed(), duration = now - (ends.at(-1) || 0);
  const ref = baseline[phase] - (baseline[phase-1] || 0);
  const diff = ref-duration;
  el('phase-clock').textContent = '本段 '+clock(duration);
  el('hud-value').textContent = clock(now);
  el('total').textContent = '上次此段结束 '+clock(baseline[phase]);
  el('cue-title').textContent = '上次本段 '+clock(ref);
  el('cue-detail').textContent = diff > 0 ? '距上次切换点还有 '+diff+' 秒' : diff === 0 ? '已到上次切换点，按实际情况进入下一步。' : '已超过上次切换点 '+(-diff)+' 秒，可按实际节奏继续。';
}
function updatePhase() {
  const r = recipes[bean], last = steps.length;
  const done = phase === last;
  el('bean').disabled = phase >= 0 && !(done && saved);
  for (const [i,row] of Array.from(el('timeline').children).entries()) {
    if (i === phase) row.setAttribute('aria-current','step'); else row.removeAttribute('aria-current');
  }
  const put = (id,text) => { el(id).textContent = text; };
  put('visor-profile',phase>=0 && !done ? 'V60 · C40 '+r.clicks+' 格 · '+r.temp+' °C' : '萃记 / V60');
  put('progress', phase<0 ? '冲煮准备' : done ? '冲煮完成' : (phase+1)+' / '+last+' 段');
  if (phase < 0) {
    put('hud-label',r.name); put('hud-value','C40 · '+r.clicks+' 格');
    put('hud-recipe',r.temp+' °C 水温　'+r.dose+' g 粉');
    put('cue-title','上次总注水 '+r.targets.at(-1)+' g');
    put('cue-detail','本杯沿用上次配方，从 '+r.targets[0]+' g 闷蒸开始。');
    put('phase-clock',source); put('total','上次总计 '+clock(baseline.at(-1)));
    put('advance','开始手冲'); put('interaction','模拟镜腿单击');
  } else if (!done) {
    put('hud-label',steps[phase]+' · 总用时');
    put('hud-recipe',phase < r.targets.length ? '目标累计注水 '+r.targets[phase]+' g' : '总注水目标 '+r.targets.at(-1)+' g');
    put('advance',phase===last-1 ? '结束本杯' : '进入'+steps[phase+1]);
    put('interaction',instructions[phase]); updateTime();
  } else {
    const t = ends.at(-1), delta = t-baseline.at(-1);
    put('hud-label',r.name+' · 本杯总用时'); put('hud-value',clock(t));
    put('hud-recipe',delta === 0 ? '与上一杯用时相同' : '比上一杯'+(delta>0 ? '多用 ' : '少用 ')+Math.abs(delta)+' 秒');
    put('cue-title','C40 · '+r.clicks+' 格　'+r.temp+' °C');
    put('cue-detail','配方粉量 '+r.dose+' g，目标注水 '+r.targets.at(-1)+' g。');
    put('phase-clock','已完成 '+last+' 个阶段'); put('total','上次 '+clock(baseline.at(-1)));
    put('advance',saved ? '再冲一杯' : '保存本次演示'); put('interaction',saved ? '下一杯可对照刚才的分段时间。' : '保存后作为这支豆的新参照，仅在当前浏览器使用。');
  }
}
el('bean').addEventListener('change',e => { bean=e.target.value; reset(); });
el('advance').addEventListener('click',() => {
  if (phase === steps.length && saved) { reset(); return; }
  if (phase === steps.length) {
    mem.set(bean,ends.slice());
    try { localStorage.setItem(key(),JSON.stringify(ends)); el('notice').textContent='已保存到本浏览器。'; }
    catch { el('notice').textContent='浏览器未允许持久保存，此次记录仅在当前页面有效。'; }
    saved = true;
  } else {
    if (phase < 0) start=performance.now(); else ends.push(elapsed());
    phase++;
  }
  updatePhase();
});
setInterval(updateTime,250);
reset();

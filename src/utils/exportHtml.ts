import type { StudyPack } from '../types/premind';

function escHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function downloadStandaloneHtml(pack: StudyPack): void {
  const safeJson = JSON.stringify(pack).replace(/</g, '\\u003c');
  const html = `<!doctype html>
<html lang="mn">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escHtml(pack.title)} — PreMindQuiz</title>
<style>
  :root{--bg:#EDF3F1;--card:#fff;--ink:#10202A;--ink2:#4A5F6B;--line:#D2DEDA;--c1:#0B8F7F;--ok:#168A4F;--bad:#D03A45}
  *{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,-apple-system,sans-serif;padding:24px 16px}
  .wrap{max-width:760px;margin:0 auto;display:grid;gap:16px}
  .card{background:var(--card);border:1.5px solid var(--line);border-radius:16px;padding:20px}
  h1,h2,h3{margin:0 0 8px}
  .tabs{display:flex;gap:8px;flex-wrap:wrap}
  .btn{border:1.5px solid var(--line);background:#fff;border-radius:10px;padding:9px 14px;font-weight:700;cursor:pointer}
  .btn.on{background:var(--c1);color:#fff;border-color:var(--c1)}
  .opt{display:block;width:100%;text-align:left;margin:8px 0;padding:12px 14px;border:1.5px solid var(--line);border-radius:12px;background:#fff;cursor:pointer;font:inherit;font-weight:600}
  .opt.ok{border-color:var(--ok);background:#D6F2E2}.opt.no{border-color:var(--bad);background:#F9DADD}
  .muted{color:var(--ink2);font-size:14px}
</style>
</head>
<body>
<div class="wrap">
  <div class="card">
    <div class="muted">${escHtml(pack.subject)} · ${escHtml(pack.gradeLevel)} · PreMindQuiz</div>
    <h1>${escHtml(pack.title)}</h1>
    <p class="muted">${escHtml(pack.description)}</p>
    <div class="tabs">
      <button class="btn on" onclick="setTab('slides',this)">Үзүүлэн (${pack.slides.length})</button>
      <button class="btn" onclick="setTab('cards',this)">Флэшкарт (${pack.flashcards.length})</button>
      <button class="btn" onclick="setTab('quiz',this)">Сорил (${pack.questions.length})</button>
    </div>
  </div>
  <div id="stage"></div>
</div>
<script>
const PACK = ${safeJson};
let tab = 'slides', ci = 0, flipped = false, qi = 0, score = 0;
function setTab(t, btn){
  tab = t;
  document.querySelectorAll('.tabs .btn').forEach(b=>b.classList.remove('on'));
  btn.classList.add('on');
  render();
}
function esc(v){return String(v||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function render(){
  const s = document.getElementById('stage');
  if(tab === 'slides'){
    s.innerHTML = PACK.slides.map(sl => '<div class="card" style="margin-bottom:12px"><div class="muted">Слайд '+esc(sl.slideNumber)+'</div><h3>'+esc(sl.title)+'</h3><p><b>'+esc(sl.keyTakeaway)+'</b></p><ul>'+sl.bullets.map(b=>'<li>'+esc(b)+'</li>').join('')+'</ul></div>').join('');
  } else if(tab === 'cards'){
    const c = PACK.flashcards[ci];
    s.innerHTML = '<div class="card"><div class="muted">Карт '+(ci+1)+' / '+PACK.flashcards.length+'</div><h2>'+esc(flipped?c.definition:c.term)+'</h2><p class="muted">'+esc(flipped?c.example:c.hint)+'</p><div class="tabs" style="margin-top:16px"><button class="btn on" onclick="flipped=!flipped;render()">Эргүүлэх</button><button class="btn" onclick="ci=(ci+1)%PACK.flashcards.length;flipped=false;render()">Дараах →</button></div></div>';
  } else {
    if(qi >= PACK.questions.length){
      s.innerHTML = '<div class="card"><h2>Дууслаа!</h2><p>Нийт оноо: '+score+' / '+PACK.questions.length+'</p><button class="btn on" onclick="qi=0;score=0;render()">Дахин оролдох</button></div>';
      return;
    }
    const q = PACK.questions[qi];
    let body = '';
    if(q.type === 'mc'){
      const opts = [q.answer, ...q.distractors].sort();
      body = opts.map(o => '<button class="opt" onclick="pick(this, '+(o===q.answer)+')">'+esc(o)+'</button>').join('');
    } else if(q.type === 'tf'){
      body = '<button class="opt" onclick="pick(this, '+(q.answerBoolean===true)+')">Үнэн</button><button class="opt" onclick="pick(this, '+(q.answerBoolean===false)+')">Худал</button>';
    } else if(q.type === 'num'){
      body = '<input id="ni" style="padding:10px;border:1.5px solid var(--line);border-radius:10px;font-size:18px;width:100%" placeholder="Тоо оруулна уу" /><button class="btn on" style="margin-top:10px" onclick="checkNum()">Шалгах</button>';
    } else {
      body = '<p class="muted">'+esc(q.explanation)+'</p><button class="btn on" onclick="qi++;render()">Дараагийн асуулт →</button>';
    }
    s.innerHTML = '<div class="card"><div class="muted">Асуулт '+(qi+1)+' / '+PACK.questions.length+'</div><h3>'+esc(q.prompt)+'</h3>'+body+'<div id="fb" style="margin-top:12px"></div></div>';
  }
}
function pick(btn, ok){
  document.querySelectorAll('.opt').forEach(b=>b.disabled=true);
  btn.classList.add(ok?'ok':'no');
  if(ok) score++;
  const q = PACK.questions[qi];
  document.getElementById('fb').innerHTML = '<p><b>'+(ok?'Зөв!':'Буруу')+'</b> '+esc(q.explanation)+'</p><button class="btn on" onclick="qi++;render()">Үргэлжлүүлэх →</button>';
}
function checkNum(){
  const v = parseFloat(document.getElementById('ni').value);
  const q = PACK.questions[qi];
  const ok = !isNaN(v) && Math.abs(v - q.answerNumber) <= (q.tolerance || 0);
  if(ok) score++;
  document.getElementById('fb').innerHTML = '<p><b>'+(ok?'Зөв!':'Зөв хариу: '+esc(q.answerNumber))+'</b> '+esc(q.explanation)+'</p><button class="btn on" onclick="qi++;render()">Үргэлжлүүлэх →</button>';
}
render();
</script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${pack.title.toLowerCase().replace(/[^a-z0-9а-яөүё]+/gi, '-').slice(0, 40)}-premindquiz.html`;
  a.click();
  URL.revokeObjectURL(url);
}

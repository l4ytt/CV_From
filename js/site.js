(async () => {
const $ = (q) => document.querySelector(q), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const db = CONFIG.supabaseUrl && window.supabase ? supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey) : null;
let packs = [{ name: 'Standard', tier: 'standard', price_mmk: 3000 }, { name: 'Premium', tier: 'premium', price_mmk: 5000 }], rows = null, cfg = {};
if (db) try {
  const [a, b, c] = await Promise.all([db.from('packages').select('*').eq('active', true).order('sort'), db.from('templates').select('*'), db.from('settings').select('*').single()]);
  if (a.error) throw a.error;
  packs = a.data; if (b.error) throw b.error; rows = b.data; cfg = c.data || {};
} catch { $('#msg').textContent = 'အချက်အလက် ခေတ္တ မရယူနိုင်ပါ။'; }
const num = (n) => n.toLocaleString('en-US').replace(/\d/g, (d) => '၀၁၂၃၄၅၆၇၈၉'[d]) + ' ကျပ်';
window.kyat = (p) => p && (p.discount_mmk || p.price_mmk) ? num(p.discount_mmk || p.price_mmk) : 'ဈေးနှုန်း မေးမြန်းပါ';
const list = !rows ? CATALOG : rows.filter((r) => r.published).sort((a, b) => a.id.localeCompare(b.id)).map((r) => ({ id: r.id, name: r.name, type: r.type, cat: r.category, description: r.description, preview: /^https:/.test(r.preview) ? r.preview : '', colors: r.palettes.map((p) => p[0]) }));
const src = (t, i) => i === 0 && t.preview ? esc(t.preview) : `previews/${t.id}-${i}.jpg`;
const badge = (t) => t.type === 'premium' ? '<span class="pill">★ Premium</span>' : '<span class="pill">Standard</span>';
$('#packs').innerHTML = packs.map((p) => `<div class="card">${p.recommended ? '<span class="pill">Recommended</span>' : ''}<h2>${esc(p.name)}</h2><div class="price">${window.kyat(p)}</div>${p.discount_mmk && p.price_mmk ? `<s>${num(p.price_mmk)}</s>` : ''}<p>${esc(p.description)}</p><ul>${(p.features || '').split('\n').filter(Boolean).map((f) => `<li>${esc(f)}</li>`).join('')}</ul><p>${esc(p.delivery)}</p>${p.revisions != null ? `<p>Revisions: ${p.revisions}</p>` : ''}<a class="btn" href="#order" data-pack="${esc(p.name)}">ရွေးရန်</a></div>`).join('');
document.querySelectorAll('[data-pack]').forEach((a) => a.onclick = () => { const s = $('#form').elements.package; s.value = a.dataset.pack; s.onchange(); });
$('#cat').innerHTML = [['', 'All Templates'], ['standard', 'Standard'], ['premium', 'Premium'], ['corporate', 'Corporate'], ['minimal', 'Minimal'], ['creative', 'Creative'], ['executive', 'Executive'], ['fresh-graduate', 'Fresh Graduate'], ['technology', 'Technology'], ['ats-friendly', 'ATS-Friendly']].map(([v, n]) => `<option value="${v}">${n}</option>`).join('');
list.forEach((t) => { t.code = `${t.id[0] === 'p' ? 'PRE' : 'STD'}-${t.id.slice(1, 3)}`; });
const thumb = (t) => t.preview && /^https:/.test(t.preview) ? esc(t.preview) : `thumbs/${t.id}-0.webp`;
const dlg = $('#view'), close = '<button type="button" class="btn alt" data-close>ပိတ်ရန်</button>';
dlg.addEventListener('close', () => document.body.classList.remove('lock'));
const show = (html) => { dlg.innerHTML = html; dlg.querySelector('[data-close]').onclick = () => dlg.close(); if (!dlg.open) dlg.showModal(); document.body.classList.add('lock'); };
const file = (t, c) => `CareerCraft-${t.code}-${t.name.replace(/[^A-Za-z0-9]+/g, '-')}${c ? `-Style${c + 1}` : ''}.jpg`;
const full = (t, c) => c === 0 && t.preview && /^https:/.test(t.preview) ? t.preview : `previews/${t.id}-${c}.jpg`;
// Phones: the share sheet offers "Save Image". Elsewhere: a normal download. Always a long-press fallback.
async function saveImage(t, c = 0) {
  const url = full(t, c), name = file(t, c);
  const fallback = (msg) => show(`<p>${msg}</p><img src="${esc(url)}" alt="${t.code} ${esc(t.name)}"><div class="row"><a class="btn" href="${esc(url)}" download="${name}" target="_blank" rel="noopener">ပုံကို ဖွင့်ရန်</a>${close}</div>`);
  try {
    const r = await fetch(url); if (!r.ok) throw new Error();
    const blob = await r.blob(), f = new File([blob], name, { type: 'image/jpeg' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  } catch (e) { if (e.name !== 'AbortError') fallback('ပုံကို ဖိထားပြီး “Save image” ကို ရွေးပါ။'); }
}
const open = (t) => {
  let colour = 0;
  show(`${badge(t)} <span class="code">${t.code}</span><h2>${esc(t.name)}</h2><img class="cvimg" alt="${t.code} ${esc(t.name)}" src="${esc(full(t, 0))}" style="cursor:auto;aspect-ratio:auto"><div class="row">${t.colors.map((c, i) => `<button class="sw" style="background:${c};width:44px;height:44px" data-i="${i}" aria-label="Colour ${i + 1}"></button>`).join('')}</div><div class="row"><button class="btn" id="pick">Template ရွေးရန်</button><button class="btn alt" id="save">ပုံသိမ်းရန်</button>${close}</div>`);
  dlg.querySelectorAll('.sw').forEach((b) => b.onclick = () => { colour = +b.dataset.i; dlg.querySelector('img').src = full(t, colour); });
  dlg.querySelector('#save').onclick = () => saveImage(t, colour);
  dlg.querySelector('#pick').onclick = () => { window.pickDesign(t.id, colour); dlg.close(); location.hash = 'order'; };
};
let shown = 12;
const draw = () => {
  const f = $('#cat').value, q = $('#find').value.trim().toLowerCase();
  const found = list.filter((t) => (!f || t.cat === f || t.type === f) && `${t.code} ${t.name}`.toLowerCase().includes(q));
  $('#list').innerHTML = found.slice(0, shown).map((t) => `<div><img class="cvimg" loading="lazy" width="360" height="509" alt="${t.code} ${esc(t.name)}" data-id="${t.id}" src="${thumb(t)}"><span class="code">${t.code}</span> ${badge(t)}<br><b>${esc(t.name)}</b><div class="row"><button type="button" class="btn alt" data-view="${t.id}">ပုံကြည့်ရန်</button><button type="button" class="btn alt" data-save="${t.id}">ပုံသိမ်းရန်</button><button type="button" class="btn" data-use="${t.id}">Template ရွေးရန်</button></div></div>`).join('') || '<p>ရှာမတွေ့ပါ။</p>';
  $('#more').hidden = found.length <= shown;
  const get = (id) => list.find((t) => t.id === id);
  document.querySelectorAll('#list [data-id], [data-view]').forEach((x) => x.onclick = () => open(get(x.dataset.id || x.dataset.view)));
  document.querySelectorAll('[data-save]').forEach((x) => x.onclick = () => saveImage(get(x.dataset.save)));
  document.querySelectorAll('[data-use]').forEach((x) => x.onclick = () => { window.pickDesign(x.dataset.use, 0); location.hash = ''; location.hash = 'order'; });
};
$('#cat').onchange = $('#find').oninput = () => { shown = 12; draw(); };
$('#more').onclick = () => { shown += 12; draw(); };
const menu = $('#menu'), burger = $('#burger'), toggle = (on) => { menu.classList.toggle('open', on); burger.setAttribute('aria-expanded', on); document.body.classList.toggle('lock', on); };
burger.onclick = () => toggle(!menu.classList.contains('open'));
menu.onclick = (e) => { if (e.target.closest('a')) toggle(false); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });
const spy = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) menu.querySelectorAll('a').forEach((a) => a.toggleAttribute('aria-current', a.hash === `#${x.target.id}`)); }), { rootMargin: '-30% 0px -60% 0px' });
document.querySelectorAll('section[id]').forEach((x) => spy.observe(x));
draw();
const safe = (u) => /^https:\/\//.test(u || '');
const links = [cfg.phone && `<p>${esc(cfg.phone)}</p>`, safe(cfg.facebook) && `<a class="btn alt" href="${esc(cfg.facebook)}">Facebook</a>`, safe(cfg.messenger) && `<a class="btn" href="${esc(cfg.messenger)}">Messenger</a>`].filter(Boolean);
if (links.length) $('#links').innerHTML = links.join(' ');
if (cfg.business_name) document.querySelectorAll('.top b, .foot span').forEach((x) => x.textContent = cfg.business_name);
if (/^https:/.test(cfg.logo_url)) $('.top b').insertAdjacentHTML('afterbegin', `<img src="${esc(cfg.logo_url)}" alt="" height="22"> `);
if (/^#[0-9a-f]{6}$/i.test(cfg.brand_color)) document.documentElement.style.setProperty('--p', cfg.brand_color);
if (cfg.announcement) { const n = document.createElement('p'); n.className = 'note'; n.textContent = cfg.announcement; $('main').prepend(n); }
['privacy', 'terms'].forEach((k) => { if (cfg[k]) { const x = $(`#${k} p`); x.textContent = cfg[k]; x.style.whiteSpace = 'pre-line'; } });
$('#links').insertAdjacentHTML('beforeend', `<p>${esc(cfg.email)} ${esc(cfg.hours)}</p>`);
$('#career').onchange = () => { $('#cat').value = $('#career').value; shown = 12; draw(); };
window.initOrder({ db, cfg, packs, list });
})();

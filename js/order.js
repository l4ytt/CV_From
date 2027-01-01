window.initOrder = ({ db, cfg, packs, list }) => {
const f = document.querySelector('#form'), $ = (q) => f.querySelector(q), steps = [...f.querySelectorAll('fieldset')];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const reps = { experience: ['Role', 'Company', 'Dates', 'What you did'], education: ['Qualification', 'School', 'Year'], skills: ['Skill'], languages: ['Language and level'], certificates: ['Certificate and year'] };
let step = 0, draft = {}, key = crypto.randomUUID();
try { draft = JSON.parse(sessionStorage.cc_draft || '{}'); } catch {}
const addRow = (name, vals = []) => { const d = document.createElement('div'); d.className = 'row'; d.innerHTML = reps[name].map((p, i) => `<input data-i="${i}" aria-label="${p}" placeholder="${p}" maxlength="400" value="${esc(vals[i])}">`).join('') + '<button type="button" class="btn alt">ဖျက်</button>'; d.querySelector('button').onclick = () => { d.remove(); save(); }; $(`[data-rep="${name}"] div`).append(d); };
const details = () => Object.fromEntries(Object.keys(reps).map((n) => [n, [...f.querySelectorAll(`[data-rep="${n}"] .row`)].map((r) => [...r.querySelectorAll('input')].map((i) => i.value.trim())).filter((v) => v.some(Boolean))]));
const fields = ['package', 'template', 'colour', 'name', 'phone', 'email', 'location', 'position', 'summary', 'requirements'];
const values = () => Object.fromEntries(fields.map((n) => [n, f.elements[n].value]));
const save = () => { try { sessionStorage.cc_draft = JSON.stringify({ ...values(), details: details() }); } catch {} };
const designs = () => { const tier = packs.find((p) => p.name === f.elements.package.value)?.tier || 'standard', old = f.elements.template.value; f.elements.template.innerHTML = list.filter((t) => t.type === tier).map((t) => `<option value="${t.id}">${t.code} — ${esc(t.name)}</option>`).join(''); if (list.some((t) => t.id === old && t.type === tier)) f.elements.template.value = old; summary(); };
const summary = () => { const t = list.find((x) => x.id === f.elements.template.value); const pk = packs.find((x) => x.name === f.elements.package.value); $('#chosen').innerHTML = t ? `<p><span class="code">${t.code}</span> — ${esc(t.name)}<br>${esc(pk?.name)} — ${window.kyat(pk)}</p><img class="cvimg" style="max-width:200px;cursor:auto" alt="${esc(t.name)}" src="thumbs/${t.id}-${f.elements.colour.value}.webp">` : ''; };
const show = (n) => { step = n; steps.forEach((s, i) => s.hidden = i !== n); $('#progress').textContent = `အဆင့် ${n + 1} / ${steps.length}`; $('#back').hidden = !n; $('#next').hidden = n === steps.length - 1; $('#send').hidden = n !== steps.length - 1;
  if (n === steps.length - 1) { const v = values(), d = details(); $('#review').innerHTML = [...Object.entries({ ...v, template: ((t) => t && `${t.code} — ${t.name}`)(list.find((t) => t.id === v.template)), price: window.kyat(packs.find((p) => p.name === v.package)), colour: `Style ${+v.colour + 1}` }), ...Object.entries(d).map(([k, a]) => [k, a.map((r) => r.filter(Boolean).join(', ')).join(' | ')])].filter(([, x]) => x).map(([k, x]) => `<p><b>${k}</b>: ${esc(x)}</p>`).join(''); } };
f.elements.package.innerHTML = packs.map((p) => `<option>${esc(p.name)}</option>`).join('');
fields.forEach((n) => { if (n !== 'template' && draft[n]) f.elements[n].value = draft[n]; });
designs(); if (list.some((t) => t.id === draft.template)) { f.elements.template.value = draft.template; summary(); }
Object.keys(reps).forEach((n) => { (draft.details?.[n] || []).forEach((v) => addRow(n, v)); $(`[data-rep="${n}"] button.add`).onclick = () => addRow(n); });
f.elements.code.onchange = () => { const c = f.elements.code.value.trim().toUpperCase(), t = list.find((x) => x.code === c), ok = t && t.type === (packs.find((p) => p.name === f.elements.package.value)?.tier || 'standard'); $('#codemsg').textContent = !c || ok ? '' : t ? 'ဤနံပါတ်သည် အခြား Package အတွက် ဖြစ်ပါသည်။' : 'ဤနံပါတ် မရှိပါ။'; if (ok) { f.elements.template.value = t.id; summary(); save(); } };
f.elements.package.onchange = designs; f.elements.template.onchange = f.elements.colour.onchange = summary; f.oninput = save;
$('#back').onclick = () => show(step - 1);
$('#next').onclick = () => { if ([...steps[step].querySelectorAll('input,select,textarea')].every((i) => i.reportValidity())) show(step + 1); };
window.pickDesign = (id, colour) => { const t = list.find((x) => x.id === id), p = packs.find((x) => (x.tier || 'standard') === t.type); if (p) f.elements.package.value = p.name; designs(); f.elements.template.value = id; f.elements.colour.value = colour; summary(); save(); show(0); };
if (cfg.payment_info) $('#pay').innerHTML = `<p style="white-space:pre-line">${esc(cfg.payment_info)}</p>${/^https:/.test(cfg.qr_url) ? `<img src="${esc(cfg.qr_url)}" alt="Payment QR" width="200">` : ''}${cfg.pay_upload ? '<label>ငွေလွှဲ Screenshot (JPG/PNG)<input type="file" name="shot" accept="image/png,image/jpeg"></label>' : ''}`;
f.onsubmit = async (e) => {
  e.preventDefault();
  const say = (m) => $('#msg').textContent = m;
  if (step !== steps.length - 1) return $('#next').click();
  if (!f.elements.consent.checked) return say('Privacy Policy ကို သဘောတူရန် လိုအပ်ပါသည်။');
  if (!db) return say('Online မှာယူမှု မဖွင့်ရသေးပါ။ Messenger မှ ဆက်သွယ်ပါ။');
  const files = ['photo', 'shot'].map((k) => [k, f.elements[k]?.files[0]]).filter(([, x]) => x);
  if (files.some(([, x]) => x.size > 5e6 || !['image/png', 'image/jpeg'].includes(x.type))) return say('JPG, PNG သာ၊ တစ်ဖိုင် 5 MB အထိ။');
  $('#send').disabled = true; say('ပေးပို့နေပါသည်…');
  try {
    const paths = [], trap = f.elements.website.value;
    if (!trap) for (const [k, x] of files) { const path = `${key}/${k}.${x.type.split('/')[1]}`; const up = await db.storage.from('requests').upload(path, x, { contentType: x.type }); if (up.error && !/exists/i.test(up.error.message)) throw up.error; paths.push(path); }
    const { summary: s, ...v } = values(); const chosen = list.find((t) => t.id === v.template);
    const res = await db.rpc('submit_request', { r: { ...v, details: { ...details(), summary: s }, files: paths, client_key: key, consent: 'true', website: trap } });
    if (res.error) throw res.error;
    sessionStorage.removeItem('cc_draft'); f.innerHTML = `<h2>လက်ခံရရှိပါပြီ</h2><p>Order reference: <b>${esc(res.data)}</b></p><p>${chosen.code} — ${esc(chosen.name)}</p><p>${esc(cfg.confirm_msg || 'ဤနံပါတ်ကို သိမ်းထားပါ။ မကြာမီ ဆက်သွယ်ပေးပါမယ်။')}</p>`;
  } catch (x) { say(x.code === 'P0001' ? x.message : 'မပေးပို့နိုင်ပါ။ အင်တာနက်စစ်ပြီး ထပ်ကြိုးစားပါ။'); $('#send').disabled = false; }
};
show(0);
};

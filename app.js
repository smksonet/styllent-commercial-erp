const CO = "Styllent Knit Ltd";
const steps = ["1. Master LC & SC","2. BTB LC & Exp","3. Yarn Stock","4. Shipment","5. Realization","6. Closing Summary"];
let files = JSON.parse(localStorage.getItem('sk_erp') || '[]');
let idx = files.length ? 0 : -1, cur = 1;

const save = () => localStorage.setItem('sk_erp', JSON.stringify(files));
const err = t => { const m = document.getElementById('msg'); m.innerText = "⚠️ " + t; m.style.display = 'block'; };
const clr = () => document.getElementById('msg').style.display = 'none';
const rst = () => { if(confirm("Styllent Knit Ltd-এর সব সেভ করা ডেটা মুছে ফেলবেন?")){ localStorage.removeItem('sk_erp'); files = []; idx = -1; cur = 1; clr(); draw(); } };

function maxS(){
  if(idx === -1 || !files[idx]) return 1;
  const f = files[idx];
  if(!f.sc.length) return 1;
  if(!f.btb.length) return 2;
  if(!f.yrn.length) return 3;
  if(!f.shp.length) return 4;
  if(!f.rlz.length) return 5;
  return 6;
}

function go(s){
  clr();
  if(s > maxS()) return err("আগের ধাপটি আগে পূরণ করুন! পরের ধাপ এখন লক করা আছে।");
  cur = s; draw();
}

function draw(){
  const mx = maxS();
  document.getElementById('nav').innerHTML = steps.map((n, i) => {
    const s = i + 1, lk = s > mx, dn = s < mx || (s === 6 && mx === 6);
    return `<button class="nbtn ${cur===s?'act':''} ${lk?'lk':''}" onclick="go(${s})"><span>${n}</span><span class="tag">${dn?'✓':lk?'🔒':'•'}</span></button>`;
  }).join('');

  document.getElementById('bar').innerHTML = steps.map((n, i) => {
    const s = i + 1, lk = s > mx, dn = s < mx || (s === 6 && mx === 6);
    return `<button class="pill ${cur===s?'on':dn?'dn':lk?'lk':''}" onclick="go(${s})">${lk?'🔒 ':dn?'✓ ':''}${n}</button>`;
  }).join('');

  const top = document.getElementById('top');
  if(idx === -1){
    top.innerHTML = `<div><span class="bdg">${CO}</span> <span style="color:var(--mut);margin-left:8px">Master LC, Buyer ও Dollar Rate বসিয়ে শুরু করুন</span></div>`;
  } else {
    const f = files[idx];
    top.innerHTML = `<div style="display:flex;gap:8px;align-items:center">
      <b>FILE:</b><select style="width:auto;font-weight:700" onchange="idx=+this.value;cur=maxS();clr();draw()">
        ${files.map((x, i) => `<option value="${i}" ${i===idx?'selected':''}>${x.no} (${x.by})</option>`).join('')}
      </select>
      <span class="bdg">Buyer: ${f.by}</span><span class="bdg">Rate: ${f.rt} BDT</span>
    </div><div style="display:flex;gap:6px">
      <button class="btno" onclick="idx=-1;cur=1;clr();draw()">+ New File</button>
      ${mx === 6 ? `<button class="btno" onclick="window.print()">🖨 Print</button><button class="btng" onclick="csv()">⬇ Excel</button>` : ''}
    </div>`;
  }

  const f = idx !== -1 ? files[idx] : null;
  const v = document.getElementById('view');

  if(cur === 1){
    v.innerHTML = `<div class="card"><div class="chead"><h3>${CO} — STEP 1A: MASTER LC HEADER</h3><span class="bdg">${f?'Saved':'Required'}</span></div>
      <div class="ebox"><div class="g4">
        <div><label>Master LC / File No *</label><input id="m_no" value="${f?f.no:''}" ${f?'readonly':''}></div>
        <div><label>Buyer Name *</label><input id="m_by" value="${f?f.by:''}" ${f?'readonly':''}></div>
        <div><label>Buying House</label><input id="m_bh" value="${f?f.bh:''}" ${f?'readonly':''}></div>
        <div><label>Dollar Rate (BDT) *</label><input id="m_rt" type="number" step="0.01" value="${f?f.rt:''}" ${f?'readonly':''}></div>
      </div>${!f ? `<button class="btng" onclick="addFile()">✓ Save Header</button>` : ''}</div></div>` +
      (f ? `<div class="card"><div class="chead"><h3>STEP 1B: SALES CONTRACTS</h3><span class="bdg">${f.sc.length} Rows</span></div>
      <div class="ebox"><div class="g5">
        <div><label>SC No *</label><input id="c_sc"></div><div><label>Style *</label><input id="c_st"></div>
        <div><label>Order Qty *</label><input id="c_qt" type="number"></div><div><label>FOB ($) *</label><input id="c_fb" type="number" step="0.01"></div>
        <div><label>SC Exp (BDT)</label><input id="c_ex" type="number" value="0"></div>
      </div><button class="btng" onclick="addSC()">+ Add Contract</button></div>
      <div class="twrap"><table><tr><th>SC No</th><th>Style</th><th>Qty</th><th>FOB</th><th>Total ($)</th><th>Exp (৳)</th><th>Action</th></tr>
        ${f.sc.map((x, i) => `<tr><td><b>${x.sc}</b></td><td>${x.st}</td><td>${x.qt}</td><td>$${x.fb}</td><td><b>$${(x.qt*x.fb).toFixed(2)}</b></td><td>৳${x.ex}</td><td><button class="btnd" onclick="del('sc',${i})">Del</button></td></tr>`).join('')}
      </table></div><button class="btn" onclick="go(2)" ${!f.sc.length?'disabled':''}>Next: Step 2 (BTB LC) →</button></div>` : '');
  }
  else if(cur === 2){
    v.innerHTML = `<div class="card"><div class="chead"><h3>STEP 2: BTB LC & EXPENSES</h3><span class="bdg">${f.btb.length} Rows</span></div>
      <div class="ebox"><div class="g5">
        <div><label>BTB LC No *</label><input id="b_lc"></div><div><label>Supplier *</label><input id="b_sp"></div>
        <div><label>Goods & Qty *</label><input id="b_gd"></div><div><label>Value ($) *</label><input id="b_vl" type="number" step="0.01"></div>
        <div><label>Bank+C&F Exp (৳)</label><input id="b_ex" type="number" value="0"></div>
      </div><button class="btng" onclick="addBTB()">+ Add BTB LC</button></div>
      <div class="twrap"><table><tr><th>BTB LC</th><th>Supplier</th><th>Goods</th><th>Value ($)</th><th>Exp (৳)</th><th>Action</th></tr>
        ${f.btb.map((x, i) => `<tr><td><b>${x.lc}</b></td><td>${x.sp}</td><td>${x.gd}</td><td><b>$${x.vl.toFixed(2)}</b></td><td>৳${x.ex}</td><td><button class="btnd" onclick="del('btb',${i})">Del</button></td></tr>`).join('')}
      </table></div><div style="display:flex;justify-content:space-between"><button class="btno" onclick="go(1)">← Step 1</button><button class="btn" onclick="go(3)" ${!f.btb.length?'disabled':''}>Next: Step 3 (Yarn) →</button></div></div>`;
  }
  else if(cur === 3){
    v.innerHTML = `<div class="card"><div class="chead"><h3>STEP 3: YARN ORDER & STOCK (LBS)</h3><span class="bdg">${f.yrn.length} Rows</span></div>
      <div class="ebox"><div class="g5">
        <div><label>BTB LC *</label><input id="y_lc"></div><div><label>Supplier/Yarn *</label><input id="y_sp"></div>
        <div><label>Order (lbs) *</label><input id="y_or" type="number"></div><div><label>Receive (lbs) *</label><input id="y_rc" type="number"></div>
        <div><label>Issue (lbs) *</label><input id="y_is" type="number"></div>
      </div><button class="btng" onclick="addYrn()">+ Add Yarn Stock</button></div>
      <div class="twrap"><table><tr><th>BTB LC</th><th>Supplier</th><th>Order</th><th>Receive</th><th>Short</th><th>Issue</th><th>Balance</th><th>Action</th></tr>
        ${f.yrn.map((x, i) => `<tr><td><b>${x.lc}</b></td><td>${x.sp}</td><td>${x.or}</td><td>${x.rc}</td><td style="color:var(--err)">${x.or-x.rc}</td><td>${x.is}</td><td><b>${x.rc-x.is} lbs</b></td><td><button class="btnd" onclick="del('yrn',${i})">Del</button></td></tr>`).join('')}
      </table></div><div style="display:flex;justify-content:space-between"><button class="btno" onclick="go(2)">← Step 2</button><button class="btn" onclick="go(4)" ${!f.yrn.length?'disabled':''}>Next: Step 4 (Shipment) →</button></div></div>`;
  }
  else if(cur === 4){
    v.innerHTML = `<div class="card"><div class="chead"><h3>STEP 4: SHIPMENT DETAILS</h3><span class="bdg">${f.shp.length} Rows</span></div>
      <div class="ebox"><div class="g5">
        <div><label>CI No *</label><input id="s_ci"></div><div><label>Shipped Qty *</label><input id="s_qt" type="number"></div>
        <div><label>CI Value ($) *</label><input id="s_vl" type="number" step="0.01"></div><div><label>Deduction ($)</label><input id="s_dd" type="number" value="0"></div>
        <div><label>Shipment Exp (৳)</label><input id="s_ex" type="number" value="0"></div>
      </div><button class="btng" onclick="addShp()">+ Add Shipment</button></div>
      <div class="twrap"><table><tr><th>CI No</th><th>Qty</th><th>CI Val ($)</th><th>Deduct</th><th>EXP CI ($)</th><th>Exp (৳)</th><th>Action</th></tr>
        ${f.shp.map((x, i) => `<tr><td><b>${x.ci}</b></td><td>${x.qt}</td><td>$${x.vl.toFixed(2)}</td><td>$${x.dd.toFixed(2)}</td><td><b>$${(x.vl-x.dd).toFixed(2)}</b></td><td>৳${x.ex}</td><td><button class="btnd" onclick="del('shp',${i})">Del</button></td></tr>`).join('')}
      </table></div><div style="display:flex;justify-content:space-between"><button class="btno" onclick="go(3)">← Step 3</button><button class="btn" onclick="go(5)" ${!f.shp.length?'disabled':''}>Next: Step 5 (Realization) →</button></div></div>`;
  }
  else if(cur === 5){
    v.innerHTML = `<div class="card"><div class="chead"><h3>STEP 5: PROCEED REALIZATION & BANK SPLIT</h3><span class="bdg">${f.rlz.length} Rows</span></div>
      <div class="ebox"><div class="g4">
        <div><label>FBC No *</label><input id="r_fb"></div><div><label>FBC Value ($) *</label><input id="r_fv" type="number" step="0.01"></div>
        <div><label>Realized ($) *</label><input id="r_rv" type="number" step="0.01"></div><div><label>Handling+Comm ($)</label><input id="r_cm" type="number" value="0"></div>
        <div><label>Margin-137/139/141</label><input id="r_m1" type="number" value="0"></div><div><label>FBP / PC ($)</label><input id="r_bp" type="number" value="0"></div>
        <div><label>STL / PAD ($)</label><input id="r_st" type="number" value="0"></div><div><label>CD / OD / ERQ ($)</label><input id="r_er" type="number" value="0"></div>
      </div><button class="btng" onclick="addRlz()">+ Add Realization</button></div>
      <div class="twrap"><table><tr><th>FBC</th><th>FBC Val</th><th>Realized</th><th>Short</th><th>Tax 1%</th><th>CF .03%</th><th>Margins</th><th>FBP/STL</th><th>CD/ERQ</th><th>Action</th></tr>
        ${f.rlz.map((x, i) => `<tr><td><b>${x.fb}</b></td><td>$${x.fv}</td><td><b>$${x.rv}</b></td><td style="color:var(--err)">$${(x.fv-x.rv).toFixed(2)}</td><td>$${(x.rv*.01).toFixed(2)}</td><td>$${(x.rv*.0003).toFixed(2)}</td><td>$${x.m1}</td><td>$${x.bp+x.st}</td><td>$${x.er}</td><td><button class="btnd" onclick="del('rlz',${i})">Del</button></td></tr>`).join('')}
      </table></div><div style="display:flex;justify-content:space-between"><button class="btno" onclick="go(4)">← Step 4</button><button class="btng" onclick="go(6)" ${!f.rlz.length?'disabled':''}>✓ Unlock Closing Summary →</button></div></div>`;
  }
  else if(cur === 6){
    const oQ = f.sc.reduce((s, x) => s + x.qt, 0), eV = f.sc.reduce((s, x) => s + x.qt * x.fb, 0), sE = f.sc.reduce((s, x) => s + x.ex, 0) / f.rt;
    const bV = f.btb.reduce((s, x) => s + x.vl, 0), bE = f.btb.reduce((s, x) => s + x.ex, 0) / f.rt;
    const shQ = f.shp.reduce((s, x) => s + x.qt, 0), shE = f.shp.reduce((s, x) => s + x.ex, 0) / f.rt;
    const shR = f.rlz.reduce((s, x) => s + (x.fv - x.rv), 0), pE = f.rlz.reduce((s, x) => s + (x.rv * .0103 + x.cm), 0);
    const cost = shR + sE + bV + bE + shE + pE, cm = eV - cost, pc = shQ ? cm / shQ : 0;
    v.innerHTML = `<div class="kpis">
      <div class="kpi"><h4>Export LC Value</h4><p style="color:var(--pri)">$${eV.toFixed(2)}</p><span>Order: ${oQ} | Ship: ${shQ}</span></div>
      <div class="kpi"><h4>Total BTB & Exp</h4><p>$${cost.toFixed(2)}</p><span>BTB: $${bV.toFixed(2)}</span></div>
      <div class="kpi"><h4>Net Total CM</h4><p style="color:var(--acc)">$${cm.toFixed(2)}</p><span>Rate: ${f.rt} BDT</span></div>
      <div class="kpi"><h4>CM / PC & DZN</h4><p>$${pc.toFixed(3)} /pc</p><span><b>$${(pc*12).toFixed(2)} / DZN</b></span></div>
    </div><div class="card"><div class="chead"><h3>${CO} — FINAL LC CLOSING SUMMARY (${f.no})</h3><span class="bdg">Buyer: ${f.by}</span></div>
      <div class="twrap"><table><tr><th>Head</th><th>Amount (USD)</th><th>Equivalent (BDT @ ${f.rt})</th></tr>
        <tr><td><b>1. Export Amount</b></td><td><b>$${eV.toFixed(2)}</b></td><td>৳${(eV*f.rt).toFixed(2)}</td></tr>
        <tr><td>2. Less: Short Received</td><td style="color:var(--err)">-$${shR.toFixed(2)}</td><td>-৳${(shR*f.rt).toFixed(2)}</td></tr>
        <tr><td>3. Less: SC / Master LC Exp</td><td>-$${sE.toFixed(2)}</td><td>-৳${(sE*f.rt).toFixed(2)}</td></tr>
        <tr><td>4. Less: Total BTB LC Value</td><td>-$${bV.toFixed(2)}</td><td>-৳${(bV*f.rt).toFixed(2)}</td></tr>
        <tr><td>5. Less: BTB LC Expenses</td><td>-$${bE.toFixed(2)}</td><td>-৳${(bE*f.rt).toFixed(2)}</td></tr>
        <tr><td>6. Less: Shipment Expenses</td><td>-$${shE.toFixed(2)}</td><td>-৳${(shE*f.rt).toFixed(2)}</td></tr>
        <tr><td>7. Less: PRC Exp (Tax+CF+Comm)</td><td>-$${pE.toFixed(2)}</td><td>-৳${(pE*f.rt).toFixed(2)}</td></tr>
        <tr style="background:#ecfdf5;font-size:14px"><td><b>NET TOTAL CM</b></td><td><b style="color:var(--acc)">$${cm.toFixed(2)}</b></td><td><b>CM/PC: $${pc.toFixed(3)} | CM/DZN: $${(pc*12).toFixed(2)}</b></td></tr>
      </table></div></div>`;
  }
}

function addFile(){
  const no = document.getElementById('m_no').value.trim(), by = document.getElementById('m_by').value.trim(), bh = document.getElementById('m_bh').value.trim(), rt = +document.getElementById('m_rt').value;
  if(!no || !by || rt <= 0) return err("Master LC No, Buyer এবং সঠিক Dollar Rate দিন!");
  files.push({ no, by, bh, rt, sc: [], btb: [], yrn: [], shp: [], rlz: [] }); idx = files.length - 1; clr(); save(); draw();
}
function addSC(){
  const sc = document.getElementById('c_sc').value.trim(), st = document.getElementById('c_st').value.trim(), qt = +document.getElementById('c_qt').value, fb = +document.getElementById('c_fb').value, ex = +document.getElementById('c_ex').value || 0;
  if(!sc || !st || qt <= 0 || fb <= 0) return err("SC No, Style, Qty এবং FOB দিন!");
  files[idx].sc.push({ sc, st, qt, fb, ex }); clr(); save(); draw();
}
function addBTB(){
  const lc = document.getElementById('b_lc').value.trim(), sp = document.getElementById('b_sp').value.trim(), gd = document.getElementById('b_gd').value.trim(), vl = +document.getElementById('b_vl').value, ex = +document.getElementById('b_ex').value || 0;
  if(!lc || !sp || !gd || vl <= 0) return err("BTB LC No, Supplier, Goods এবং Value দিন!");
  files[idx].btb.push({ lc, sp, gd, vl, ex }); clr(); save(); draw();
}
function addYrn(){
  const lc = document.getElementById('y_lc').value.trim(), sp = document.getElementById('y_sp').value.trim(), or = +document.getElementById('y_or').value, rc = +document.getElementById('y_rc').value, is = +document.getElementById('y_is').value;
  if(!lc || !sp || or <= 0) return err("BTB LC, Supplier এবং Order Qty দিন!");
  files[idx].yrn.push({ lc, sp, or, rc, is }); clr(); save(); draw();
}
function addShp(){
  const ci = document.getElementById('s_ci').value.trim(), qt = +document.getElementById('s_qt').value, vl = +document.getElementById('s_vl').value, dd = +document.getElementById('s_dd').value || 0, ex = +document.getElementById('s_ex').value || 0;
  if(!ci || qt <= 0 || vl <= 0) return err("CI No, Qty এবং Value দিন!");
  files[idx].shp.push({ ci, qt, vl, dd, ex }); clr(); save(); draw();
}
function addRlz(){
  const fb = document.getElementById('r_fb').value.trim(), fv = +document.getElementById('r_fv').value, rv = +document.getElementById('r_rv').value, cm = +document.getElementById('r_cm').value || 0;
  const m1 = +document.getElementById('r_m1').value || 0, bp = +document.getElementById('r_bp').value || 0, st = +document.getElementById('r_st').value || 0, er = +document.getElementById('r_er').value || 0;
  if(!fb || fv <= 0 || rv <= 0) return err("FBC No, FBC Value এবং Realized Value দিন!");
  files[idx].rlz.push({ fb, fv, rv, cm, m1, bp, st, er }); clr(); save(); draw();
}
function del(k, i){ files[idx][k].splice(i, 1); save(); if(cur > maxS()) cur = maxS(); draw(); }
function csv(){
  const f = files[idx];
  let c = `Company,${CO}\nFile,${f.no},Buyer,${f.by},Rate,${f.rt}\nType,Ref,Name,Qty,USD,BDT\n`;
  f.sc.forEach(x => c += `SC,${x.sc},${x.st},${x.qt},${(x.qt*x.fb).toFixed(2)},${x.ex}\n`);
  f.btb.forEach(x => c += `BTB,${x.lc},${x.sp},0,${x.vl},${x.ex}\n`);
  f.shp.forEach(x => c += `Ship,${x.ci},Export,${x.qt},${x.vl-x.dd},${x.ex}\n`);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([c], { type: 'text/csv' })); a.download = `Styllent_Knit_${f.no}.csv`; a.click();
}
draw();

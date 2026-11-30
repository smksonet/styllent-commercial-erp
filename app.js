const CO = "Styllent Knit Ltd";
const steps = [
  "1. Export LC / SC Details",
  "2. BTB LC Details",
  "3. Yarn Order & Stock",
  "4. Shipment Details",
  "5. Proceed Realization",
  "6. Current LC Summary",
  "7. All Files Summary"
];

let files = JSON.parse(localStorage.getItem('sk_erp_v2') || '[]');
let idx = files.length ? 0 : -1;
let cur = 1;

const save = () => localStorage.setItem('sk_erp_v2', JSON.stringify(files));
const err = t => {
  const m = document.getElementById('msg');
  m.innerText = "⚠️ " + t;
  m.style.display = 'block';
  window.scrollTo({ top: 0, behavior: 'smooth' });
};
const clr = () => document.getElementById('msg').style.display = 'none';
const rst = () => {
  if (confirm("Styllent Knit Ltd-এর সব সেভ করা ডেটা মুছে ফেলবেন?")) {
    localStorage.removeItem('sk_erp_v2');
    files = []; idx = -1; cur = 1; clr(); draw();
  }
};

// কোনো লক নেই — সবসময় যেকোনো পেজে যাওয়া যাবে
function go(s) {
  clr();
  if (idx === -1 && s > 1 && s < 7) {
    return err("প্রথমে Step 1-এ গিয়ে Master LC / File Header তৈরি করে Save করুন!");
  }
  cur = s;
  draw();
}

function toggleClose() {
  const f = files[idx];
  f.closed = !f.closed;
  f.closedDate = f.closed ? new Date().toISOString().split('T')[0] : '';
  save();
  draw();
}

function stepCount(f, s) {
  if (s === 7) return files.length;
  if (!f) return '•';
  if (s === 1) return f.sc.length || '•';
  if (s === 2) return f.btb.length || '•';
  if (s === 3) return f.yrn.length || '•';
  if (s === 4) return f.shp.length || '•';
  if (s === 5) return f.rlz.length || '•';
  return f.closed ? 'Done' : 'Live';
}

function calcFile(f) {
  const ordQty = f.sc.reduce((s, x) => s + x.qt, 0);
  const lcVal = f.sc.reduce((s, x) => s + (x.qt * x.fb), 0);
  const fobPc = ordQty ? lcVal / ordQty : 0;
  const scExpBdt = f.sc.reduce((s, x) => s + (x.adv + x.swf + x.msc), 0);
  const scExpUsd = scExpBdt / f.rt;

  const shipQty = f.shp.reduce((s, x) => s + x.qt, 0);
  const expAmt = f.shp.reduce((s, x) => s + x.vl, 0);
  const dedAmt = f.shp.reduce((s, x) => s + x.dd, 0);
  const expAmtFbc = expAmt - dedAmt;
  const shpExpBdt = f.shp.reduce((s, x) => s + (x.ei + x.blc + x.bls + x.co + x.gsp + x.tr + x.cf + x.cr + x.ms), 0);
  const shpExpUsd = shpExpBdt / f.rt;

  const btbAmt = f.btb.reduce((s, x) => s + x.vl, 0);
  const btbExpBdt = f.btb.reduce((s, x) => s + (x.op + x.am + x.ac + x.sg + x.ud + x.py + x.ins + x.cf + x.tr), 0);
  const btbExpUsd = btbExpBdt / f.rt;

  const fbcTotal = f.rlz.reduce((s, x) => s + x.fv, 0);
  const recAmt = f.rlz.reduce((s, x) => s + x.rv, 0);
  const shortRec = fbcTotal - recAmt;
  const prcExpUsd = f.rlz.reduce((s, x) => s + (x.rv * 0.0103 + x.dh + x.bh), 0);

  const remShipQty = ordQty - shipQty;
  const pendingFbc = expAmtFbc - fbcTotal;

  const totExpUsd = scExpUsd + btbExpUsd + shpExpUsd + prcExpUsd;
  const totalCm = expAmtFbc - shortRec - totExpUsd - btbAmt;
  const cmPc = shipQty ? totalCm / shipQty : 0;
  const cmDzn = cmPc * 12;

  return {
    ordQty, lcVal, fobPc, scExpBdt, scExpUsd,
    shipQty, expAmt, dedAmt, expAmtFbc, shpExpBdt, shpExpUsd,
    btbAmt, btbExpBdt, btbExpUsd,
    fbcTotal, recAmt, shortRec, prcExpUsd,
    remShipQty, pendingFbc, totExpUsd, totalCm, cmPc, cmDzn
  };
}

function draw() {
  const f = idx !== -1 ? files[idx] : null;

  // Sidebar Navigation (All Unlocked)
  document.getElementById('nav').innerHTML = steps.map((n, i) => {
    const s = i + 1;
    const cnt = stepCount(f, s);
    return `<button class="nbtn ${cur === s ? 'act' : ''}" onclick="go(${s})">
      <span>${n}</span>
      <span class="tag">${cnt}</span>
    </button>`;
  }).join('');

  // Top Pill Bar (All Unlocked)
  document.getElementById('bar').innerHTML = steps.map((n, i) => {
    const s = i + 1;
    const hasData = (s === 7 && files.length > 0) || (f && stepCount(f, s) !== '•' && s < 6);
    return `<button class="pill ${cur === s ? 'on' : hasData ? 'dn' : ''}" onclick="go(${s})">
      ${hasData ? '✓ ' : ''}${n}
    </button>`;
  }).join('');

  // Top Header Bar
  const top = document.getElementById('top');
  if (!f) {
    top.innerHTML = `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      <span class="bdg">${CO}</span>
      <span style="color:var(--mut)">Master LC / Sales Contract, Buyer ও Dollar Rate বসিয়ে শুরু করুন</span>
    </div>
    <div>
      ${files.length ? `<button class="btn" onclick="go(7)">📊 All Files Summary (${files.length})</button>` : ''}
    </div>`;
  } else {
    top.innerHTML = `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      <b>FILE:</b>
      <select style="width:auto;font-weight:700" onchange="idx=+this.value;clr();draw()">
        ${files.map((x, i) => `<option value="${i}" ${i === idx ? 'selected' : ''}>${x.no} (${x.by}) ${x.closed ? '[CLOSED]' : '[ONGOING]'}</option>`).join('')}
      </select>
      <span class="bdg">Buyer: ${f.by}</span>
      <span class="bdg">Rate: ${f.rt} BDT</span>
      ${f.closed
        ? `<span class="bdg-closed">✓ MARKED CLOSED (${f.closedDate || ''})</span>`
        : `<span class="bdg-open">🟢 ONGOING</span>`}
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap">
      <button class="btno" onclick="idx=-1;cur=1;clr();draw()">+ New File</button>
      <button class="btn" onclick="go(7)">📊 All Summary (${files.length})</button>
      <button class="btno" onclick="window.print()">🖨 Print</button>
      <button class="btng" onclick="csv()">⬇ Export CSV</button>
    </div>`;
  }

  const v = document.getElementById('view');

  // ==================== STEP 1: EXPORT LC / SALES CONTRACT DETAILS ====================
  if (cur === 1) {
    v.innerHTML = `
      <div class="card">
        <div class="chead">
          <h3>${CO} — STEP 1A: MASTER LC / FILE HEADER</h3>
          <span class="bdg">${f ? 'Active File' : 'Create New'}</span>
        </div>
        <div class="ebox">
          <div class="g4">
            <div><label>Master LC / Sales Contract File No *</label><input id="m_no" placeholder="e.g. LPP/SKL/01/2026" value="${f ? f.no : ''}" ${f ? 'readonly' : ''}></div>
            <div><label>Buyer Name *</label><input id="m_by" placeholder="e.g. LPP S.A" value="${f ? f.by : ''}" ${f ? 'readonly' : ''}></div>
            <div><label>Buying House</label><input id="m_bh" placeholder="e.g. DOYEN SOURCING" value="${f ? f.bh : ''}" ${f ? 'readonly' : ''}></div>
            <div><label>Dollar Rate (BDT) *</label><input id="m_rt" type="number" step="0.01" placeholder="122" value="${f ? f.rt : '122'}" ${f ? 'readonly' : ''}></div>
          </div>
          ${!f ? `<button class="btng" onclick="addFile()">✓ Save Header & Start Entry</button>` : ''}
        </div>
      </div>` +
      (f ? `
      <div class="card">
        <div class="chead">
          <h3>STEP 1B: EXPORT LC / SALES CONTRACT DETAILS</h3>
          <span class="bdg">${f.sc.length} Entries</span>
        </div>
        <div class="ebox">
          <div class="sec-lbl">Contract & Style Info</div>
          <div class="g6">
            <div><label>Sales Contract No *</label><input id="c_sc" value="${f.no}"></div>
            <div><label>Export LC No</label><input id="c_elc"></div>
            <div><label>LC Date</label><input id="c_dt" type="date"></div>
            <div><label>Style Number *</label><input id="c_st"></div>
            <div><label>Order Number</label><input id="c_on"></div>
            <div><label>Order Qty (pcs) *</label><input id="c_qt" type="number"></div>
          </div>
          <div class="sec-lbl">Value, Dates & SC/ELC Expenses (BDT)</div>
          <div class="g6">
            <div><label>FOB / pc ($) *</label><input id="c_fb" type="number" step="0.0001"></div>
            <div><label>Shipment Date</label><input id="c_sdt" type="date"></div>
            <div><label>Expiry Date</label><input id="c_edt" type="date"></div>
            <div><label>LC Adv. Chg (৳)</label><input id="c_adv" type="number" value="0"></div>
            <div><label>Swift Chg (৳)</label><input id="c_swf" type="number" value="0"></div>
            <div><label>Misc / Credit Rep. (৳)</label><input id="c_msc" type="number" value="0"></div>
          </div>
          <button class="btng" onclick="addSC()">+ Add Export LC / SC Entry</button>
        </div>
        <div class="twrap">
          <table>
            <tr>
              <th>SC No</th><th>Export LC</th><th>LC Date</th><th>Style</th><th>Order No</th>
              <th class="num">Order Qty</th><th class="num">FOB/pc ($)</th><th class="num">LC Value ($)</th>
              <th>Ship Date</th><th>Exp Date</th><th class="num">Adv Chg</th><th class="num">Swift</th>
              <th class="num">Misc</th><th class="num">ELC Exp (৳)</th><th class="no-print">Action</th>
            </tr>
            ${f.sc.map((x, i) => {
              const val = x.qt * x.fb;
              const exp = x.adv + x.swf + x.msc;
              return `<tr>
                <td><b>${x.sc}</b></td><td>${x.elc || '-'}</td><td>${x.dt || '-'}</td><td>${x.st}</td><td>${x.on || '-'}</td>
                <td class="num">${x.qt}</td><td class="num">$${x.fb.toFixed(3)}</td><td class="num"><b>$${val.toFixed(2)}</b></td>
                <td>${x.sdt || '-'}</td><td>${x.edt || '-'}</td><td class="num">৳${x.adv}</td><td class="num">৳${x.swf}</td>
                <td class="num">৳${x.msc}</td><td class="num"><b>৳${exp.toFixed(2)}</b></td>
                <td class="no-print"><button class="btnd" onclick="del('sc',${i})">Del</button></td>
              </tr>`;
            }).join('')}
          </table>
        </div>
        <div style="display:flex;justify-content:flex-end">
          <button class="btn" onclick="go(2)">Next: Step 2 (BTB LC Details) →</button>
        </div>
      </div>` : '');
  }

  // ==================== STEP 2: BTB LC DETAILS ====================
  else if (cur === 2) {
    v.innerHTML = `
      <div class="card">
        <div class="chead">
          <h3>STEP 2: BTB LC DETAILS & IMPORT EXPENSES</h3>
          <span class="bdg">${f.btb.length} Entries</span>
        </div>
        <div class="ebox">
          <div class="sec-lbl">BTB LC & Supplier Info</div>
          <div class="g5">
            <div><label>BTB LC No *</label><input id="b_lc"></div>
            <div><label>BTB Date</label><input id="b_dt" type="date"></div>
            <div><label>Value (USD) *</label><input id="b_vl" type="number" step="0.01"></div>
            <div><label>Supplier *</label><input id="b_sp"></div>
            <div><label>Goods (YARN/ACC) *</label><input id="b_gd" placeholder="YARN / ACC"></div>
          </div>
          <div class="g5">
            <div><label>Qty (LBS/PCS)</label><input id="b_qt" type="number" step="0.01" value="0"></div>
            <div><label>Maturity Value ($)</label><input id="b_mv" type="number" step="0.01" value="0"></div>
            <div><label>Maturity Date</label><input id="b_mdt" type="date"></div>
            <div><label>Payment Value ($)</label><input id="b_pv" type="number" step="0.01" value="0"></div>
            <div><label>Payment Date</label><input id="b_pdt" type="date"></div>
          </div>
          <div class="sec-lbl">BTB Expenses in BDT (৳)</div>
          <div class="g5">
            <div><label>LC Open. Chg</label><input id="b_op" type="number" value="0"></div>
            <div><label>Amnd. Chg</label><input id="b_am" type="number" value="0"></div>
            <div><label>Accept. Chg</label><input id="b_ac" type="number" value="0"></div>
            <div><label>SG (NOC) Chg</label><input id="b_sg" type="number" value="0"></div>
            <div><label>UD Chg</label><input id="b_ud" type="number" value="0"></div>
            <div><label>Payment Chg</label><input id="b_py" type="number" value="0"></div>
            <div><label>Insu. Charge</label><input id="b_in" type="number" value="0"></div>
            <div><label>C & F Chg</label><input id="b_cf" type="number" value="0"></div>
            <div><label>Transport Chg</label><input id="b_tr" type="number" value="0"></div>
          </div>
          <button class="btng" onclick="addBTB()">+ Add BTB LC</button>
        </div>
        <div class="twrap">
          <table>
            <tr>
              <th>BTB LC No</th><th>Date</th><th class="num">Value ($)</th><th>Supplier</th><th>Goods</th>
              <th class="num">Qty</th><th class="num">Mat. Val</th><th>Mat. Date</th><th class="num">Pay Val</th><th>Pay Date</th>
              <th class="num">Open</th><th class="num">Amnd</th><th class="num">Accept</th><th class="num">SG/NOC</th>
              <th class="num">UD</th><th class="num">Pay Chg</th><th class="num">Insu</th><th class="num">C&F</th>
              <th class="num">Trans</th><th class="num">BTB Exp (৳)</th><th class="no-print">Action</th>
            </tr>
            ${f.btb.map((x, i) => {
              const exp = x.op + x.am + x.ac + x.sg + x.ud + x.py + x.ins + x.cf + x.tr;
              return `<tr>
                <td><b>${x.lc}</b></td><td>${x.dt || '-'}</td><td class="num"><b>$${x.vl.toFixed(2)}</b></td><td>${x.sp}</td><td>${x.gd}</td>
                <td class="num">${x.qt}</td><td class="num">$${x.mv}</td><td>${x.mdt || '-'}</td><td class="num">$${x.pv}</td><td>${x.pdt || '-'}</td>
                <td class="num">${x.op}</td><td class="num">${x.am}</td><td class="num">${x.ac}</td><td class="num">${x.sg}</td>
                <td class="num">${x.ud}</td><td class="num">${x.py}</td><td class="num">${x.ins}</td><td class="num">${x.cf}</td>
                <td class="num">${x.tr}</td><td class="num"><b>৳${exp.toFixed(2)}</b></td>
                <td class="no-print"><button class="btnd" onclick="del('btb',${i})">Del</button></td>
              </tr>`;
            }).join('')}
          </table>
        </div>
        <div style="display:flex;justify-content:space-between">
          <button class="btno" onclick="go(1)">← Step 1 (Export LC)</button>
          <button class="btn" onclick="go(3)">Next: Step 3 (Yarn Stock) →</button>
        </div>
      </div>`;
  }

  // ==================== STEP 3: YARN ORDER & STOCK DETAILS ====================
  else if (cur === 3) {
    v.innerHTML = `
      <div class="card">
        <div class="chead">
          <h3>STEP 3: YARN ORDER & STOCK DETAILS (LBS)</h3>
          <span class="bdg">${f.yrn.length} Entries</span>
        </div>
        <div class="ebox">
          <div class="g4">
            <div><label>BTB LC No *</label><input id="y_lc"></div>
            <div><label>Supplier *</label><input id="y_sp"></div>
            <div><label>Goods Description *</label><input id="y_gd" placeholder="e.g. 100% Cotton Yarn"></div>
            <div><label>Order Qty (lbs) *</label><input id="y_or" type="number" step="0.01"></div>
            <div><label>Receive Qty (lbs)</label><input id="y_rc" type="number" step="0.01" value="0"></div>
            <div><label>Issue (lbs)</label><input id="y_is" type="number" step="0.01" value="0"></div>
            <div><label>Sample (lbs)</label><input id="y_sm" type="number" step="0.01" value="0"></div>
          </div>
          <button class="btng" onclick="addYrn()">+ Add Yarn Stock</button>
        </div>
        <div class="twrap">
          <table>
            <tr>
              <th>BTB LC No</th><th>Supplier</th><th>Goods Description</th>
              <th class="num">Order Qty (lbs)</th><th class="num">Receive Qty (lbs)</th>
              <th class="num">Short Receive (lbs)</th><th class="num">Issue (lbs)</th>
              <th class="num">Sample (lbs)</th><th class="num">Balance Stock (lbs)</th><th class="no-print">Action</th>
            </tr>
            ${f.yrn.map((x, i) => {
              const srt = x.or - x.rc;
              const bal = x.rc - x.is - x.sm;
              return `<tr>
                <td><b>${x.lc}</b></td><td>${x.sp}</td><td>${x.gd}</td>
                <td class="num">${x.or}</td><td class="num">${x.rc}</td>
                <td class="num" style="color:${srt > 0 ? 'var(--err)' : 'inherit'}">${srt.toFixed(2)}</td>
                <td class="num">${x.is}</td><td class="num">${x.sm}</td>
                <td class="num"><b>${bal.toFixed(2)} lbs</b></td>
                <td class="no-print"><button class="btnd" onclick="del('yrn',${i})">Del</button></td>
              </tr>`;
            }).join('')}
          </table>
        </div>
        <div style="display:flex;justify-content:space-between">
          <button class="btno" onclick="go(2)">← Step 2 (BTB LC)</button>
          <button class="btn" onclick="go(4)">Next: Step 4 (Shipment) →</button>
        </div>
      </div>`;
  }

  // ==================== STEP 4: SHIPMENT DETAILS ====================
  else if (cur === 4) {
    v.innerHTML = `
      <div class="card">
        <div class="chead">
          <h3>STEP 4: SHIPMENT DETAILS</h3>
          <span class="bdg">${f.shp.length} Shipments</span>
        </div>
        <div class="ebox">
          <div class="sec-lbl">Commercial Invoice & Logistics Info</div>
          <div class="g5">
            <div><label>Commercial Invoice No *</label><input id="s_ci"></div>
            <div><label>CI Date</label><input id="s_dt" type="date"></div>
            <div><label>FOB CI Value ($) *</label><input id="s_vl" type="number" step="0.01"></div>
            <div><label>Deduction ($)</label><input id="s_dd" type="number" step="0.01" value="0"></div>
            <div><label>Quantity (pcs) *</label><input id="s_qt" type="number"></div>
            <div><label>B/E No</label><input id="s_be"></div>
            <div><label>B/E Date</label><input id="s_bed" type="date"></div>
            <div><label>HBL / AWB No</label><input id="s_bl"></div>
            <div><label>HBL / AWB Date</label><input id="s_bld" type="date"></div>
          </div>
          <div class="sec-lbl">Shipment Expenses in BDT (৳)</div>
          <div class="g5">
            <div><label>Exp Issue Chg</label><input id="s_ei" type="number" value="0"></div>
            <div><label>BL Chg</label><input id="s_blc" type="number" value="0"></div>
            <div><label>BL Surrender Chg</label><input id="s_bls" type="number" value="0"></div>
            <div><label>CO Chg</label><input id="s_co" type="number" value="0"></div>
            <div><label>GSP / REX Chg</label><input id="s_gsp" type="number" value="0"></div>
            <div><label>Transport Chg</label><input id="s_tr" type="number" value="0"></div>
            <div><label>C & F Chg</label><input id="s_cf" type="number" value="0"></div>
            <div><label>Courier & Swift</label><input id="s_cr" type="number" value="0"></div>
            <div><label>Misc Exp</label><input id="s_ms" type="number" value="0"></div>
          </div>
          <button class="btng" onclick="addShp()">+ Add Shipment</button>
        </div>
        <div class="twrap">
          <table>
            <tr>
              <th>CI No</th><th>Date</th><th class="num">FOB CI Val</th><th class="num">Deduction</th>
              <th class="num">EXP CI Value</th><th class="num">Qty (pcs)</th><th>B/E No</th><th>B/E Dt</th>
              <th>HBL/AWB</th><th>BL Dt</th><th class="num">Exp Iss</th><th class="num">BL</th>
              <th class="num">Surr</th><th class="num">CO</th><th class="num">GSP</th><th class="num">Trans</th>
              <th class="num">C&F</th><th class="num">Courier</th><th class="num">Misc</th>
              <th class="num">Expenses (৳)</th><th class="no-print">Action</th>
            </tr>
            ${f.shp.map((x, i) => {
              const expCi = x.vl - x.dd;
              const exp = x.ei + x.blc + x.bls + x.co + x.gsp + x.tr + x.cf + x.cr + x.ms;
              return `<tr>
                <td><b>${x.ci}</b></td><td>${x.dt || '-'}</td><td class="num">$${x.vl.toFixed(2)}</td>
                <td class="num">$${x.dd.toFixed(2)}</td><td class="num"><b>$${expCi.toFixed(2)}</b></td>
                <td class="num"><b>${x.qt}</b></td><td>${x.be || '-'}</td><td>${x.bed || '-'}</td>
                <td>${x.bl || '-'}</td><td>${x.bld || '-'}</td><td class="num">${x.ei}</td><td class="num">${x.blc}</td>
                <td class="num">${x.bls}</td><td class="num">${x.co}</td><td class="num">${x.gsp}</td><td class="num">${x.tr}</td>
                <td class="num">${x.cf}</td><td class="num">${x.cr}</td><td class="num">${x.ms}</td>
                <td class="num"><b>৳${exp.toFixed(2)}</b></td>
                <td class="no-print"><button class="btnd" onclick="del('shp',${i})">Del</button></td>
              </tr>`;
            }).join('')}
          </table>
        </div>
        <div style="display:flex;justify-content:space-between">
          <button class="btno" onclick="go(3)">← Step 3 (Yarn)</button>
          <button class="btn" onclick="go(5)">Next: Step 5 (Proceed Realization) →</button>
        </div>
      </div>`;
  }

  // ==================== STEP 5: PROCEED REALIZATION DETAILS ====================
  else if (cur === 5) {
    v.innerHTML = `
      <div class="card">
        <div class="chead">
          <h3>STEP 5: PROCEED REALIZATION DETAILS & BANK DISTRIBUTION</h3>
          <span class="bdg">${f.rlz.length} Entries</span>
        </div>
        <div class="ebox">
          <div class="sec-lbl">FBC & Realization Info (USD)</div>
          <div class="g5">
            <div><label>FBC No / IDSL *</label><input id="r_fb"></div>
            <div><label>FBC Date</label><input id="r_dt" type="date"></div>
            <div><label>FBC Value ($) *</label><input id="r_fv" type="number" step="0.01"></div>
            <div><label>Realized Value ($) *</label><input id="r_rv" type="number" step="0.01"></div>
            <div><label>Realize Date</label><input id="r_rdt" type="date"></div>
            <div><label>Doc. Handling Chg ($)</label><input id="r_dh" type="number" step="0.01" value="0"></div>
            <div><label>Buying H. Comm ($)</label><input id="r_bh" type="number" step="0.01" value="0"></div>
          </div>
          <div class="sec-lbl">Bank Account Split / Adjustment (USD)</div>
          <div class="g6">
            <div><label>Margin-137</label><input id="r_m137" type="number" step="0.01" value="0"></div>
            <div><label>Margin-139</label><input id="r_m139" type="number" step="0.01" value="0"></div>
            <div><label>Margin-141</label><input id="r_m141" type="number" step="0.01" value="0"></div>
            <div><label>FBP-375-21813</label><input id="r_fbp" type="number" step="0.01" value="0"></div>
            <div><label>PC-363-18785</label><input id="r_pc" type="number" step="0.01" value="0"></div>
            <div><label>STL</label><input id="r_stl" type="number" step="0.01" value="0"></div>
            <div><label>CD-102027</label><input id="r_cd" type="number" step="0.01" value="0"></div>
            <div><label>OD-098399</label><input id="r_od" type="number" step="0.01" value="0"></div>
            <div><label>ERQ-162-692</label><input id="r_erq" type="number" step="0.01" value="0"></div>
            <div><label>PAD-351</label><input id="r_p351" type="number" step="0.01" value="0"></div>
            <div><label>PAD-352</label><input id="r_p352" type="number" step="0.01" value="0"></div>
          </div>
          <button class="btng" onclick="addRlz()">+ Add Proceed Realization</button>
        </div>
        <div class="twrap">
          <table>
            <tr>
              <th>FBC No</th><th>Date</th><th class="num">FBC Value</th><th class="num">Realized Val</th>
              <th>Realize Dt</th><th class="num">Short</th><th class="num">S.Tax 1%</th><th class="num">C.Fund .03%</th>
              <th class="num">Doc Chg</th><th class="num">BH Comm</th><th class="num">PRC Exp</th>
              <th class="num">Received Val</th><th class="num">M-137</th><th class="num">M-139</th><th class="num">M-141</th>
              <th class="num">FBP</th><th class="num">PC</th><th class="num">STL</th><th class="num">CD</th>
              <th class="num">OD</th><th class="num">ERQ</th><th class="num">PAD-351</th><th class="num">PAD-352</th>
              <th class="no-print">Action</th>
            </tr>
            ${f.rlz.map((x, i) => {
              const srt = x.fv - x.rv;
              const tax = x.rv * 0.01;
              const cf = x.rv * 0.0003;
              const exp = tax + cf + x.dh + x.bh;
              const rec = x.rv - exp;
              return `<tr>
                <td><b>${x.fb}</b></td><td>${x.dt || '-'}</td><td class="num">$${x.fv.toFixed(2)}</td>
                <td class="num"><b>$${x.rv.toFixed(2)}</b></td><td>${x.rdt || '-'}</td>
                <td class="num" style="color:var(--err)">$${srt.toFixed(2)}</td>
                <td class="num">$${tax.toFixed(2)}</td><td class="num">$${cf.toFixed(2)}</td>
                <td class="num">$${x.dh.toFixed(2)}</td><td class="num">$${x.bh.toFixed(2)}</td>
                <td class="num"><b>$${exp.toFixed(2)}</b></td><td class="num" style="color:var(--acc)"><b>$${rec.toFixed(2)}</b></td>
                <td class="num">${x.m137}</td><td class="num">${x.m139}</td><td class="num">${x.m141}</td>
                <td class="num">${x.fbp}</td><td class="num">${x.pc}</td><td class="num">${x.stl}</td><td class="num">${x.cd}</td>
                <td class="num">${x.od}</td><td class="num">${x.erq}</td><td class="num">${x.p351}</td><td class="num">${x.p352}</td>
                <td class="no-print"><button class="btnd" onclick="del('rlz',${i})">Del</button></td>
              </tr>`;
            }).join('')}
          </table>
        </div>
        <div style="display:flex;justify-content:space-between">
          <button class="btno" onclick="go(4)">← Step 4 (Shipment)</button>
          <button class="btng" onclick="go(6)">Next: Step 6 (Current LC Summary) →</button>
        </div>
      </div>`;
  }

  // ==================== STEP 6: CURRENT LC CLOSING SUMMARY ====================
  else if (cur === 6) {
    const m = calcFile(f);

    v.innerHTML = `
      <div class="kpis">
        <div class="kpi">
          <h4>Status & Order Balance</h4>
          <p style="color:${f.closed ? 'var(--acc)' : 'var(--warn)'}">${f.closed ? 'CLOSED' : 'ONGOING'}</p>
          <span>Order: <b>${m.ordQty}</b> | Shipped: <b>${m.shipQty}</b> | Balance: <b>${m.remShipQty} pcs</b></span>
        </div>
        <div class="kpi">
          <h4>Export vs Realized (USD)</h4>
          <p style="color:var(--pri)">$${m.expAmtFbc.toFixed(2)}</p>
          <span>LC Val: $${m.lcVal.toFixed(2)} | Realized: <b>$${m.recAmt.toFixed(2)}</b></span>
        </div>
        <div class="kpi">
          <h4>BTB & Total Expenses</h4>
          <p>$${(m.btbAmt + m.totExpUsd).toFixed(2)}</p>
          <span>BTB: $${m.btbAmt.toFixed(2)} | All Exp: $${m.totExpUsd.toFixed(2)}</span>
        </div>
        <div class="kpi">
          <h4>Net Total CM & CM/DZN</h4>
          <p style="color:${m.totalCm >= 0 ? 'var(--acc)' : 'var(--err)'}">$${m.totalCm.toFixed(2)}</p>
          <span>CM/PC: <b>$${m.cmPc.toFixed(3)}</b> | CM/DZN: <b>$${m.cmDzn.toFixed(2)}</b></span>
        </div>
      </div>

      <div class="sum-grid">
        <div class="card">
          <div class="chead">
            <h3>${CO} — LC CLOSING SUMMARY (${f.no})</h3>
            <span class="bdg">Rate: ${f.rt} BDT</span>
          </div>
          <div class="twrap">
            <table>
              <tr><th>Particulars / Head</th><th class="num">Amount (USD)</th><th class="num">Amount (BDT)</th></tr>
              <tr><td>Master LC / Sales Contract No.</td><td colspan="2" class="num"><b>${f.no}</b></td></tr>
              <tr><td>Buyer Name</td><td colspan="2" class="num"><b>${f.by}</b></td></tr>
              <tr><td>Buying House</td><td colspan="2" class="num">${f.bh || '-'}</td></tr>
              <tr><td><b>Export Amt. (Gross CI Value)</b></td><td class="num"><b>$${m.expAmt.toFixed(2)}</b></td><td class="num">৳${(m.expAmt * f.rt).toFixed(2)}</td></tr>
              <tr><td>Less: Deduction (Air Freight/Disc/Comm)</td><td class="num" style="color:var(--err)">-$${m.dedAmt.toFixed(2)}</td><td class="num">-৳${(m.dedAmt * f.rt).toFixed(2)}</td></tr>
              <tr style="background:#f8fafc"><td><b>Export Amt. (FBC / Net Export)</b></td><td class="num"><b>$${m.expAmtFbc.toFixed(2)}</b></td><td class="num"><b>৳${(m.expAmtFbc * f.rt).toFixed(2)}</b></td></tr>
              <tr><td>Less: Short Received (FBC - Realized)</td><td class="num" style="color:var(--err)">-$${m.shortRec.toFixed(2)}</td><td class="num">-৳${(m.shortRec * f.rt).toFixed(2)}</td></tr>
              <tr><td><b>Received Amt. (Bank Realized)</b></td><td class="num"><b>$${m.recAmt.toFixed(2)}</b></td><td class="num">৳${(m.recAmt * f.rt).toFixed(2)}</td></tr>
              <tr><td>Less: SC / ELC Expenses</td><td class="num">-$${m.scExpUsd.toFixed(2)}</td><td class="num">-৳${m.scExpBdt.toFixed(2)}</td></tr>
              <tr><td>Less: BTB LC Expenses</td><td class="num">-$${m.btbExpUsd.toFixed(2)}</td><td class="num">-৳${m.btbExpBdt.toFixed(2)}</td></tr>
              <tr><td>Less: Shipment Expenses</td><td class="num">-$${m.shpExpUsd.toFixed(2)}</td><td class="num">-৳${m.shpExpBdt.toFixed(2)}</td></tr>
              <tr><td>Less: PRC Expenses (Tax+CF+Comm)</td><td class="num">-$${m.prcExpUsd.toFixed(2)}</td><td class="num">-৳${(m.prcExpUsd * f.rt).toFixed(2)}</td></tr>
              <tr style="background:#fff1f2"><td><b>Total Expenses</b></td><td class="num" style="color:var(--err)"><b>-$${m.totExpUsd.toFixed(2)}</b></td><td class="num">-৳${(m.totExpUsd * f.rt).toFixed(2)}</td></tr>
              <tr><td><b>Less: BTB Amt. (Yarn + Acc)</b></td><td class="num"><b>-$${m.btbAmt.toFixed(2)}</b></td><td class="num">-৳${(m.btbAmt * f.rt).toFixed(2)}</td></tr>
              <tr style="background:#ecfdf5;font-size:13px"><td><b>TOTAL CM (NET PROFIT)</b></td><td class="num" style="color:var(--acc)"><b>$${m.totalCm.toFixed(2)}</b></td><td class="num"><b>৳${(m.totalCm * f.rt).toFixed(2)}</b></td></tr>
              <tr><td><b>CM / PC</b></td><td class="num"><b>$${m.cmPc.toFixed(4)}</b></td><td class="num">৳${(m.cmPc * f.rt).toFixed(2)}</td></tr>
              <tr><td><b>CM / DZN</b></td><td class="num"><b>$${m.cmDzn.toFixed(2)}</b></td><td class="num">৳${(m.cmDzn * f.rt).toFixed(2)}</td></tr>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="chead">
            <h3>QUANTITY & ONGOING PROGRESS TRACKER</h3>
            <span class="${f.closed ? 'bdg-closed' : 'bdg-open'}">${f.closed ? 'CLOSED' : 'IN PROGRESS'}</span>
          </div>
          <div class="twrap">
            <table>
              <tr><th>Metric</th><th class="num">Value / Qty</th></tr>
              <tr><td>Order Qty (pcs)</td><td class="num"><b>${m.ordQty} pcs</b></td></tr>
              <tr><td>LC / SC Value (USD)</td><td class="num"><b>$${m.lcVal.toFixed(2)}</b></td></tr>
              <tr><td>Average FOB / pc (USD)</td><td class="num">$${m.fobPc.toFixed(4)}</td></tr>
              <tr><td>Shipped Qty (pcs)</td><td class="num"><b>${m.shipQty} pcs</b></td></tr>
              <tr><td>PLUS / MINUS QTY (Shipped - Order)</td><td class="num" style="color:${m.remShipQty > 0 ? 'var(--warn)' : 'var(--acc)'}"><b>${m.shipQty - m.ordQty} pcs</b></td></tr>
              <tr><td>PLUS / MINUS VALUE (Export - LC)</td><td class="num"><b>$${(m.expAmt - m.lcVal).toFixed(2)}</b></td></tr>
              <tr style="background:#fef3c7"><td><b>Pending Shipment Qty (বাকি শিপমেন্ট)</b></td><td class="num"><b>${m.remShipQty > 0 ? m.remShipQty : 0} pcs</b></td></tr>
              <tr style="background:#fef3c7"><td><b>Pending FBC Submission (বাকি বিল সাবমিশন)</b></td><td class="num"><b>$${m.pendingFbc > 0 ? m.pendingFbc.toFixed(2) : '0.00'}</b></td></tr>
            </table>
          </div>
          <div style="margin-top:14px;padding:12px;background:#f8fafc;border-radius:6px;border:1px solid #e2e8f0">
            <p style="margin-bottom:8px;color:#334155"><b>নোট:</b> এই বাটনটি শুধু স্ট্যাটাস মার্ক করার জন্য। Marked Closed করলেও আপনি যেকোনো সময় আগের বা পরের পেজে গিয়ে নতুন এন্ট্রি যোগ করতে পারবেন।</p>
            <div style="display:flex;gap:8px">
              <button class="${f.closed ? 'btnw' : 'btng'}" style="flex:1;padding:10px" onclick="toggleClose()">
                ${f.closed ? '🔄 Change Status to ONGOING' : '✓ Mark Status as CLOSED'}
              </button>
              <button class="btn" style="padding:10px" onclick="go(7)">Next: Step 7 (All Files Summary) →</button>
            </div>
          </div>
        </div>
      </div>`;
  }

  // ==================== STEP 7: ALL FILES MASTER SUMMARY ====================
  else if (cur === 7) {
    let gOrd = 0, gShp = 0, gLc = 0, gExp = 0, gRec = 0, gBtb = 0, gAllExp = 0, gCm = 0;

    const rows = files.map((fileItem, i) => {
      const m = calcFile(fileItem);
      gOrd += m.ordQty;
      gShp += m.shipQty;
      gLc += m.lcVal;
      gExp += m.expAmtFbc;
      gRec += m.recAmt;
      gBtb += m.btbAmt;
      gAllExp += m.totExpUsd;
      gCm += m.totalCm;

      return `<tr>
        <td><b>${i + 1}</b></td>
        <td><a href="#" style="color:var(--pri);font-weight:700;text-decoration:none" onclick="idx=${i};go(6);return false">${fileItem.no}</a></td>
        <td>${fileItem.by}</td>
        <td>${fileItem.bh || '-'}</td>
        <td class="num">${m.ordQty}</td>
        <td class="num">${m.shipQty}</td>
        <td class="num" style="color:${m.remShipQty > 0 ? 'var(--warn)' : 'var(--acc)'}"><b>${m.remShipQty}</b></td>
        <td class="num">$${m.lcVal.toFixed(2)}</td>
        <td class="num">$${m.expAmtFbc.toFixed(2)}</td>
        <td class="num">$${m.recAmt.toFixed(2)}</td>
        <td class="num">$${m.btbAmt.toFixed(2)}</td>
        <td class="num">$${m.totExpUsd.toFixed(2)}</td>
        <td class="num" style="color:${m.totalCm >= 0 ? 'var(--acc)' : 'var(--err)'}"><b>$${m.totalCm.toFixed(2)}</b></td>
        <td class="num"><b>$${m.cmDzn.toFixed(2)}</b></td>
        <td><span class="${fileItem.closed ? 'bdg-closed' : 'bdg-open'}">${fileItem.closed ? 'CLOSED' : 'ONGOING'}</span></td>
        <td class="no-print"><button class="btno" style="padding:3px 8px;font-size:11px" onclick="idx=${i};go(1)">Open / Add</button></td>
      </tr>`;
    }).join('');

    v.innerHTML = `
      <div class="kpis">
        <div class="kpi">
          <h4>Total LC / SC Files</h4>
          <p style="color:var(--pri)">${files.length} Files</p>
          <span>Total Order: <b>${gOrd} pcs</b> | Shipped: <b>${gShp} pcs</b></span>
        </div>
        <div class="kpi">
          <h4>Grand LC & Export Value</h4>
          <p>$${gExp.toFixed(2)}</p>
          <span>Total LC: $${gLc.toFixed(2)} | Realized: <b>$${gRec.toFixed(2)}</b></span>
        </div>
        <div class="kpi">
          <h4>Grand BTB & Expenses</h4>
          <p>$${(gBtb + gAllExp).toFixed(2)}</p>
          <span>BTB: $${gBtb.toFixed(2)} | All Exp: $${gAllExp.toFixed(2)}</span>
        </div>
        <div class="kpi">
          <h4>Grand Total Net CM</h4>
          <p style="color:${gCm >= 0 ? 'var(--acc)' : 'var(--err)'}">$${gCm.toFixed(2)}</p>
          <span>Pending Shipment: <b>${gOrd - gShp} pcs</b></span>
        </div>
      </div>

      <div class="card">
        <div class="chead">
          <h3>${CO} — ALL LC / SALES CONTRACT MASTER SUMMARY</h3>
          <div style="display:flex;gap:8px">
            <button class="btno" onclick="idx=-1;cur=1;clr();draw()">+ Add New LC File</button>
            <button class="btng" onclick="csvAll()">⬇ Export All Summary (CSV)</button>
          </div>
        </div>
        <div class="twrap">
          <table>
            <tr>
              <th>SL</th><th>Master LC / SC No</th><th>Buyer</th><th>Buying House</th>
              <th class="num">Order Qty</th><th class="num">Ship Qty</th><th class="num">Balance Qty</th>
              <th class="num">LC Value ($)</th><th class="num">Net Export ($)</th><th class="num">Realized ($)</th>
              <th class="num">BTB Amt ($)</th><th class="num">Total Exp ($)</th><th class="num">Total CM ($)</th>
              <th class="num">CM/DZN ($)</th><th>Status</th><th class="no-print">Action</th>
            </tr>
            ${files.length ? rows : `<tr><td colspan="16" style="text-align:center;padding:20px;color:var(--mut)">এখনো কোনো ফাইল যোগ করা হয়নি। "+ Add New LC File" বাটনে ক্লিক করে শুরু করুন।</td></tr>`}
            ${files.length ? `
            <tr style="background:#f1f5f9;font-weight:800">
              <td colspan="4">GRAND TOTAL (${files.length} FILES)</td>
              <td class="num">${gOrd}</td>
              <td class="num">${gShp}</td>
              <td class="num">${gOrd - gShp}</td>
              <td class="num">$${gLc.toFixed(2)}</td>
              <td class="num">$${gExp.toFixed(2)}</td>
              <td class="num">$${gRec.toFixed(2)}</td>
              <td class="num">$${gBtb.toFixed(2)}</td>
              <td class="num">$${gAllExp.toFixed(2)}</td>
              <td class="num" style="color:${gCm >= 0 ? 'var(--acc)' : 'var(--err)'}">$${gCm.toFixed(2)}</td>
              <td class="num">-</td>
              <td colspan="2"></td>
            </tr>` : ''}
          </table>
        </div>
      </div>`;
  }
}

// ==================== ADD & DELETE FUNCTIONS (NO LOCKS) ====================
function addFile() {
  const no = document.getElementById('m_no').value.trim();
  const by = document.getElementById('m_by').value.trim();
  const bh = document.getElementById('m_bh').value.trim();
  const rt = +document.getElementById('m_rt').value;
  if (!no || !by || rt <= 0) return err("Master LC / File No, Buyer এবং সঠিক Dollar Rate দিন!");
  files.push({ no, by, bh, rt, closed: false, sc: [], btb: [], yrn: [], shp: [], rlz: [] });
  idx = files.length - 1; clr(); save(); draw();
}

function addSC() {
  const sc = document.getElementById('c_sc').value.trim();
  const elc = document.getElementById('c_elc').value.trim();
  const dt = document.getElementById('c_dt').value;
  const st = document.getElementById('c_st').value.trim();
  const on = document.getElementById('c_on').value.trim();
  const qt = +document.getElementById('c_qt').value;
  const fb = +document.getElementById('c_fb').value;
  const sdt = document.getElementById('c_sdt').value;
  const edt = document.getElementById('c_edt').value;
  const adv = +document.getElementById('c_adv').value || 0;
  const swf = +document.getElementById('c_swf').value || 0;
  const msc = +document.getElementById('c_msc').value || 0;
  if (!sc || !st || qt <= 0 || fb <= 0) return err("Sales Contract No, Style, Order Qty এবং FOB/pc দিন!");
  files[idx].sc.push({ sc, elc, dt, st, on, qt, fb, sdt, edt, adv, swf, msc });
  clr(); save(); draw();
}

function addBTB() {
  const lc = document.getElementById('b_lc').value.trim();
  const dt = document.getElementById('b_dt').value;
  const vl = +document.getElementById('b_vl').value;
  const sp = document.getElementById('b_sp').value.trim();
  const gd = document.getElementById('b_gd').value.trim();
  const qt = +document.getElementById('b_qt').value || 0;
  const mv = +document.getElementById('b_mv').value || 0;
  const mdt = document.getElementById('b_mdt').value;
  const pv = +document.getElementById('b_pv').value || 0;
  const pdt = document.getElementById('b_pdt').value;
  const op = +document.getElementById('b_op').value || 0;
  const am = +document.getElementById('b_am').value || 0;
  const ac = +document.getElementById('b_ac').value || 0;
  const sg = +document.getElementById('b_sg').value || 0;
  const ud = +document.getElementById('b_ud').value || 0;
  const py = +document.getElementById('b_py').value || 0;
  const ins = +document.getElementById('b_in').value || 0;
  const cf = +document.getElementById('b_cf').value || 0;
  const tr = +document.getElementById('b_tr').value || 0;
  if (!lc || !sp || !gd || vl <= 0) return err("BTB LC No, Supplier, Goods এবং Value (USD) দিন!");
  files[idx].btb.push({ lc, dt, vl, sp, gd, qt, mv, mdt, pv, pdt, op, am, ac, sg, ud, py, ins, cf, tr });
  clr(); save(); draw();
}

function addYrn() {
  const lc = document.getElementById('y_lc').value.trim();
  const sp = document.getElementById('y_sp').value.trim();
  const gd = document.getElementById('y_gd').value.trim();
  const or = +document.getElementById('y_or').value;
  const rc = +document.getElementById('y_rc').value || 0;
  const is = +document.getElementById('y_is').value || 0;
  const sm = +document.getElementById('y_sm').value || 0;
  if (!lc || !sp || or <= 0) return err("BTB LC No, Supplier এবং Order Qty (lbs) দিন!");
  files[idx].yrn.push({ lc, sp, gd, or, rc, is, sm });
  clr(); save(); draw();
}

function addShp() {
  const ci = document.getElementById('s_ci').value.trim();
  const dt = document.getElementById('s_dt').value;
  const vl = +document.getElementById('s_vl').value;
  const dd = +document.getElementById('s_dd').value || 0;
  const qt = +document.getElementById('s_qt').value;
  const be = document.getElementById('s_be').value.trim();
  const bed = document.getElementById('s_bed').value;
  const bl = document.getElementById('s_bl').value.trim();
  const bld = document.getElementById('s_bld').value;
  const ei = +document.getElementById('s_ei').value || 0;
  const blc = +document.getElementById('s_blc').value || 0;
  const bls = +document.getElementById('s_bls').value || 0;
  const co = +document.getElementById('s_co').value || 0;
  const gsp = +document.getElementById('s_gsp').value || 0;
  const tr = +document.getElementById('s_tr').value || 0;
  const cf = +document.getElementById('s_cf').value || 0;
  const cr = +document.getElementById('s_cr').value || 0;
  const ms = +document.getElementById('s_ms').value || 0;
  if (!ci || qt <= 0 || vl <= 0) return err("Commercial Invoice No, Quantity (pcs) এবং FOB CI Value দিন!");
  files[idx].shp.push({ ci, dt, vl, dd, qt, be, bed, bl, bld, ei, blc, bls, co, gsp, tr, cf, cr, ms });
  clr(); save(); draw();
}

function addRlz() {
  const fb = document.getElementById('r_fb').value.trim();
  const dt = document.getElementById('r_dt').value;
  const fv = +document.getElementById('r_fv').value;
  const rv = +document.getElementById('r_rv').value;
  const rdt = document.getElementById('r_rdt').value;
  const dh = +document.getElementById('r_dh').value || 0;
  const bh = +document.getElementById('r_bh').value || 0;
  const m137 = +document.getElementById('r_m137').value || 0;
  const m139 = +document.getElementById('r_m139').value || 0;
  const m141 = +document.getElementById('r_m141').value || 0;
  const fbp = +document.getElementById('r_fbp').value || 0;
  const pc = +document.getElementById('r_pc').value || 0;
  const stl = +document.getElementById('r_stl').value || 0;
  const cd = +document.getElementById('r_cd').value || 0;
  const od = +document.getElementById('r_od').value || 0;
  const erq = +document.getElementById('r_erq').value || 0;
  const p351 = +document.getElementById('r_p351').value || 0;
  const p352 = +document.getElementById('r_p352').value || 0;
  if (!fb || fv <= 0 || rv <= 0) return err("FBC No, FBC Value এবং Realized Value দিন!");
  files[idx].rlz.push({ fb, dt, fv, rv, rdt, dh, bh, m137, m139, m141, fbp, pc, stl, cd, od, erq, p351, p352 });
  clr(); save(); draw();
}

function del(k, i) {
  files[idx][k].splice(i, 1);
  save();
  draw();
}

// ==================== CSV EXPORTS ====================
function csv() {
  const f = files[idx];
  let c = `${CO} - LC CLOSING SHEET\n`;
  c += `Master LC / File No,${f.no},Buyer,${f.by},Buying House,${f.bh},Dollar Rate,${f.rt},Status,${f.closed ? 'CLOSED' : 'ONGOING'}\n\n`;

  c += `EXPORT LC / SALES CONTRACT DETAILS\n`;
  c += `Sales Contract No.,Export LC No.,LC Date,Style Number,Order Number,Order Qty(pcs),FOB/pc,LC Value (USD),Shipment Date,Expiry Date,LC Adv.Chg,Swift,Misc,ELC Exp.(BDT)\n`;
  f.sc.forEach(x => {
    const exp = x.adv + x.swf + x.msc;
    c += `${x.sc},${x.elc},${x.dt},${x.st},${x.on},${x.qt},${x.fb},${(x.qt * x.fb).toFixed(2)},${x.sdt},${x.edt},${x.adv},${x.swf},${x.msc},${exp}\n`;
  });

  c += `\nBTB LC DETAILS\n`;
  c += `BTB LC No.,Date,Value (USD),Supplier,Goods,Qty,Maturity Value,Maturity Date,Payment Value,Payment Date,LC Open.Chg,Amnd. Chg,Accept. Chg,SG (NOC) Chg,UD Chg,Payment Chg,Insu. Charge,C & F Chg,Transport Chg,BTB Exp.(BDT)\n`;
  f.btb.forEach(x => {
    const exp = x.op + x.am + x.ac + x.sg + x.ud + x.py + x.ins + x.cf + x.tr;
    c += `${x.lc},${x.dt},${x.vl},"${x.sp}",${x.gd},${x.qt},${x.mv},${x.mdt},${x.pv},${x.pdt},${x.op},${x.am},${x.ac},${x.sg},${x.ud},${x.py},${x.ins},${x.cf},${x.tr},${exp}\n`;
  });

  c += `\nYARN ORDER & STOCK DETAILS\n`;
  c += `BTB LC No.,Supplier,Goods Descriptions,Order Qty (lbs),Receive Qty (lbs),Short Receive (lbs),Issue (lbs),Sample (lbs),Balance (lbs)\n`;
  f.yrn.forEach(x => {
    c += `${x.lc},"${x.sp}","${x.gd}",${x.or},${x.rc},${x.or - x.rc},${x.is},${x.sm},${x.rc - x.is - x.sm}\n`;
  });

  c += `\nSHIPMENT DETAILS\n`;
  c += `Commercial Invoice No.,Date,FOB CI Value,Deduction,EXP CI VALUE,Quantity (pcs),B/E No,B/E Dt,HBL/AWB No,HBL/AWB Dt,Exp Issue Chg,BL Chg,BL Surre. Chg,CO Chg,GSP,Transport Chg,C&F Chg,Courier & Swift,Misc Exp,Expenses(BDT)\n`;
  f.shp.forEach(x => {
    const exp = x.ei + x.blc + x.bls + x.co + x.gsp + x.tr + x.cf + x.cr + x.ms;
    c += `${x.ci},${x.dt},${x.vl},${x.dd},${x.vl - x.dd},${x.qt},${x.be},${x.bed},${x.bl},${x.bld},${x.ei},${x.blc},${x.bls},${x.co},${x.gsp},${x.tr},${x.cf},${x.cr},${x.ms},${exp}\n`;
  });

  c += `\nPROCEED REALIZATION DETAILS\n`;
  c += `FBC No.,Date,FBC Value,Realized Value,Realize Dt,Short,S. Tax 1%,C.Fund .03%,Doc.Handling Chg,Buying H Comm,Expenses,Received Value,Margin-137,Margin-139,Margin-141,FBP,PC,STL,CD,OD,ERQ,PAD-351,PAD-352\n`;
  f.rlz.forEach(x => {
    const srt = x.fv - x.rv, tax = x.rv * 0.01, cf = x.rv * 0.0003, exp = tax + cf + x.dh + x.bh, rec = x.rv - exp;
    c += `${x.fb},${x.dt},${x.fv},${x.rv},${x.rdt},${srt.toFixed(2)},${tax.toFixed(2)},${cf.toFixed(2)},${x.dh},${x.bh},${exp.toFixed(2)},${rec.toFixed(2)},${x.m137},${x.m139},${x.m141},${x.fbp},${x.pc},${x.stl},${x.cd},${x.od},${x.erq},${x.p351},${x.p352}\n`;
  });

  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([c], { type: 'text/csv;charset=utf-8;' }));
  a.download = `Styllent_Knit_${f.no.replace(/[^a-zA-Z0-9]/g, '_')}.csv`;
  a.click();
}

function csvAll() {
  let c = `${CO} - ALL LC / SC MASTER SUMMARY REPORT\n`;
  c += `SL,Master LC / SC No,Buyer,Buying House,Order Qty,Ship Qty,Balance Qty,LC Value (USD),Net Export (USD),Realized (USD),BTB Amt (USD),Total Exp (USD),Total CM (USD),CM/DZN (USD),Status\n`;
  files.forEach((f, i) => {
    const m = calcFile(f);
    c += `${i + 1},"${f.no}","${f.by}","${f.bh}",${m.ordQty},${m.shipQty},${m.remShipQty},${m.lcVal.toFixed(2)},${m.expAmtFbc.toFixed(2)},${m.recAmt.toFixed(2)},${m.btbAmt.toFixed(2)},${m.totExpUsd.toFixed(2)},${m.totalCm.toFixed(2)},${m.cmDzn.toFixed(2)},${f.closed ? 'CLOSED' : 'ONGOING'}\n`;
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([c], { type: 'text/csv;charset=utf-8;' }));
  a.download = `Styllent_Knit_All_Files_Summary.csv`;
  a.click();
}

draw();

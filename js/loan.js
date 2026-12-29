/**
 * FinSuite — Loan Eligibility & EMI Calculator
 */

const loanPresets = {
  home:      { label: 'Home Loan Eligibility',      rate: 8.5,  maxTenure: 30, baseFoir: 0.55, hasDP: true },
  car:       { label: 'Car Loan Eligibility',       rate: 9.0,  maxTenure: 7,  baseFoir: 0.50, hasDP: true },
  education: { label: 'Education Loan Eligibility', rate: 10.5, maxTenure: 15, baseFoir: 0.45, hasDP: false },
  personal:  { label: 'Personal Loan Eligibility',  rate: 12.0, maxTenure: 5,  baseFoir: 0.45, hasDP: false }
};

let currentLoanType = 'home';
let emiTenureUnit = 'yr';
let emiDoughnutChart = null;

function setLoanSubTab(tab) {
  const isElig = tab === 'eligibility';
  document.getElementById('loan-sub-eligibility').classList.toggle('hidden', !isElig);
  document.getElementById('loan-sub-emi').classList.toggle('hidden', isElig);
  document.getElementById('btn-loan-tab-elig').className = isElig
    ? 'px-4 py-2 rounded-lg text-sm font-semibold bg-white text-indigo-600 shadow-sm transition-all'
    : 'px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:text-slate-900 transition-all';
  document.getElementById('btn-loan-tab-emi').className = !isElig
    ? 'px-4 py-2 rounded-lg text-sm font-semibold bg-white text-indigo-600 shadow-sm transition-all'
    : 'px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:text-slate-900 transition-all';

  if (isElig) calculateEligibility();
  else calculateEMI();
}

function selectLoanType(type) {
  currentLoanType = type;
  const preset = loanPresets[type];
  document.querySelectorAll('.loan-type-pill').forEach((p) => {
    const active = p.dataset.ltype === type;
    p.className = active
      ? 'loan-type-pill px-4 py-2 rounded-xl text-sm font-semibold transition-all border bg-slate-900 text-white border-slate-900 shadow-sm'
      : 'loan-type-pill px-4 py-2 rounded-xl text-sm font-semibold transition-all border bg-white text-slate-700 border-slate-200 hover:border-indigo-300';
  });

  const rngT = document.getElementById('rng-elig-tenure');
  const inpT = document.getElementById('inp-elig-tenure');
  rngT.max = preset.maxTenure;
  inpT.max = preset.maxTenure;
  if (parseInt(inpT.value, 10) > preset.maxTenure) {
    inpT.value = preset.maxTenure;
    rngT.value = preset.maxTenure;
  }

  document.getElementById('lbl-elig-max-tenure').textContent = `Max: ${preset.maxTenure} Yrs`;
  document.getElementById('lbl-elig-type-title').textContent = preset.label;
  document.getElementById('downpayment-wrapper').classList.toggle('hidden', !preset.hasDP);
  document.getElementById('res-asset-box').classList.toggle('hidden', !preset.hasDP);

  calculateEligibility();
}

function calculateEligibility() {
  const preset = loanPresets[currentLoanType];
  const income = Math.max(0, parseFloat(document.getElementById('inp-elig-income').value) || 0);
  const existingEMI = Math.max(0, parseFloat(document.getElementById('inp-elig-existing').value) || 0);
  const score = Math.max(300, Math.min(900, parseInt(document.getElementById('inp-elig-score').value, 10) || 750));
  const tenureYears = Math.max(1, Math.min(preset.maxTenure, parseInt(document.getElementById('inp-elig-tenure').value, 10) || 10));
  const baseRate = preset.rate;
  const dp = preset.hasDP ? Math.max(0, parseFloat(document.getElementById('inp-elig-dp').value) || 0) : 0;

  let foirAdj = 0;
  let rateAdj = 0;
  let tierLabel = '';
  let tierClass = '';

  if (score >= 750) {
    foirAdj = 0.05; rateAdj = -0.25; tierLabel = 'Excellent (750+)'; tierClass = 'bg-emerald-100 text-emerald-700';
  } else if (score >= 700) {
    foirAdj = 0; rateAdj = 0; tierLabel = 'Good (700–749)'; tierClass = 'bg-indigo-100 text-indigo-700';
  } else if (score >= 650) {
    foirAdj = -0.05; rateAdj = 0.75; tierLabel = 'Fair (650–699)'; tierClass = 'bg-amber-100 text-amber-700';
  } else {
    foirAdj = -0.15; rateAdj = 1.75; tierLabel = 'Needs Work (<650)'; tierClass = 'bg-rose-100 text-rose-700';
  }

  const badge = document.getElementById('badge-credit-tier');
  badge.textContent = tierLabel;
  badge.className = `text-[11px] font-bold px-2 py-0.5 rounded-full ${tierClass}`;

  const foir = Math.max(0.25, Math.min(0.65, preset.baseFoir + foirAdj));
  const effRate = Math.max(1, baseRate + rateAdj);
  const maxAffordableEMI = Math.max(0, income * foir - existingEMI);

  const n = tenureYears * 12;
  const r = effRate / 12 / 100;
  const maxLoan = maxAffordableEMI > 0
    ? maxAffordableEMI * ((Math.pow(1 + r, n) - 1) / (r * Math.pow(1 + r, n)))
    : 0;

  document.getElementById('res-elig-loan').textContent = formatINR(maxLoan);
  document.getElementById('res-elig-emi').textContent = formatINR(maxAffordableEMI) + ' / mo';
  document.getElementById('res-elig-asset').textContent = formatINR(maxLoan + dp);
  document.getElementById('res-elig-foir').textContent = `${Math.round(foir * 100)}% of Income`;
  document.getElementById('res-elig-adj').textContent = `${rateAdj > 0 ? '+' : ''}${rateAdj.toFixed(2)}% (${tierLabel})`;
  document.getElementById('res-elig-effrate').textContent = `~${effRate.toFixed(2)}% p.a.`;
  document.getElementById('res-elig-rate-note').textContent = `Estimated using ~${effRate.toFixed(2)}% p.a. indicative rate based on loan type & credit score.`;
}

function setEmiTenureUnit(unit) {
  if (emiTenureUnit === unit) return;
  const inp = document.getElementById('inp-emi-tenure');
  const rng = document.getElementById('rng-emi-tenure');
  const current = parseInt(inp.value, 10) || 1;
  emiTenureUnit = unit;

  if (unit === 'mo') {
    document.getElementById('btn-tenure-mo').className = 'px-2.5 py-1 rounded-md bg-white text-indigo-600 shadow-sm';
    document.getElementById('btn-tenure-yr').className = 'px-2.5 py-1 rounded-md text-slate-600';
    rng.max = 360;
    inp.max = 360;
    inp.value = Math.min(360, current * 12);
    rng.value = inp.value;
  } else {
    document.getElementById('btn-tenure-yr').className = 'px-2.5 py-1 rounded-md bg-white text-indigo-600 shadow-sm';
    document.getElementById('btn-tenure-mo').className = 'px-2.5 py-1 rounded-md text-slate-600';
    rng.max = 30;
    inp.max = 30;
    inp.value = Math.max(1, Math.round(current / 12));
    rng.value = inp.value;
  }
  calculateEMI();
}

function calculateEMI() {
  const P = Math.max(0, parseFloat(document.getElementById('inp-emi-amount').value) || 0);
  const rAnnual = Math.max(0.1, parseFloat(document.getElementById('inp-emi-rate').value) || 0);
  const tenureInput = Math.max(1, parseInt(document.getElementById('inp-emi-tenure').value, 10) || 1);
  const n = emiTenureUnit === 'yr' ? tenureInput * 12 : tenureInput;
  const r = rAnnual / 12 / 100;

  const emi = P > 0 ? (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : 0;
  const totalPayment = emi * n;
  const totalInterest = Math.max(0, totalPayment - P);

  document.getElementById('res-emi-monthly').textContent = formatINR(emi);
  document.getElementById('res-emi-interest').textContent = formatINR(totalInterest);
  document.getElementById('res-emi-total').textContent = formatINR(totalPayment);

  const ctx = document.getElementById('emiDoughnutChart').getContext('2d');
  if (emiDoughnutChart) emiDoughnutChart.destroy();
  emiDoughnutChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Principal', 'Total Interest'],
      datasets: [{
        data: [Math.round(P), Math.round(totalInterest)],
        backgroundColor: ['#4f46e5', '#f59e0b'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: { position: 'bottom', labels: { boxWidth: 12, font: { family: 'Inter', size: 11 } } },
        tooltip: { callbacks: { label: (c) => ' ' + formatINR(c.raw) } }
      }
    }
  });

  let balance = P;
  const tbody = document.getElementById('amort-tbody');
  tbody.innerHTML = '';
  let yrPrincipal = 0;
  let yrInterest = 0;
  let yrCount = 1;

  for (let m = 1; m <= n; m++) {
    const interestM = balance * r;
    const principalM = Math.min(balance, emi - interestM);
    balance = Math.max(0, balance - principalM);
    yrPrincipal += principalM;
    yrInterest += interestM;

    if (m % 12 === 0 || m === n) {
      const tr = document.createElement('tr');
      tr.className = 'hover:bg-slate-50';
      tr.innerHTML = `
        <td class="px-6 py-2.5 font-semibold text-slate-700">Year ${yrCount}</td>
        <td class="px-6 py-2.5 text-right text-indigo-700 font-medium">${formatINR(yrPrincipal)}</td>
        <td class="px-6 py-2.5 text-right text-amber-600 font-medium">${formatINR(yrInterest)}</td>
        <td class="px-6 py-2.5 text-right text-slate-900 font-semibold">${formatINR(balance)}</td>
      `;
      tbody.appendChild(tr);
      yrPrincipal = 0;
      yrInterest = 0;
      yrCount++;
    }
  }
}

function toggleAmortization() {
  document.getElementById('amort-table-container').classList.toggle('hidden');
  document.getElementById('amort-chevron').classList.toggle('rotate-180');
}
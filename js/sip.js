/**
 * FinSuite — Combined Investment & SIP Calculator
 */

let sipDoughnutChart = null;
let sipGrowthChart = null;

function onTaxCategoryChange() {
  const cat = document.getElementById('sel-tax-category').value;
  document.getElementById('tax-sub-equity').classList.toggle('hidden', cat !== 'equity');
  document.getElementById('tax-sub-slab').classList.toggle('hidden', !(cat === 'debt' || cat === 'liquid'));
  document.getElementById('tax-sub-commodities').classList.toggle('hidden', cat !== 'commodities');
  document.getElementById('custom-tax-wrapper').classList.toggle('hidden', cat !== 'custom');

  calculateSIP();
}

function calculateSIP() {
  const monthlySIPInput = Math.max(0, parseFloat(document.getElementById('inp-sip-monthly').value) || 0);
  const lumpsumInput = Math.max(0, parseFloat(document.getElementById('inp-sip-lumpsum').value) || 0);
  const rAnnual = Math.max(0.1, parseFloat(document.getElementById('inp-inv-rate').value) || 0);
  const totalMonths = Math.max(1, Math.min(480, parseInt(document.getElementById('inp-inv-months').value, 10) || 1));
  const stepUp = Math.max(0, parseFloat(document.getElementById('inp-inv-stepup').value) || 0) / 100;
  const taxCategory = document.getElementById('sel-tax-category').value;

  const eqYears = (totalMonths / 12).toFixed(1);
  document.getElementById('lbl-inv-years-equiv').textContent = `${eqYears} Yr${eqYears === '1.0' ? '' : 's'}`;

  const rMonth = rAnnual / 12 / 100;
  let totalInvested = lumpsumInput;
  let futureValue = lumpsumInput;
  let totalSipContributed = 0;

  const labels = [];
  const investedSeries = [];
  const valueSeries = [];

  let monthlySIP = monthlySIPInput;
  for (let m = 1; m <= totalMonths; m++) {
    totalInvested += monthlySIP;
    totalSipContributed += monthlySIP;
    futureValue = (futureValue + monthlySIP) * (1 + rMonth);

    if (m % 12 === 0 || m === totalMonths) {
      labels.push(m % 12 === 0 ? 'Yr ' + (m / 12) : m + 'm');
      investedSeries.push(Math.round(totalInvested));
      valueSeries.push(Math.round(futureValue));
    }

    if (m % 12 === 0) {
      monthlySIP = monthlySIP * (1 + stepUp);
    }
  }

  const preTaxGains = Math.max(0, futureValue - totalInvested);

  let estimatedTax = 0;
  let taxNote = 'Pre-tax (No tax applied)';
  let badgeText = 'Pre-Tax';

  if (taxCategory === 'equity') {
    const eqType = document.getElementById('sel-equity-type').value;
    if (eqType === 'ltcg') {
      const taxableGains = Math.max(0, preTaxGains - 125000);
      estimatedTax = taxableGains * 0.125;
      taxNote = 'Equity LTCG (12.5% > ₹1.25L)';
      badgeText = 'Equity • LTCG';
    } else {
      estimatedTax = preTaxGains * 0.20;
      taxNote = 'Equity STCG (20% flat)';
      badgeText = 'Equity • STCG';
    }
  } else if (taxCategory === 'debt' || taxCategory === 'liquid') {
    const slabPct = parseFloat(document.getElementById('sel-tax-slab').value) || 0;
    estimatedTax = preTaxGains * (slabPct / 100);
    const catLabel = taxCategory === 'debt' ? 'Debt' : 'Liquid';
    taxNote = `${catLabel} • ${slabPct}% slab rate`;
    badgeText = `${catLabel} • ${slabPct}%`;
  } else if (taxCategory === 'commodities') {
    const commType = document.getElementById('sel-commodity-type').value;
    if (commType === 'ltcg') {
      document.getElementById('tax-sub-slab').classList.add('hidden');
      estimatedTax = preTaxGains * 0.125;
      taxNote = 'Commodities LTCG (12.5%)';
      badgeText = 'Commodity • LTCG';
    } else {
      document.getElementById('tax-sub-slab').classList.remove('hidden');
      const slabPct = parseFloat(document.getElementById('sel-tax-slab').value) || 0;
      estimatedTax = preTaxGains * (slabPct / 100);
      taxNote = `Commodities STCG (${slabPct}% slab)`;
      badgeText = `Commodity • ${slabPct}%`;
    }
  } else if (taxCategory === 'custom') {
    const customPct = Math.max(0, Math.min(50, parseFloat(document.getElementById('inp-custom-tax').value) || 0));
    estimatedTax = preTaxGains * (customPct / 100);
    taxNote = `${customPct}% custom rate`;
    badgeText = `Custom • ${customPct}%`;
  }

  document.getElementById('lbl-holding-badge').textContent = badgeText;

  const postTaxGains = Math.max(0, preTaxGains - estimatedTax);
  const postTaxMaturity = totalInvested + postTaxGains;

  document.getElementById('res-sip-invested').textContent = formatINR(totalInvested);
  document.getElementById('res-sip-invested-sub').textContent = `Lump: ${formatINR(lumpsumInput)} • SIP: ${formatINR(totalSipContributed)}`;
  document.getElementById('res-sip-returns').textContent = formatINR(preTaxGains);
  document.getElementById('res-sip-pretax-total').textContent = formatINR(futureValue);
  document.getElementById('res-sip-tax').textContent = formatINR(estimatedTax);
  document.getElementById('res-sip-tax-note').textContent = taxNote;
  document.getElementById('res-sip-net-gains').textContent = formatINR(postTaxGains);
  document.getElementById('res-sip-total').textContent = formatINR(postTaxMaturity);

  const ctxD = document.getElementById('sipDoughnutChart').getContext('2d');
  if (sipDoughnutChart) sipDoughnutChart.destroy();
  sipDoughnutChart = new Chart(ctxD, {
    type: 'doughnut',
    data: {
      labels: ['Invested', 'Post-Tax Returns', 'Est. Tax'],
      datasets: [{
        data: [Math.round(totalInvested), Math.round(postTaxGains), Math.round(estimatedTax)],
        backgroundColor: ['#4f46e5', '#10b981', '#f59e0b'],
        borderWidth: 0,
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '65%',
      plugins: {
        legend: { position: 'bottom', labels: { boxWidth: 10, font: { family: 'Inter', size: 10 } } },
        tooltip: { callbacks: { label: (c) => ' ' + formatINR(c.raw) } }
      }
    }
  });

  const ctxG = document.getElementById('sipGrowthChart').getContext('2d');
  if (sipGrowthChart) sipGrowthChart.destroy();
  sipGrowthChart = new Chart(ctxG, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Total Value',
          data: valueSeries,
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.12)',
          fill: true,
          tension: 0.35,
          borderWidth: 2.5,
          pointRadius: 0
        },
        {
          label: 'Invested',
          data: investedSeries,
          borderColor: '#4f46e5',
          backgroundColor: 'transparent',
          borderDash: [5, 5],
          tension: 0.2,
          borderWidth: 2,
          pointRadius: 0
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { position: 'bottom', labels: { boxWidth: 12, font: { family: 'Inter', size: 11 } } },
        tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${formatINR(c.raw)}` } }
      },
      scales: {
        x: { grid: { display: false }, ticks: { maxTicksLimit: 6, font: { size: 10 } } },
        y: {
          grid: { color: '#f1f5f9' },
          ticks: {
            font: { size: 10 },
            callback: (v) => v >= 10000000 ? (v / 10000000).toFixed(1) + 'Cr' : (v / 100000).toFixed(0) + 'L'
          }
        }
      }
    }
  });
}
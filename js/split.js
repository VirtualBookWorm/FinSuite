/**
 * FinSuite — Offline Split Expenses (localStorage + CSV/PDF Export)
 */

const STORAGE_KEY_PEOPLE = 'finsuite_split_people_v1';
const STORAGE_KEY_EXPENSES = 'finsuite_split_expenses_v1';

let people = JSON.parse(localStorage.getItem(STORAGE_KEY_PEOPLE)) || [];
let expenses = JSON.parse(localStorage.getItem(STORAGE_KEY_EXPENSES)) || [];

function saveSplitData() {
  localStorage.setItem(STORAGE_KEY_PEOPLE, JSON.stringify(people));
  localStorage.setItem(STORAGE_KEY_EXPENSES, JSON.stringify(expenses));
  updateStorageMonitor();
}

function updateStorageMonitor() {
  let totalBytes = 0;
  for (const key in localStorage) {
    if (Object.prototype.hasOwnProperty.call(localStorage, key)) {
      totalBytes += (localStorage[key].length + key.length) * 2;
    }
  }
  const kbUsed = totalBytes / 1024;
  const limitKB = 5120;
  const pct = Math.min(100, (kbUsed / limitKB) * 100);
  document.getElementById('storage-usage-text').textContent = `${kbUsed.toFixed(2)} KB / 5,120 KB (${pct.toFixed(1)}%)`;
  const bar = document.getElementById('storage-usage-bar');
  bar.style.width = `${Math.max(1, pct)}%`;
  bar.className = `h-full rounded-full transition-all duration-300 ${pct > 80 ? 'bg-rose-500' : pct > 50 ? 'bg-amber-500' : 'bg-emerald-500'}`;
}

function addPerson() {
  const inp = document.getElementById('inp-person-name');
  const name = inp.value.trim();
  if (!name) return;
  if (people.some((p) => p.toLowerCase() === name.toLowerCase())) {
    showToast('Participant already exists');
    return;
  }
  people.push(name);
  inp.value = '';
  saveSplitData();
  renderSplitAll();
  showToast(`${name} added`);
}

function removePerson(name) {
  if (people.length <= 1) {
    showToast('At least one participant is required');
    return;
  }
  people = people.filter((p) => p !== name);
  saveSplitData();
  renderSplitAll();
}

function renderSplitCustomInputs() {
  const type = document.getElementById('exp-splittype').value;
  const container = document.getElementById('custom-split-container');
  if (type === 'equal' || people.length === 0) {
    container.classList.add('hidden');
    container.innerHTML = '';
    return;
  }
  container.classList.remove('hidden');
  const unit = type === 'exact' ? '₹' : '%';
  const defaultVal = type === 'percent' ? (100 / people.length).toFixed(1) : '';
  container.innerHTML =
    `<div class="text-xs font-semibold text-slate-500 mb-1">Enter share per person (${unit}):</div>` +
    people
      .map(
        (p) => `
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-medium text-slate-700 truncate">${p}</span>
        <input type="number" step="0.01" min="0" data-split-person="${p}" value="${defaultVal}" placeholder="0" class="w-24 px-2 py-1 rounded-lg border border-slate-300 text-right text-xs bg-white focus:outline-none focus:border-indigo-500" />
      </div>`
      )
      .join('');
}

function addExpense() {
  const errEl = document.getElementById('exp-error');
  errEl.classList.add('hidden');

  const desc = document.getElementById('exp-desc').value.trim();
  const amount = parseFloat(document.getElementById('exp-amount').value);
  const date = document.getElementById('exp-date').value || new Date().toISOString().split('T')[0];
  const category = document.getElementById('exp-category').value;
  const paidBy = document.getElementById('exp-paidby').value;
  const splitType = document.getElementById('exp-splittype').value;

  if (!desc || isNaN(amount) || amount <= 0 || !paidBy) {
    errEl.textContent = 'Please enter a valid description, amount, and payer.';
    errEl.classList.remove('hidden');
    return;
  }

  const shares = {};
  if (splitType === 'equal') {
    const each = amount / people.length;
    people.forEach((p) => { shares[p] = each; });
  } else {
    const inputs = document.querySelectorAll('[data-split-person]');
    let sum = 0;
    inputs.forEach((inp) => { sum += parseFloat(inp.value) || 0; });
    if (splitType === 'exact' && Math.abs(sum - amount) > 0.5) {
      errEl.textContent = `Exact shares total ₹${sum.toFixed(2)}, must equal ₹${amount.toFixed(2)}.`;
      errEl.classList.remove('hidden');
      return;
    }
    if (splitType === 'percent' && Math.abs(sum - 100) > 0.5) {
      errEl.textContent = `Percentages total ${sum.toFixed(1)}%, must equal 100%.`;
      errEl.classList.remove('hidden');
      return;
    }
    inputs.forEach((inp) => {
      const val = parseFloat(inp.value) || 0;
      shares[inp.dataset.splitPerson] = splitType === 'exact' ? val : (val / 100) * amount;
    });
  }

  expenses.unshift({
    id: Date.now().toString(),
    desc,
    amount,
    date,
    category,
    paidBy,
    splitType,
    shares
  });

  document.getElementById('exp-desc').value = '';
  document.getElementById('exp-amount').value = '';
  saveSplitData();
  renderSplitAll();
  showToast('Expense recorded offline');
}

function deleteExpense(id) {
  expenses = expenses.filter((e) => e.id !== id);
  saveSplitData();
  renderSplitAll();
  showToast('Expense deleted');
}

function computeBalancesAndSettlements() {
  const bal = {};
  people.forEach((p) => { bal[p] = 0; });
  expenses.forEach((e) => {
    if (bal[e.paidBy] === undefined) bal[e.paidBy] = 0;
    bal[e.paidBy] += e.amount;
    for (const [person, share] of Object.entries(e.shares || {})) {
      if (bal[person] === undefined) bal[person] = 0;
      bal[person] -= share;
    }
  });

  const debtors = [];
  const creditors = [];
  for (const [person, amount] of Object.entries(bal)) {
    if (amount < -0.01) debtors.push({ person, amount: -amount });
    else if (amount > 0.01) creditors.push({ person, amount });
  }
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const settlements = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount);
    settlements.push({ from: debtors[i].person, to: creditors[j].person, amount: pay });
    debtors[i].amount -= pay;
    creditors[j].amount -= pay;
    if (debtors[i].amount < 0.01) i++;
    if (creditors[j].amount < 0.01) j++;
  }
  return { bal, settlements };
}

function renderSplitAll() {
  document.getElementById('participants-list').innerHTML =
    people.length === 0
      ? '<span class="text-xs text-slate-400">No participants added yet. Add someone above (e.g., Rohan).</span>'
      : people
          .map(
            (p) => `
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold border border-indigo-100">
            ${p}
            <button onclick="removePerson('${p.replace(/'/g, "\\'")}')" class="text-indigo-400 hover:text-rose-600 focus:outline-none">&times;</button>
          </span>`
          )
          .join('');

  const paidBySel = document.getElementById('exp-paidby');
  const prev = paidBySel.value;
  paidBySel.innerHTML = people.map((p) => `<option value="${p}">${p}</option>`).join('');
  if (people.includes(prev)) paidBySel.value = prev;

  renderSplitCustomInputs();
  renderExpensesTable();
  updateStorageMonitor();

  const { bal, settlements } = computeBalancesAndSettlements();
  document.getElementById('balances-list').innerHTML =
    Object.keys(bal).length === 0
      ? '<div class="text-xs text-slate-400 py-2">Add participants to view balances.</div>'
      : Object.entries(bal)
          .map(([p, amt]) => {
            const isPos = amt > 0.01;
            const isNeg = amt < -0.01;
            const color = isPos ? 'text-emerald-600' : isNeg ? 'text-rose-600' : 'text-slate-500';
            const label = isPos ? `gets back ${formatINR(amt)}` : isNeg ? `owes ${formatINR(-amt)}` : 'settled up';
            return `<div class="flex justify-between items-center py-1.5 border-b border-slate-100 last:border-0">
              <span class="font-medium text-slate-800">${p}</span>
              <span class="font-bold text-xs ${color}">${label}</span>
            </div>`;
          })
          .join('');

  document.getElementById('settlements-list').innerHTML =
    settlements.length === 0
      ? '<div class="text-xs text-slate-400 py-2">Everyone is settled up!</div>'
      : settlements
          .map(
            (s) => `
          <div class="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100 flex items-center justify-between text-xs">
            <span><strong class="text-slate-900">${s.from}</strong> pays <strong class="text-slate-900">${s.to}</strong></span>
            <span class="font-bold text-emerald-700">${formatINR(s.amount)}</span>
          </div>`
          )
          .join('');
}

function renderExpensesTable() {
  const q = (document.getElementById('exp-search').value || '').toLowerCase();
  const filtered = expenses.filter(
    (e) =>
      e.desc.toLowerCase().includes(q) ||
      e.paidBy.toLowerCase().includes(q) ||
      e.category.toLowerCase().includes(q)
  );
  const tbody = document.getElementById('expenses-tbody');
  if (filtered.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="5" class="px-4 py-10 text-center text-xs text-slate-400">No expenses recorded yet. Add your first expense on the left.</td></tr>';
    return;
  }
  tbody.innerHTML = filtered
    .map(
      (e) => `
      <tr class="hover:bg-slate-50">
        <td class="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">${e.date}</td>
        <td class="px-4 py-3">
          <div class="font-semibold text-slate-900">${e.desc}</div>
          <div class="text-[11px] text-slate-400">${e.category} • ${e.splitType}</div>
        </td>
        <td class="px-4 py-3 text-xs font-medium text-slate-700">${e.paidBy}</td>
        <td class="px-4 py-3 text-right font-bold text-slate-900 whitespace-nowrap">${formatINR(e.amount)}</td>
        <td class="px-4 py-3 text-center no-print">
          <button onclick="deleteExpense('${e.id}')" class="text-slate-400 hover:text-rose-600 p-1 rounded" title="Delete">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          </button>
        </td>
      </tr>`
    )
    .join('');
}

function openCleanupModal() { document.getElementById('cleanup-modal').classList.remove('hidden'); }
function closeCleanupModal() { document.getElementById('cleanup-modal').classList.add('hidden'); }

function clearOldExpenses() {
  expenses = [];
  saveSplitData();
  renderSplitAll();
  closeCleanupModal();
  showToast('All expenses cleared');
}

function clearAllData() {
  expenses = [];
  people = [];
  localStorage.removeItem(STORAGE_KEY_EXPENSES);
  localStorage.removeItem(STORAGE_KEY_PEOPLE);
  saveSplitData();
  renderSplitAll();
  closeCleanupModal();
  showToast('All local data reset');
}

function exportCSV() {
  const { bal, settlements } = computeBalancesAndSettlements();
  let csv = 'FinSuite - Expense Split Report\n\n';
  csv += 'EXPENSES\nDate,Description,Category,Paid By,Split Type,Amount (INR)\n';
  expenses.forEach((e) => {
    csv += `"${e.date}","${e.desc.replace(/"/g, '""')}","${e.category}","${e.paidBy}","${e.splitType}",${e.amount.toFixed(2)}\n`;
  });
  csv += '\nNET BALANCES\nParticipant,Net Balance (INR)\n';
  Object.entries(bal).forEach(([p, amt]) => { csv += `"${p}",${amt.toFixed(2)}\n`; });
  csv += '\nSETTLEMENT PLAN\nFrom,To,Amount (INR)\n';
  settlements.forEach((s) => { csv += `"${s.from}","${s.to}",${s.amount.toFixed(2)}\n`; });

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `FinSuite_Split_Expenses_${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('CSV report downloaded');
}

function exportPDF() {
  try {
    if (!window.jspdf || !window.jspdf.jsPDF) throw new Error('jsPDF not loaded');
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const { bal, settlements } = computeBalancesAndSettlements();

    doc.setFontSize(18);
    doc.setTextColor(30, 27, 75);
    doc.text('FinSuite — Expense Split Report', 14, 18);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated on: ${new Date().toLocaleDateString('en-IN')}`, 14, 25);

    doc.autoTable({
      startY: 32,
      head: [['Date', 'Description', 'Category', 'Paid By', 'Amount (INR)']],
      body: expenses.map((e) => [e.date, e.desc, e.category, e.paidBy, e.amount.toFixed(2)]),
      theme: 'striped',
      headStyles: { fillColor: [79, 70, 229] }
    });

    let finalY = doc.lastAutoTable.finalY + 10;

    doc.autoTable({
      startY: finalY,
      head: [['Participant', 'Net Balance (INR)', 'Status']],
      body: Object.entries(bal).map(([p, amt]) => [
        p,
        amt.toFixed(2),
        amt > 0.01 ? 'Gets back' : amt < -0.01 ? 'Owes' : 'Settled'
      ]),
      theme: 'grid',
      headStyles: { fillColor: [16, 185, 129] }
    });

    finalY = doc.lastAutoTable.finalY + 10;

    if (settlements.length > 0) {
      doc.autoTable({
        startY: finalY,
        head: [['Payer (From)', 'Receiver (To)', 'Amount to Pay (INR)']],
        body: settlements.map((s) => [s.from, s.to, s.amount.toFixed(2)]),
        theme: 'striped',
        headStyles: { fillColor: [15, 23, 42] }
      });
    }

    doc.save(`FinSuite_Split_Expenses_${new Date().toISOString().split('T')[0]}.pdf`);
    showToast('PDF report downloaded');
  } catch (err) {
    showToast('Opening print dialog as PDF fallback');
    window.print();
  }
}
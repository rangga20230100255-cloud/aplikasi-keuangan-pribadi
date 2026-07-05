// ==========================================
// 1. VARIABEL GLOBAL & FORMATTER
// ==========================================
const dayEl = document.getElementById('current-day');
const timeEl = document.getElementById('current-time');

let pockets = JSON.parse(localStorage.getItem('pocketsData')) || [];
let historyData = JSON.parse(localStorage.getItem('historyData')) || [];
let accountsData = JSON.parse(localStorage.getItem('accountsData')) || []; // Data Rekening
let balanceChart = null;
let lineChart = null;

function updateDateTime() {
  if (!dayEl || !timeEl) return;
  const now = new Date();
  dayEl.textContent = now.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  timeEl.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
}
updateDateTime(); setInterval(updateDateTime, 1000);

const formatRp = (angka) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka);
const saveToLocalStorage = () => {
  localStorage.setItem('pocketsData', JSON.stringify(pockets));
  localStorage.setItem('historyData', JSON.stringify(historyData));
  localStorage.setItem('accountsData', JSON.stringify(accountsData));
};

// ==========================================
// 2. NAVIGASI 4 HALAMAN
// ==========================================
const views = ['dashboard', 'history', 'cashflow', 'accounts'];
window.switchView = (target) => {
  views.forEach(view => {
    document.getElementById(`nav-${view}`).classList.toggle('active', view === target);
    const section = document.getElementById(`view-${view}`);
    if (view === target) {
      section.classList.remove('hidden'); section.classList.add('active');
    } else {
      section.classList.add('hidden'); section.classList.remove('active');
    }
  });

  if (target === 'dashboard') renderChart();
  if (target === 'history') renderHistoryPage();
  if (target === 'cashflow') renderCashflowData();
  if (target === 'accounts') renderAccounts();
};

// ==========================================
// 3. FITUR MODE GELAP
// ==========================================
const themeToggleBtn = document.getElementById('theme-toggle');
const body = document.body;
if (localStorage.getItem('theme') === 'dark') { body.classList.add('dark-mode'); themeToggleBtn.textContent = '☀️'; }

themeToggleBtn.addEventListener('click', () => {
  body.classList.toggle('dark-mode');
  const isDark = body.classList.contains('dark-mode');
  themeToggleBtn.textContent = isDark ? '☀️' : '🌙';
  localStorage.setItem('theme', isDark ? 'dark' : 'light');

  const color = isDark ? '#f5f5f5' : '#333333';
  if (balanceChart) { balanceChart.options.plugins.legend.labels.color = color; balanceChart.update(); }
  if (lineChart) {
    lineChart.options.scales.x.ticks.color = color; lineChart.options.scales.y.ticks.color = color;
    lineChart.options.plugins.legend.labels.color = color; lineChart.update();
  }
});

// ==========================================
// 4. LOGIKA KANTONG & GRAFIK DASBOR
// ==========================================
function renderChart() {
  const chartCanvas = document.getElementById('balance-chart');
  if (!chartCanvas || document.getElementById('view-dashboard').classList.contains('hidden')) return;
  const labels = pockets.map(p => p.name); const data = pockets.map(p => p.balance);
  const chartColors = ['#4CAF50', '#2196F3', '#FFC107', '#E91E63', '#9C27B0', '#00BCD4', '#FF9800', '#8BC34A', '#F44336', '#3F51B5'];
  const bgColors = data.map((_, i) => chartColors[i % chartColors.length]);
  const textColor = body.classList.contains('dark-mode') ? '#f5f5f5' : '#333333';

  if (balanceChart) {
    balanceChart.data.labels = labels; balanceChart.data.datasets[0].data = data;
    balanceChart.data.datasets[0].backgroundColor = bgColors; balanceChart.update();
  } else {
    balanceChart = new Chart(chartCanvas, {
      type: 'doughnut',
      data: { labels: labels, datasets: [{ data: data, backgroundColor: bgColors, borderWidth: 0, hoverOffset: 6 }] },
      options: { responsive: true, maintainAspectRatio: false, cutout: '65%', plugins: { legend: { position: 'bottom', labels: { color: textColor, font: { family: "'Space Grotesk'" } } }, tooltip: { callbacks: { label: (c) => ` ${c.label}: ${formatRp(c.parsed)}` } } } }
    });
  }
}

let currentAction = ''; let targetIndex = null;
const modal = document.getElementById('modal');
const inputName = document.getElementById('input-name'); const inputBalance = document.getElementById('input-balance');

const recordHistory = (title, type, amount, pocketName) => {
  const now = new Date();
  const dateStr = now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  historyData.unshift({ title, type, amount, time: `${dateStr}, ${timeStr}`, pocketName });
  saveToLocalStorage();
  renderChart();
};

window.openModal = (action, index = null) => {
  currentAction = action; targetIndex = index;
  modal.classList.remove('hidden');
  document.getElementById('modal-input-container').style.display = 'flex';
  inputName.style.display = 'block'; inputBalance.style.display = 'block';
  inputName.value = ''; inputBalance.value = ''; inputName.disabled = false;

  if (action === 'add') { document.getElementById('modal-title').textContent = 'Kantong Baru'; inputBalance.placeholder = 'Saldo Awal (Rp)'; }
  else if (action === 'edit') { document.getElementById('modal-title').textContent = 'Ubah Total Saldo'; inputName.value = pockets[index].name; inputBalance.value = pockets[index].balance; inputName.disabled = true; }
  else if (action === 'delete') { document.getElementById('modal-title').textContent = `Hapus Kantong ${pockets[index].name}?`; document.getElementById('modal-input-container').style.display = 'none'; }
};

document.getElementById('btn-cancel').addEventListener('click', () => modal.classList.add('hidden'));

document.getElementById('btn-save').addEventListener('click', () => {
  if (currentAction === 'add') {
    const name = inputName.value.trim(); const balance = parseInt(inputBalance.value);
    if (name && !isNaN(balance) && !pockets.some(p => p.name.toLowerCase() === name.toLowerCase())) { pockets.push({ name, balance }); recordHistory(`Kantong Baru`, 'in', balance, name); renderPockets(); modal.classList.add('hidden'); }
  } else if (currentAction === 'edit') {
    const newBal = parseInt(inputBalance.value); const diff = newBal - pockets[targetIndex].balance;
    if (!isNaN(newBal)) { pockets[targetIndex].balance = newBal; if (diff !== 0) recordHistory(diff > 0 ? `Koreksi Saldo` : `Tarik Saldo`, diff > 0 ? 'in' : 'out', Math.abs(diff), pockets[targetIndex].name); renderPockets(); modal.classList.add('hidden'); }
  } else if (currentAction === 'delete') {
    const pName = pockets[targetIndex].name; pockets.splice(targetIndex, 1); historyData = historyData.filter(h => h.pocketName !== pName); localStorage.setItem('pockets', JSON.stringify(pockets)); localStorage.setItem('historyData', JSON.stringify(historyData)); renderPockets(); renderChart(); renderHistoryPage(); modal.classList.add('hidden');
  }

});

function renderPockets() {
  const list = document.getElementById('pockets-list'); if (!list) return; list.innerHTML = ''; let total = 0;
  pockets.forEach((p, i) => {
    total += p.balance;
    list.innerHTML += `<div class="pocket-card"><div><h4>${p.name}</h4><div class="pocket-amount">${formatRp(p.balance)}</div></div><div class="pocket-actions"><button class="btn-action btn-edit" onclick="openModal('edit', ${i})" title="Ubah Total"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg></button><button class="btn-action btn-delete" onclick="openModal('delete', ${i})" title="Hapus"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button></div></div>`;
  });
  document.getElementById('total-balance').textContent = formatRp(total); renderChart();
}


// ==========================================
// 5. TRANSAKSI PUSAT (TOMBOL TENGAH)
// ==========================================
const modalTrans = document.getElementById('modal-transaction');
const transPocketSelect = document.getElementById('trans-pocket-select');
const transErrorMsg = document.getElementById('trans-error-msg');

document.getElementById('btn-center-trans').addEventListener('click', () => {
  transErrorMsg.textContent = '';
  if (pockets.length === 0) { transErrorMsg.textContent = "Buat kantong terlebih dahulu."; modalTrans.classList.remove('hidden'); return; }
  transPocketSelect.innerHTML = '<option value="" disabled selected>Pilih Kantong Sumber/Tujuan...</option>';
  pockets.forEach((p, index) => { transPocketSelect.innerHTML += `<option value="${index}">${p.name} (Saldo: ${formatRp(p.balance)})</option>`; });
  document.getElementById('trans-title').value = ''; document.getElementById('trans-amount').value = ''; document.getElementById('trans-out').checked = true;
  modalTrans.classList.remove('hidden');
});

document.getElementById('btn-trans-cancel').addEventListener('click', () => modalTrans.classList.add('hidden'));

document.getElementById('btn-trans-save').addEventListener('click', () => {
  transErrorMsg.textContent = '';
  const type = document.querySelector('input[name="trans-type"]:checked').value;
  const pIndexStr = transPocketSelect.value; const title = document.getElementById('trans-title').value.trim(); const amount = parseInt(document.getElementById('trans-amount').value);

  if (pIndexStr === "" || !title || isNaN(amount) || amount <= 0) { transErrorMsg.textContent = "Mohon lengkapi keterangan dan nominal transaksi."; return; }
  const pIndex = parseInt(pIndexStr);

  if (type === 'out' && pockets[pIndex].balance < amount) { transErrorMsg.textContent = `Saldo tidak cukup! Sisa saldo di kantong ini hanya ${formatRp(pockets[pIndex].balance)}.`; return; }

  if (type === 'in') pockets[pIndex].balance += amount; else pockets[pIndex].balance -= amount;

  recordHistory(title, type, amount, pockets[pIndex].name); renderPockets(); modalTrans.classList.add('hidden');
});

// ==========================================
// 6. HALAMAN RIWAYAT (DROPDOWN & EDIT DINAMIS)
// ==========================================
window.toggleHistoryGroup = (id) => {
  const content = document.getElementById(id);
  const header = document.getElementById(id + '-header');
  if (content) {
    if (window.getComputedStyle(content).display === 'none') {
      content.style.display = 'flex';
      header.classList.remove('collapsed');
    } else {
      content.style.display = 'none';
      header.classList.add('collapsed');
    }
  }
};

function renderHistoryPage() {
  const list = document.getElementById('full-history-list');
  if (!list) return;

  if (historyData.length === 0) {
    list.innerHTML = '<p style="text-align:center; opacity:0.5; padding:16px;">Belum ada riwayat transaksi.</p>';
    return;
  }

  let currentDate = '';
  let groupCount = 0;

  // KUNCI PERBAIKAN: Kita tampung semua kodenya di teks ini dulu agar tidak ditutup paksa oleh browser
  let htmlMarkup = '';

  historyData.forEach((item, index) => {
    const parts = item.time.split(', ');
    const timePart = parts.pop();
    const datePart = parts.join(', ');

    if (datePart !== currentDate) {
      if (currentDate !== '') htmlMarkup += '</div>'; // Tutup div grup sebelumnya

      groupCount++;
      const groupId = 'hist-group-' + groupCount;
      const today = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });

      htmlMarkup += `
                <div class="history-date-header history-date-separator" id="${groupId}-header" onclick="toggleHistoryGroup('${groupId}')">
                    <span>${datePart === today ? 'Hari Ini' : datePart}</span>
                    <span class="arrow">▼</span>
                </div>
                <div class="history-group-content" id="${groupId}" style="display: flex;">
            `;
      currentDate = datePart;
    }

    const isMasuk = item.type === 'in';
    const iconSvg = isMasuk ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>` : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><polyline points="19 12 12 19 5 12"></polyline></svg>`;

    htmlMarkup += `
            <div class="history-card">
                <div class="history-icon ${item.type}">${iconSvg}</div>
                <div class="history-info">
                    <span class="history-title">${item.title}</span>
                    <span class="history-pocket">KANTONG: ${item.pocketName} • ${timePart}</span>
                </div>
                <div class="history-amount ${item.type}" style="margin-right: 4px;">
                    ${isMasuk ? '+' : '-'} ${formatRp(item.amount)}
                </div>
                <div class="history-card-actions">
                    <button class="btn-hist-action edit" onclick="openHistoryModal('edit', ${index})" title="Edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg></button>
                    <button class="btn-hist-action delete" onclick="openHistoryModal('delete', ${index})" title="Hapus"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button>
                </div>
            </div>`;
  });

  if (historyData.length > 0) htmlMarkup += '</div>'; // Tutup grup paling terakhir

  // Tampilkan semuanya sekaligus ke layar
  list.innerHTML = htmlMarkup;
}

// Logika Modal Edit/Hapus Riwayat (Refund Saldo Dinamis)
let histAction = ''; let histIndex = null;
const modalHist = document.getElementById('modal-history');
const histTitleInput = document.getElementById('hist-title');
const histAmountInput = document.getElementById('hist-amount');
const histErrorMsg = document.getElementById('hist-error-msg');

window.openHistoryModal = (action, index) => {
  histAction = action; histIndex = index;
  modalHist.classList.remove('hidden'); histErrorMsg.textContent = '';

  if (action === 'edit') {
    document.getElementById('modal-hist-title').textContent = 'Edit Riwayat Transaksi';
    document.getElementById('modal-hist-input-container').style.display = 'flex';
    histTitleInput.value = historyData[index].title; histAmountInput.value = historyData[index].amount;
  } else if (action === 'delete') {
    document.getElementById('modal-hist-title').textContent = 'Hapus Riwayat Ini?';
    document.getElementById('modal-hist-input-container').style.display = 'none';
  }
};

document.getElementById('btn-hist-cancel').addEventListener('click', () => modalHist.classList.add('hidden'));

document.getElementById('btn-hist-save').addEventListener('click', () => {
  histErrorMsg.textContent = ''; const histItem = historyData[histIndex];
  const pocketIndex = pockets.findIndex(p => p.name === histItem.pocketName);

  if (histAction === 'edit') {
    const newTitle = histTitleInput.value.trim(); const newAmount = parseInt(histAmountInput.value);
    if (!newTitle || isNaN(newAmount) || newAmount <= 0) { histErrorMsg.textContent = "Data tidak valid."; return; }

    // Kembalikan saldo awal, lalu terapkan saldo baru (Super Dinamis!)
    if (pocketIndex !== -1) {
      if (histItem.type === 'in') {
        pockets[pocketIndex].balance -= histItem.amount; pockets[pocketIndex].balance += newAmount;
      } else {
        pockets[pocketIndex].balance += histItem.amount;
        if (pockets[pocketIndex].balance < newAmount) {
          pockets[pocketIndex].balance -= histItem.amount; // Batal jika saldo minus
          histErrorMsg.textContent = "Saldo kantong tidak mencukupi untuk update ini."; return;
        }
        pockets[pocketIndex].balance -= newAmount;
      }
    }
    historyData[histIndex].title = newTitle; historyData[histIndex].amount = newAmount;

  } else if (histAction === 'delete') {
    if (pocketIndex !== -1) {
      if (histItem.type === 'in') pockets[pocketIndex].balance -= histItem.amount;
      else pockets[pocketIndex].balance += histItem.amount; // Uang kembali jika pengeluaran dihapus
    }
    historyData.splice(histIndex, 1);
  }

  saveToLocalStorage(); renderPockets(); renderHistoryPage(); renderCashflowData(); modalHist.classList.add('hidden');
});

// ==========================================
// 7. ARUS KAS (GRAFIK)
// ==========================================
function renderCashflowData() {
  const canvas = document.getElementById('cashflow-line-chart'); if (!canvas || document.getElementById('view-cashflow').classList.contains('hidden')) return;
  const dailyData = {};
  [...historyData].reverse().forEach(item => {
    const dateOnly = item.time.split(', ')[1]; const shortDate = dateOnly.split(' ').slice(0, 2).join(' ');
    if (!dailyData[shortDate]) dailyData[shortDate] = { in: 0, out: 0 };
    if (item.type === 'in') dailyData[shortDate].in += item.amount;
    if (item.type === 'out') dailyData[shortDate].out += item.amount;
  });

  const labels = Object.keys(dailyData); const dataIn = labels.map(date => dailyData[date].in); const dataOut = labels.map(date => dailyData[date].out); const dataNet = labels.map(date => dailyData[date].in - dailyData[date].out);
  const textColor = body.classList.contains('dark-mode') ? '#f5f5f5' : '#333333';

  if (lineChart) {
    lineChart.data.labels = labels; lineChart.data.datasets[0].data = dataIn; lineChart.data.datasets[1].data = dataOut; lineChart.data.datasets[2].data = dataNet; lineChart.update();
  } else {
    lineChart = new Chart(canvas, {
      type: 'line',
      data: { labels: labels.length > 0 ? labels : ['Data Kosong'], datasets: [{ label: 'Pemasukan', data: dataIn, borderColor: '#4CAF50', backgroundColor: 'rgba(76, 175, 80, 0.2)', tension: 0.4, fill: true }, { label: 'Pengeluaran', data: dataOut, borderColor: '#F44336', backgroundColor: 'rgba(244, 67, 54, 0.2)', tension: 0.4, fill: true }, { label: 'Selisih', data: dataNet, borderColor: '#2196F3', borderDash: [5, 5], tension: 0.4 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: textColor, font: { family: "'Space Grotesk'" } } } }, scales: { x: { ticks: { color: textColor, font: { family: "'Space Grotesk'" } } }, y: { ticks: { color: textColor, font: { family: "'Space Grotesk'" } } } } }
    });
  }
}

// ==========================================
// 8. DATA REKENING / E-WALLET (BARU)
// ==========================================
let accAction = ''; let accIndex = null;
const modalAcc = document.getElementById('modal-account');
const inputBank = document.getElementById('acc-bank'); const inputNumber = document.getElementById('acc-number'); const inputAccName = document.getElementById('acc-name');
const accErrorMsg = document.getElementById('acc-error-msg');

window.openAccountModal = (action, index = null) => {
  accAction = action; accIndex = index;
  modalAcc.classList.remove('hidden');
  accErrorMsg.textContent = '';

  if (action === 'add') {
    document.getElementById('modal-acc-title').textContent = 'Tambah Rekening';
    document.getElementById('modal-acc-input-container').style.display = 'flex';
    inputBank.value = ''; inputNumber.value = ''; inputAccName.value = '';
  } else if (action === 'delete') {
    document.getElementById('modal-acc-title').textContent = `Hapus Data ${accountsData[index].bank}?`;
    document.getElementById('modal-acc-input-container').style.display = 'none';
  }
};

document.getElementById('btn-acc-cancel').addEventListener('click', () => modalAcc.classList.add('hidden'));

document.getElementById('btn-acc-save').addEventListener('click', () => {
  accErrorMsg.textContent = '';
  if (accAction === 'add') {
    const bank = inputBank.value.trim(); const num = inputNumber.value.trim(); const name = inputAccName.value.trim();
    if (!bank || !num || !name) { accErrorMsg.textContent = "Mohon lengkapi semua data rekening."; return; }
    accountsData.push({ bank, num, name }); saveToLocalStorage(); renderAccounts(); modalAcc.classList.add('hidden');
  } else if (accAction === 'delete') {
    accountsData.splice(accIndex, 1); saveToLocalStorage(); renderAccounts(); modalAcc.classList.add('hidden');
  }
});

// Fitur Salin No Rekening
window.copyAccount = (number) => {
  navigator.clipboard.writeText(number).then(() => { alert(`Tersalin: ${number}`); });
};

function renderAccounts() {
  const list = document.getElementById('accounts-list'); if (!list) return; list.innerHTML = '';
  if (accountsData.length === 0) { list.innerHTML = '<p style="text-align:center; opacity:0.5; padding:16px;">Belum ada data rekening tersimpan.</p>'; return; }

  accountsData.forEach((acc, i) => {
    list.innerHTML += `<div class="pocket-card"><div class="account-info"><span class="account-bank">${acc.bank}</span><span class="account-number">${acc.num}</span><span class="account-name">a.n ${acc.name}</span></div><div class="pocket-actions"><button class="btn-action btn-copy" onclick="copyAccount('${acc.num}')" title="Salin Nomor"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button><button class="btn-action btn-delete" onclick="openAccountModal('delete', ${i})" title="Hapus"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button></div></div>`;
  });
}

// ==========================================
// 9. FITUR SEMBUNYIKAN SALDO (MATA)
// ==========================================
const btnToggleBalance = document.getElementById('toggle-balance-btn');
const eyeOpen = document.getElementById('eye-open');
const eyeClosed = document.getElementById('eye-closed');
const balanceText = document.getElementById('total-balance');

// Cek memori apakah sebelumnya saldo disembunyikan
let isBalanceHidden = localStorage.getItem('balanceHidden') === 'true';

function applyBalanceVisibility() {
  if (isBalanceHidden) {
    balanceText.classList.add('blurred');
    eyeOpen.style.display = 'none';
    eyeClosed.style.display = 'block';
  } else {
    balanceText.classList.remove('blurred');
    eyeOpen.style.display = 'block';
    eyeClosed.style.display = 'none';
  }
}

// Jalankan logika
if (btnToggleBalance) {
  applyBalanceVisibility(); // Render saat pertama buka web

  btnToggleBalance.addEventListener('click', () => {
    isBalanceHidden = !isBalanceHidden; // Balikkan statusnya
    localStorage.setItem('balanceHidden', isBalanceHidden); // Simpan ke memori
    applyBalanceVisibility();
  });
}

// ==========================================
// 10. FITUR REKAP TRANSAKSI (EXCEL / CSV)
// ==========================================
let savedReports = JSON.parse(localStorage.getItem('savedReports')) || [];
const modalRekap = document.getElementById('modal-rekap');
const rekapErrorMsg = document.getElementById('rekap-error-msg');

window.openRekapModal = () => {
  rekapErrorMsg.textContent = '';
  if (historyData.length === 0) {
    rekapErrorMsg.textContent = "Belum ada transaksi untuk direkap.";
  }
  modalRekap.classList.remove('hidden');
};

window.closeRekapModal = () => modalRekap.classList.add('hidden');

// Fungsi pembantu mengubah string tanggal jadi objek Date agar bisa dihitung
function parseIndoDate(timeString) {
  try {
    const parts = timeString.split(', ');
    if (parts.length < 3) return new Date();
    const dateParts = parts[1].split(' ');
    const day = parseInt(dateParts[0]);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];
    const month = months.indexOf(dateParts[1]);
    const year = parseInt(dateParts[2]);
    return new Date(year, month, day);
  } catch (e) { return new Date(); }
}

window.processRekap = () => {
  if (historyData.length === 0) return;

  const periode = document.getElementById('rekap-periode').value;
  const action = document.getElementById('rekap-action').value;
  const today = new Date(); today.setHours(0, 0, 0, 0);

  // Filter Data Berdasarkan Waktu
  let filteredData = historyData.filter(item => {
    if (periode === 'semua') return true;
    const itemDate = parseIndoDate(item.time);
    const diffTime = Math.abs(today - itemDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (periode === 'harian') return diffDays <= 1;
    if (periode === 'mingguan') return diffDays <= 7;
    if (periode === 'bulanan') return itemDate.getMonth() === today.getMonth() && itemDate.getFullYear() === today.getFullYear();
    return true;
  });

  if (filteredData.length === 0) {
    rekapErrorMsg.textContent = "Tidak ada transaksi di periode tersebut.";
    return;
  }

  // Buat struktur isi file CSV/Excel
  let csvContent = "No,Tanggal,Waktu,Kantong,Tipe,Keterangan,Nominal (Rp)\n";
  filteredData.forEach((item, index) => {
    const parts = item.time.split(', ');
    const tgl = parts[0] + " " + parts[1]; // Misal: Senin 5 Jul 2026
    const wkt = parts[2] || "";
    const tipe = item.type === 'in' ? 'Pemasukan' : 'Pengeluaran';
    csvContent += `"${index + 1}","${tgl}","${wkt}","${item.pocketName}","${tipe}","${item.title}","${item.amount}"\n`;
  });

  const fileName = `Rekap_${periode.toUpperCase()}_${new Date().getTime()}.csv`;

  if (action === 'download') {
    triggerDownload(csvContent, fileName);
    closeRekapModal();
  } else {
    // Simpan ke Dasbor
    savedReports.push({ name: fileName, content: csvContent, date: new Date().toLocaleDateString('id-ID') });
    localStorage.setItem('savedReports', JSON.stringify(savedReports));
    renderSavedReports();
    closeRekapModal();
    switchView('dashboard'); // Arahkan otomatis ke Dasbor
  }
};

// Pemicu Download File 
function triggerDownload(content, filename) {
  const blob = new Blob(["\uFEFF" + content], { type: 'text/csv;charset=utf-8;' }); // \uFEFF agar Excel terbaca rapi
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url); link.setAttribute("download", filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Menampilkan Laporan di Dasbor
window.renderSavedReports = () => {
  const section = document.getElementById('reports-section');
  const list = document.getElementById('reports-list');
  if (!section || !list) return;

  if (savedReports.length === 0) {
    section.style.display = 'none';
  } else {
    section.style.display = 'block';
    list.innerHTML = '';
    savedReports.forEach((report, i) => {
      list.innerHTML += `
            <div class="pocket-card" style="padding: 12px 16px;">
                <div>
                    <h4 style="font-size: 14px; margin-bottom: 2px; display:flex; align-items:center; gap:6px;">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;color:#4CAF50;"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg> 
                        ${report.name.split('_')[1]} 
                    </h4>
                    <span style="font-size: 11px; opacity: 0.6;">Dibuat: ${report.date}</span>
                </div>
                <div class="pocket-actions">
                    <button class="btn-action btn-add-balance" onclick="downloadSavedReport(${i})" title="Download"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg></button>
                    <button class="btn-action btn-delete" onclick="openDeleteReportModal(${i})" title="Hapus"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button>
                </div>
            </div>`;
    });
  }
};

window.downloadSavedReport = (index) => {
  const report = savedReports[index];
  triggerDownload(report.content, report.name);
};

// Modal Hapus Report
let deleteReportIndex = null;
window.openDeleteReportModal = (index) => {
  deleteReportIndex = index; document.getElementById('modal-delete-report').classList.remove('hidden');
};
window.closeDeleteReportModal = () => document.getElementById('modal-delete-report').classList.add('hidden');
window.confirmDeleteReport = () => {
  savedReports.splice(deleteReportIndex, 1);
  localStorage.setItem('savedReports', JSON.stringify(savedReports));
  renderSavedReports(); closeDeleteReportModal();
};

// Panggil fungsi render agar muncul jika ada yang sudah tersimpan saat web direfresh
renderSavedReports();

// ==========================================
// INISIALISASI AWAL
// ==========================================
renderPockets();
renderAccounts(); // Load data rekening
// ==========================================
// 1. FITUR JAM & TANGGAL REAL-TIME
// ==========================================
const dayEl = document.getElementById('current-day');
const timeEl = document.getElementById('current-time');

function updateDateTime() {
  if (!dayEl || !timeEl) return;
  const now = new Date();
  const optionsDate = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  dayEl.textContent = now.toLocaleDateString('id-ID', optionsDate);
  timeEl.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
}
updateDateTime();
setInterval(updateDateTime, 1000);

// ==========================================
// 2. VARIABEL GLOBAL & FORMATTER
// ==========================================
let pockets = JSON.parse(localStorage.getItem('pocketsData')) || [];
let historyData = JSON.parse(localStorage.getItem('historyData')) || [];
let balanceChart = null; // Menyimpan data grafik

const formatRp = (angka) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka);

const saveToLocalStorage = () => {
  localStorage.setItem('pocketsData', JSON.stringify(pockets));
  localStorage.setItem('historyData', JSON.stringify(historyData));
};

// ==========================================
// 3. FITUR MODE GELAP (Dengan Update Grafik)
// ==========================================
const themeToggleBtn = document.getElementById('theme-toggle');
const body = document.body;

if (localStorage.getItem('theme') === 'dark') {
  body.classList.add('dark-mode');
  themeToggleBtn.textContent = '☀️';
}
themeToggleBtn.addEventListener('click', () => {
  body.classList.toggle('dark-mode');
  const isDark = body.classList.contains('dark-mode');
  themeToggleBtn.textContent = isDark ? '☀️' : '🌙';
  localStorage.setItem('theme', isDark ? 'dark' : 'light');

  // Update warna teks grafik saat ganti tema
  if (balanceChart) {
    balanceChart.options.plugins.legend.labels.color = isDark ? '#f5f5f5' : '#333333';
    balanceChart.update();
  }
});

// ==========================================
// 4. FITUR GRAFIK (PIE/DOUGHNUT CHART)
// ==========================================
function renderChart() {
  const chartCanvas = document.getElementById('balance-chart');
  if (!chartCanvas) return;

  const labels = pockets.map(p => p.name);
  const data = pockets.map(p => p.balance);

  // Palet warna modern untuk setiap kantong
  const chartColors = ['#4CAF50', '#2196F3', '#FFC107', '#E91E63', '#9C27B0', '#00BCD4', '#FF9800', '#8BC34A', '#F44336', '#3F51B5'];
  const bgColors = data.map((_, i) => chartColors[i % chartColors.length]);
  const textColor = body.classList.contains('dark-mode') ? '#f5f5f5' : '#333333';

  // Jika grafik sudah ada, cukup update datanya agar animasinya mulus
  if (balanceChart) {
    balanceChart.data.labels = labels;
    balanceChart.data.datasets[0].data = data;
    balanceChart.data.datasets[0].backgroundColor = bgColors;
    balanceChart.update();
  } else {
    // Buat grafik baru untuk pertama kali
    balanceChart = new Chart(chartCanvas, {
      type: 'doughnut', // Tipe modern pie chart
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: bgColors,
          borderWidth: 0, // Hilangkan garis pinggir agar bersih
          hoverOffset: 6 // Efek membesar saat disentuh
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%', // Besarnya lubang di tengah
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: textColor,
              font: { family: "'Space Grotesk', sans-serif", size: 13 },
              padding: 20
            }
          },
          tooltip: {
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            titleFont: { family: "'Space Grotesk', sans-serif" },
            bodyFont: { family: "'Space Grotesk', sans-serif", size: 14 },
            padding: 12,
            callbacks: {
              // Format teks yang muncul saat grafik disentuh (Nominal + Persentase)
              label: function (context) {
                const value = context.parsed;
                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                const percentage = total > 0 ? Math.round((value / total) * 100) + '%' : '0%';
                return ` ${context.label}: ${formatRp(value)} (${percentage})`;
              }
            }
          }
        }
      }
    });
  }
}

// ==========================================
// 5. FITUR KANTONG, SALDO & RIWAYAT
// ==========================================
const btnAddPocket = document.getElementById('btn-add-pocket');
const modal = document.getElementById('modal');
const btnCancel = document.getElementById('btn-cancel');
const btnSave = document.getElementById('btn-save');
const inputName = document.getElementById('input-name');
const inputBalance = document.getElementById('input-balance');
const pocketsList = document.getElementById('pockets-list');
const historyList = document.getElementById('history-list');
const totalBalanceEl = document.getElementById('total-balance');
const toggleHistoryBtn = document.getElementById('toggle-history');
const historyWrapper = document.getElementById('history-wrapper');
const historyArrow = document.getElementById('history-icon-arrow');

toggleHistoryBtn.addEventListener('click', () => {
  historyWrapper.classList.toggle('open');
  historyArrow.classList.toggle('rotate-arrow');
});

// Mencatat Riwayat
const recordHistory = (title, type, amount, pocketName) => {
  const now = new Date();
  const dateString = now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const fullTimeString = `${dateString}, ${timeStr}`;

  historyData.unshift({ title, type, amount, time: fullTimeString, pocketName });
  saveToLocalStorage();
  renderHistory();
};

// Modal Buka/Tutup
btnAddPocket.addEventListener('click', () => modal.classList.remove('hidden'));
btnCancel.addEventListener('click', () => {
  modal.classList.add('hidden');
  inputName.value = '';
  inputBalance.value = '';
});

// Simpan Kantong Baru
btnSave.addEventListener('click', () => {
  const name = inputName.value.trim();
  const balance = parseInt(inputBalance.value);
  const isDuplicate = pockets.some(pocket => pocket.name.toLowerCase() === name.toLowerCase());

  if (name !== '' && !isNaN(balance) && !isDuplicate) {
    pockets.push({ name, balance });
    recordHistory(`Kantong Baru: ${name}`, 'in', balance, name);
    saveToLocalStorage();
    renderPockets();
    btnCancel.click();
  } else if (isDuplicate) {
    alert('Nama kantong sudah ada! Gunakan nama lain.');
  }
});

// Hapus Kantong
const deletePocket = (index) => {
  const pocketName = pockets[index].name;
  if (confirm(`Yakin ingin menghapus kantong ${pocketName}? Seluruh riwayatnya juga akan terhapus.`)) {
    pockets.splice(index, 1);
    historyData = historyData.filter(history => history.pocketName !== pocketName);
    saveToLocalStorage();
    renderPockets();
    renderHistory();
  }
};

// Edit Total Saldo
const editPocket = (index) => {
  const oldBalance = pockets[index].balance;
  const pocketName = pockets[index].name;
  const newBalance = prompt(`Ubah TOTAL saldo untuk ${pocketName}:`, oldBalance);

  if (newBalance !== null && newBalance.trim() !== '' && !isNaN(newBalance)) {
    const parsedBalance = parseInt(newBalance);
    const diff = parsedBalance - oldBalance;
    if (diff !== 0) {
      pockets[index].balance = parsedBalance;
      if (diff > 0) recordHistory(`Koreksi Saldo (+): ${pocketName}`, 'in', diff, pocketName);
      else recordHistory(`Koreksi Saldo (-): ${pocketName}`, 'out', Math.abs(diff), pocketName);
      saveToLocalStorage();
      renderPockets();
    }
  }
};

// Tambah Saldo Saja
const addBalance = (index) => {
  const pocketName = pockets[index].name;
  const amountToAdd = prompt(`Masukkan nominal saldo yang ingin DITAMBAHKAN ke kantong ${pocketName}:`, "0");

  if (amountToAdd !== null && amountToAdd.trim() !== '' && !isNaN(amountToAdd)) {
    const parsedAmount = parseInt(amountToAdd);
    if (parsedAmount > 0) {
      pockets[index].balance += parsedAmount;
      recordHistory(`Setor Saldo: ${pocketName}`, 'in', parsedAmount, pocketName);
      saveToLocalStorage();
      renderPockets();
    } else if (parsedAmount < 0) {
      alert("Harap masukkan angka positif untuk menambah saldo.");
    }
  }
};

// Render Kantong (Otomatis panggil grafik)
function renderPockets() {
  if (!pocketsList) return;
  pocketsList.innerHTML = '';
  let total = 0;

  pockets.forEach((pocket, index) => {
    total += pocket.balance;
    const card = document.createElement('div');
    card.className = 'pocket-card';
    card.innerHTML = `
            <div>
                <h4>${pocket.name}</h4>
                <div class="pocket-amount">${formatRp(pocket.balance)}</div>
            </div>
            <div class="pocket-actions">
                <button class="btn-action btn-add-balance" onclick="addBalance(${index})" title="Setor Saldo">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                </button>
                <button class="btn-action btn-edit" onclick="editPocket(${index})" title="Koreksi Total Saldo">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                </button>
                <button class="btn-action btn-delete" onclick="deletePocket(${index})" title="Hapus Kantong">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                </button>
            </div>
        `;
    pocketsList.appendChild(card);
  });

  if (totalBalanceEl) totalBalanceEl.textContent = formatRp(total);

  // Update Grafik setiap kali kantong berubah!
  renderChart();
}

// Render Riwayat
function renderHistory() {
  if (!historyList) return;
  historyList.innerHTML = '';

  if (historyData.length === 0) {
    historyList.innerHTML = '<p style="text-align:center; opacity:0.5; font-size:14px; padding:16px;">Belum ada riwayat transaksi.</p>';
    return;
  }

  let currentDate = '';

  historyData.forEach(item => {
    const parts = item.time.split(', ');
    const timePart = parts.pop();
    const datePart = parts.join(', ');

    if (datePart !== currentDate) {
      const dateSeparator = document.createElement('h3');
      dateSeparator.className = 'history-date-separator';
      const today = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
      dateSeparator.textContent = datePart === today ? 'Hari Ini' : datePart;
      historyList.appendChild(dateSeparator);
      currentDate = datePart;
    }

    const iconSvg = item.type === 'in'
      ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>`
      : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><polyline points="19 12 12 19 5 12"></polyline></svg>`;
    const sign = item.type === 'in' ? '+' : '-';

    const card = document.createElement('div');
    card.className = 'history-card';
    card.innerHTML = `
            <div class="history-icon ${item.type}">
                ${iconSvg}
            </div>
            <div class="history-info">
                <span class="history-title">${item.title}</span>
                <span class="history-time">${timePart}</span> 
            </div>
            <div class="history-amount ${item.type}">
                ${sign} ${formatRp(item.amount)}
            </div>
        `;
    historyList.appendChild(card);
  });
}

// Jalankan saat web dibuka
renderPockets();
renderHistory();
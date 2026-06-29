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

// Modal Buka/Tutup (Untuk Kantong Baru)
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

// ==========================================
// KUMPULAN FUNGSI MODAL CUSTOM (HAPUS, EDIT, TAMBAH)
// ==========================================

// --- 1. FUNGSI HAPUS KANTONG ---
let indexKantongYangDihapus = null;

const deletePocket = (index) => {
  indexKantongYangDihapus = index;
  const pocketName = pockets[index].name;

  document.getElementById("teksJudulHapus").innerText = `Yakin ingin menghapus kantong ${pocketName}?`;
  document.getElementById("modalHapusKantong").style.display = "flex";
};

const tutupModalHapus = () => {
  document.getElementById("modalHapusKantong").style.display = "none";
  indexKantongYangDihapus = null;
};

const konfirmasiHapus = () => {
  if (indexKantongYangDihapus === null) return;
  const pocketName = pockets[indexKantongYangDihapus].name;

  pockets.splice(indexKantongYangDihapus, 1);
  historyData = historyData.filter(history => history.pocketName !== pocketName);

  saveToLocalStorage();
  renderPockets();
  renderHistory();

  tutupModalHapus();
};

// --- 2. FUNGSI EDIT TOTAL SALDO ---
let indexKantongYangDiedit = null;

const editPocket = (index) => {
  indexKantongYangDiedit = index;
  const pocketName = pockets[index].name;
  const oldBalance = pockets[index].balance;

  document.getElementById("teksJudulEdit").innerText = `Ubah TOTAL saldo untuk ${pocketName}:`;
  document.getElementById("inputSaldoBaru").value = oldBalance;
  document.getElementById("modalEditKantong").style.display = "flex";
};

const tutupModalEdit = () => {
  document.getElementById("modalEditKantong").style.display = "none";
  indexKantongYangDiedit = null;
};

const simpanEditKantong = () => {
  if (indexKantongYangDiedit === null) return;

  const newBalanceStr = document.getElementById("inputSaldoBaru").value;

  if (newBalanceStr.trim() !== '' && !isNaN(newBalanceStr)) {
    const parsedBalance = parseInt(newBalanceStr);
    const oldBalance = pockets[indexKantongYangDiedit].balance;
    const pocketName = pockets[indexKantongYangDiedit].name;
    const diff = parsedBalance - oldBalance;

    if (diff !== 0) {
      pockets[indexKantongYangDiedit].balance = parsedBalance;

      if (diff > 0) recordHistory(`Koreksi Saldo (+): ${pocketName}`, 'in', diff, pocketName);
      else recordHistory(`Koreksi Saldo (-): ${pocketName}`, 'out', Math.abs(diff), pocketName);

      saveToLocalStorage();
      renderPockets();
    }
  }

  tutupModalEdit();
};

// --- 3. FUNGSI TAMBAH SALDO ---
let indexKantongYangDitambah = null;

const addBalance = (index) => {
  indexKantongYangDitambah = index;
  const pocketName = pockets[index].name;

  document.getElementById("teksJudulTambah").innerText = `Masukkan nominal saldo yang ingin DITAMBAHKAN ke kantong ${pocketName}:`;
  document.getElementById("inputSaldoTambah").value = "";
  document.getElementById("modalTambahSaldo").style.display = "flex";
};

const tutupModalTambah = () => {
  document.getElementById("modalTambahSaldo").style.display = "none";
  indexKantongYangDitambah = null;
};

const simpanTambahSaldo = () => {
  if (indexKantongYangDitambah === null) return;

  const amountStr = document.getElementById("inputSaldoTambah").value;

  if (amountStr.trim() !== '' && !isNaN(amountStr)) {
    const parsedAmount = parseInt(amountStr);

    if (parsedAmount > 0) {
      const pocketName = pockets[indexKantongYangDitambah].name;
      pockets[indexKantongYangDitambah].balance += parsedAmount;

      recordHistory(`Setor Saldo: ${pocketName}`, 'in', parsedAmount, pocketName);
      saveToLocalStorage();
      renderPockets();
    } else if (parsedAmount < 0) {
      alert("Harap masukkan angka positif untuk menambah saldo.");
    }
  }

  tutupModalTambah();
};

// ==========================================
// 6. RENDER DATA KE LAYAR
// ==========================================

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
// ==========================================
// KUMPULAN FUNGSI TRANSAKSI UTAMA (FAB)
// ==========================================

let jenisTransaksi = ''; // Menyimpan tipe transaksi: 'in' (pemasukan) atau 'out' (pengeluaran)

// Animasi buka/tutup tombol
function toggleFab() {
  document.getElementById('fabOptions').classList.toggle('show');
  document.getElementById('fabMain').classList.toggle('rotate');
}

// Buka Pop-up Transaksi
function bukaModalTransaksi(jenis) {
  jenisTransaksi = jenis;

  // Tutup dulu tombol animasinya
  toggleFab();

  // Atur judul dan warna pop-up
  const judul = document.getElementById('judulTransaksi');
  if (jenis === 'in') {
    judul.innerText = 'Pemasukan Baru';
    judul.style.color = '#4CAF50'; // Hijau
  } else {
    judul.innerText = 'Pengeluaran Baru';
    judul.style.color = '#f44336'; // Merah
  }

  // Isi daftar kantong secara dinamis ke dropdown (Select)
  const selectKantong = document.getElementById('pilihKantong');
  selectKantong.innerHTML = ''; // Kosongkan dulu

  if (pockets.length === 0) {
    alert("Kamu belum membuat kantong sama sekali! Buat kantong terlebih dahulu.");
    return;
  }

  pockets.forEach((pocket, index) => {
    const option = document.createElement('option');
    option.value = index;
    option.text = `${pocket.name} (Saldo: ${formatRp(pocket.balance)})`;
    selectKantong.appendChild(option);
  });

  // Reset isi inputan
  document.getElementById('inputNominalTransaksi').value = '';
  document.getElementById('inputKeteranganTransaksi').value = '';

  // Tampilkan pop-up
  document.getElementById('modalTransaksi').style.display = 'flex';
}

// Tutup Pop-up Transaksi
function tutupModalTransaksi() {
  document.getElementById('modalTransaksi').style.display = 'none';
}

// Simpan data transaksi dan potong/tambah kantong
function simpanTransaksi() {
  const indexKantong = document.getElementById('pilihKantong').value;
  const nominalStr = document.getElementById('inputNominalTransaksi').value;
  let keterangan = document.getElementById('inputKeteranganTransaksi').value.trim();

  // Validasi input nominal
  if (nominalStr === '' || isNaN(nominalStr)) {
    alert("Nominal tidak boleh kosong!");
    return;
  }

  const nominal = parseInt(nominalStr);
  if (nominal <= 0) {
    alert("Masukkan angka yang lebih besar dari 0!");
    return;
  }

  const pocket = pockets[indexKantong];

  // Jika keterangan kosong, beri default
  if (keterangan === '') {
    keterangan = jenisTransaksi === 'in' ? 'Pemasukan' : 'Pengeluaran';
  }

  // Logika perhitungan
  if (jenisTransaksi === 'in') {
    // Pemasukan: Tambah saldo kantong
    pocket.balance += nominal;
    recordHistory(keterangan, 'in', nominal, pocket.name);
  } else {
    // Pengeluaran: Kurangi saldo kantong
    if (pocket.balance < nominal) {
      // Peringatan jika saldo tidak cukup (tapi tetap diizinkan tembus jika dipaksa)
      if (!confirm(`Saldo di kantong ${pocket.name} tidak cukup! Tetap lanjutkan? (Saldo akan menjadi minus)`)) {
        return; // Batal simpan
      }
    }
    pocket.balance -= nominal;
    recordHistory(keterangan, 'out', nominal, pocket.name);
  }

  // Simpan dan update layar
  saveToLocalStorage();
  renderPockets();
  tutupModalTransaksi();
}

// Jalankan saat web dibuka
renderPockets();
renderHistory();

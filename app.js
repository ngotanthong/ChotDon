/* ============================================
   CHỐT ĐƠN - App Logic
   ============================================ */

// ===== SAMPLE DATA (used when Google Sheet is not configured) =====
const SAMPLE_PACKAGES = [
  { loai: 'le', ten: 'Internet 100Mbps', gia: 100000, thanh_phan: '', mo_ta: 'Cáp quang tốc độ cao', trang_thai: 'active' },
  { loai: 'le', ten: 'Internet 200Mbps', gia: 150000, thanh_phan: '', mo_ta: 'Cáp quang siêu tốc', trang_thai: 'active' },
  { loai: 'le', ten: 'Camera AI', gia: 80000, thanh_phan: '', mo_ta: '1 cam AI trong nhà', trang_thai: 'active' },
  { loai: 'le', ten: 'Camera Ngoài Trời', gia: 90000, thanh_phan: '', mo_ta: '1 cam ngoài trời', trang_thai: 'active' },
  { loai: 'le', ten: 'Mesh WiFi', gia: 50000, thanh_phan: '', mo_ta: 'Bộ phát mesh 1 thiết bị', trang_thai: 'active' },
  { loai: 'le', ten: 'Truyền hình', gia: 70000, thanh_phan: '', mo_ta: 'Gói truyền hình cơ bản', trang_thai: 'active' },
  { loai: 'combo', ten: 'Cam Canh', gia: 195000, thanh_phan: 'Internet,Camera', mo_ta: 'Internet + Camera giá ưu đãi', trang_thai: 'active' },
  { loai: 'combo', ten: 'Smart Home', gia: 250000, thanh_phan: 'Internet,Camera,Mesh WiFi', mo_ta: 'Trọn bộ nhà thông minh', trang_thai: 'active' },
  { loai: 'combo', ten: 'Gia Đình', gia: 280000, thanh_phan: 'Internet,Truyền hình,Mesh WiFi', mo_ta: 'Gói gia đình đầy đủ', trang_thai: 'active' },
];

// ===== APP STATE =====
const state = {
  currentStep: 1,
  packages: [],
  selectedPackages: [], // array of package objects
  activeTab: 'le',      // 'le' or 'combo'
  customer: {
    name: '',
    phone: '',
    address: '',
    note: ''
  },
  payment: {
    activationFee: 300000,
    discountPercent: 0,
    months: 1
  },
  config: {
    sheetUrl: 'https://script.google.com/macros/s/AKfycbwUOSm-DupBwBMUoX4Sol5VWU7pu-zODtrm0vmreRGNOYzNKeYqbdUSsJrvWnuviM7V/exec',
    activationFee: 300000
  },
  orderId: ''
};

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', init);

function init() {
  loadConfig();
  loadPackages();
  bindEvents();
  updatePriceDisplay();
}

// ===== CONFIG =====
function loadConfig() {
  try {
    const saved = localStorage.getItem('chotdon_config');
    if (saved) {
      const config = JSON.parse(saved);
      state.config = { ...state.config, ...config };
      state.payment.activationFee = state.config.activationFee;
      document.getElementById('configSheetUrl').value = state.config.sheetUrl || '';
      document.getElementById('configActivationFee').value = state.config.activationFee;
    }
  } catch (e) {
    console.warn('Failed to load config:', e);
  }
}

function saveConfig() {
  state.config.sheetUrl = document.getElementById('configSheetUrl').value.trim();
  state.config.activationFee = parseInt(document.getElementById('configActivationFee').value) || 300000;
  state.payment.activationFee = state.config.activationFee;
  localStorage.setItem('chotdon_config', JSON.stringify(state.config));
  updateFeeDisplay();
  updatePriceDisplay();
  closeConfigModal();
  showToast('Đã lưu cài đặt!', 'success');
  // Reload packages if URL is set
  if (state.config.sheetUrl) {
    loadPackages();
  }
}

// ===== LOAD PACKAGES =====
async function loadPackages() {
  if (state.config.sheetUrl) {
    try {
      const response = await fetch(state.config.sheetUrl + '?action=getPackages');
      const data = await response.json();
      if (data && data.length > 0) {
        state.packages = data.filter(p => p.trang_thai === 'active');
      } else {
        state.packages = SAMPLE_PACKAGES;
      }
    } catch (e) {
      console.warn('Failed to load from Sheet, using sample data:', e);
      state.packages = SAMPLE_PACKAGES;
      showToast('Không kết nối được Google Sheet. Dùng dữ liệu mẫu.', 'error');
    }
  } else {
    state.packages = SAMPLE_PACKAGES;
  }
  renderPackages();
}

// ===== RENDER PACKAGES =====
function renderPackages() {
  const lePackages = state.packages.filter(p => p.loai === 'le');
  const comboPackages = state.packages.filter(p => p.loai === 'combo');

  renderPackageList('packageListLe', lePackages, 'le');
  renderPackageList('packageListCombo', comboPackages, 'combo');
}

function renderPackageList(containerId, packages, type) {
  const container = document.getElementById(containerId);
  if (packages.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state__icon">📭</div>
        <div class="empty-state__text">Chưa có gói ${type === 'le' ? 'lẻ' : 'combo'} nào</div>
      </div>
    `;
    return;
  }

  container.innerHTML = packages.map((pkg, index) => {
    const isSelected = state.selectedPackages.some(sp => sp.ten === pkg.ten && sp.loai === pkg.loai);
    const components = pkg.thanh_phan ? pkg.thanh_phan.split(',').map(c => c.trim()) : [];

    return `
      <div class="package-card ${isSelected ? 'package-card--selected' : ''}" 
           data-type="${pkg.loai}" data-name="${pkg.ten}" data-price="${pkg.gia}"
           onclick="togglePackage('${pkg.loai}', '${pkg.ten.replace(/'/g, "\\'")}', ${pkg.gia})"
           id="pkg-${type}-${index}">
        ${type === 'combo' ? '<div class="package-card__savings">COMBO</div>' : ''}
        <div class="package-card__header">
          <div class="package-card__name">${pkg.ten}</div>
          <div class="package-card__check">${isSelected ? '✓' : ''}</div>
        </div>
        <div class="package-card__price">
          ${formatCurrency(pkg.gia)} <span>/tháng</span>
        </div>
        <div class="package-card__desc">${pkg.mo_ta || ''}</div>
        ${components.length > 0 ? `
          <div class="package-card__components">
            ${components.map(c => `<span class="package-card__tag">${c}</span>`).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}

// ===== TOGGLE PACKAGE SELECTION =====
function togglePackage(type, name, price) {
  const pkg = state.packages.find(p => p.ten === name && p.loai === type);
  if (!pkg) return;

  if (type === 'combo') {
    // Combo: toggle selection (single select within combos)
    const existingComboIndex = state.selectedPackages.findIndex(sp => sp.loai === 'combo');
    const isCurrentlySelected = existingComboIndex !== -1 && state.selectedPackages[existingComboIndex].ten === name;

    // Remove any existing combo
    state.selectedPackages = state.selectedPackages.filter(sp => sp.loai !== 'combo');

    // If wasn't selected before, add it (keep lẻ packages)
    if (!isCurrentlySelected) {
      state.selectedPackages.push(pkg);
    }
  } else {
    // Lẻ: toggle multi-select (keep combo packages)
    const existingIndex = state.selectedPackages.findIndex(sp => sp.ten === name && sp.loai === type);
    if (existingIndex !== -1) {
      state.selectedPackages.splice(existingIndex, 1);
    } else {
      state.selectedPackages.push(pkg);
    }
  }

  renderPackages();
  renderSelectedSummary();
  updatePriceDisplay();
}

function renderSelectedSummary() {
  const container = document.getElementById('selectedSummary');
  const items = document.getElementById('selectedItems');

  if (state.selectedPackages.length === 0) {
    container.classList.add('hidden');
    return;
  }

  container.classList.remove('hidden');
  items.innerHTML = state.selectedPackages.map(pkg => `
    <div class="selected-summary__item">
      <span class="selected-summary__item-name">${pkg.loai === 'combo' ? '🎁 ' : ''}${pkg.ten}</span>
      <span class="selected-summary__item-price">${formatCurrency(pkg.gia)}/th</span>
    </div>
  `).join('');
}

// ===== CALCULATE TOTALS =====
function getMonthlyFee() {
  return state.selectedPackages.reduce((sum, pkg) => sum + pkg.gia, 0);
}

function getDiscountedActivationFee() {
  const discount = state.payment.activationFee * (state.payment.discountPercent / 100);
  return state.payment.activationFee - discount;
}

function getGrandTotal() {
  const monthlyTotal = state.payment.months === 1 ? 0 : getMonthlyFee() * state.payment.months;
  const activationFee = getDiscountedActivationFee();
  return monthlyTotal + activationFee;
}

// ===== UPDATE DISPLAYS =====
function updatePriceDisplay() {
  const monthly = getMonthlyFee();
  const total = getGrandTotal();

  // Bottom bar
  document.getElementById('bottomPrice').textContent = formatCurrency(total);

  // Step 3 displays
  document.getElementById('monthlyFeeDisplay').textContent = formatCurrency(monthly);
  document.getElementById('monthsDisplay').textContent = state.payment.months + ' tháng' + (state.payment.months === 12 ? ' (Tặng 1 tháng)' : '');
  const monthlyTotal = state.payment.months === 1 ? 0 : (monthly * state.payment.months);
  document.getElementById('totalSubscription').textContent = formatCurrency(monthlyTotal);
  document.getElementById('grandTotal').textContent = formatCurrency(total);

  updateFeeDisplay();
  updateNextButton();
}

function updateFeeDisplay() {
  const fee = state.payment.activationFee;
  const discountAmount = fee * (state.payment.discountPercent / 100);
  const actual = fee - discountAmount;

  document.getElementById('originalFee').textContent = formatCurrency(fee);
  document.getElementById('discountAmount').textContent = '-' + formatCurrency(discountAmount);
  document.getElementById('actualFee').textContent = formatCurrency(actual);
  document.getElementById('activationFeeDisplay').textContent = formatCurrency(actual);
  document.getElementById('discountDisplay').textContent = state.payment.discountPercent + '%';
}

function updateNextButton() {
  const btnNext = document.getElementById('btnNext');
  const bottomBar = document.getElementById('bottomBar');

  if (state.currentStep === 4) {
    bottomBar.classList.add('hidden');
    return;
  }

  bottomBar.classList.remove('hidden');

  switch (state.currentStep) {
    case 1:
      btnNext.textContent = 'Tiếp tục →';
      btnNext.disabled = state.selectedPackages.length === 0;
      break;
    case 2:
      btnNext.textContent = 'Tiếp tục →';
      btnNext.disabled = false;
      break;
    case 3:
      btnNext.textContent = 'Xem tóm tắt →';
      btnNext.disabled = false;
      break;
  }
}

// ===== STEP NAVIGATION =====
function goToStep(step) {
  if (step < 1 || step > 4) return;

  // Validation before moving forward
  if (step > state.currentStep) {
    if (state.currentStep === 1 && state.selectedPackages.length === 0) {
      showToast('Vui lòng chọn ít nhất 1 gói cước', 'error');
      return;
    }
    if (state.currentStep === 2) {
      const name = document.getElementById('customerName').value.trim();
      const phone = document.getElementById('customerPhone').value.trim();
      const address = document.getElementById('customerAddress').value.trim();

      if (!name || !phone || !address) {
        showToast('Vui lòng điền đầy đủ thông tin bắt buộc', 'error');
        return;
      }

      state.customer.name = name;
      state.customer.phone = phone;
      state.customer.address = address;
      state.customer.note = document.getElementById('customerNote').value.trim();
    }
  }

  // Generate order ID when reaching step 4
  if (step === 4 && !state.orderId) {
    state.orderId = generateOrderId();
  }

  state.currentStep = step;

  // Update panels
  document.querySelectorAll('.step-panel').forEach(panel => {
    panel.classList.remove('step-panel--active');
  });
  document.getElementById('step' + step).classList.add('step-panel--active');

  // Update progress dots
  document.querySelectorAll('.progress__dot').forEach(dot => {
    const dotStep = parseInt(dot.dataset.step);
    dot.classList.remove('progress__dot--active', 'progress__dot--completed');
    if (dotStep === step) {
      dot.classList.add('progress__dot--active');
    } else if (dotStep < step) {
      dot.classList.add('progress__dot--completed');
      dot.textContent = '✓';
    } else {
      dot.textContent = dotStep;
    }
  });

  // Update progress lines
  for (let i = 1; i <= 3; i++) {
    const line = document.getElementById(`line-${i}-${i + 1}`);
    if (line) {
      line.classList.toggle('progress__line--active', i < step);
    }
  }

  // Fill receipt on step 4
  if (step === 4) {
    fillReceipt();
  }

  updateNextButton();
  updatePriceDisplay();

  // Scroll to top
  document.getElementById('mainContent').scrollTop = 0;
  window.scrollTo(0, 0);
}

// ===== FILL RECEIPT =====
function fillReceipt() {
  const monthly = getMonthlyFee();
  const activationFee = state.payment.activationFee;
  const discountAmount = activationFee * (state.payment.discountPercent / 100);
  const actualFee = activationFee - discountAmount;
  const total = getGrandTotal();

  document.getElementById('receiptOrderId').textContent = state.orderId;
  document.getElementById('receiptName').textContent = state.customer.name;
  document.getElementById('receiptPhone').textContent = state.customer.phone;
  document.getElementById('receiptAddress').textContent = state.customer.address;

  // Packages
  const pkgContainer = document.getElementById('receiptPackages');
  pkgContainer.innerHTML = state.selectedPackages.map(pkg => `
    <div class="receipt__row">
      <span class="receipt__label">${pkg.loai === 'combo' ? '🎁 ' : ''}${pkg.ten}</span>
      <span class="receipt__value">${formatCurrency(pkg.gia)}/th</span>
    </div>
    ${pkg.thanh_phan ? `<div style="font-size:0.75rem; color:var(--text-tertiary); text-align:left; margin-top:-4px; margin-bottom:8px;">↳ ${pkg.thanh_phan}</div>` : ''}
  `).join('');

  // Payment
  document.getElementById('receiptMonthly').textContent = formatCurrency(monthly);
  document.getElementById('receiptPeriod').textContent = state.payment.months + ' tháng' + (state.payment.months === 12 ? ' (Tặng 1 tháng)' : '');
  const monthlyTotal = state.payment.months === 1 ? 0 : (monthly * state.payment.months);
  document.getElementById('receiptSubTotal').textContent = formatCurrency(monthlyTotal);
  document.getElementById('receiptActivation').textContent = formatCurrency(activationFee);

  if (state.payment.discountPercent > 0) {
    document.getElementById('receiptDiscountRow').style.display = 'flex';
    document.getElementById('receiptDiscount').textContent = '-' + formatCurrency(discountAmount) + ' (' + state.payment.discountPercent + '%)';
  } else {
    document.getElementById('receiptDiscountRow').style.display = 'none';
  }

  document.getElementById('receiptTotal').textContent = formatCurrency(total);

  // Note
  if (state.customer.note) {
    document.getElementById('receiptNoteSection').style.display = 'block';
    document.getElementById('receiptNote').textContent = state.customer.note;
  } else {
    document.getElementById('receiptNoteSection').style.display = 'none';
  }

  // Date
  document.getElementById('receiptDate').textContent = new Date().toLocaleDateString('vi-VN', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit'
  });
}

// ===== SCREENSHOT =====
async function takeScreenshot() {
  const receipt = document.getElementById('receiptCard');
  try {
    showToast('Đang tạo ảnh...', 'success');
    
    // Create 9:16 container (e.g. 540x960)
    const wrapper = document.createElement('div');
    const targetWidth = 540; 
    const targetHeight = 960; 

    wrapper.style.width = targetWidth + 'px';
    wrapper.style.height = targetHeight + 'px';
    wrapper.style.background = 'linear-gradient(135deg, hsl(220, 35%, 8%) 0%, hsl(260, 30%, 12%) 50%, hsl(220, 35%, 10%) 100%)';
    wrapper.style.display = 'flex';
    wrapper.style.alignItems = 'center';
    wrapper.style.justifyContent = 'center';
    wrapper.style.padding = '24px';
    wrapper.style.position = 'fixed';
    wrapper.style.top = '-9999px';
    wrapper.style.left = '-9999px';
    wrapper.style.boxSizing = 'border-box';
    
    const clone = receipt.cloneNode(true);
    clone.style.width = '100%';
    clone.style.maxWidth = '420px';
    clone.style.margin = '0';
    clone.style.backgroundColor = '#1a1f2e'; // Fallback solid background for html2canvas
    clone.style.border = '1px solid hsla(220, 50%, 50%, 0.15)';
    clone.style.borderRadius = '20px';
    
    wrapper.appendChild(clone);
    document.body.appendChild(wrapper);

    // Auto scale if receipt is too tall
    const cloneHeight = clone.offsetHeight;
    if (cloneHeight > (targetHeight - 48)) {
       const scaleRatio = (targetHeight - 48) / cloneHeight;
       clone.style.transform = `scale(${scaleRatio})`;
       clone.style.transformOrigin = 'center center';
    }

    const canvas = await html2canvas(wrapper, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#1a1a2e'
    });

    document.body.removeChild(wrapper);

    // Convert to blob and download
    canvas.toBlob(function(blob) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `don-hang-${state.orderId}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Đã tạo ảnh tóm tắt!', 'success');
    }, 'image/png');
  } catch (e) {
    console.error('Screenshot error:', e);
    showToast('Lỗi khi tạo ảnh. Hãy chụp màn hình thủ công.', 'error');
  }
}

// ===== SHARE LINK =====
function createShareLink() {
  const data = {
    id: state.orderId,
    n: state.customer.name,
    p: state.customer.phone,
    a: state.customer.address,
    pk: state.selectedPackages.map(p => ({ t: p.ten, g: p.gia, l: p.loai, tp: p.thanh_phan })),
    m: state.payment.months,
    af: state.payment.activationFee,
    dp: state.payment.discountPercent,
    nt: state.customer.note,
    dt: new Date().toISOString()
  };

  const encoded = btoa(encodeURIComponent(JSON.stringify(data)));
  const baseUrl = window.location.href.replace('index.html', '').replace(/\/$/, '');
  const shareUrl = baseUrl + '/view.html?d=' + encoded;

  // Copy to clipboard
  navigator.clipboard.writeText(shareUrl).then(() => {
    showToast('Đã copy link chia sẻ!', 'success');
  }).catch(() => {
    // Fallback
    const input = document.createElement('input');
    input.value = shareUrl;
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    document.body.removeChild(input);
    showToast('Đã copy link chia sẻ!', 'success');
  });
}

// ===== SAVE ORDER TO GOOGLE SHEET =====
async function saveOrder() {
  const btnConfirm = document.getElementById('btnConfirm');
  const originalContent = btnConfirm.innerHTML;

  btnConfirm.innerHTML = '<div class="spinner"></div> Đang lưu...';
  btnConfirm.disabled = true;

  const orderData = {
    action: 'saveOrder',
    ma_don: state.orderId,
    ngay_tao: new Date().toISOString(),
    ten_khach: state.customer.name,
    sdt_khach: state.customer.phone,
    dia_chi: state.customer.address,
    goi_cuoc: JSON.stringify(state.selectedPackages.map(p => ({ ten: p.ten, gia: p.gia, loai: p.loai, thanh_phan: p.thanh_phan }))),
    cuoc_thang: getMonthlyFee(),
    so_thang: state.payment.months,
    phi_hoa_mang: state.payment.activationFee,
    giam_gia_hoa_mang: state.payment.discountPercent,
    phi_hoa_mang_thuc: getDiscountedActivationFee(),
    tong_tien: getGrandTotal(),
    ghi_chu: state.customer.note
  };

  if (!state.config.sheetUrl) {
    // No Sheet URL configured, show success anyway
    setTimeout(() => {
      btnConfirm.innerHTML = '✅ Đã Lưu!';
      showToast('⚠️ Chưa cài đặt Google Sheet. Đơn chỉ lưu local.', 'error');
      saveOrderLocal(orderData);
      setTimeout(() => {
        btnConfirm.innerHTML = originalContent;
        btnConfirm.disabled = false;
      }, 3000);
    }, 800);
    return;
  }

  try {
    const response = await fetch(state.config.sheetUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderData)
    });

    btnConfirm.innerHTML = '✅ Đã Lưu!';
    showToast('Đơn hàng đã được lưu vào Google Sheet!', 'success');
    saveOrderLocal(orderData);
  } catch (e) {
    console.error('Save order error:', e);
    btnConfirm.innerHTML = originalContent;
    btnConfirm.disabled = false;
    showToast('Lỗi khi lưu đơn. Vui lòng thử lại.', 'error');
    saveOrderLocal(orderData);
  }
}

function saveOrderLocal(orderData) {
  try {
    const orders = JSON.parse(localStorage.getItem('chotdon_orders') || '[]');
    orders.push(orderData);
    localStorage.setItem('chotdon_orders', JSON.stringify(orders));
  } catch (e) {
    console.warn('Failed to save order locally:', e);
  }
}

// ===== EVENT BINDINGS =====
function bindEvents() {
  // Next/Prev navigation
  document.getElementById('btnNext').addEventListener('click', () => {
    if (state.currentStep < 4) {
      goToStep(state.currentStep + 1);
    }
  });

  // Back navigation via progress dots
  document.querySelectorAll('.progress__dot').forEach(dot => {
    dot.addEventListener('click', () => {
      const step = parseInt(dot.dataset.step);
      if (step < state.currentStep) {
        goToStep(step);
      }
    });
  });

  // Tab switching
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const tabId = tab.dataset.tab;
      state.activeTab = tabId;

      document.querySelectorAll('.tab').forEach(t => t.classList.remove('tab--active'));
      tab.classList.add('tab--active');

      document.getElementById('packageListLe').classList.toggle('hidden', tabId !== 'le');
      document.getElementById('packageListCombo').classList.toggle('hidden', tabId !== 'combo');
    });
  });

  // Discount slider
  document.getElementById('discountSlider').addEventListener('input', (e) => {
    state.payment.discountPercent = parseInt(e.target.value);
    updateFeeDisplay();
    updatePriceDisplay();
  });

  // Period chips
  document.querySelectorAll('.period-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.period-chip').forEach(c => c.classList.remove('period-chip--active'));
      chip.classList.add('period-chip--active');
      state.payment.months = parseInt(chip.dataset.months);
      updatePriceDisplay();
    });
  });

  // Screenshot
  document.getElementById('btnScreenshot').addEventListener('click', takeScreenshot);

  // Share link
  document.getElementById('btnShareLink').addEventListener('click', createShareLink);

  // Confirm order
  document.getElementById('btnConfirm').addEventListener('click', saveOrder);

  // Config modal
  document.getElementById('btnConfig').addEventListener('click', openConfigModal);
  document.getElementById('configOverlay').addEventListener('click', closeConfigModal);
  document.getElementById('btnConfigCancel').addEventListener('click', closeConfigModal);
  document.getElementById('btnConfigSave').addEventListener('click', saveConfig);

  // Ripple effect on buttons
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn');
    if (!btn) return;

    const ripple = document.createElement('span');
    ripple.classList.add('ripple');
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
    ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';
    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
  });
}

// ===== CONFIG MODAL =====
function openConfigModal() {
  document.getElementById('configSheetUrl').value = state.config.sheetUrl || '';
  document.getElementById('configActivationFee').value = state.config.activationFee;
  document.getElementById('configModal').classList.add('config-modal--active');
}

function closeConfigModal() {
  document.getElementById('configModal').classList.remove('config-modal--active');
}

// ===== UTILITIES =====
function formatCurrency(amount) {
  return new Intl.NumberFormat('vi-VN').format(amount) + 'đ';
}

function generateOrderId() {
  const now = new Date();
  const date = now.getFullYear().toString() +
    (now.getMonth() + 1).toString().padStart(2, '0') +
    now.getDate().toString().padStart(2, '0');
  const rand = Math.floor(Math.random() * 999).toString().padStart(3, '0');
  return 'DH-' + date + '-' + rand;
}

function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  const icon = document.getElementById('toastIcon');
  const msg = document.getElementById('toastMessage');

  toast.classList.remove('toast--success', 'toast--error');
  toast.classList.add(type === 'success' ? 'toast--success' : 'toast--error');
  icon.textContent = type === 'success' ? '✅' : '⚠️';
  msg.textContent = message;
  toast.classList.add('toast--visible');

  setTimeout(() => {
    toast.classList.remove('toast--visible');
  }, 3000);
}

// ===== NEW ORDER =====
function resetOrder() {
  state.selectedPackages = [];
  state.customer = { name: '', phone: '', address: '', note: '' };
  state.payment.discountPercent = 0;
  state.payment.months = 1;
  state.orderId = '';

  document.getElementById('customerName').value = '';
  document.getElementById('customerPhone').value = '';
  document.getElementById('customerAddress').value = '';
  document.getElementById('customerNote').value = '';
  document.getElementById('discountSlider').value = 0;

  document.querySelectorAll('.period-chip').forEach((c, i) => {
    c.classList.toggle('period-chip--active', i === 0);
  });

  renderPackages();
  renderSelectedSummary();
  goToStep(1);
}

/**
 * ============================================
 * CHỐT ĐƠN - Google Apps Script
 * ============================================
 * 
 * HƯỚNG DẪN SỬ DỤNG:
 * 1. Mở Google Sheet → Extensions → Apps Script
 * 2. Xoá code mặc định, paste toàn bộ code này vào
 * 3. Lưu (Ctrl+S)
 * 4. Deploy → New deployment → Web App
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy URL và dán vào Cài Đặt trên web Chốt Đơn
 */

// ===== GET: Trả về danh sách gói cước =====
function doGet(e) {
  try {
    var action = e.parameter.action || 'getPackages';
    
    if (action === 'getPackages') {
      return getPackages();
    }
    
    return ContentService
      .createTextOutput(JSON.stringify({ error: 'Unknown action' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// ===== POST: Lưu đơn hàng =====
function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    
    if (data.action === 'saveOrder') {
      return saveOrder(data);
    }
    
    return ContentService
      .createTextOutput(JSON.stringify({ error: 'Unknown action' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// ===== Lấy danh sách gói cước từ sheet GoiCuoc =====
function getPackages() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('GoiCuoc');
  
  if (!sheet) {
    return ContentService
      .createTextOutput(JSON.stringify([]))
      .setMimeType(ContentService.MimeType.JSON);
  }
  
  var data = sheet.getDataRange().getValues();
  var headers = data[0]; // Dòng 1 là header
  var packages = [];
  
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (!row[0]) continue; // Bỏ dòng trống
    
    var pkg = {};
    for (var j = 0; j < headers.length; j++) {
      pkg[headers[j]] = row[j];
    }
    packages.push(pkg);
  }
  
  return ContentService
    .createTextOutput(JSON.stringify(packages))
    .setMimeType(ContentService.MimeType.JSON);
}

// ===== Lưu đơn hàng vào sheet DonHang =====
function saveOrder(data) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('DonHang');
  
  // Tạo sheet DonHang nếu chưa có
  if (!sheet) {
    sheet = ss.insertSheet('DonHang');
    // Thêm header
    sheet.appendRow([
      'Mã đơn',
      'Ngày tạo',
      'Tên khách',
      'SĐT',
      'Địa chỉ',
      'Gói cước',
      'Cước/tháng',
      'Số tháng',
      'Phí hoà mạng',
      'Giảm giá HM (%)',
      'Phí HM thực thu',
      'Tổng tiền',
      'Ghi chú'
    ]);
    
    // Format header
    var headerRange = sheet.getRange(1, 1, 1, 13);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#4285f4');
    headerRange.setFontColor('white');
    sheet.setFrozenRows(1);
  }
  
  // Thêm dòng dữ liệu
  sheet.appendRow([
    data.ma_don || '',
    data.ngay_tao ? new Date(data.ngay_tao) : new Date(),
    data.ten_khach || '',
    data.sdt_khach || '',
    data.dia_chi || '',
    data.goi_cuoc || '',
    data.cuoc_thang || 0,
    data.so_thang || 1,
    data.phi_hoa_mang || 0,
    data.giam_gia_hoa_mang || 0,
    data.phi_hoa_mang_thuc || 0,
    data.tong_tien || 0,
    data.ghi_chu || ''
  ]);
  
  // Format cột tiền
  var lastRow = sheet.getLastRow();
  sheet.getRange(lastRow, 7).setNumberFormat('#,##0');
  sheet.getRange(lastRow, 9).setNumberFormat('#,##0');
  sheet.getRange(lastRow, 11).setNumberFormat('#,##0');
  sheet.getRange(lastRow, 12).setNumberFormat('#,##0');
  
  return ContentService
    .createTextOutput(JSON.stringify({ 
      success: true, 
      orderId: data.ma_don,
      message: 'Đơn hàng đã được lưu thành công!'
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

// ===== Hàm tạo sheet GoiCuoc với dữ liệu mẫu =====
function setupGoiCuocSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('GoiCuoc');
  
  if (!sheet) {
    sheet = ss.insertSheet('GoiCuoc');
  } else {
    sheet.clear();
  }
  
  // Header
  var headers = ['loai', 'ten', 'gia', 'thanh_phan', 'mo_ta', 'trang_thai'];
  sheet.appendRow(headers);
  
  // Dữ liệu mẫu
  var sampleData = [
    ['le', 'Internet 100Mbps', 100000, '', 'Cáp quang tốc độ cao', 'active'],
    ['le', 'Internet 200Mbps', 150000, '', 'Cáp quang siêu tốc', 'active'],
    ['le', 'Camera AI', 80000, '', '1 cam AI trong nhà', 'active'],
    ['le', 'Camera Ngoài Trời', 90000, '', '1 cam ngoài trời', 'active'],
    ['le', 'Mesh WiFi', 50000, '', 'Bộ phát mesh 1 thiết bị', 'active'],
    ['le', 'Truyền hình', 70000, '', 'Gói truyền hình cơ bản', 'active'],
    ['combo', 'Cam Canh', 195000, 'Internet,Camera', 'Internet + Camera giá ưu đãi', 'active'],
    ['combo', 'Smart Home', 250000, 'Internet,Camera,Mesh WiFi', 'Trọn bộ nhà thông minh', 'active'],
    ['combo', 'Gia Đình', 280000, 'Internet,Truyền hình,Mesh WiFi', 'Gói gia đình đầy đủ', 'active']
  ];
  
  for (var i = 0; i < sampleData.length; i++) {
    sheet.appendRow(sampleData[i]);
  }
  
  // Format
  var headerRange = sheet.getRange(1, 1, 1, 6);
  headerRange.setFontWeight('bold');
  headerRange.setBackground('#4285f4');
  headerRange.setFontColor('white');
  sheet.setFrozenRows(1);
  
  // Format cột giá
  sheet.getRange(2, 3, sampleData.length, 1).setNumberFormat('#,##0');
  
  // Auto-resize columns
  for (var c = 1; c <= 6; c++) {
    sheet.autoResizeColumn(c);
  }
  
  SpreadsheetApp.getUi().alert('✅ Sheet GoiCuoc đã được tạo với dữ liệu mẫu!');
}

// ==================== HỆ THỐNG DỮ LIỆU GỐC ====================
let employees = JSON.parse(localStorage.getItem('employees')) || [
    { id: 1, msnv: "AD001", fullName: "Admin", username: "admin", password: "zaq2026", role: "admin", position: "Quản trị viên", department: "Ban lãnh đạo", directManager: "", machineName: "" },
    { id: 2, msnv: "MG001", fullName: "Quản lý B", username: "MG001", password: "zaq2026", role: "manager", position: "Trưởng phòng Kỹ thuật", department: "Kỹ thuật", directManager: "Quản lý B", machineName: "" },
    { id: 3, msnv: "MG002", fullName: "Quản lý D", username: "MG002", password: "zaq2026", role: "manager", position: "Trưởng phòng Kinh doanh", department: "Kinh doanh", directManager: "Quản lý D", machineName: "" },
    { id: 4, msnv: "TK001", fullName: "Chấm công", username: "TK001", password: "zaq2026", role: "timekeeper", position: "Nhân viên chấm công", department: "Hành chính", directManager: "", machineName: "" },
    { id: 5, msnv: "NV001", fullName: "Nguyễn Văn A", username: "userA", password: "123", role: "user", position: "Kỹ sư", department: "Kỹ thuật", directManager: "Quản lý B", machineName: "Máy A01", timekeeperAssigned: "TK001" },
    { id: 6, msnv: "NV002", fullName: "Trần Thị C", username: "userC", password: "123", role: "user", position: "Chuyên viên", department: "Kinh doanh", directManager: "Quản lý D", machineName: "Máy B02", timekeeperAssigned: "TK001" },
    { id: 7, msnv: "NV003", fullName: "Lê Văn E", username: "userE", password: "123", role: "user", position: "Kỹ sư QA", department: "Kỹ thuật", directManager: "Quản lý B", machineName: "Máy A02", timekeeperAssigned: "TK001" }
];

let attendances = JSON.parse(localStorage.getItem('attendances')) || [];
let requests = JSON.parse(localStorage.getItem('requests')) || [
    { id: 1715832000000, requester: "Nguyễn Văn A", requesterId: "NV001", requesterManager: "Quản lý B", type: "off", leaveType: "PN", leaveHours: "8", leaveCode: "8PN", startTime: "2026-05-14 06:00:00", endTime: "2026-05-14 14:00:00", reason: "Nghỉ phép năm giải quyết việc riêng", replacement: "Lê Văn E", status: "approved", approvedBy: "Quản lý B" },
    { id: 1715832100000, requester: "Nguyễn Văn A", requesterId: "NV001", requesterManager: "Quản lý B", type: "compensatory", startTime: "2026-05-12 08:00:00", endTime: "2026-05-12 08:00:00", reason: "Quên quẹt thẻ vân tay đầu ca 1", status: "approved", approvedBy: "Quản lý B" }
];
let leaveTypes = JSON.parse(localStorage.getItem('leaveTypes')) || [
    { code: "PN", name: "Phép năm" },
    { code: "VR", name: "Việc riêng" },
    { code: "TS", name: "Thai sản" },
    { code: "B", name: "Bệnh" }
];
let attendanceErrors = JSON.parse(localStorage.getItem('attendanceErrors')) || [];

let globalChoiceMsnv = null;
let globalChoiceDate = null;
let globalChoiceStatus = null;
let currentUser = null, currentBoothEmployee = null, currentLeaveReq = null, tempData = {};

// ==================== ĐỐI CHIẾU LẤY ĐƠN XIN NGHỈ MỚI NHẤT TRÙNG NGÀY ====================
function syncLatestLeaveToAttendance() {
    let approvedLeaves = requests.filter(r => r.type === 'off' && r.status === 'approved');
    approvedLeaves.sort((a, b) => a.id - b.id);
    
    approvedLeaves.forEach(req => {
        let dateKey = req.startTime.split(' ')[0];
        let val = req.leaveCode || '8PN';
        let idx = attendances.findIndex(a => a.msnv === req.requesterId && a.date === dateKey);
        
        if(idx !== -1) {
            attendances[idx].status = val; 
        } else {
            attendances.push({ 
                msnv: req.requesterId, 
                date: dateKey, 
                status: val, 
                recordedBy: req.approvedBy || 'system', 
                recordedAt: new Date(req.id).toISOString() 
            });
        }
    });
}

function saveData() {
    syncLatestLeaveToAttendance(); 
    localStorage.setItem('employees', JSON.stringify(employees));
    localStorage.setItem('attendances', JSON.stringify(attendances));
    localStorage.setItem('requests', JSON.stringify(requests));
    localStorage.setItem('attendanceErrors', JSON.stringify(attendanceErrors));
    localStorage.setItem('leaveTypes', JSON.stringify(leaveTypes));
}

function loadData() {
    let e = localStorage.getItem('employees'), a = localStorage.getItem('attendances'), r = localStorage.getItem('requests'), ae = localStorage.getItem('attendanceErrors');
    if(e) employees = JSON.parse(e); 
    if(a) attendances = JSON.parse(a); 
    if(r) requests = JSON.parse(r); 
    if(ae) attendanceErrors = JSON.parse(ae);
    syncLatestLeaveToAttendance(); 
    let lt = localStorage.getItem('leaveTypes');
if(lt) leaveTypes = JSON.parse(lt);
}

// ==================== PHÂN HỆ ĐĂNG NHẬP HỆ THỐNG ====================
function handleLogin() {
    loadData();
    let u = document.getElementById('loginUsername').value, p = document.getElementById('loginPassword').value, r = document.getElementById('roleSelect').value;
    let user = employees.find(e => e.username === u && e.password === p && e.role === r);
    if(!user) { document.getElementById('loginError').innerText = 'Sai thông tin tài khoản!'; return; }
    
    currentUser = user;
    document.getElementById('loginContainer').style.display = 'none';
    document.getElementById('appContainer').style.display = 'block';
    document.getElementById('currentUser').innerText = currentUser.fullName;
    document.getElementById('currentRole').innerText = currentUser.role;
    document.querySelectorAll('.panel').forEach(p => p.style.display = 'none');
    
    if(currentUser.role === 'manager') { document.getElementById('managerPanel').style.display = 'block'; loadManagerData(); }
    if(currentUser.role === 'admin') { document.getElementById('adminPanel').style.display = 'block'; loadAdminData(); }
    if(currentUser.role === 'timekeeper') { document.getElementById('timekeeperPanel').style.display = 'block'; loadTimekeeperData(); }
    if(currentUser.role === 'user') {
        document.getElementById('userPanel').style.display = 'block';
        const now = new Date();
        document.getElementById('userMonth').innerText = now.getMonth() + 1;
        document.getElementById('userYear').innerText = now.getFullYear();
        refreshActiveUserCalendars();
    }
}

function logout() { 
    currentUser = null; 
    currentBoothEmployee = null; 
    
    // GIẢI PHÁP PHÒNG VỆ: Ép tất cả các panel phân hệ ẩn đi lập tức để tránh lộ giao diện cũ
    document.querySelectorAll('.panel').forEach(p => p.style.display = 'none');
    
    // Ẩn container chính và hiện lại màn hình đăng nhập bên ngoài
    document.getElementById('appContainer').style.display = 'none'; 
    document.getElementById('loginContainer').style.display = 'block'; 
}   function showBoothUI() { document.getElementById('loginContainer').style.display = 'none'; document.getElementById('boothContainer').style.display = 'block'; document.getElementById('boothStep1').style.display = 'block'; document.getElementById('boothStep2').style.display = 'none'; }
function hideBoothUI() { document.getElementById('boothContainer').style.display = 'none'; document.getElementById('loginContainer').style.display = 'block'; }

function checkEmployee() { 
    let msnv = document.getElementById('boothMSNV').value.trim().toUpperCase(); 
    let e = employees.find(emp => emp.msnv === msnv); 
    if(!e){ document.getElementById('boothError').innerText = '❌ Mã số nhân viên không tồn tại!'; return; } 
    
    currentBoothEmployee = e; 
    document.getElementById('boothEmployeeName').innerText = e.fullName; 
    document.getElementById('boothStep1').style.display = 'none'; 
    document.getElementById('boothStep2').style.display = 'block'; 
    
    refreshActiveUserCalendars();
}

// ==================== TÍNH TOÁN CARD THỐNG KÊ NỔI LÊN ====================
function renderStatsHighlight(msnv, targetContainerId) {
    const userRequests = requests.filter(r => r.requesterId === msnv && r.status === 'approved');
    const countCompensatory = userRequests.filter(r => r.type === 'compensatory').length;
    const countLeave = userRequests.filter(r => r.type === 'off').length;
    
    document.getElementById(targetContainerId).innerHTML = `
        <div class="stat-box-highlight orange-theme">
            <div class="count-num">${countCompensatory}</div>
            <div class="label-text">🔄 ĐÃ XIN BÙ THẺ THÀNH CÔNG</div>
        </div>
        <div class="stat-box-highlight green-theme">
            <div class="count-num">${countLeave}</div>
            <div class="label-text">📅 ĐÃ NGHỈ PHÉP THÀNH CÔNG</div>
        </div>
    `;
}

// ==================== HÀM VẼ LỊCH LƯỚI GRID Ô VUÔNG MÁY TÍNH ====================
function renderPCStyleCalendar(msnv, gridContainerId) {
    const now = new Date(); const year = now.getFullYear(); const month = now.getMonth() + 1;
    const daysInMonth = new Date(year, month, 0).getDate();
    let firstDayIndex = new Date(year, month - 1, 1).getDay();
    let adjustedFirstDay = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
    
    let htmlMarkup = `<div class="calendar-grid-box">`;
    const weekdays = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật'];
    weekdays.forEach(day => { htmlMarkup += `<div class="calendar-grid-header">${day}</div>`; });
    
    for(let i = 0; i < adjustedFirstDay; i++) { htmlMarkup += `<div class="calendar-grid-cell status-empty"></div>`; }
    
    for(let d = 1; d <= daysInMonth; d++) {
        const date = `${year}-${String(month).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
        let att = attendances.find(a => a.msnv === msnv && a.date === date);
        let status = att ? att.status : '---';
        
        let errRecord = attendanceErrors.find(err => err.msnv === msnv && err.date === date);
        if(errRecord) status = errRecord.error;
        
        let cellClass = "calendar-grid-cell";
        if(status.includes('Thiếu') || status.includes('lỗi') || status === 'Nghỉ') {
            cellClass += " status-error";
        } else if(status !== '---') {
            cellClass += " status-ok";
        }
        
        htmlMarkup += `
            <div class="${cellClass}" onclick="openActionChoicePopup('${msnv}', '${date}', '${status}')">
                <span class="day-num">${d}</span>
                <span class="day-status">${status}</span>
            </div>
        `;
    }
    htmlMarkup += `</div>`;
    document.getElementById(gridContainerId).innerHTML = htmlMarkup;
}

// ==================== POPUP LỰA CHỌN HÌNH THỨC MỚI KHỬ PHÈN ====================
function openActionChoicePopup(msnv, date, currentStatus) {
    globalChoiceMsnv = msnv; globalChoiceDate = date; globalChoiceStatus = currentStatus;
    document.getElementById('choicePopupDate').innerText = date;
    document.getElementById('actionChoicePopup').style.display = 'block';
    document.getElementById('popupOverlay').style.display = 'block';
}

function closeActionChoicePopup() {
    document.getElementById('actionChoicePopup').style.display = 'none';
    document.getElementById('popupOverlay').style.display = 'none';
}

function selectActionChoice(type) {
    closeActionChoicePopup();
    if(type === 'compensatory') {
        let emp = employees.find(e => e.msnv === globalChoiceMsnv);
        if(!emp) return;
        
        document.getElementById('popupCompEmployeeName').innerText = `${globalChoiceMsnv} - ${emp.fullName}`;
        document.getElementById('popupCompDate').innerText = globalChoiceDate;
        document.getElementById('popupCompTime').value = "08:00"; 
        document.getElementById('popupCompReason').value = "";      
        
        document.getElementById('compensatoryPopup').style.display = 'block';
        document.getElementById('popupOverlay').style.display = 'block';
    }
    else if(type === 'leave') {
        let emp = employees.find(e => e.msnv === globalChoiceMsnv);
        currentLeaveReq = { msnv: globalChoiceMsnv, date: globalChoiceDate, name: emp.fullName, input: null };
        document.getElementById('popupEmployeeName').innerText = `${globalChoiceMsnv} - ${emp.fullName}`;
        document.getElementById('popupDate').innerText = globalChoiceDate;
        document.getElementById('popupShift').value = "1";
        updateShiftTimes();
        updateLeaveTypeDropdown();
        document.getElementById('leavePopup').style.display = 'block';
        document.getElementById('popupOverlay').style.display = 'block';
    }
}

function refreshActiveUserCalendars() {
    loadData();
    if(currentUser && currentUser.role === 'user') {
        renderStatsHighlight(currentUser.msnv, 'userStatsHighlight');
        renderPCStyleCalendar(currentUser.msnv, 'userCalendarGrid');
    }
    if(currentBoothEmployee) {
        renderStatsHighlight(currentBoothEmployee.msnv, 'boothStatsHighlight');
        renderPCStyleCalendar(currentBoothEmployee.msnv, 'boothCalendarGrid');
    }
}

function updateShiftTimes() {
    const shift = document.getElementById('popupShift').value;
    const startInput = document.getElementById('popupStartTime');
    const endInput = document.getElementById('popupEndTime');
    if (shift === "1") { startInput.value = "06:00"; endInput.value = "14:00"; } 
    else if (shift === "2") { startInput.value = "14:00"; endInput.value = "22:00"; } 
    else if (shift === "3") { startInput.value = "22:00"; endInput.value = "06:00"; }
    startInput.readOnly = false; endInput.readOnly = false;
    recalculateHours();
}

function recalculateHours() {
    const start = document.getElementById('popupStartTime').value;
    const end = document.getElementById('popupEndTime').value;
    if (!start || !end) { document.getElementById('popupCalculatedHours').innerText = "0"; return 0; }
    let [sH, sM] = start.split(':').map(Number), [eH, eM] = end.split(':').map(Number);
    let startMin = sH * 60 + sM, endMin = eH * 60 + eM;
    if (endMin < startMin) endMin += 24 * 60;
    let diffHours = (endMin - startMin) / 60;
    document.getElementById('popupCalculatedHours').innerText = diffHours.toFixed(1);
    return diffHours;
}

function submitLeaveRequest() {
    let type = document.getElementById('popupLeaveType').value, start = document.getElementById('popupStartTime').value, end = document.getElementById('popupEndTime').value, reason = document.getElementById('popupReason').value, rep = document.getElementById('popupReplacement').value;
    if(!start || !end || !reason){ alert('Vui lòng nhập lý do đơn nghỉ!'); return; }
    
    let emp = employees.find(e => e.msnv === currentLeaveReq.msnv);
    let hours = recalculateHours();
    let hoursFormatted = hours % 1 === 0 ? hours.toFixed(0) : hours.toFixed(1);
    let code = `${hoursFormatted}${type}`;
    
    let isManager = currentUser && currentUser.role === 'manager';
    requests.push({ 
        id: Date.now(), requester: emp.fullName, requesterId: emp.msnv, requesterManager: emp.directManager || currentUser.fullName, 
        type: 'off', leaveType: type, leaveHours: hoursFormatted, leaveCode: code, startTime: `${currentLeaveReq.date} ${start}:00`, endTime: `${currentLeaveReq.date} ${end}:00`, reason, replacement: rep, 
        status: isManager ? 'approved' : 'pending', approvedBy: isManager ? currentUser.fullName : ''
    });
    
    if(isManager) {
        tempData[`${currentLeaveReq.msnv}_${currentLeaveReq.date}`] = code; 
        let idx = attendances.findIndex(a => a.msnv === currentLeaveReq.msnv && a.date === currentLeaveReq.date);
        if (idx !== -1) attendances[idx].status = code;
        else attendances.push({ msnv: currentLeaveReq.msnv, date: currentLeaveReq.date, status: code, recordedBy: currentUser.username, recordedAt: new Date().toISOString() });
    }
    
    saveData(); closeLeavePopup(); alert(isManager ? `✅ Đã duyệt đơn: ${code}` : '✅ Đã gửi đơn nghỉ phép lên hệ thống Quản lý xét duyệt!');
    refreshActiveUserCalendars();
    if(currentUser && currentUser.role === 'manager') loadManagerData();
}

function closeLeavePopup() { document.getElementById('leavePopup').style.display='none'; document.getElementById('popupOverlay').style.display='none'; }
function submitCompensatoryRequest() {
    let time = document.getElementById('popupCompTime').value;
    let reason = document.getElementById('popupCompReason').value.trim();
    let typeRadio = document.querySelector('input[name="compType"]:checked').value;
    
    if(!time || !reason) { 
        alert('⚠️ Vui lòng chọn mốc giờ và điền lý do giải trình cụ thể!'); 
        return; 
    }
    
    let emp = employees.find(e => e.msnv === globalChoiceMsnv);
    requests.push({
        id: Date.now(), 
        requester: emp.fullName, 
        requesterId: globalChoiceMsnv, 
        requesterManager: emp.directManager,
        type: 'compensatory', 
        startTime: `${globalChoiceDate} ${time}:00`, 
        endTime: `${globalChoiceDate} ${time}:00`, 
        reason: `[${typeRadio}] - ${reason}`, 
        status: 'pending'
    });
    
    saveData(); 
    closeCompensatoryPopup();
    alert('✅ Đã gửi đơn đăng ký bù quẹt thẻ lên hệ thống Quản lý xét duyệt!');
    refreshActiveUserCalendars();
}

function closeCompensatoryPopup() {
    document.getElementById('compensatoryPopup').style.display = 'none';
    document.getElementById('popupOverlay').style.display = 'none';
}
// ==================== PHÂN HỆ QUẢN LÝ (MANAGER PANEL) ====================
function loadManagerData() {
    loadData();
    let subordinates = employees.filter(e => e.role === 'user' && e.directManager && e.directManager.trim() === currentUser.fullName.trim());
    subordinates.sort((a, b) => a.fullName.localeCompare(b.fullName));
    const subordinateMsnvList = subordinates.map(e => e.msnv);
    
    const pendingLeaves = requests.filter(r => subordinateMsnvList.includes(r.requesterId) && r.status === 'pending' && r.type === 'off');
    document.getElementById('pendingLeaveList').innerHTML = pendingLeaves.map((req, idx) => `<tr>
        <td style="text-align:center;">${idx + 1}</td><td>${req.requesterId}</td><td>${req.requester}</td><td>${req.leaveType}</td><td>${req.startTime.split(' ')[0]}</td><td>${req.startTime.split(' ')[1]}</td><td>${req.endTime.split(' ')[1]}</td><td>${req.reason}</td><td>${req.replacement || '---'}</td>
        <td><button onclick="approveRequest(${req.id})" class="btn-green">Duyệt</button><button onclick="showRejectReason(${req.id})" class="btn-red">Từ chối</button></td>
    </tr>`).join('');
    
    const pendingComps = requests.filter(r => subordinateMsnvList.includes(r.requesterId) && r.status === 'pending' && r.type === 'compensatory');
    document.getElementById('pendingCompensatoryList').innerHTML = pendingComps.map((req, idx) => `<tr>
        <td style="text-align:center;">${idx + 1}</td><td>${req.requesterId}</td><td>${req.requester}</td><td>${req.startTime.split(' ')[0]}</td><td>${req.startTime.split(' ')[1]}</td><td>${req.reason}</td>
        <td><button onclick="approveRequest(${req.id})" class="btn-green">Duyệt</button><button onclick="showRejectReason(${req.id})" class="btn-red">Từ chối</button></td>
    </tr>`).join('');
    
    if(subordinates.length > 0) renderAttendanceTable(subordinates);
}

function renderAttendanceTable(subordinates) {
    const now = new Date(); const year = now.getFullYear(); const month = now.getMonth() + 1; const days = new Date(year, month, 0).getDate();
    document.getElementById('currentMonth').innerText = month; document.getElementById('currentYear').innerText = year;
    
    let headerHtml = `<th class="freeze-col col-stt">STT</th><th class="freeze-col col-msnv">MSNV</th><th class="freeze-col col-hoten">Họ tên</th><th class="freeze-col col-vitri">Vị trí</th><th class="freeze-col col-to">Tổ</th><th class="freeze-col col-may freeze-last">Tên máy</th>`;
    for(let d = 1; d <= days; d++) { headerHtml += `<th style="width: 45px; min-width: 45px; max-width: 45px;">${d}</th>`; }
    headerHtml += '<th style="width: 85px; min-width: 85px; background: #e8f0fe !important; color: #1a73e8 !important;">T.Công</th><th style="width: 85px; min-width: 85px; background: #fce8e6 !important; color: #d93025 !important;">T.Nghỉ</th>';
    document.getElementById('attendanceHeader').innerHTML = headerHtml;
    
    let bodyHtml = '';
    subordinates.forEach((e, idx) => {
        let rowHtml = `<tr><td class="freeze-col col-stt">${idx + 1}</td><td class="freeze-col col-msnv">${e.msnv}</td><td class="freeze-col col-hoten">${e.fullName}</td><td class="freeze-col col-vitri">${e.position||'NV'}</td><td class="freeze-col col-to">${e.department||'---'}</td><td class="freeze-col col-may freeze-last">${e.machineName||'---'}</td>`;
        let totalWork = 0, totalLeave = 0;
        for(let d = 1; d <= days; d++) {
            const date = `${year}-${String(month).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
            let st = tempData[`${e.msnv}_${date}`] !== undefined ? tempData[`${e.msnv}_${date}`] : (attendances.find(a => a.msnv === e.msnv && a.date === date)?.status || '');
let isDynamicLeave = leaveTypes.some(lt => st.includes(lt.code));
if(st && !isDynamicLeave && st !== 'Chờ duyệt') {
    totalWork += getWorkDays(st); 
} else if(st && isDynamicLeave) {
    totalLeave++;
}            rowHtml += `<td><input type="text" class="attendance-input" value="${st}" data-msnv="${e.msnv}" data-date="${date}" data-employee="${e.fullName}" oninput="handleInput(this)" onchange="handleChange(this)"></td>`;
        }
        rowHtml += `<td style="text-align:center; font-weight:bold; background:#fafafa;">${totalWork.toFixed(1)}</td><td style="text-align:center; font-weight:bold; background:#fafafa;">${totalLeave}</td></tr>`;
        bodyHtml += rowHtml;
    });
    document.getElementById('attendanceBody').innerHTML = bodyHtml;
}

function handleInput(inp) { 
    if(inp.value.toUpperCase() === 'V'){ 
        currentLeaveReq = { msnv:inp.dataset.msnv, date:inp.dataset.date, name:inp.dataset.employee, input:inp }; 
        document.getElementById('popupEmployeeName').innerText = `${currentLeaveReq.msnv} - ${currentLeaveReq.name}`; 
        document.getElementById('popupDate').innerText = currentLeaveReq.date; 
        document.getElementById('popupShift').value = "1"; updateShiftTimes();
        updateLeaveTypeDropdown();
        document.getElementById('leavePopup').style.display = 'block'; document.getElementById('popupOverlay').style.display = 'block'; 
        inp.value = ''; 
    } 
}

function handleChange(inp) { tempData[`${inp.dataset.msnv}_${inp.dataset.date}`] = inp.value; }

function getWorkDays(status) { 
    let m = status?.match(/^(\d+)/); 
    return m ? parseInt(m[1])/8 : (status==='Muộn'?0.5:0); 
}

function approveRequest(id) {
    const req = requests.find(r => r.id === id);
    if(req) {
        req.status = 'approved'; req.approvedBy = currentUser.fullName;
        let dateKey = req.startTime.split(' ')[0];
        let val = req.leaveCode || '8PN';
        tempData[`${req.requesterId}_${dateKey}`] = val; 
        saveData(); loadManagerData(); alert('✅ Đã phê duyệt đơn thành công!');
    }
}

function showRejectReason(id) {
    let reason = prompt('Lý do từ chối:');
    if(reason) { 
        const req = requests.find(r => r.id === id); 
        req.status = 'rejected'; req.rejectReason = reason; 
        delete tempData[`${req.requesterId}_${req.startTime.split(' ')[0]}`];
        saveData(); loadManagerData(); 
    }
}

function batchAttendanceByDay(status) {
    let date = document.getElementById('batchDate').value; if(!date) { alert('⚠️ Vui lòng chọn ngày!'); return; }
    let subs = employees.filter(e => e.role === 'user' && e.directManager && e.directManager.trim() === currentUser.fullName.trim());
    if(subs.length === 0) { alert('⚠️ Không tìm thấy nhân viên cấp dưới trực thuộc!'); return; }
    
    subs.forEach(e => { tempData[`${e.msnv}_${date}`] = status; }); 
    renderAttendanceTable(subs);
    alert(`🎯 Đã chấm hàng loạt trạng thái "${status}" cho ngày ${date}`);
}

function saveAllAttendance() {
    for(let [key,st] of Object.entries(tempData)){
        let [msnv,date] = key.split('_'); let idx = attendances.findIndex(a => a.msnv === msnv && a.date === date);
        if(idx !== -1) { if(st==='') attendances.splice(idx,1); else attendances[idx].status = st; }
        else if(st !== '') attendances.push({ msnv, date, status:st, recordedBy:currentUser.username, recordedAt:new Date().toISOString() });
    }
    tempData = {}; saveData(); alert('✅ Đã lưu thay đổi!'); loadManagerData();
}

function exportAttendanceExcel() { /* Quy chuẩn export */ }

// ==================== PHÂN HỆ THỐNG KÊ CHI TIẾT TIMEKEEPER ====================
function loadTimekeeperData() {
    document.getElementById('tkName').innerText = currentUser.fullName;
    renderTKEmployeeList(); 
    renderTKErrorList();
    renderTKLeaveList();        
    renderTKCompensatoryList(); 
}

function renderTKLeaveList() {
    const myEmployees = employees.filter(e => e.role === 'user' && e.timekeeperAssigned === currentUser.username);
    const myMsnvList = myEmployees.map(e => e.msnv);
    let approvedLeaves = requests.filter(r => r.type === 'off' && r.status === 'approved' && myMsnvList.includes(r.requesterId));
    
    const leaveMap = new Map();
    approvedLeaves.forEach(leave => {
        const key = `${leave.requesterId}_${leave.startTime.split(' ')[0]}`;
        if(!leaveMap.has(key)) leaveMap.set(key, []);
        leaveMap.get(key).push(leave);
    });
    
    let processedLeaves = [];
    leaveMap.forEach((leaves) => {
        if(leaves.length === 1) {
            processedLeaves.push({ ...leaves[0], note2: '' });
        } else {
            leaves.sort((a, b) => a.id - b.id);
            leaves.forEach((l, i) => { 
                processedLeaves.push({ ...l, note2: i === leaves.length - 1 ? 'Sửa' : 'Cũ' }); 
            });
        }
    });
    
    const tbody = document.getElementById('tkLeaveList'); if(!tbody) return;
    if(processedLeaves.length === 0) { tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:15px;">📭 Chưa có dữ liệu nghỉ phép được phê duyệt</td></tr>'; return; }
    
    tbody.innerHTML = processedLeaves.map(leave => `<tr>
        <td>${leave.requesterId}</td><td>${leave.leaveType || 'Nghỉ phép'}</td><td>${leave.startTime}</td><td>${leave.endTime}</td><td>${leave.reason || ''}</td>
        <td style="${leave.note2 === 'Sửa' ? 'color:#0f9d58; font-weight:bold;' : 'color:#db4437;'}">${leave.note2 || ''}</td>
    </tr>`).join('');
}

function renderTKCompensatoryList() {
    const myEmployees = employees.filter(e => e.role === 'user' && e.timekeeperAssigned === currentUser.username);
    const myMsnvList = myEmployees.map(e => e.msnv);
    const approvedComps = requests.filter(r => r.type === 'compensatory' && r.status === 'approved' && myMsnvList.includes(r.requesterId));
    
    const tbody = document.getElementById('tkCompensatoryList'); if(!tbody) return;
    if(approvedComps.length === 0) { tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:15px;">📭 Chưa có dữ liệu bù thẻ được phê duyệt</td></tr>'; return; }
    
    tbody.innerHTML = approvedComps.map(comp => {
        const emp = employees.find(e => e.msnv === comp.requesterId);
        const nameParts = emp ? emp.fullName.split(' ') : ['', ''];
        return `<tr>
            <td>${comp.requesterId}</td><td>${nameParts.slice(0, -1).join(' ')}</td><td>${nameParts[nameParts.length - 1]}</td><td>${comp.startTime}</td><td>${comp.reason || ''}</td>
        </tr>`;
    }).join('');
}

function exportLeaveExcel() {
    const myEmployees = employees.filter(e => e.role === 'user' && e.timekeeperAssigned === currentUser.username);
    const myMsnvList = myEmployees.map(e => e.msnv);
    let approvedLeaves = requests.filter(r => r.type === 'off' && r.status === 'approved' && myMsnvList.includes(r.requesterId));
    
    const data = approvedLeaves.map(l => ({ 'ID nhân sự (MSNV)': l.requesterId, 'Loại nghỉ phép': l.leaveType || 'Nghỉ phép', 'Giờ bắt đầu': l.startTime, 'Giờ kết thúc': l.endTime, 'Ghi chú': l.reason || '' }));
    const ws = XLSX.utils.json_to_sheet(data); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'NghiPhep');
    XLSX.writeFile(wb, `nghi_phep_${currentUser.username}.xlsx`);
    alert('✅ Đã tải xuống file Excel thống kê nghỉ phép!');
}

function exportCompensatoryExcel() {
    const myEmployees = employees.filter(e => e.role === 'user' && e.timekeeperAssigned === currentUser.username);
    const myMsnvList = myEmployees.map(e => e.msnv);
    let approvedComps = requests.filter(r => r.type === 'compensatory' && r.status === 'approved' && myMsnvList.includes(r.requesterId));
    
    const data = approvedComps.map(c => {
        const emp = employees.find(e => e.msnv === c.requesterId); const nameParts = emp ? emp.fullName.split(' ') : ['', ''];
        return { 'ID nhân sự (MSNV)': c.requesterId, 'Tên': nameParts.slice(0, -1).join(' '), 'Họ': nameParts[nameParts.length - 1], 'Thời gian chấm': c.startTime, 'Ghi chú': c.reason || '' };
    });
    const ws = XLSX.utils.json_to_sheet(data); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'BuThe');
    XLSX.writeFile(wb, `bu_the_${currentUser.username}.xlsx`);
    alert('✅ Đã tải xuống file Excel thống kê bù quẹt thẻ!');
}

function renderTKErrorList() {
    const tbody = document.getElementById('tkErrorList'); if(!tbody) return;
    if(attendanceErrors.length === 0) { tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:15px;">📭 Hiện tại chưa có dữ liệu lỗi công nào.</td></tr>'; return; }
    tbody.innerHTML = attendanceErrors.map((err, i) => `<tr><td style="text-align:center;">${i+1}</td><td>${err.msnv}</td><td>${err.date}</td><td style="color:#db4437; font-weight:500;">${err.error}</td></tr>`).join('');
}

function downloadErrorTemplate() {
    const data = [['MSNV', 'NGÀY (YYYY-MM-DD)', 'NỘI DUNG LỖI CÔNG'], ['NV001', '2026-05-20', 'Thiếu ra']];
    const ws = XLSX.utils.aoa_to_sheet(data); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'MauLoi'); XLSX.writeFile(wb, 'mau_excel_cong_loi.xlsx');
}

function uploadErrorExcel() {
    const fileInput = document.getElementById('uploadErrorFile'); const file = fileInput.files[0]; if(!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        const data = new Uint8Array(e.target.result); const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]]; const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
        for(let i = 1; i < rows.length; i++) {
            if(rows[i][0] && rows[i][1]) attendanceErrors.push({ msnv: rows[i][0].toString().toUpperCase(), date: rows[i][1].toString(), error: rows[i][2] || 'Lỗi chấm công' });
        }
        saveData(); renderTKErrorList(); alert('✅ Đã tải và đối chiếu dữ liệu lỗi công thành công!'); fileInput.value = '';
    };
    reader.readAsArrayBuffer(file);
}

function clearAllErrors() { if(confirm('Xóa hết dữ liệu lỗi?')) { attendanceErrors = []; saveData(); renderTKErrorList(); } }

function downloadEmployeeTemplate() {
    const templateData = [['MSNV', 'HỌ TÊN', 'TRẠNG THÁI', 'VỊ TRÍ', 'TỔ', 'CẤP TRÊN TRỰC TIẾP', 'NGÀY NHẬN VIỆC', 'TÊN MÁY'], ['NV004', 'Phạm Văn G', 'Chính thức', 'Nhân viên', 'Kỹ thuật', 'Quản lý B', '2026-01-01', 'Máy A03']];
    const ws = XLSX.utils.aoa_to_sheet(templateData); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Template'); XLSX.writeFile(wb, 'mau_excel_nhan_vien.xlsx');
    alert('✅ Đã tải file mẫu Excel danh sách nhân viên!');
}


// ==================== HÀM TẢI LÊN EXCEL NHÂN VIÊN HÀNG LOẠT CHUẨN XÁC ====================
function uploadEmployeeExcel(mode) {
    const fileInput = document.getElementById('uploadEmployeeFile');
    const file = fileInput.files[0];
    if (!file) {
        alert('⚠️ Vui lòng chọn file Excel trước khi bấm thêm hoặc làm mới!');
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array', cellDates: true });
            const sheet = workbook.Sheets[workbook.SheetNames[0]];
            const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
            
            if (rows.length <= 1) {
                alert('⚠️ File Excel trống hoặc không đúng định dạng mẫu!');
                return;
            }

            let newEmployees = [];
            let currentTimestamp = Date.now();

            for (let i = 1; i < rows.length; i++) {
                const row = rows[i];
                if (!row[0] || !row[1]) continue;

                const msnv = row[0].toString().trim().toUpperCase();
                const fullName = row[1].toString().trim();

                if (employees.some(emp => emp.msnv === msnv) || newEmployees.some(emp => emp.msnv === msnv)) {
                    continue;
                }

                let startDate = row[6];
                if (startDate instanceof Date) {
                    startDate = startDate.toISOString().slice(0, 10);
                } else {
                    startDate = startDate ? startDate.toString().trim() : new Date().toISOString().slice(0, 10);
                }

                newEmployees.push({
                    id: currentTimestamp + i,
                    msnv: msnv,
                    fullName: fullName,
                    username: msnv.toLowerCase(),
                    password: '123',
                    role: 'user',
                    status: row[2] ? row[2].toString().trim() : 'Chính thức',
                    position: row[3] ? row[3].toString().trim() : 'Nhân viên',
                    department: row[4] ? row[4].toString().trim() : 'Chưa phân',
                    directManager: row[5] ? row[5].toString().trim() : '',
                    startDate: startDate,
                    firstShiftDate: startDate,
                    machineName: row[7] ? row[7].toString().trim() : '',
                    timekeeperAssigned: currentUser.username 
                });
            }

            if (newEmployees.length === 0) {
                alert('⚠️ Không có nhân viên mới nào hợp lệ!');
                fileInput.value = '';
                return;
            }

            if (mode === 'replace') {
                employees = employees.filter(emp => !(emp.role === 'user' && emp.timekeeperAssigned === currentUser.username));
            }

            employees.push(...newEmployees);
            saveData();
            
            alert(`✅ Hệ thống import thành công ${newEmployees.length} nhân viên vào danh sách của bạn!`);
            fileInput.value = ''; 
            renderTKEmployeeList(); 

        } catch (error) {
            console.error(error);
            alert('❌ Không thể đọc cấu trúc file Excel này!');
        }
    };
    reader.readAsArrayBuffer(file);
}

function renderTKEmployeeList() {
    const myEmployees = employees.filter(e => e.role === 'user' && e.timekeeperAssigned === currentUser.username);
    const tbody = document.getElementById('tkEmployeeList'); if(!tbody) return;
    if(myEmployees.length === 0) { tbody.innerHTML = '<tr><td colspan="11" style="text-align:center; padding:15px;">📭 Chưa quản lý nhân viên nào</td></tr>'; return; }
    tbody.innerHTML = myEmployees.map((emp, index) => `<tr><td><input type="checkbox" class="employeeCheckbox" data-msnv="${emp.msnv}"></td><td>${index + 1}</td><td>${emp.msnv}</td><td><strong>${emp.fullName}</strong></td><td>${emp.status}</td><td>${emp.position||'---'}</td><td>${emp.department||'---'}</td><td>${emp.directManager||'---'}</td><td>${emp.startDate||'---'}</td><td>${emp.machineName||'---'}</td><td><button onclick="deleteSingleEmployee('${emp.msnv}')" class="btn-red">Xóa</button></td></tr>`).join('');
}
function deleteSelectedEmployees() { alert('Tính năng xóa chọn đang được đồng bộ!'); }
// SỬA ĐỒNG BỘ: Hàm xóa toàn bộ nhân viên do TK này quản lý
function deleteAllEmployees() { if(confirm('Xóa sạch nhân viên?')) { employees = employees.filter(e => !(e.role === 'user' && e.timekeeperAssigned === currentUser.username)); saveData(); renderTKEmployeeList(); } }
function deleteSingleEmployee(msnv) { if(confirm('Xóa nhân viên?')) { employees = employees.filter(e => e.msnv !== msnv); saveData(); renderTKEmployeeList(); } }
function showAddEmployeeModal() { document.getElementById('addEmployeeModal').style.display='block'; document.getElementById('popupOverlay').style.display='block'; }
function closeAddEmployeeModal() { document.getElementById('addEmployeeModal').style.display='none'; document.getElementById('popupOverlay').style.display='none'; }
function addManualEmployee() {
    const msnv = document.getElementById('manualMsnv').value.trim().toUpperCase(), fullName = document.getElementById('manualFullName').value.trim();
    if(!msnv || !fullName) return; employees.push({ id: Date.now(), msnv, fullName, username: msnv.toLowerCase(), password: '123', role: 'user', status: document.getElementById('manualStatus').value, position: document.getElementById('manualPosition').value, department: document.getElementById('manualDepartment').value, directManager: document.getElementById('manualManager').value, startDate: document.getElementById('manualStartDate').value, machineName: document.getElementById('manualMachineName').value, timekeeperAssigned: currentUser.username });
    saveData(); closeAddEmployeeModal(); renderTKEmployeeList(); alert('✅ Đã thêm nhân viên mới!');
}

// ==================== PHÂN HỆ ADMIN SYSTEM ====================
function loadAdminData() {
    loadData();
    const managerAccounts = employees.filter(e => e.role === 'manager');
    const timekeeperAccounts = employees.filter(e => e.role === 'timekeeper');
    document.getElementById('statTotalUsers').innerText = managerAccounts.length + timekeeperAccounts.length + 1;
    document.getElementById('statManagers').innerText = managerAccounts.length;
    document.getElementById('statTimekeepers').innerText = timekeeperAccounts.length;
    renderAdminAccountList();
    renderAdminLeaveTypes();
}

// THÊM MỚI: Các hàm vận hành loại nghỉ phép của Admin
function renderAdminLeaveTypes() {
    const tbody = document.getElementById('adminLeaveTypeList');
    if (!tbody) return;
    tbody.innerHTML = leaveTypes.map(lt => `<tr>
        <td style="text-align:center; font-weight:bold; color:#0f9d58;">${lt.code}</td>
        <td><strong>${lt.name}</strong></td>
        <td style="text-align:center;"><button onclick="deleteLeaveType('${lt.code}')" class="btn-red" style="padding:4px 8px; font-size:12px;">🗑️ Xóa</button></td>
    </tr>`).join('');
}

function addLeaveType() {
    const code = document.getElementById('newLeaveCode').value.trim().toUpperCase();
    const name = document.getElementById('newLeaveName').value.trim();
    if (!code || !name) { alert('⚠️ Vui lòng nhập đầy đủ Mã và Tên loại phép!'); return; }
    if (leaveTypes.some(lt => lt.code === code)) { alert('⚠️ Mã loại nghỉ phép này đã tồn tại!'); return; }
    
    leaveTypes.push({ code, name });
    saveData(); renderAdminLeaveTypes();
    document.getElementById('newLeaveCode').value = '';
    document.getElementById('newLeaveName').value = '';
}

function deleteLeaveType(code) {
    if (confirm(`⚠️ Bạn có chắc chắn muốn xóa loại phép [${code}] không?`)) {
        leaveTypes = leaveTypes.filter(lt => lt.code !== code);
        saveData(); renderAdminLeaveTypes();
    }
}

function renderAdminAccountList() {
    const tbody = document.getElementById('adminAccountList'); if(!tbody) return;
    const accounts = employees.filter(e => e.role === 'admin' || e.role === 'manager' || e.role === 'timekeeper');
    if(accounts.length === 0) { tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:30px;">📭 Chưa có tài khoản cán bộ nào</td></tr>'; return; }
    
    accounts.sort((a, b) => a.id - b.id);
    tbody.innerHTML = accounts.map((acc, index) => {
        let roleBadge = acc.role === 'admin' ? '👑 Admin' : (acc.role === 'manager' ? '👔 Quản lý' : '⏰ Chấm công');
        let actionButtons = `
            <button onclick="openEditPopup(${acc.id})" class="btn-orange" style="padding:4px 10px; font-size:12px;">✏️ Sửa</button>
            <button onclick="resetUserPassword(${acc.id})" class="btn-green" style="padding:4px 10px; font-size:12px; background-color:var(--primary-color) !important;">🔑 Reset MK</button>
        `;
        if(acc.role !== 'admin') { actionButtons += `<button onclick="deleteAdminAccount(${acc.id})" class="btn-red" style="padding:4px 10px; font-size:12px;">🗑️ Xóa</button>`; }
        
        return `<tr style="border-bottom: 1px solid #eee;">
            <td style="padding: 10px; text-align:center;">${index + 1}</td><td style="padding: 10px;">${acc.msnv || '---'}</td><td style="padding: 10px;"><strong>${acc.fullName}</strong></td><td style="padding: 10px;">${acc.username}</td><td style="padding: 10px; font-family: monospace; font-weight:600;">${acc.password}</td><td style="padding: 10px;">${roleBadge}</td><td style="padding: 10px; text-align:center;">${actionButtons}</td>
        </tr>`;
    }).join('');
}

function createAccount() {
    const msnv = document.getElementById('accMsnv').value.trim().toUpperCase(); const fullName = document.getElementById('accFullName').value.trim(); const role = document.getElementById('accRole').value;
    if(!msnv || !fullName) { alert('❌ Vui lòng nhập đầy đủ thông tin!'); return; }
    if(employees.some(e => e.msnv === msnv || e.username === msnv)) { alert(`❌ Tài khoản "${msnv}" đã tồn tại!`); return; }
    
    employees.push({ id: Date.now(), msnv: msnv, fullName: fullName, username: msnv, password: 'zaq2026', role: role, position: role === 'manager' ? 'Trưởng phòng' : 'Nhân viên chấm công', department: 'Chưa phân', directManager: '', machineName: '', startDate: new Date().toISOString().slice(0,10), firstShiftDate: new Date().toISOString().slice(0,10) });
    saveData(); alert(`✅ Tạo tài khoản cán bộ thành công!`);
    document.getElementById('accMsnv').value = ''; document.getElementById('accFullName').value = ''; loadAdminData();
}

function openEditPopup(id) {
    const acc = employees.find(e => e.id === id); if(!acc) return;
    document.getElementById('editAccountId').value = acc.id; document.getElementById('editFullName').value = acc.fullName; document.getElementById('editRole').value = acc.role;
    document.getElementById('editAccountPopup').style.display = 'block'; document.getElementById('popupOverlay').style.display = 'block';
}
function closeEditPopup() { document.getElementById('editAccountPopup').style.display = 'none'; document.getElementById('popupOverlay').style.none; document.getElementById('popupOverlay').style.display = 'none'; }
function updateAccount() {
    const id = parseInt(document.getElementById('editAccountId').value); const acc = employees.find(e => e.id === id); if(!acc) return;
    const newFullName = document.getElementById('editFullName').value.trim(); if(newFullName) acc.fullName = newFullName; acc.role = document.getElementById('editRole').value;
    saveData(); closeEditPopup(); loadAdminData(); alert('✅ Đã cập nhật thông tin tài khoản!');
}
function resetUserPassword(id) {
    const acc = employees.find(e => e.id === id); if(!acc) return;
    if(confirm(`🔑 Xác nhận đặt lại mật khẩu cho "${acc.fullName}" về mặc định "zaq2026"?`)) { acc.password = "zaq2026"; saveData(); renderAdminAccountList(); alert(`✅ Reset mật khẩu thành công!`); }
}
function deleteAdminAccount(id) {
    const acc = employees.find(e => e.id === id); if(!acc) return;
    if(acc.id === currentUser?.id) { alert('❌ Không thể xóa tài khoản đang đăng nhập!'); return; }
    if(confirm(`⚠️ Bạn chắc chắn muốn xóa vĩnh viễn tài khoản của "${acc.fullName}"?`)) { employees = employees.filter(e => e.id !== id); saveData(); loadAdminData(); alert('✅ Đã xóa tài khoản!'); }
}
function changeAdminPassword() {
    const oldPassword = document.getElementById('adminOldPassword').value, newPassword = document.getElementById('adminNewPassword').value, confirmPassword = document.getElementById('adminConfirmPassword').value; const msgElement = document.getElementById('adminPasswordMsg');
    if(currentUser.password !== oldPassword) { msgElement.style.color = '#db4437'; msgElement.innerText = '❌ Mật khẩu hiện tại không đúng!'; return; }
    if(newPassword.length < 3) { msgElement.style.color = '#db4437'; msgElement.innerText = '❌ Mật khẩu mới phải từ 3 ký tự trở lên!'; return; }
    if(newPassword !== confirmPassword) { msgElement.style.color = '#db4437'; msgElement.innerText = '❌ Xác nhận mật khẩu mới không khớp!'; return; }
    currentUser.password = newPassword; let idx = employees.findIndex(e => e.id === currentUser.id); if(idx !== -1) employees[idx].password = newPassword;
    saveData(); msgElement.style.color = '#0f9d58'; msgElement.innerText = '✅ Thay đổi mật khẩu Admin thành công!';
    document.getElementById('adminOldPassword').value = ''; document.getElementById('adminNewPassword').value = ''; document.getElementById('adminConfirmPassword').value = '';
    setTimeout(() => { msgElement.innerText = ''; }, 3000);
}
// THÊM MỚI: Hàm đổ dữ liệu loại phép động vào Dropdown đơn xin nghỉ
function updateLeaveTypeDropdown() {
    const selectEl = document.getElementById('popupLeaveType');
    if (!selectEl) return;
    selectEl.innerHTML = leaveTypes.map(lt => 
        `<option value="${lt.code}">${lt.name} (${lt.code})</option>`
    ).join('');
}
// Khởi chạy hệ thống
loadData();
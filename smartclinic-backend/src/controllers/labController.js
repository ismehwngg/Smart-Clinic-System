import { readData, writeData } from '../utils/fileHelper.js';

const DEFAULT_LAB_SERVICES = [
  {
    id: 'CLS_001',
    name: 'Tổng phân tích tế bào máu ngoại vi (CBC)',
    category: 'Xét nghiệm máu',
    price: 120000,
    normalRange: 'WBC: 4.0–10.0 G/L | RBC: 4.0–5.5 T/L | HGB: 120–160 g/L'
  },
  {
    id: 'CLS_002',
    name: 'Định lượng Glucose máu lúc đói',
    category: 'Sinh hóa máu',
    price: 60000,
    normalRange: '3.9 – 5.6 mmol/L'
  },
  {
    id: 'CLS_003',
    name: 'Tổng phân tích nước tiểu 10 thông số',
    category: 'Xét nghiệm nước tiểu',
    price: 80000,
    normalRange: 'Âm tính (Glucose, Protein, Hồng cầu, Bạch cầu)'
  },
  {
    id: 'CLS_004',
    name: 'Siêu âm ổ bụng tổng quát',
    category: 'Chẩn đoán hình ảnh',
    price: 180000,
    normalRange: 'Gan, mật, tụy, lách, thận không thấy bất thường'
  },
  {
    id: 'CLS_005',
    name: 'Chụp X-quang tim phổi thẳng',
    category: 'Chẩn đoán hình ảnh',
    price: 150000,
    normalRange: 'Hai phế trường sáng đều, bóng tim không to'
  },
  {
    id: 'CLS_006',
    name: 'Điện tâm đồ thường quy (ECG)',
    category: 'Thăm dò chức năng',
    price: 100000,
    normalRange: 'Nhịp xoang đều, tần số 60–100 lần/phút'
  }
];

const generateId = (list, prefix) => {
  if (!list || list.length === 0) return `${prefix}_001`;
  const numbers = list
    .filter((item) => item.id && item.id.startsWith(`${prefix}_`))
    .map((item) => {
      const num = parseInt(item.id.split('_')[1], 10);
      return isNaN(num) ? 0 : num;
    });
  const nextNumber = numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
  return `${prefix}_${String(nextNumber).padStart(3, '0')}`;
};

// 1. [GET] /api/labs/services - Lấy danh mục dịch vụ cận lâm sàng
export const getLabServices = async (req, res) => {
  try {
    const db = await readData();
    const services =
      Array.isArray(db.labServices) && db.labServices.length > 0
        ? db.labServices
        : DEFAULT_LAB_SERVICES;
    res.status(200).json(services);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi khi tải danh mục dịch vụ cận lâm sàng!' });
  }
};

// 2. [GET] /api/labs - Lấy danh sách phiếu chỉ định (lọc theo appointmentId, status, search)
export const getLabOrders = async (req, res) => {
  try {
    const db = await readData();
    let orders = db.labOrders || [];
    const { appointmentId, status, search } = req.query;

    // Cô lập dữ liệu cho Bệnh nhân
    if (req.user?.role === 'Patient') {
      orders = orders.filter(
        (o) => String(o.patientId) === String(req.user.patientId)
      );
    }

    if (appointmentId) {
      orders = orders.filter(
        (o) => String(o.appointmentId) === String(appointmentId)
      );
    }

    if (status && status !== 'All') {
      orders = orders.filter((o) => o.status === status);
    }

    if (search) {
      const q = search.toLowerCase();
      orders = orders.filter(
        (o) =>
          (o.patientName || '').toLowerCase().includes(q) ||
          (o.serviceName || '').toLowerCase().includes(q) ||
          (o.doctorName || '').toLowerCase().includes(q) ||
          String(o.id || '').toLowerCase().includes(q) ||
          String(o.appointmentId || '').toLowerCase().includes(q)
      );
    }

    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.status(200).json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi khi tải danh sách phiếu cận lâm sàng!' });
  }
};

// 3. [POST] /api/labs - Bác sĩ / Admin tạo phiếu chỉ định mới cho ca khám
export const createLabOrder = async (req, res) => {
  try {
    const { appointmentId, serviceId, note } = req.body;

    if (!appointmentId || !serviceId) {
      return res.status(400).json({
        message: 'Vui lòng chọn đầy đủ ca khám và dịch vụ cận lâm sàng!'
      });
    }

    const db = await readData();
    if (!db.labOrders) db.labOrders = [];

    const appointment = (db.appointments || []).find(
      (a) => String(a.id) === String(appointmentId)
    );
    if (!appointment) {
      return res.status(404).json({ message: 'Không tìm thấy ca khám tương ứng!' });
    }

    const services =
      Array.isArray(db.labServices) && db.labServices.length > 0
        ? db.labServices
        : DEFAULT_LAB_SERVICES;
    const service = services.find((s) => String(s.id) === String(serviceId));
    if (!service) {
      return res.status(404).json({ message: 'Không tìm thấy dịch vụ cận lâm sàng!' });
    }

    const newOrder = {
      id: generateId(db.labOrders, 'LAB'),
      appointmentId: appointment.id,
      patientId: appointment.patientId,
      patientName: appointment.patientName,
      doctorId: appointment.doctorId,
      doctorName: appointment.doctorName || req.user?.fullName || 'Bác sĩ',
      serviceId: service.id,
      serviceName: service.name,
      category: service.category,
      price: Number(service.price) || 0,
      normalRange: service.normalRange || '',
      note: note?.trim() || '',
      status: 'Pending',
      result: '',
      conclusion: '',
      isAbnormal: false,
      technicianName: '',
      createdAt: new Date().toISOString(),
      completedAt: null
    };

    db.labOrders.push(newOrder);
    await writeData(db);

    res.status(201).json(newOrder);
  } catch (error) {
    console.error('Lỗi tạo phiếu chỉ định:', error);
    res.status(500).json({ message: 'Lỗi hệ thống khi tạo phiếu chỉ định!' });
  }
};

// 4. [PUT] /api/labs/:id - Kỹ thuật viên / Admin cập nhật trạng thái & trả kết quả
export const updateLabOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, result, conclusion, isAbnormal } = req.body;

    const db = await readData();
    const index = (db.labOrders || []).findIndex((o) => String(o.id) === String(id));
    if (index === -1) {
      return res.status(404).json({ message: 'Không tìm thấy phiếu chỉ định!' });
    }

    const current = db.labOrders[index];
    const nextStatus = status || current.status;

    if (nextStatus === 'Completed' && !(result ?? current.result).trim()) {
      return res.status(400).json({
        message: 'Vui lòng nhập chỉ số / kết quả trước khi hoàn thành phiếu!'
      });
    }

    db.labOrders[index] = {
      ...current,
      status: nextStatus,
      result: result !== undefined ? result.trim() : current.result,
      conclusion: conclusion !== undefined ? conclusion.trim() : current.conclusion,
      isAbnormal: isAbnormal !== undefined ? Boolean(isAbnormal) : current.isAbnormal,
      technicianName: req.user?.fullName || req.user?.username || current.technicianName,
      completedAt:
        nextStatus === 'Completed'
          ? current.completedAt || new Date().toISOString()
          : current.completedAt
    };

    await writeData(db);
    res.status(200).json(db.labOrders[index]);
  } catch (error) {
    console.error('Lỗi cập nhật kết quả CLS:', error);
    res.status(500).json({ message: 'Lỗi khi cập nhật kết quả cận lâm sàng!' });
  }
};

// 5. [DELETE] /api/labs/:id - Xóa phiếu chỉ định (khi chưa hoàn thành hoặc bởi Admin)
export const deleteLabOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const db = await readData();
    const index = (db.labOrders || []).findIndex((o) => String(o.id) === String(id));

    if (index === -1) {
      return res.status(404).json({ message: 'Không tìm thấy phiếu chỉ định để xóa!' });
    }

    if (db.labOrders[index].status === 'Completed' && req.user?.role !== 'Admin') {
      return res.status(400).json({
        message: 'Không thể xóa phiếu cận lâm sàng đã trả kết quả!'
      });
    }

    db.labOrders.splice(index, 1);
    await writeData(db);
    res.status(200).json({ message: 'Đã xóa phiếu chỉ định!' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi khi xóa phiếu chỉ định!' });
  }
};
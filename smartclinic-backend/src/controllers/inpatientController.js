import { readData, writeData } from "../utils/fileHelper.js";

const DEFAULT_DEPARTMENTS = [
  { id: "DEPT_NOI", name: "Phòng lưu bệnh nội", floor: "Tầng 2" },
  { id: "DEPT_NGOAI", name: "Phòng Hậu thủ thuật", floor: "Tầng 3" },
  { id: "DEPT_ICU", name: "Phòng Cấp cứu & Theo dõi", floor: "Tầng 4" },
];

const DEFAULT_BEDS = [
  {
    id: "BED_201A",
    code: "G-201A",
    room: "Phòng 201",
    departmentId: "DEPT_NOI",
    type: "Giường thường",
    dailyPrice: 300000,
    status: "Available",
    currentAdmissionId: null,
  },
  {
    id: "BED_201B",
    code: "G-201B",
    room: "Phòng 201",
    departmentId: "DEPT_NOI",
    type: "Giường thường",
    dailyPrice: 300000,
    status: "Available",
    currentAdmissionId: null,
  },
  {
    id: "BED_202A",
    code: "G-202A",
    room: "Phòng 202",
    departmentId: "DEPT_NOI",
    type: "Giường dịch vụ",
    dailyPrice: 600000,
    status: "Available",
    currentAdmissionId: null,
  },
  {
    id: "BED_202B",
    code: "G-202B",
    room: "Phòng 202",
    departmentId: "DEPT_NOI",
    type: "Giường dịch vụ",
    dailyPrice: 600000,
    status: "Available",
    currentAdmissionId: null,
  },

  {
    id: "BED_301A",
    code: "G-301A",
    room: "Phòng 301",
    departmentId: "DEPT_NGOAI",
    type: "Giường thường",
    dailyPrice: 350000,
    status: "Available",
    currentAdmissionId: null,
  },
  {
    id: "BED_301B",
    code: "G-301B",
    room: "Phòng 301",
    departmentId: "DEPT_NGOAI",
    type: "Giường thường",
    dailyPrice: 350000,
    status: "Available",
    currentAdmissionId: null,
  },
  {
    id: "BED_302A",
    code: "G-302A",
    room: "Phòng 302",
    departmentId: "DEPT_NGOAI",
    type: "Giường dịch vụ",
    dailyPrice: 650000,
    status: "Available",
    currentAdmissionId: null,
  },
  {
    id: "BED_302B",
    code: "G-302B",
    room: "Phòng 302",
    departmentId: "DEPT_NGOAI",
    type: "Giường dịch vụ",
    dailyPrice: 650000,
    status: "Maintenance",
    currentAdmissionId: null,
  },

  {
    id: "BED_401A",
    code: "ICU-01",
    room: "Phòng ICU 401",
    departmentId: "DEPT_ICU",
    type: "Hồi sức (ICU)",
    dailyPrice: 1200000,
    status: "Available",
    currentAdmissionId: null,
  },
  {
    id: "BED_401B",
    code: "ICU-02",
    room: "Phòng ICU 401",
    departmentId: "DEPT_ICU",
    type: "Hồi sức (ICU)",
    dailyPrice: 1200000,
    status: "Available",
    currentAdmissionId: null,
  },
];

const generateId = (list, prefix) => {
  if (!list || list.length === 0) return `${prefix}_001`;
  const numbers = list
    .filter((item) => item.id && item.id.startsWith(`${prefix}_`))
    .map((item) => {
      const num = parseInt(item.id.split("_")[1], 10);
      return isNaN(num) ? 0 : num;
    });
  const nextNumber = numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
  return `${prefix}_${String(nextNumber).padStart(3, "0")}`;
};

const ensureInpatientCollections = async (db) => {
  let changed = false;
  if (!Array.isArray(db.departments) || db.departments.length === 0) {
    db.departments = DEFAULT_DEPARTMENTS;
    changed = true;
  }
  if (!Array.isArray(db.beds) || db.beds.length === 0) {
    db.beds = DEFAULT_BEDS;
    changed = true;
  }
  if (!Array.isArray(db.admissions)) {
    db.admissions = [];
    changed = true;
  }
  if (changed) {
    await writeData(db);
  }
  return db;
};

// 1. [GET] /api/inpatient/beds - Lấy sơ đồ Khoa & Giường kèm hồ sơ bệnh nhân đang nằm
export const getBedMap = async (req, res) => {
  try {
    const db = await ensureInpatientCollections(await readData());

    const activeAdmissionMap = new Map(
      db.admissions
        .filter((a) => a.status === "Active")
        .map((a) => [String(a.bedId), a]),
    );

    const enrichedBeds = db.beds.map((bed) => {
      const activeAdmission = activeAdmissionMap.get(String(bed.id)) || null;
      return {
        ...bed,
        activeAdmission,
      };
    });

    res.status(200).json({
      departments: db.departments,
      beds: enrichedBeds,
    });
  } catch (error) {
    console.error("Lỗi tải sơ đồ giường bệnh:", error);
    res.status(500).json({ message: "Lỗi khi tải sơ đồ giường bệnh!" });
  }
};

// 2. [GET] /api/inpatient/admissions - Danh sách hồ sơ giường lưu (lọc theo status, patientId, appointmentId)
export const getAdmissions = async (req, res) => {
  try {
    const db = await ensureInpatientCollections(await readData());
    let list = [...db.admissions];
    const { status, patientId, appointmentId } = req.query;

    // Cô lập dữ liệu cho Bệnh nhân
    if (req.user?.role === "Patient") {
      list = list.filter(
        (a) => String(a.patientId) === String(req.user.patientId),
      );
    }

    if (status && status !== "All") {
      list = list.filter((a) => a.status === status);
    }
    if (patientId) {
      list = list.filter((a) => String(a.patientId) === String(patientId));
    }
    if (appointmentId) {
      list = list.filter(
        (a) => String(a.appointmentId) === String(appointmentId),
      );
    }

    list.sort((a, b) => new Date(b.admittedAt) - new Date(a.admittedAt));
    res.status(200).json(list);
  } catch (error) {
    res.status(500).json({ message: "Lỗi khi tải danh sách hồ giường lưu!" });
  }
};

// 3. [POST] /api/inpatient/admit - Tạo hồ sơ nhập giường lưu & chuyển giường sang Occupied
export const admitPatient = async (req, res) => {
  try {
    const { patientId, bedId, appointmentId, doctorName, diagnosis, note } =
      req.body;

    if (!patientId || !bedId || !diagnosis?.trim()) {
      return res.status(400).json({
        message: "Vui lòng chọn bệnh nhân, giường bệnh và nhập chẩn đoán!",
      });
    }

    const db = await ensureInpatientCollections(await readData());

    const patient = (db.patients || []).find(
      (p) => String(p.id) === String(patientId),
    );
    if (!patient) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy hồ sơ bệnh nhân!" });
    }

    const existingActive = db.admissions.find(
      (a) => String(a.patientId) === String(patientId) && a.status === "Active",
    );
    if (existingActive) {
      return res.status(400).json({
        message: `Bệnh nhân "${patient.fullName}" hiện đang nằm tại giường ${existingActive.bedCode}!`,
      });
    }

    const bedIndex = db.beds.findIndex((b) => String(b.id) === String(bedId));
    if (bedIndex === -1) {
      return res.status(404).json({ message: "Không tìm thấy giường bệnh!" });
    }

    const bed = db.beds[bedIndex];
    if (bed.status !== "Available") {
      return res.status(400).json({
        message: `Giường ${bed.code} hiện không trống (${bed.status})!`,
      });
    }

    const dept = db.departments.find((d) => d.id === bed.departmentId);

    const newAdmission = {
      id: generateId(db.admissions, "ADM"),
      patientId: patient.id,
      patientName: patient.fullName,
      patientPhone: patient.phone || "",
      appointmentId: appointmentId || null,
      doctorName: doctorName?.trim() || req.user?.fullName || "Bác sĩ điều trị",
      departmentId: bed.departmentId,
      departmentName: dept?.name || "",
      bedId: bed.id,
      bedCode: bed.code,
      room: bed.room,
      bedType: bed.type,
      dailyPrice: Number(bed.dailyPrice) || 0,
      diagnosis: diagnosis.trim(),
      admissionNote: note?.trim() || "",
      status: "Active",
      admittedAt: new Date().toISOString(),
      dischargedAt: null,
      daysStayed: 0,
      totalBedFee: 0,
      dischargeSummary: "",
      vitalsLogs: [],
    };

    db.admissions.push(newAdmission);
    db.beds[bedIndex] = {
      ...bed,
      status: "Occupied",
      currentAdmissionId: newAdmission.id,
    };

    await writeData(db);
    res.status(201).json(newAdmission);
  } catch (error) {
    console.error("Lỗi tiếp nhận:", error);
    res.status(500).json({ message: "Lỗi hệ thống khi xử lý giường lưu!" });
  }
};

// 4. [POST] /api/inpatient/admissions/:id/vitals - Ghi nhật ký sinh hiệu hằng ngày
export const addVitalsLog = async (req, res) => {
  try {
    const { id } = req.params;
    const { bloodPressure, heartRate, temperature, spo2, note } = req.body;

    if (!bloodPressure?.trim() && !heartRate && !temperature && !spo2) {
      return res.status(400).json({
        message: "Vui lòng nhập ít nhất một chỉ số sinh hiệu!",
      });
    }

    const db = await ensureInpatientCollections(await readData());
    const admIndex = db.admissions.findIndex(
      (a) => String(a.id) === String(id),
    );
    if (admIndex === -1) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy hồ sơ giường lưu!" });
    }

    if (db.admissions[admIndex].status !== "Active") {
      return res.status(400).json({
        message: "Không thể cập nhật sinh hiệu cho hồ sơ đã hoàn thành!",
      });
    }

    const log = {
      id: generateId(db.admissions[admIndex].vitalsLogs, "VIT"),
      bloodPressure: bloodPressure?.trim() || "---",
      heartRate: heartRate ? Number(heartRate) : null,
      temperature: temperature ? Number(temperature) : null,
      spo2: spo2 ? Number(spo2) : null,
      note: note?.trim() || "",
      recordedBy: req.user?.fullName || req.user?.username || "Nhân viên y tế",
      recordedAt: new Date().toISOString(),
    };

    db.admissions[admIndex].vitalsLogs.unshift(log);
    await writeData(db);

    res.status(201).json(db.admissions[admIndex]);
  } catch (error) {
    console.error("Lỗi ghi sinh hiệu:", error);
    res.status(500).json({ message: "Lỗi khi lưu nhật ký sinh hiệu!" });
  }
};

// 5. [PUT] /api/inpatient/admissions/:id/discharge - Kết thúc điều trị, tính tiền giường & giải phóng giường
export const dischargePatient = async (req, res) => {
  try {
    const { id } = req.params;
    const { dischargeSummary, daysOverride } = req.body;

    const db = await ensureInpatientCollections(await readData());
    const admIndex = db.admissions.findIndex(
      (a) => String(a.id) === String(id),
    );
    if (admIndex === -1) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy hồ sơ giường lưu!" });
    }

    const admission = db.admissions[admIndex];
    if (admission.status !== "Active") {
      return res
        .status(400)
        .json({ message: "Bệnh nhân này đã kết thúc điều trị trước đó!" });
    }

    const dischargedAt = new Date();
    const admittedAt = new Date(admission.admittedAt);
    const autoDays = Math.max(
      1,
      Math.ceil((dischargedAt - admittedAt) / (1000 * 60 * 60 * 24)),
    );
    const daysStayed =
      daysOverride && Number(daysOverride) > 0
        ? Math.floor(Number(daysOverride))
        : autoDays;
    const totalBedFee = daysStayed * (Number(admission.dailyPrice) || 0);

    db.admissions[admIndex] = {
      ...admission,
      status: "Discharged",
      dischargedAt: dischargedAt.toISOString(),
      daysStayed,
      totalBedFee,
      dischargeSummary:
        dischargeSummary?.trim() ||
        "Tình trạng ổn định, đủ điều kiện kết thúc điều trị.",
      dischargedBy: req.user?.fullName || req.user?.username || "Bác sĩ",
    };

    // Giải phóng giường về Available
    const bedIndex = db.beds.findIndex(
      (b) => String(b.id) === String(admission.bedId),
    );
    if (bedIndex !== -1) {
      db.beds[bedIndex] = {
        ...db.beds[bedIndex],
        status: "Available",
        currentAdmissionId: null,
      };
    }

    await writeData(db);
    res.status(200).json(db.admissions[admIndex]);
  } catch (error) {
    console.error("Lỗi kết thúc điều trị:", error);
    res
      .status(500)
      .json({ message: "Lỗi hệ thống khi xử lý kết thúc điều trị!" });
  }
};

// 6. [PATCH] /api/inpatient/beds/:id/status - Admin bật/tắt trạng thái bảo trì giường trống
export const updateBedStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!["Available", "Maintenance"].includes(status)) {
      return res.status(400).json({
        message:
          "Chỉ hỗ trợ chuyển đổi trạng thái Trống (Available) hoặc Bảo trì (Maintenance)!",
      });
    }

    const db = await ensureInpatientCollections(await readData());
    const bedIndex = db.beds.findIndex((b) => String(b.id) === String(id));
    if (bedIndex === -1) {
      return res.status(404).json({ message: "Không tìm thấy giường bệnh!" });
    }

    if (db.beds[bedIndex].status === "Occupied") {
      return res.status(400).json({
        message: "Không thể đổi trạng thái khi giường đang có bệnh nhân nằm!",
      });
    }

    db.beds[bedIndex].status = status;
    await writeData(db);
    res.status(200).json(db.beds[bedIndex]);
  } catch (error) {
    res.status(500).json({ message: "Lỗi khi cập nhật trạng thái giường!" });
  }
};

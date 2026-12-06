import { readData, writeData } from "../utils/fileHelper.js";

// Hàm tự động sinh mã Bệnh nhân tăng dần (VD: BN_001 -> BN_002)
const generatePatientId = (patients, prefix = "BN") => {
  if (!patients || patients.length === 0) {
    return `${prefix}_001`;
  }

  const numbers = patients
    .filter((p) => p.id && p.id.startsWith(`${prefix}_`))
    .map((p) => {
      const parts = p.id.split("_");
      const num = parseInt(parts[1], 10);
      return isNaN(num) ? 0 : num;
    });

  const nextNumber = numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
  return `${prefix}_${String(nextNumber).padStart(3, "0")}`;
};

// 1. [GET] /api/patients - Lấy danh sách bệnh nhân
export const getPatients = async (req, res) => {
  try {
    const db = await readData();
    let patients = db.patients || [];
    const { search } = req.query;

    // Nếu là Bệnh nhân -> Chỉ trả về duy nhất hồ sơ của chính họ
    if (req.user?.role === "Patient") {
      patients = patients.filter(
        (p) => String(p.id) === String(req.user.patientId),
      );
    }

    if (search) {
      const keyword = search.toLowerCase();
      patients = patients.filter(
        (p) =>
          (p.fullName || "").toLowerCase().includes(keyword) ||
          (p.phone || "").includes(keyword) ||
          String(p.id || "")
            .toLowerCase()
            .includes(keyword),
      );
    }

    res.status(200).json(patients);
  } catch (error) {
    res.status(500).json({ message: "Lỗi khi tải danh sách bệnh nhân!" });
  }
};

// 2. [GET] /api/patients/:id - Lấy chi tiết 1 bệnh nhân theo ID
export const getPatientById = async (req, res) => {
  try {
    const { id } = req.params;

    // Chặn Bệnh nhân xem trộm hồ sơ của người khác
    if (
      req.user?.role === "Patient" &&
      String(req.user.patientId) !== String(id)
    ) {
      return res
        .status(403)
        .json({ message: "Bạn không có quyền xem hồ sơ của bệnh nhân khác!" });
    }

    const db = await readData();
    const patient = (db.patients || []).find(
      (p) => String(p.id) === String(id),
    );

    if (!patient) {
      return res.status(404).json({ message: "Không tìm thấy bệnh nhân!" });
    }

    res.status(200).json(patient);
  } catch (error) {
    res.status(500).json({ message: "Lỗi khi lấy thông tin bệnh nhân!" });
  }
};

// 3. [POST] /api/patients - Thêm bệnh nhân mới
export const createPatient = async (req, res) => {
  try {
    const {
      fullName,
      dob,
      gender,
      phone,
      address,
      allergies,
      medicalHistory,
      bhytNumber,
      bhytRate,
    } = req.body;

    if (!fullName || !dob || !phone) {
      return res
        .status(400)
        .json({
          message: "Vui lòng điền đầy đủ Họ tên, Ngày sinh và Số điện thoại!",
        });
    }

    const db = await readData();
    if (!db.patients) db.patients = [];

    const cleanPhone = String(phone).trim();
    const isPhoneExist = db.patients.some((p) => p.phone === cleanPhone);
    if (isPhoneExist) {
      return res
        .status(400)
        .json({
          message: "Số điện thoại này đã được đăng ký cho một bệnh nhân khác!",
        });
    }

    const newPatient = {
      id: generatePatientId(db.patients, "BN"),
      fullName: fullName.trim(),
      dob,
      gender: gender || "Nam",
      phone: cleanPhone,
      address: address ? address.trim() : "Chưa cập nhật",
      allergies: allergies || "",
      medicalHistory: medicalHistory || "",
      bhytNumber: bhytNumber ? String(bhytNumber).trim().toUpperCase() : "",
      bhytRate: Number(bhytRate) || 0,
    };

    db.patients.push(newPatient);
    await writeData(db);

    res.status(201).json(newPatient);
  } catch (error) {
    console.error("Lỗi khi thêm bệnh nhân:", error);
    res.status(500).json({ message: "Lỗi hệ thống khi thêm bệnh nhân!" });
  }
};

// 4. [PUT] /api/patients/:id - Cập nhật thông tin bệnh nhân
export const updatePatient = async (req, res) => {
  try {
    const { id } = req.params;

    // Chặn Bệnh nhân sửa hồ sơ của người khác
    if (
      req.user?.role === "Patient" &&
      String(req.user.patientId) !== String(id)
    ) {
      return res
        .status(403)
        .json({ message: "Bạn chỉ có thể cập nhật hồ sơ cá nhân của mình!" });
    }

    const {
      fullName,
      dob,
      gender,
      phone,
      address,
      allergies,
      medicalHistory,
      bhytNumber,
      bhytRate,
    } = req.body;

    const db = await readData();
    const index = (db.patients || []).findIndex(
      (p) => String(p.id) === String(id),
    );

    if (index === -1) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy bệnh nhân cần sửa!" });
    }

    if (phone) {
      const cleanPhone = String(phone).trim();
      const isDuplicatePhone = db.patients.some(
        (p) => p.phone === cleanPhone && String(p.id) !== String(id),
      );
      if (isDuplicatePhone) {
        return res
          .status(400)
          .json({
            message: "Số điện thoại này đã thuộc về một bệnh nhân khác!",
          });
      }
    }

    const current = db.patients[index];

    db.patients[index] = {
      ...current,
      fullName: fullName ? fullName.trim() : current.fullName,
      dob: dob !== undefined ? dob : current.dob,
      gender: gender || current.gender,
      phone: phone ? String(phone).trim() : current.phone,
      address: address !== undefined ? address : current.address,
      allergies: allergies !== undefined ? allergies : current.allergies,
      medicalHistory:
        medicalHistory !== undefined ? medicalHistory : current.medicalHistory,
      bhytNumber:
        bhytNumber !== undefined
          ? String(bhytNumber).trim().toUpperCase()
          : current.bhytNumber || "",
      bhytRate:
        bhytRate !== undefined ? Number(bhytRate) || 0 : current.bhytRate || 0,
    };

    await writeData(db);
    res.status(200).json(db.patients[index]);
  } catch (error) {
    console.error("Lỗi khi cập nhật bệnh nhân:", error);
    res.status(500).json({ message: "Lỗi hệ thống khi cập nhật bệnh nhân!" });
  }
};

// 5. [DELETE] /api/patients/:id - Xóa bệnh nhân
export const deletePatient = async (req, res) => {
  try {
    const { id } = req.params;
    const db = await readData();
    const index = (db.patients || []).findIndex(
      (p) => String(p.id) === String(id),
    );

    if (index === -1) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy bệnh nhân cần xóa!" });
    }

    db.patients.splice(index, 1);
    await writeData(db);

    res.status(200).json({ message: "Xóa bệnh nhân thành công!" });
  } catch (error) {
    res.status(500).json({ message: "Lỗi hệ thống khi xóa bệnh nhân!" });
  }
};

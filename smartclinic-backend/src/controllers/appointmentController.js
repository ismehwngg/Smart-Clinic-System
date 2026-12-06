import {
  readData,
  writeData,
  generateAppointmentId,
} from "../utils/fileHelper.js";

// [GET] /api/appointments - Lấy danh sách lịch hẹn (có phân quyền Patient & tìm kiếm)
export const getAppointments = async (req, res) => {
  try {
    const db = await readData();
    let appointments = db.appointments || [];
    const { search, status } = req.query;

    // Cô lập dữ liệu: Bệnh nhân chỉ xem được lịch hẹn của chính mình
    if (req.user?.role === "Patient") {
      appointments = appointments.filter(
        (app) => String(app.patientId) === String(req.user.patientId),
      );
    }

    // Lọc theo trạng thái
    if (status && status !== "All") {
      appointments = appointments.filter((app) => app.status === status);
    }

    // Lọc theo từ khóa tìm kiếm
    if (search) {
      const keyword = search.toLowerCase();
      appointments = appointments.filter(
        (app) =>
          (app.patientName || "").toLowerCase().includes(keyword) ||
          (app.doctorName || "").toLowerCase().includes(keyword) ||
          String(app.id || "")
            .toLowerCase()
            .includes(keyword) ||
          (app.date || "").includes(keyword),
      );
    }

    res.status(200).json(appointments);
  } catch (error) {
    res.status(500).json({ message: "Lỗi khi tải danh sách lịch hẹn!" });
  }
};

// [GET] /api/appointments/:id - Lấy chi tiết 1 lịch hẹn
export const getAppointmentById = async (req, res) => {
  try {
    const db = await readData();
    const appointment = (db.appointments || []).find(
      (a) => String(a.id) === String(req.params.id),
    );

    if (!appointment) {
      return res.status(404).json({ message: "Không tìm thấy lịch hẹn!" });
    }

    if (
      req.user?.role === "Patient" &&
      String(appointment.patientId) !== String(req.user.patientId)
    ) {
      return res
        .status(403)
        .json({ message: "Bạn không có quyền xem lịch hẹn này!" });
    }

    res.status(200).json(appointment);
  } catch (error) {
    res.status(500).json({ message: "Lỗi server!" });
  }
};

// [POST] /api/appointments - Tạo mới lịch hẹn (Nhân sự hoặc Bệnh nhân tự đặt)
export const createAppointment = async (req, res) => {
  try {
    let {
      patientId,
      patientName,
      patientGender,
      doctorId,
      doctorName,
      date,
      time,
      status,
      reason,
      notes,
      vitals,
      prescription,
    } = req.body;

    const db = await readData();
    if (!db.appointments) db.appointments = [];

    // Nếu Bệnh nhân tự đặt: ép patientId theo token và trạng thái luôn là Scheduled
    if (req.user?.role === "Patient") {
      patientId = req.user.patientId;
      status = "Scheduled";
    }

    if (!patientId || !doctorId || !date || !time) {
      return res.status(400).json({
        message: "Vui lòng chọn đầy đủ Bệnh nhân, Bác sĩ, Ngày và Giờ khám!",
      });
    }

    // Tự động bổ sung tên/giới tính nếu Frontend chỉ gửi ID
    const matchedPatient = (db.patients || []).find(
      (p) => String(p.id) === String(patientId),
    );
    const matchedDoctor = (db.doctors || []).find(
      (d) => String(d.id) === String(doctorId),
    );

    const finalPatientName =
      patientName || matchedPatient?.fullName || "Bệnh nhân";
    const finalPatientGender = patientGender || matchedPatient?.gender || "Nam";
    const finalDoctorName = doctorName || matchedDoctor?.fullName || "Bác sĩ";

    // 1. Kiểm tra Bác sĩ trùng lịch
    const isDoctorConflict = db.appointments.some(
      (app) =>
        String(app.doctorId) === String(doctorId) &&
        app.date === date &&
        app.time === time &&
        app.status !== "Cancelled",
    );

    if (isDoctorConflict) {
      return res.status(400).json({
        message: `Bác sĩ ${finalDoctorName} đã có lịch hẹn vào lúc ${time} ngày ${date}. Vui lòng chọn khung giờ khác!`,
      });
    }

    // 2. Kiểm tra Bệnh nhân trùng lịch
    const isPatientConflict = db.appointments.some(
      (app) =>
        String(app.patientId) === String(patientId) &&
        app.date === date &&
        app.time === time &&
        app.status !== "Cancelled",
    );

    if (isPatientConflict) {
      return res.status(400).json({
        message: `Bệnh nhân ${finalPatientName} đã có lịch khám khác vào đúng ${time} ngày ${date}. Vui lòng chọn giờ khác!`,
      });
    }

    const newAppointment = {
      id: generateAppointmentId(db.appointments, date),
      patientId,
      patientName: finalPatientName,
      patientGender: finalPatientGender,
      doctorId,
      doctorName: finalDoctorName,
      date,
      time,
      status: status || "Scheduled",
      reason: reason || "",
      notes: notes || "",
      vitals: vitals || null,
      prescription: Array.isArray(prescription) ? prescription : [],
    };

    db.appointments.push(newAppointment);
    await writeData(db);

    res.status(201).json(newAppointment);
  } catch (error) {
    console.error("Lỗi khi tạo lịch hẹn:", error);
    res.status(500).json({ message: "Lỗi khi tạo lịch hẹn mới!" });
  }
};

// [PUT] /api/appointments/:id - Cập nhật lịch hẹn (hỗ trợ sinh hiệu & bệnh nhân tự hủy lịch)
export const updateAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      patientId,
      patientName,
      patientGender,
      doctorId,
      doctorName,
      date,
      time,
      status,
      reason,
      notes,
      vitals,
      prescription,
    } = req.body;

    const db = await readData();
    if (!db.appointments) db.appointments = [];

    const index = db.appointments.findIndex(
      (app) => String(app.id) === String(id),
    );
    if (index === -1) {
      return res.status(404).json({ message: "Không tìm thấy lịch hẹn!" });
    }

    const current = db.appointments[index];

    // Bệnh nhân chỉ được phép tự hủy lịch hẹn của chính mình khi chưa hoàn thành
    if (req.user?.role === "Patient") {
      if (String(current.patientId) !== String(req.user.patientId)) {
        return res
          .status(403)
          .json({ message: "Bạn không có quyền chỉnh sửa lịch hẹn này!" });
      }
      if (status !== "Cancelled") {
        return res
          .status(403)
          .json({ message: "Bệnh nhân chỉ có thể thực hiện hủy lịch hẹn!" });
      }
      if (current.status === "Completed") {
        return res
          .status(400)
          .json({ message: "Không thể hủy ca khám đã hoàn thành!" });
      }

      db.appointments[index] = { ...current, status: "Cancelled" };
      await writeData(db);
      return res.status(200).json(db.appointments[index]);
    }

    // Kiểm tra trùng lịch cho nhân sự
    if (status !== "Cancelled") {
      const checkDoctorId = doctorId || current.doctorId;
      const checkPatientId = patientId || current.patientId;
      const checkDate = date || current.date;
      const checkTime = time || current.time;

      const isDoctorConflict = db.appointments.some(
        (app) =>
          String(app.id) !== String(id) &&
          String(app.doctorId) === String(checkDoctorId) &&
          app.date === checkDate &&
          app.time === checkTime &&
          app.status !== "Cancelled",
      );

      if (isDoctorConflict) {
        return res.status(400).json({
          message: `Bác sĩ đã có ca khám khác vào lúc ${checkTime} ngày ${checkDate}.`,
        });
      }

      const isPatientConflict = db.appointments.some(
        (app) =>
          String(app.id) !== String(id) &&
          String(app.patientId) === String(checkPatientId) &&
          app.date === checkDate &&
          app.time === checkTime &&
          app.status !== "Cancelled",
      );

      if (isPatientConflict) {
        return res.status(400).json({
          message: `Bệnh nhân này đã có lịch khám khác vào lúc ${checkTime} ngày ${checkDate}.`,
        });
      }
    }

    // Kiểm tra tồn kho thuốc nếu có cập nhật đơn thuốc
    if (Array.isArray(prescription) && prescription.length > 0) {
      const requestedMap = {};

      for (const item of prescription) {
        const medId = String(item.medicineId || "");
        const qty = Number(item.quantity) || 0;

        if (!medId || qty <= 0) {
          return res.status(400).json({
            message: "Số lượng thuốc kê đơn phải lớn hơn 0!",
          });
        }
        requestedMap[medId] = (requestedMap[medId] || 0) + qty;
      }

      for (const [medId, totalQty] of Object.entries(requestedMap)) {
        const med = (db.medicines || []).find((m) => String(m.id) === medId);
        if (!med) {
          return res.status(400).json({
            message: `Không tìm thấy thuốc mã ${medId} trong kho dược!`,
          });
        }

        const currentStock = Number(med.stock) || 0;
        if (currentStock <= 0) {
          return res.status(400).json({
            message: `Thuốc "${med.name}" hiện đã hết hàng trong kho!`,
          });
        }

        if (totalQty > currentStock) {
          return res.status(400).json({
            message: `Thuốc "${med.name}" chỉ còn tồn ${currentStock} ${med.unit}, không đủ để kê ${totalQty} ${med.unit}!`,
          });
        }
      }
    }

    db.appointments[index] = {
      ...current,
      patientId: patientId || current.patientId,
      patientName: patientName || current.patientName,
      patientGender: patientGender || current.patientGender,
      doctorId: doctorId || current.doctorId,
      doctorName: doctorName || current.doctorName,
      date: date || current.date,
      time: time || current.time,
      status: status || current.status,
      reason: reason !== undefined ? reason : current.reason,
      notes: notes !== undefined ? notes : current.notes,
      vitals: vitals !== undefined ? vitals : current.vitals || null,
      prescription:
        prescription !== undefined ? prescription : current.prescription || [],
    };

    await writeData(db);
    res.status(200).json(db.appointments[index]);
  } catch (error) {
    console.error("Lỗi khi cập nhật lịch hẹn:", error);
    res.status(500).json({ message: "Lỗi khi cập nhật lịch hẹn!" });
  }
};

// [DELETE] /api/appointments/:id - Xóa lịch hẹn
export const deleteAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const db = await readData();
    const initialLength = (db.appointments || []).length;

    db.appointments = (db.appointments || []).filter(
      (a) => String(a.id) !== String(id),
    );

    if (db.appointments.length === initialLength) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy lịch hẹn để xóa!" });
    }

    await writeData(db);
    res.status(200).json({ message: "Xóa lịch hẹn thành công!" });
  } catch (error) {
    res.status(500).json({ message: "Lỗi khi xóa lịch hẹn!" });
  }
};

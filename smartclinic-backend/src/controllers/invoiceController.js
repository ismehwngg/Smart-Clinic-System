import { readData, writeData } from "../utils/fileHelper.js";

const generateNextId = (list, prefix) => {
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

const calcAdmissionBedFee = (adm) => {
  const dailyPrice = Number(adm.dailyPrice) || 0;
  if (adm.status === "Discharged") {
    const days = Number(adm.daysStayed) || 1;
    return {
      daysStayed: days,
      totalFee: Number(adm.totalBedFee) || days * dailyPrice,
    };
  }
  const admittedAt = new Date(adm.admittedAt);
  const days = Math.max(
    1,
    Math.ceil((Date.now() - admittedAt.getTime()) / (1000 * 60 * 60 * 24)),
  );
  return {
    daysStayed: days,
    totalFee: days * dailyPrice,
  };
};

// [GET] /api/invoices - Lấy danh sách hóa đơn (lọc riêng cho Bệnh nhân)
export const getInvoices = async (req, res) => {
  try {
    const db = await readData();
    let invoices = db.invoices || [];

    if (req.user?.role === "Patient") {
      invoices = invoices.filter(
        (inv) => String(inv.patientId) === String(req.user.patientId),
      );
    }

    invoices.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.status(200).json(invoices);
  } catch (error) {
    res.status(500).json({ message: "Lỗi khi tải danh sách hóa đơn!" });
  }
};

// [POST] /api/invoices - Tạo hóa đơn (tự cộng phí CLS, tiền giường, tiền thuốc, trừ kho & BHYT)
export const createInvoice = async (req, res) => {
  try {
    const {
      appointmentId,
      patientId,
      patientName,
      consultationFee = 200000,
      labFee = 0,
      bedFee = 0,
      medicineFee = 0,
      paymentMethod,
      cashierName,
    } = req.body;

    const db = await readData();
    if (!db.invoices) db.invoices = [];

    const isAlreadyPaid = db.invoices.some(
      (inv) => String(inv.appointmentId) === String(appointmentId),
    );
    if (isAlreadyPaid) {
      return res
        .status(400)
        .json({ message: "Ca khám này đã được thanh toán!" });
    }

    const matchedApp = (db.appointments || []).find(
      (a) => String(a.id) === String(appointmentId),
    );
    if (!matchedApp) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy ca khám để lập hóa đơn!" });
    }

    const finalPatientId = patientId || matchedApp.patientId;
    const matchedPatient = (db.patients || []).find(
      (p) => String(p.id) === String(finalPatientId),
    );

    // 1. Tự động tính tiền thuốc từ đơn kê của ca khám
    const prescription = Array.isArray(matchedApp.prescription)
      ? matchedApp.prescription
      : [];
    const calculatedMedFee = prescription.reduce(
      (sum, item) =>
        sum + (Number(item.price) || 0) * (Number(item.quantity) || 0),
      0,
    );

    // 2. Tự động gom toàn bộ phiếu Cận lâm sàng (CLS) của ca khám
    const matchedLabs = (db.labOrders || []).filter(
      (o) => String(o.appointmentId) === String(appointmentId),
    );
    const calculatedLabFee = matchedLabs.reduce(
      (sum, o) => sum + (Number(o.price) || 0),
      0,
    );
    const labItems = matchedLabs.map((o) => ({
      id: o.id,
      serviceName: o.serviceName,
      category: o.category,
      price: Number(o.price) || 0,
      status: o.status,
    }));

    // 3. Tự động gom tiền giường từ hồ sơ Nội trú gắn với ca khám
    const matchedAdmissions = (db.admissions || []).filter(
      (a) => a.appointmentId && String(a.appointmentId) === String(appointmentId),
    );
    const bedItems = matchedAdmissions.map((adm) => {
      const { daysStayed, totalFee } = calcAdmissionBedFee(adm);
      return {
        id: adm.id,
        bedCode: adm.bedCode,
        room: adm.room,
        departmentName: adm.departmentName,
        dailyPrice: Number(adm.dailyPrice) || 0,
        daysStayed,
        totalFee,
        status: adm.status,
      };
    });
    const calculatedBedFee = bedItems.reduce(
      (sum, item) => sum + item.totalFee,
      0,
    );

    // 4. Tổng hợp viện phí & tự động khấu trừ BHYT theo hồ sơ bệnh nhân
    const consultVal = Number(consultationFee) || 0;
    const labVal =
      matchedLabs.length > 0 ? calculatedLabFee : Number(labFee) || 0;
    const bedVal =
      matchedAdmissions.length > 0 ? calculatedBedFee : Number(bedFee) || 0;
    const medVal =
      prescription.length > 0 ? calculatedMedFee : Number(medicineFee) || 0;

    const subTotal = consultVal + labVal + bedVal + medVal;

    const appliedBhytRate =
      matchedPatient?.bhytNumber && Number(matchedPatient?.bhytRate) > 0
        ? Number(matchedPatient.bhytRate)
        : 0;
    const computedDiscount = Math.round(subTotal * (appliedBhytRate / 100));
    const finalTotal = Math.max(0, subTotal - computedDiscount);

    const newInvoice = {
      id: `INV_${Date.now().toString().slice(-6)}`,
      appointmentId: matchedApp.id,
      patientId: finalPatientId,
      patientName:
        patientName ||
        matchedApp.patientName ||
        matchedPatient?.fullName ||
        "Bệnh nhân",
      consultationFee: consultVal,
      labFee: labVal,
      labItems,
      bedFee: bedVal,
      bedItems,
      medicineFee: medVal,
      subTotal,
      bhytRate: appliedBhytRate,
      bhytDiscount: computedDiscount,
      totalAmount: finalTotal,
      status: "Paid",
      paymentMethod: paymentMethod || "Tiền mặt",
      cashierName: cashierName || req.user?.fullName || "Thu ngân",
      createdAt: new Date().toISOString(),
    };

    // 5. Tự động trừ tồn kho theo đơn thuốc & ghi lịch sử xuất kho
    if (prescription.length > 0) {
      if (!db.stockLogs) db.stockLogs = [];

      prescription.forEach((item) => {
        const med = (db.medicines || []).find(
          (m) => String(m.id) === String(item.medicineId),
        );
        if (med) {
          const qty = Number(item.quantity) || 0;
          med.stock = Math.max(0, (Number(med.stock) || 0) - qty);

          db.stockLogs.push({
            id: generateNextId(db.stockLogs, "LOG"),
            medicineId: med.id,
            medicineName: med.name,
            type: "OUT",
            quantity: qty,
            note: `Xuất theo đơn ca khám ${matchedApp.id}`,
            createdBy: cashierName || req.user?.fullName || "Thu ngân",
            createdAt: new Date().toISOString(),
          });
        }
      });
    }

    db.invoices.push(newInvoice);
    await writeData(db);

    res.status(201).json(newInvoice);
  } catch (error) {
    console.error("Lỗi khi tạo hóa đơn:", error);
    res.status(500).json({ message: "Lỗi khi tạo hóa đơn thanh toán!" });
  }
};
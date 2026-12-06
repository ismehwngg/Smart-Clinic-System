import { readData } from "../utils/fileHelper.js";

// [GET] /api/reports/overview - Thống kê tổng hợp toàn hệ thống Mini-HIS
export const getSystemOverviewReport = async (req, res) => {
  try {
    const db = await readData();

    const invoices = db.invoices || [];
    const labOrders = db.labOrders || [];
    const beds = db.beds || [];
    const admissions = db.admissions || [];
    const medicines = db.medicines || [];
    const appointments = db.appointments || [];

    // 1. Cơ cấu doanh thu từ hóa đơn đã thanh toán
    const revenue = invoices.reduce(
      (acc, inv) => {
        acc.consultation += Number(inv.consultationFee) || 0;
        acc.labs += Number(inv.labFee) || 0;
        acc.inpatient += Number(inv.bedFee) || 0;
        acc.medicine += Number(inv.medicineFee) || 0;
        acc.subTotal += Number(inv.subTotal) || 0;
        acc.bhytDiscount += Number(inv.bhytDiscount) || 0;
        acc.patientPaid += Number(inv.totalAmount) || 0;
        return acc;
      },
      {
        consultation: 0,
        labs: 0,
        inpatient: 0,
        medicine: 0,
        subTotal: 0,
        bhytDiscount: 0,
        patientPaid: 0,
      },
    );

    // 2. Chỉ số Cận lâm sàng (CLS)
    const labStats = {
      total: labOrders.length,
      pending: labOrders.filter((o) => o.status === "Pending").length,
      inProgress: labOrders.filter((o) => o.status === "InProgress").length,
      completed: labOrders.filter((o) => o.status === "Completed").length,
      abnormal: labOrders.filter((o) => o.status === "Completed" && o.isAbnormal)
        .length,
    };

    // 3. Chỉ số Nội trú & Công suất giường
    const totalBeds = beds.length;
    const occupiedBeds = beds.filter((b) => b.status === "Occupied").length;
    const maintenanceBeds = beds.filter(
      (b) => b.status === "Maintenance",
    ).length;
    const inpatientStats = {
      totalBeds,
      occupiedBeds,
      availableBeds: Math.max(0, totalBeds - occupiedBeds - maintenanceBeds),
      maintenanceBeds,
      occupancyRate:
        totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0,
      activeAdmissions: admissions.filter((a) => a.status === "Active").length,
      dischargedAdmissions: admissions.filter((a) => a.status === "Discharged")
        .length,
    };

    // 4. Cảnh báo Kho dược (tồn kho <= 20)
    const lowStockMedicines = medicines
      .filter((m) => (Number(m.stock) || 0) <= 20)
      .map((m) => ({
        id: m.id,
        name: m.name,
        stock: Number(m.stock) || 0,
        unit: m.unit || "Viên",
      }))
      .sort((a, b) => a.stock - b.stock);

    // 5. Tổng quan lịch hẹn
    const appointmentStats = {
      total: appointments.length,
      completed: appointments.filter((a) => a.status === "Completed").length,
      cancelled: appointments.filter((a) => a.status === "Cancelled").length,
    };

    res.status(200).json({
      invoiceCount: invoices.length,
      revenue,
      labStats,
      inpatientStats,
      lowStockMedicines,
      appointmentStats,
    });
  } catch (error) {
    console.error("Lỗi tạo báo cáo tổng hợp:", error);
    res.status(500).json({ message: "Lỗi khi tải dữ liệu báo cáo tổng hợp!" });
  }
};
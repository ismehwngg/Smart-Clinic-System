import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Receipt,
  Search,
  Wallet,
  CheckCircle2,
  Clock,
  User,
  Pill,
  X,
  Printer,
  CreditCard,
  Banknote,
  TrendingUp,
  Calendar,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";

const CONSULTATION_FEE = 200000;

const TIME_LABELS = {
  all: "Tổng doanh thu (Tất cả)",
  today: "Doanh thu hôm nay",
  week: "Doanh thu 7 ngày qua",
  month: "Doanh thu tháng này",
};

export default function Invoices() {
  const [activeTab, setActiveTab] = useState("pending"); // 'pending' | 'paid'
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [timeFilter, setTimeFilter] = useState("all"); // 'all' | 'today' | 'week' | 'month'

  const [appointments, setAppointments] = useState([]);
  const [invoices, setInvoices] = useState([]);

  const userStr = localStorage.getItem("user");
  const currentUser = userStr ? JSON.parse(userStr) : null;

  // State cho Modal Thanh toán & Xem chi tiết
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("pay"); // 'pay' | 'view'
  const [selectedApp, setSelectedApp] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("Tiền mặt");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [labOrders, setLabOrders] = useState([]);
  const [patients, setPatients] = useState([]);
  const [admissions, setAdmissions] = useState([]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [appsRes, invRes, labsRes, patsRes, admRes] = await Promise.all([
        api.get("/appointments"),
        api.get("/invoices"),
        api.get("/labs"),
        api.get("/patients"),
        api.get("/inpatient/admissions"),
      ]);

      setAppointments(appsRes.data || []);
      setInvoices(invRes.data || []);
      setLabOrders(labsRes.data || []);
      setPatients(patsRes.data || []);
      setAdmissions(admRes.data || []);
    } catch (error) {
      console.error("Lỗi tải dữ liệu hóa đơn:", error);
      toast.error("Không thể tải dữ liệu viện phí!");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return "---";
    const parts = dateString.split("-");
    if (parts.length !== 3) return dateString;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  };

  const calculateMedicineFee = (prescription = []) => {
    return prescription.reduce(
      (total, med) => total + (med.price || 0) * (med.quantity || 0),
      0,
    );
  };
  const getBillingSummary = (app) => {
    if (!app) {
      return {
        appLabs: [],
        labFee: 0,
        bedItems: [],
        bedFee: 0,
        medicineFee: 0,
        subTotal: 0,
        bhytRate: 0,
        bhytDiscount: 0,
        totalAmount: 0,
      };
    }

    const appLabs = labOrders.filter(
      (o) => String(o.appointmentId) === String(app.id),
    );
    const labFee = appLabs.reduce((sum, o) => sum + (Number(o.price) || 0), 0);

    const appAdmissions = admissions.filter(
      (a) => a.appointmentId && String(a.appointmentId) === String(app.id),
    );
    const bedItems = appAdmissions.map((adm) => {
      const dailyPrice = Number(adm.dailyPrice) || 0;
      const daysStayed =
        adm.status === "Discharged"
          ? Number(adm.daysStayed) || 1
          : Math.max(
              1,
              Math.ceil(
                (Date.now() - new Date(adm.admittedAt).getTime()) /
                  (1000 * 60 * 60 * 24),
              ),
            );
      const totalFee =
        adm.status === "Discharged"
          ? Number(adm.totalBedFee) || daysStayed * dailyPrice
          : daysStayed * dailyPrice;

      return {
        id: adm.id,
        bedCode: adm.bedCode,
        room: adm.room,
        departmentName: adm.departmentName,
        dailyPrice,
        daysStayed,
        totalFee,
        status: adm.status,
      };
    });
    const bedFee = bedItems.reduce((sum, item) => sum + item.totalFee, 0);

    const medicineFee = calculateMedicineFee(app.prescription);
    const subTotal = CONSULTATION_FEE + labFee + bedFee + medicineFee;

    const patient = patients.find(
      (p) => String(p.id) === String(app.patientId),
    );
    const bhytRate =
      patient?.bhytNumber && Number(patient?.bhytRate) > 0
        ? Number(patient.bhytRate)
        : 0;
    const bhytDiscount = Math.round((subTotal * bhytRate) / 100);
    const totalAmount = Math.max(0, subTotal - bhytDiscount);

    return {
      appLabs,
      labFee,
      bedItems,
      bedFee,
      medicineFee,
      subTotal,
      bhytRate,
      bhytDiscount,
      totalAmount,
    };
  };

  const isWithinTimeFilter = (dateString) => {
    if (timeFilter === "all" || !dateString) return true;
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return true;
    const now = new Date();

    if (timeFilter === "today") {
      return (
        date.getDate() === now.getDate() &&
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear()
      );
    }

    if (timeFilter === "week") {
      const sevenDaysAgo = new Date(now);
      sevenDaysAgo.setDate(now.getDate() - 6);
      sevenDaysAgo.setHours(0, 0, 0, 0);
      return date >= sevenDaysAgo;
    }

    if (timeFilter === "month") {
      return (
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear()
      );
    }

    return true;
  };

  // Ca khám chờ thu tiền (luôn hiển thị tất cả để tránh bỏ sót công nợ)
  const allPendingInvoices = appointments.filter((app) => {
    const isCompleted = app.status === "Completed";
    const isNotPaid = !invoices.some(
      (inv) => String(inv.appointmentId) === String(app.id),
    );
    return isCompleted && isNotPaid;
  });

  // Hóa đơn đã thu lọc theo khoảng thời gian đang chọn
  const invoicesByTime = invoices.filter((inv) =>
    isWithinTimeFilter(inv.createdAt),
  );

  const totalRevenue = invoicesByTime.reduce(
    (sum, inv) => sum + (inv.totalAmount || 0),
    0,
  );

  // Lọc tiếp theo từ khóa tìm kiếm
  const pendingInvoices = allPendingInvoices.filter((app) => {
    const q = searchTerm.toLowerCase();
    return (
      (app.patientName || "").toLowerCase().includes(q) ||
      String(app.id || "")
        .toLowerCase()
        .includes(q)
    );
  });

  const paidInvoices = invoicesByTime.filter((inv) => {
    const q = searchTerm.toLowerCase();
    return (
      (inv.patientName || "").toLowerCase().includes(q) ||
      String(inv.id || "")
        .toLowerCase()
        .includes(q)
    );
  });

  const handleOpenPaymentModal = (app) => {
    setSelectedApp(app);
    setSelectedInvoice(null);
    setModalMode("pay");
    setPaymentMethod("Tiền mặt");
    setIsModalOpen(true);
  };

  const handleViewInvoice = (inv) => {
    const originalApp = appointments.find(
      (a) => String(a.id) === String(inv.appointmentId),
    );
    setSelectedInvoice(inv);
    setSelectedApp(
      originalApp || {
        patientName: inv.patientName,
        doctorName: "---",
        prescription: [],
      },
    );
    setModalMode("view");
    setIsModalOpen(true);
  };

  const handleConfirmPayment = async () => {
    if (!selectedApp) return;
    setIsSubmitting(true);

    const billing = getBillingSummary(selectedApp);

    try {
      const payload = {
        appointmentId: selectedApp.id,
        patientId: selectedApp.patientId,
        patientName: selectedApp.patientName,
        consultationFee: CONSULTATION_FEE,
        labFee: billing.labFee,
        bedFee: billing.bedFee,
        medicineFee: billing.medicineFee,
        bhytRate: billing.bhytRate,
        bhytDiscount: billing.bhytDiscount,
        totalAmount: billing.totalAmount,
        paymentMethod: paymentMethod,
        cashierName: currentUser?.fullName || currentUser?.username || "Lễ tân",
      };

      await api.post("/invoices", payload);
      toast.success("Thanh toán và xuất hóa đơn thành công!");

      setIsModalOpen(false);
      setSelectedApp(null);
      setActiveTab("paid");
      fetchData();
    } catch (error) {
      console.error("Lỗi khi lập hóa đơn:", error);
      toast.error(
        error.response?.data?.message || "Không thể lập hóa đơn lúc này!",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Đang tải dữ liệu viện phí...
      </div>
    );
  }
  const modalBilling = getBillingSummary(selectedApp);
  const modalLabs =
    modalMode === "view"
      ? selectedInvoice?.labItems || []
      : modalBilling.appLabs;
  const modalLabFee =
    modalMode === "view" ? selectedInvoice?.labFee || 0 : modalBilling.labFee;
  const modalBedItems =
    modalMode === "view"
      ? selectedInvoice?.bedItems || []
      : modalBilling.bedItems;
  const modalBedFee =
    modalMode === "view" ? selectedInvoice?.bedFee || 0 : modalBilling.bedFee;
  const modalBhytRate =
    modalMode === "view"
      ? Number(selectedInvoice?.bhytRate) || 0
      : modalBilling.bhytRate;
  const modalBhytDiscount =
    modalMode === "view"
      ? Number(selectedInvoice?.bhytDiscount) || 0
      : modalBilling.bhytDiscount;
  const modalFinalTotal =
    modalMode === "view"
      ? Number(selectedInvoice?.totalAmount) || 0
      : modalBilling.totalAmount;
  const modalSubTotal =
    modalMode === "view"
      ? Number(selectedInvoice?.subTotal) || modalFinalTotal + modalBhytDiscount
      : modalBilling.subTotal;

  return (
    <div className="space-y-5">
      {/* THẺ TÓM TẮT VIỆN PHÍ */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Ca chờ thu tiền
            </p>
            <p className="text-2xl font-semibold text-slate-900 mt-1">
              {allPendingInvoices.length}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {timeFilter === "all" ? "Hóa đơn đã xuất" : "Hóa đơn trong kỳ"}
            </p>
            <p className="text-2xl font-semibold text-slate-900 mt-1">
              {invoicesByTime.length}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center">
            <Receipt className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {TIME_LABELS[timeFilter]}
            </p>
            <p className="text-2xl font-semibold text-teal-700 mt-1">
              {totalRevenue.toLocaleString("vi-VN")}đ
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* KHỐI NỘI DUNG CHÍNH: TABS + BỘ LỌC + DANH SÁCH */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Tabs (không viền đen khi focus) */}
          <div className="inline-flex p-1 rounded-lg bg-slate-100/80 border border-slate-200/60 self-start">
            <button
              type="button"
              onClick={() => setActiveTab("pending")}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer border-0 outline-none focus:outline-none ${
                activeTab === "pending"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              <span>Chờ thu tiền</span>
              <span
                className={`px-1.5 py-0.5 rounded text-[11px] font-semibold ${
                  activeTab === "pending"
                    ? "bg-amber-50 text-amber-700"
                    : "bg-slate-200/70 text-slate-600"
                }`}
              >
                {pendingInvoices.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("paid")}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer border-0 outline-none focus:outline-none ${
                activeTab === "paid"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
              <span>Lịch sử hóa đơn</span>
              <span
                className={`px-1.5 py-0.5 rounded text-[11px] font-semibold ${
                  activeTab === "paid"
                    ? "bg-teal-50 text-teal-700"
                    : "bg-slate-200/70 text-slate-600"
                }`}
              >
                {paidInvoices.length}
              </span>
            </button>
          </div>

          {/* Bộ lọc thời gian + Ô tìm kiếm */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={timeFilter}
                onChange={(e) => setTimeFilter(e.target.value)}
                className="w-full sm:w-auto pl-8 pr-8 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all cursor-pointer"
              >
                <option value="all">Tất cả thời gian</option>
                <option value="today">Hôm nay</option>
                <option value="week">7 ngày qua</option>
                <option value="month">Tháng này</option>
              </select>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  activeTab === "pending"
                    ? "Tìm bệnh nhân chờ thanh toán..."
                    : "Tìm mã hóa đơn, tên bệnh nhân..."
                }
                className="w-full pl-9 pr-4 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
              />
            </div>
          </div>
        </div>

        {/* TAB 1: CHỜ THU TIỀN */}
        {activeTab === "pending" && (
          <div className="p-5">
            {pendingInvoices.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-sm bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                Không có ca khám nào đang chờ thanh toán.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {pendingInvoices.map((app) => {
                  const estTotal =
                    CONSULTATION_FEE + calculateMedicineFee(app.prescription);

                  return (
                    <div
                      key={app.id}
                      className="p-5 rounded-xl border border-slate-200/80 bg-white shadow-sm hover:shadow-md hover:border-slate-300 hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200/70 px-2.5 py-0.5 rounded-md">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                            Ca khám #{app.id}
                          </span>
                          <span className="text-xs text-slate-400 font-medium">
                            {formatDate(app.date)}
                          </span>
                        </div>

                        <h3 className="text-base font-semibold text-slate-900 truncate">
                          {app.patientName}
                        </h3>
                        <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                          <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">BS. {app.doctorName}</span>
                        </p>

                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 text-slate-500">
                            <Pill className="w-3.5 h-3.5 text-teal-600" />
                            {app.prescription?.length || 0} loại thuốc
                          </span>
                          <span className="font-semibold text-slate-900">
                            Tạm tính:{" "}
                            <span className="text-teal-700">
                              {estTotal.toLocaleString("vi-VN")}đ
                            </span>
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenPaymentModal(app)}
                        className="mt-4 w-full py-2 px-4 rounded-lg bg-teal-50 hover:bg-teal-600 text-teal-700 hover:text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer focus:outline-none"
                      >
                        <Wallet className="w-3.5 h-3.5" />
                        <span>Lập hóa đơn thu tiền</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: LỊCH SỬ HÓA ĐƠN */}
        {activeTab === "paid" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-slate-50/80 text-xs font-medium text-slate-500 border-b border-slate-100">
                  <th className="py-3 px-5">Mã HĐ</th>
                  <th className="py-3 px-4">Ngày giờ</th>
                  <th className="py-3 px-4">Bệnh nhân</th>
                  <th className="py-3 px-4 text-right">Tiền khám</th>
                  <th className="py-3 px-4 text-right">Tiền thuốc</th>
                  <th className="py-3 px-4 text-right">Tổng cộng</th>
                  <th className="py-3 px-4 text-center">Trạng thái</th>
                  <th className="py-3 px-5 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {paidInvoices.length === 0 ? (
                  <tr>
                    <td
                      colSpan="8"
                      className="py-12 text-center text-slate-400 text-sm"
                    >
                      Không có hóa đơn nào trong khoảng thời gian đã chọn.
                    </td>
                  </tr>
                ) : (
                  paidInvoices.map((inv) => (
                    <tr
                      key={inv.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3.5 px-5 font-mono text-xs font-semibold text-slate-700">
                        {inv.id}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500">
                        {new Date(inv.createdAt).toLocaleString("vi-VN")}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-900">
                        {inv.patientName}
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-600">
                        {(inv.consultationFee || 0).toLocaleString("vi-VN")}đ
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-600">
                        {(inv.medicineFee || 0).toLocaleString("vi-VN")}đ
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-teal-700">
                        {(inv.totalAmount || 0).toLocaleString("vi-VN")}đ
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                          Đã thu tiền
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-center">
                        <button
                          type="button"
                          onClick={() => handleViewInvoice(inv)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-teal-700 hover:bg-teal-50 transition-colors cursor-pointer focus:outline-none"
                          title="Xem & In biên lai"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL DÙNG CHUNG: LẬP HÓA ĐƠN / XEM & IN BIÊN LAI (REACT PORTAL) */}
      {isModalOpen &&
        selectedApp &&
        createPortal(
          <div
            className="invoice-print-portal fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4 sm:p-6"
            onClick={() => setIsModalOpen(false)}
          >
            <div
              id="printable-invoice"
              className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col max-h-[92vh]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header chuẩn chỉ xuất hiện khi in / lưu PDF */}
              <div className="hidden print:block px-6 pt-4 pb-3 border-b-2 border-slate-800">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h1 className="text-base font-bold uppercase tracking-wide text-slate-900">
                      PHÒNG KHÁM ĐA KHOA SMARTCLINIC
                    </h1>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Địa chỉ: Hà Nội · Hotline: 1900 6868
                    </p>
                  </div>
                  <div className="text-right text-[11px] text-slate-600">
                    <p className="font-mono font-semibold text-slate-900">
                      Số: #{selectedInvoice?.id || "---"}
                    </p>
                    <p>Mẫu biên lai thu viện phí</p>
                  </div>
                </div>
                <h2 className="text-center text-base font-bold uppercase text-slate-900 mt-3">
                  BIÊN LAI THU TIỀN VIỆN PHÍ
                </h2>
              </div>
              {/* Header Modal */}
              <div className="no-print px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center border ${
                      modalMode === "pay"
                        ? "bg-amber-50 text-amber-600 border-amber-100"
                        : "bg-teal-50 text-teal-600 border-teal-100"
                    }`}
                  >
                    <Receipt className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      {modalMode === "pay"
                        ? "Phiếu thanh toán viện phí"
                        : `Biên lai hóa đơn #${selectedInvoice?.id}`}
                    </h2>
                    <p className="text-xs text-slate-500">
                      SmartClinic · Quản lý viện phí
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer focus:outline-none"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Nội dung Modal */}
              <div className="p-6 overflow-y-auto print:overflow-visible print:p-4 print:space-y-3 space-y-5">
                {/* Thông tin hành chính */}
                <div className="grid grid-cols-2 gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-400 block">Bệnh nhân</span>
                    <span className="font-semibold text-slate-900 mt-0.5 block">
                      {selectedApp.patientName}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Mã ca khám</span>
                    <span className="font-semibold text-slate-900 font-mono mt-0.5 block">
                      #{selectedApp.id || selectedInvoice?.appointmentId}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">
                      Bác sĩ phụ trách
                    </span>
                    <span className="font-medium text-slate-800 mt-0.5 block">
                      {selectedApp.doctorName}
                    </span>
                  </div>
                  {modalMode === "view" && selectedInvoice?.createdAt && (
                    <div>
                      <span className="text-slate-400 block">
                        Thời gian thu
                      </span>
                      <span className="font-medium text-slate-800 mt-0.5 block">
                        {new Date(selectedInvoice.createdAt).toLocaleString(
                          "vi-VN",
                        )}
                      </span>
                    </div>
                  )}
                </div>

                {/* Bảng kê chi phí: Phí khám + Cận lâm sàng + Thuốc */}
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                      <tr>
                        <th className="py-2.5 px-4 font-medium">
                          Nội dung dịch vụ / Thuốc
                        </th>
                        <th className="py-2.5 px-4 text-right font-medium">
                          Thành tiền
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {/* 1. Phí khám lâm sàng */}
                      <tr>
                        <td className="py-3 px-4 font-medium text-slate-800">
                          Phí khám bệnh lâm sàng
                        </td>
                        <td className="py-3 px-4 text-right font-medium font-mono text-slate-900">
                          {(modalMode === "view"
                            ? selectedInvoice?.consultationFee || 0
                            : CONSULTATION_FEE
                          ).toLocaleString("vi-VN")}
                          đ
                        </td>
                      </tr>

                      {/* 2. Dịch vụ Cận lâm sàng (CLS) */}
                      {modalLabs.length > 0 ? (
                        modalLabs.map((lab, idx) => (
                          <tr key={lab.id || `lab-${idx}`}>
                            <td className="py-2.5 px-4 text-slate-700">
                              <p className="font-medium">{lab.serviceName}</p>
                              <span className="text-xs text-slate-400">
                                Cận lâm sàng
                                {lab.category ? ` · ${lab.category}` : ""}
                                {modalMode === "pay" &&
                                lab.status !== "Completed"
                                  ? " (Chưa trả kết quả)"
                                  : ""}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-right font-medium font-mono text-slate-900">
                              {(Number(lab.price) || 0).toLocaleString("vi-VN")}
                              đ
                            </td>
                          </tr>
                        ))
                      ) : modalLabFee > 0 ? (
                        <tr>
                          <td className="py-2.5 px-4 font-medium text-slate-700">
                            Dịch vụ Cận lâm sàng & Xét nghiệm
                          </td>
                          <td className="py-2.5 px-4 text-right font-medium font-mono text-slate-900">
                            {modalLabFee.toLocaleString("vi-VN")}đ
                          </td>
                        </tr>
                      ) : null}

                      {/* 3. Phí giường lưu & theo dõi */}
                      {modalBedItems.length > 0 ? (
                        modalBedItems.map((bed, idx) => (
                          <tr key={bed.id || `bed-${idx}`}>
                            <td className="py-2.5 px-4 text-slate-700">
                              <p className="font-medium">
                                Giường {bed.bedCode} ({bed.room})
                              </p>
                              <span className="text-xs text-slate-400">
                                Giường lưu
                                {bed.departmentName
                                  ? ` · ${bed.departmentName}`
                                  : ""}{" "}
                                · {bed.daysStayed} ngày ×{" "}
                                {(Number(bed.dailyPrice) || 0).toLocaleString(
                                  "vi-VN",
                                )}
                                đ
                                {modalMode === "pay" && bed.status === "Active"
                                  ? " (Đang lưu - tạm tính)"
                                  : ""}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-right font-medium font-mono text-slate-900">
                              {(Number(bed.totalFee) || 0).toLocaleString(
                                "vi-VN",
                              )}
                              đ
                            </td>
                          </tr>
                        ))
                      ) : modalBedFee > 0 ? (
                        <tr>
                          <td className="py-2.5 px-4 font-medium text-slate-700">
                            Phí giường lưu & theo dõi
                          </td>
                          <td className="py-2.5 px-4 text-right font-medium font-mono text-slate-900">
                            {modalBedFee.toLocaleString("vi-VN")}đ
                          </td>
                        </tr>
                      ) : null}

                      {/* 4. Thuốc kê đơn */}
                      {selectedApp.prescription?.map((med, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 px-4 text-slate-700">
                            <p className="font-medium">{med.medicineName}</p>
                            <span className="text-xs text-slate-400">
                              SL: {med.quantity} ×{" "}
                              {(med.price || 0).toLocaleString("vi-VN")}đ
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right font-medium font-mono text-slate-900">
                            {(
                              (med.price || 0) * (med.quantity || 0)
                            ).toLocaleString("vi-VN")}
                            đ
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Tạm tính, Khấu trừ BHYT & Tổng thanh toán */}
                <div className="rounded-lg bg-teal-50/70 border border-teal-100 p-4 space-y-2">
                  {modalBhytDiscount > 0 && (
                    <>
                      <div className="flex items-center justify-between text-xs text-slate-600">
                        <span>Tạm tính</span>
                        <span className="font-mono font-medium text-slate-800">
                          {modalSubTotal.toLocaleString("vi-VN")}đ
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-teal-700">
                        <span>BHYT đồng chi trả ({modalBhytRate}%)</span>
                        <span className="font-mono font-semibold">
                          -{modalBhytDiscount.toLocaleString("vi-VN")}đ
                        </span>
                      </div>
                      <div className="border-t border-teal-200/70 pt-2" />
                    </>
                  )}

                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-teal-900">
                      Tổng cộng thanh toán
                    </span>
                    <span className="text-xl font-bold font-mono text-teal-700">
                      {modalFinalTotal.toLocaleString("vi-VN")}đ
                    </span>
                  </div>
                </div>

                {/* Phương thức thanh toán / Trạng thái đã thu */}
                {modalMode === "pay" ? (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-2">
                      Phương thức thanh toán
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("Tiền mặt")}
                        className={`flex items-center justify-center gap-2 py-2.5 rounded-lg border text-sm font-medium transition-all cursor-pointer focus:outline-none ${
                          paymentMethod === "Tiền mặt"
                            ? "border-teal-600 bg-teal-50 text-teal-700"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <Banknote className="w-4 h-4" /> Tiền mặt
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("Chuyển khoản")}
                        className={`flex items-center justify-center gap-2 py-2.5 rounded-lg border text-sm font-medium transition-all cursor-pointer focus:outline-none ${
                          paymentMethod === "Chuyển khoản"
                            ? "border-teal-600 bg-teal-50 text-teal-700"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <CreditCard className="w-4 h-4" /> Chuyển khoản
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between p-3.5 bg-emerald-50 border border-emerald-100 rounded-lg text-xs">
                    <div className="flex items-center gap-2 text-emerald-700 font-semibold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        Đã thanh toán ({selectedInvoice?.paymentMethod})
                      </span>
                    </div>
                    <span className="text-emerald-700 font-medium">
                      Thu ngân: {selectedInvoice?.cashierName}
                    </span>
                  </div>
                )}
                {/* Khối chữ ký chỉ hiện khi in */}
                {modalMode === "view" && (
                  <div className="hidden print:grid grid-cols-2 gap-8 pt-4 mt-2 border-t border-dashed border-slate-300 text-center text-xs text-slate-800 break-inside-avoid">
                    <div>
                      <p className="font-semibold">Người nộp tiền</p>
                      <p className="text-[11px] italic text-slate-500 mt-0.5">
                        (Ký, ghi rõ họ tên)
                      </p>
                      <p className="mt-14 font-medium">
                        {selectedInvoice?.patientName ||
                          selectedApp?.patientName}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] italic text-slate-500 mb-0.5">
                        Ngày{" "}
                        {new Date(
                          selectedInvoice?.createdAt || Date.now(),
                        ).getDate()}{" "}
                        tháng{" "}
                        {new Date(
                          selectedInvoice?.createdAt || Date.now(),
                        ).getMonth() + 1}{" "}
                        năm{" "}
                        {new Date(
                          selectedInvoice?.createdAt || Date.now(),
                        ).getFullYear()}
                      </p>
                      <p className="font-semibold">Thu ngân lập phiếu</p>
                      <p className="text-[11px] italic text-slate-500 mt-0.5">
                        (Ký, ghi rõ họ tên)
                      </p>
                      <p className="mt-12 font-medium">
                        {selectedInvoice?.cashierName || "Thu ngân"}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Modal */}
              <div className="no-print px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-2.5 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium transition-colors cursor-pointer focus:outline-none"
                >
                  Đóng
                </button>

                {modalMode === "pay" ? (
                  <button
                    type="button"
                    onClick={handleConfirmPayment}
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium shadow-sm transition-colors cursor-pointer disabled:opacity-50 focus:outline-none"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    <span>
                      {isSubmitting ? "Đang xử lý..." : "Xác nhận thu tiền"}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium shadow-sm transition-colors cursor-pointer focus:outline-none"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>In hóa đơn</span>
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

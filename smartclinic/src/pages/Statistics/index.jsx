import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";
import {
  Users,
  Stethoscope,
  CalendarCheck,
  CheckCircle2,
  PieChart as PieChartIcon,
  TrendingUp,
  Award,
  RefreshCw,
  Download,
  Banknote,
  CreditCard,
  Wallet,
  Calendar,
  ArrowUpRight,
  BedDouble,
  FlaskConical,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";

const TIME_OPTIONS = [
  { key: "all", label: "Tất cả thời gian" },
  { key: "today", label: "Hôm nay" },
  { key: "week", label: "7 ngày qua" },
  { key: "month", label: "Tháng này" },
];

const STATUS_META = [
  { key: "Scheduled", label: "Chờ xác nhận", color: "#3b82f6" },
  { key: "Confirmed", label: "Đã xác nhận", color: "#f59e0b" },
  { key: "Completed", label: "Hoàn thành", color: "#10b981" },
  { key: "Cancelled", label: "Đã hủy", color: "#ef4444" },
];

const SPECIALTY_BADGES = {
  "Nội tổng quát": "bg-teal-50 text-teal-700 border-teal-200/70",
  "Ngoại khoa": "bg-blue-50 text-blue-700 border-blue-200/70",
  "Nhi khoa": "bg-amber-50 text-amber-700 border-amber-200/70",
  "Sản phụ khoa": "bg-rose-50 text-rose-700 border-rose-200/70",
  "Da liễu": "bg-purple-50 text-purple-700 border-purple-200/70",
  "Tai - Mũi - Họng": "bg-cyan-50 text-cyan-700 border-cyan-200/70",
  "Răng - Hàm - Mặt": "bg-indigo-50 text-indigo-700 border-indigo-200/70",
  default: "bg-slate-100 text-slate-700 border-slate-200",
};

const SPECIALTY_BAR_COLORS = [
  "bg-teal-600",
  "bg-blue-500",
  "bg-emerald-500",
  "bg-indigo-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-purple-500",
];

const formatCurrency = (value) =>
  `${(Number(value) || 0).toLocaleString("vi-VN")}đ`;

const formatCompactCurrency = (value) => {
  const num = Number(value) || 0;
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}tr`;
  if (num >= 1000) return `${Math.round(num / 1000)}k`;
  return `${num}`;
};

const CustomTooltip = ({ active, payload, label, isCurrency = false }) => {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-lg px-3.5 py-2.5 text-xs">
      {label && <p className="font-semibold text-slate-900 mb-1.5">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color || entry.payload?.color }}
              />
              {entry.name}:
            </span>
            <span className="font-semibold text-slate-900 font-mono">
              {isCurrency ? formatCurrency(entry.value) : `${entry.value} ca`}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function Statistics() {
  const [stats, setStats] = useState({
    totalPatients: 0,
    totalDoctors: 0,
    totalAppointments: 0,
    completedAppointments: 0,
  });
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [miniHisReport, setMiniHisReport] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const [timeFilter, setTimeFilter] = useState("all"); // 'all' | 'today' | 'week' | 'month'
  const [chartTab, setChartTab] = useState("appointments"); // 'appointments' | 'revenue'

  const userStr = localStorage.getItem("user");
  const currentUser = userStr ? JSON.parse(userStr) : null;
  const role = currentUser?.role || "Receptionist";
  const canViewFinance = role !== "Doctor";

  const fetchAnalyticsData = async (showToast = false) => {
    setIsLoading(true);
    try {
      const requests = [
        api.get("/stats"),
        api.get("/appointments"),
        api.get("/doctors"),
        api.get("/reports/overview").catch(() => ({ data: null })),
      ];

      if (canViewFinance) {
        requests.push(api.get("/invoices").catch(() => ({ data: [] })));
      }

      const [statsRes, appointmentsRes, doctorsRes, reportRes, invoicesRes] =
        await Promise.all(requests);

      setStats(statsRes.data || {});
      setAppointments(appointmentsRes.data || []);
      setDoctors(doctorsRes.data || []);
      setMiniHisReport(reportRes?.data || null);
      if (canViewFinance && invoicesRes) {
        setInvoices(invoicesRes.data || []);
      }

      if (showToast) {
        toast.success("Đã làm mới số liệu phân tích!");
      }
    } catch (error) {
      console.error("Lỗi khi tải dữ liệu thống kê:", error);
      toast.error("Không thể tải dữ liệu báo cáo & thống kê!");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  // Kiểm tra ngày nằm trong bộ lọc thời gian
  const isWithinTimeFilter = (dateInput) => {
    if (timeFilter === "all" || !dateInput) return true;
    const date = new Date(dateInput);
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

  // Dữ liệu đã lọc theo thời gian
  const filteredAppointments = useMemo(
    () => appointments.filter((app) => isWithinTimeFilter(app.date)),
    [appointments, timeFilter],
  );

  const filteredInvoices = useMemo(
    () => invoices.filter((inv) => isWithinTimeFilter(inv.createdAt)),
    [invoices, timeFilter],
  );

  // 1. Chỉ số tổng quan lịch hẹn
  const totalAppointments = filteredAppointments.length;
  const completedCount = filteredAppointments.filter(
    (a) => a.status === "Completed",
  ).length;
  const pendingCount = filteredAppointments.filter(
    (a) => a.status === "Scheduled" || a.status === "Confirmed",
  ).length;
  const completionRate =
    totalAppointments > 0
      ? Math.round((completedCount / totalAppointments) * 100)
      : 0;

  // 2. Chỉ số tài chính (đủ 4 nguồn thu + BHYT)
  const financeMetrics = useMemo(() => {
    const totalRevenue = filteredInvoices.reduce(
      (s, inv) => s + (Number(inv.totalAmount) || 0),
      0,
    );
    const consultationRevenue = filteredInvoices.reduce(
      (s, inv) => s + (Number(inv.consultationFee) || 0),
      0,
    );
    const labRevenue = filteredInvoices.reduce(
      (s, inv) => s + (Number(inv.labFee) || 0),
      0,
    );
    const bedRevenue = filteredInvoices.reduce(
      (s, inv) => s + (Number(inv.bedFee) || 0),
      0,
    );
    const medicineRevenue = filteredInvoices.reduce(
      (s, inv) => s + (Number(inv.medicineFee) || 0),
      0,
    );
    const bhytDiscount = filteredInvoices.reduce(
      (s, inv) => s + (Number(inv.bhytDiscount) || 0),
      0,
    );
    const cashCount = filteredInvoices.filter(
      (inv) => inv.paymentMethod === "Tiền mặt",
    ).length;
    const transferCount = filteredInvoices.filter(
      (inv) => inv.paymentMethod === "Chuyển khoản",
    ).length;

    return {
      totalRevenue,
      consultationRevenue,
      labRevenue,
      bedRevenue,
      medicineRevenue,
      bhytDiscount,
      cashCount,
      transferCount,
      invoiceCount: filteredInvoices.length,
    };
  }, [filteredInvoices]);

  // 3. Cơ cấu trạng thái cho Donut Chart
  const statusChartData = useMemo(() => {
    return STATUS_META.map((meta) => ({
      name: meta.label,
      key: meta.key,
      color: meta.color,
      count: filteredAppointments.filter((a) => a.status === meta.key).length,
    }));
  }, [filteredAppointments]);

  const activePieData = statusChartData.filter((item) => item.count > 0);

  // 4. Dữ liệu Xu hướng ca khám theo ngày (AreaChart)
  const appointmentTrendData = useMemo(() => {
    if (filteredAppointments.length === 0) return [];

    const grouped = {};
    filteredAppointments.forEach((app) => {
      const rawDate = app.date || "Chưa rõ";
      if (!grouped[rawDate]) {
        grouped[rawDate] = { rawDate, total: 0, completed: 0 };
      }
      grouped[rawDate].total += 1;
      if (app.status === "Completed") {
        grouped[rawDate].completed += 1;
      }
    });

    return Object.values(grouped)
      .sort((a, b) => new Date(a.rawDate) - new Date(b.rawDate))
      .map((item) => {
        const parts = item.rawDate.split("-");
        const label =
          parts.length === 3 ? `${parts[2]}/${parts[1]}` : item.rawDate;
        return { date: label, total: item.total, completed: item.completed };
      });
  }, [filteredAppointments]);

  // 5. Dữ liệu Doanh thu theo ngày tách 4 nguồn thu (Stacked BarChart)
  const revenueTrendData = useMemo(() => {
    if (filteredInvoices.length === 0) return [];

    const grouped = {};
    filteredInvoices.forEach((inv) => {
      const dateObj = new Date(inv.createdAt);
      const iso = Number.isNaN(dateObj.getTime())
        ? "Khác"
        : dateObj.toISOString().split("T")[0];

      if (!grouped[iso]) {
        grouped[iso] = {
          rawDate: iso,
          consultation: 0,
          labs: 0,
          inpatient: 0,
          medicine: 0,
        };
      }
      grouped[iso].consultation += Number(inv.consultationFee) || 0;
      grouped[iso].labs += Number(inv.labFee) || 0;
      grouped[iso].inpatient += Number(inv.bedFee) || 0;
      grouped[iso].medicine += Number(inv.medicineFee) || 0;
    });

    return Object.values(grouped)
      .sort((a, b) => new Date(a.rawDate) - new Date(b.rawDate))
      .map((item) => {
        const parts = item.rawDate.split("-");
        const label =
          parts.length === 3 ? `${parts[2]}/${parts[1]}` : item.rawDate;
        return {
          date: label,
          consultation: item.consultation,
          labs: item.labs,
          inpatient: item.inpatient,
          medicine: item.medicine,
        };
      });
  }, [filteredInvoices]);

  // 6. Bảng hiệu suất theo Bác sĩ
  const doctorPerformance = useMemo(() => {
    const map = {};

    filteredAppointments.forEach((app) => {
      const key = app.doctorId || app.doctorName || "unknown";
      if (!map[key]) {
        const matchedDoc = doctors.find(
          (d) =>
            String(d.id) === String(app.doctorId) ||
            (d.fullName &&
              app.doctorName &&
              d.fullName.toLowerCase() === app.doctorName.toLowerCase()),
        );
        map[key] = {
          id: matchedDoc?.id || app.doctorId || key,
          name: app.doctorName || matchedDoc?.fullName || "Chưa phân công",
          specialty: matchedDoc?.specialty || "Đa khoa",
          total: 0,
          completed: 0,
        };
      }
      map[key].total += 1;
      if (app.status === "Completed") {
        map[key].completed += 1;
      }
    });

    return Object.values(map)
      .map((doc) => ({
        ...doc,
        rate: doc.total > 0 ? Math.round((doc.completed / doc.total) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
  }, [filteredAppointments, doctors]);

  // 7. Phân bổ nhân sự theo Chuyên khoa (sắp xếp giảm dần)
  const specialtyStats = useMemo(() => {
    const map = {};
    doctors.forEach((doc) => {
      const spec = doc.specialty || "Đa khoa";
      map[spec] = (map[spec] || 0) + 1;
    });
    return Object.entries(map)
      .map(([name, count]) => ({
        name,
        count,
        percent:
          doctors.length > 0 ? Math.round((count / doctors.length) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [doctors]);

  // 8. Xuất báo cáo tổng hợp CSV
  const handleExportReport = () => {
    const scopeLabel =
      TIME_OPTIONS.find((t) => t.key === timeFilter)?.label || "Tất cả";
    const lines = [
      ["BAO CAO TONG HOP HE THONG SMARTCLINIC"],
      ["Pham vi thoi gian", `"${scopeLabel}"`],
      ["Ngay xuat", `"${new Date().toLocaleString("vi-VN")}"`],
      [],
      ["1. CHI SO TONG QUAN", "GIA TRI"],
      ["Tong ho so benh nhan", stats.totalPatients || 0],
      ["Doi ngu bac si", doctors.length || stats.totalDoctors || 0],
      ["Tong lich hen kham", totalAppointments],
      ["Ca da hoan thanh", completedCount],
      ["Ty le hoan thanh (%)", `${completionRate}%`],
    ];

    if (canViewFinance) {
      lines.push(
        ["So hoa don da xuat", financeMetrics.invoiceCount],
        ["Tong doanh thu thuc thu (VND)", financeMetrics.totalRevenue],
        ["Doanh thu phi kham (VND)", financeMetrics.consultationRevenue],
        ["Doanh thu can lam sang (VND)", financeMetrics.labRevenue],
        ["Doanh thu giuong luu (VND)", financeMetrics.bedRevenue],
        ["Doanh thu tien thuoc (VND)", financeMetrics.medicineRevenue],
        ["BHYT dong chi tra (VND)", financeMetrics.bhytDiscount],
      );
    }

    if (miniHisReport) {
      lines.push(
        [],
        ["2. VAN HANH GIUONG LUU, CAN LAM SANG & KHO DUOC", "GIA TRI"],
        [
          "Cong suat giuong luu (%)",
          `${miniHisReport.inpatientStats?.occupancyRate || 0}%`,
        ],
        [
          "Giuong dang su dung / Tong so",
          `${miniHisReport.inpatientStats?.occupiedBeds || 0}/${miniHisReport.inpatientStats?.totalBeds || 0}`,
        ],
        ["Tong phieu can lam sang", miniHisReport.labStats?.total || 0],
        ["Phieu CLS bat thuong", miniHisReport.labStats?.abnormal || 0],
        [
          "So thuoc sap het ton kho (<=20)",
          miniHisReport.lowStockMedicines?.length || 0,
        ],
      );
    }

    lines.push(
      [],
      [
        "3. HIEU SUAT THEO BAC SI",
        "CHUYEN KHOA",
        "TONG CA",
        "HOAN THANH",
        "TY LE",
      ],
    );
    doctorPerformance.forEach((doc) => {
      lines.push([
        `"${doc.name}"`,
        `"${doc.specialty}"`,
        doc.total,
        doc.completed,
        `${doc.rate}%`,
      ]);
    });

    lines.push([], ["4. PHAN BO NHAN SU CHUYEN KHOA", "SO BAC SI", "TY TRONG"]);
    specialtyStats.forEach((spec) => {
      lines.push([`"${spec.name}"`, spec.count, `${spec.percent}%`]);
    });

    const csvContent = "\uFEFF" + lines.map((row) => row.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute(
      "download",
      `Bao_cao_SmartClinic_${new Date().toISOString().slice(0, 10)}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Đã xuất file báo cáo tổng hợp (CSV)!");
  };

  if (isLoading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Đang tổng hợp dữ liệu báo cáo & phân tích...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* 1. THANH ĐIỀU KHIỂN BÁO CÁO (LỌC THỜI GIAN + XUẤT CSV + LÀM MỚI) */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 mr-1">
            <Calendar className="w-4 h-4 text-teal-600" />
            <span>Kỳ báo cáo:</span>
          </div>
          <div className="inline-flex p-1 rounded-lg bg-slate-100/80 border border-slate-200/60">
            {TIME_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setTimeFilter(opt.key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer focus:outline-none ${
                  timeFilter === opt.key
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 self-end md:self-auto">
          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium transition-colors cursor-pointer focus:outline-none"
          >
            <Download className="w-3.5 h-3.5 text-teal-600" />
            <span>Xuất báo cáo CSV</span>
          </button>

          <button
            type="button"
            onClick={() => fetchAnalyticsData(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium shadow-sm transition-colors cursor-pointer focus:outline-none"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* 2. 4 THẺ CHỈ SỐ KPI CHỦ LỰC */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Doanh thu (Admin/Lễ tân) hoặc Đội ngũ bác sĩ (Bác sĩ) */}
        {canViewFinance ? (
          <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Tổng doanh thu thực thu
                </p>
                <h3 className="text-2xl font-semibold text-teal-700 mt-1.5">
                  {formatCurrency(financeMetrics.totalRevenue)}
                </h3>
              </div>
              <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center shrink-0">
                <Wallet className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">
                {financeMetrics.invoiceCount} hóa đơn · BHYT -
                {formatCompactCurrency(financeMetrics.bhytDiscount)}
              </span>
              <Link
                to="/invoices"
                className="font-medium text-teal-600 hover:text-teal-700 inline-flex items-center gap-0.5 shrink-0"
              >
                Đối soát <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Đội ngũ bác sĩ
                </p>
                <h3 className="text-2xl font-semibold text-slate-900 mt-1.5">
                  {doctors.length || stats.totalDoctors || 0}
                </h3>
              </div>
              <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center shrink-0">
                <Stethoscope className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">
                {specialtyStats.length} chuyên khoa hoạt động
              </span>
              <Link
                to="/doctors"
                className="font-medium text-teal-600 hover:text-teal-700 inline-flex items-center gap-0.5"
              >
                Danh sách <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}

        {/* KPI 2: Tổng Hồ sơ Bệnh nhân */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Hồ sơ bệnh nhân
              </p>
              <h3 className="text-2xl font-semibold text-slate-900 mt-1.5">
                {stats.totalPatients || 0}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              {doctors.length || stats.totalDoctors || 0} bác sĩ ·{" "}
              {specialtyStats.length} khoa
            </span>
            <Link
              to="/patients"
              className="font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-0.5"
            >
              Chi tiết <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* KPI 3: Tổng Lịch hẹn khám */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Tổng lịch hẹn khám
              </p>
              <h3 className="text-2xl font-semibold text-slate-900 mt-1.5">
                {totalAppointments}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shrink-0">
              <CalendarCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-amber-700 font-medium">
              {pendingCount} ca đang chờ xử lý
            </span>
            <Link
              to="/appointments"
              className="font-medium text-amber-600 hover:text-amber-700 inline-flex items-center gap-0.5"
            >
              Điều phối <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* KPI 4: Hiệu suất hoàn thành */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Tỷ lệ hoàn thành ca
              </p>
              <div className="flex items-baseline gap-2 mt-1.5">
                <h3 className="text-2xl font-semibold text-slate-900">
                  {completionRate}%
                </h3>
                <span className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-md font-medium">
                  {completedCount}/{totalAppointments} ca
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${completionRate}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3. TẦNG BIỂU ĐỒ CHÍNH: XU HƯỚNG & DOANH THU (8/12) + CƠ CẤU TRẠNG THÁI (4/12) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Biểu đồ đa chế độ (Lưu lượng ca khám / Doanh thu 4 nguồn) */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {chartTab === "appointments"
                    ? "Xu hướng lưu lượng ca khám theo ngày"
                    : "Phân tích doanh thu theo 4 nguồn thu"}
                </h3>
                <p className="text-xs text-slate-500">
                  {chartTab === "appointments"
                    ? "So sánh tổng số ca đặt lịch với số ca đã khám hoàn thành"
                    : "Cơ cấu Khám bệnh, Cận lâm sàng, Giường lưu và Tiền thuốc theo ngày"}
                </p>
              </div>
            </div>

            {canViewFinance && (
              <div className="inline-flex p-1 rounded-lg bg-slate-100/80 border border-slate-200/60 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setChartTab("appointments")}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-all cursor-pointer focus:outline-none ${
                    chartTab === "appointments"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Lưu lượng khám
                </button>
                <button
                  type="button"
                  onClick={() => setChartTab("revenue")}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-all cursor-pointer focus:outline-none ${
                    chartTab === "revenue"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Doanh thu
                </button>
              </div>
            )}
          </div>

          {/* Vùng vẽ biểu đồ */}
          {chartTab === "appointments" ? (
            <>
              <div className="flex items-center gap-5 mb-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                  Tổng ca đặt lịch
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  Ca đã hoàn thành
                </span>
              </div>

              {appointmentTrendData.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-sm text-slate-400 bg-slate-50/50 rounded-lg border border-dashed border-slate-200">
                  Chưa có dữ liệu lịch hẹn trong khoảng thời gian đã chọn.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={appointmentTrendData}
                      margin={{ top: 10, right: 16, left: -16, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient
                          id="statTotal"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#3b82f6"
                            stopOpacity={0.22}
                          />
                          <stop
                            offset="95%"
                            stopColor="#3b82f6"
                            stopOpacity={0}
                          />
                        </linearGradient>
                        <linearGradient
                          id="statCompleted"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#10b981"
                            stopOpacity={0.25}
                          />
                          <stop
                            offset="95%"
                            stopColor="#10b981"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#f1f5f9"
                      />
                      <XAxis
                        dataKey="date"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#64748b", fontSize: 12 }}
                      />
                      <YAxis
                        allowDecimals={false}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#64748b", fontSize: 12 }}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="total"
                        name="Tổng ca đặt lịch"
                        stroke="#3b82f6"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#statTotal)"
                      />
                      <Area
                        type="monotone"
                        dataKey="completed"
                        name="Ca đã hoàn thành"
                        stroke="#10b981"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#statCompleted)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-4 mb-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-teal-600" />
                  Phí khám lâm sàng
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500" />
                  Cận lâm sàng
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" />
                  Giường lưu
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" />
                  Tiền thuốc kê đơn
                </span>
              </div>

              {revenueTrendData.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-sm text-slate-400 bg-slate-50/50 rounded-lg border border-dashed border-slate-200">
                  Chưa có hóa đơn thu tiền trong khoảng thời gian đã chọn.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={revenueTrendData}
                      margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#f1f5f9"
                      />
                      <XAxis
                        dataKey="date"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#64748b", fontSize: 12 }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={formatCompactCurrency}
                        tick={{ fill: "#64748b", fontSize: 12 }}
                      />
                      <Tooltip
                        cursor={{ fill: "#f8fafc" }}
                        content={<CustomTooltip isCurrency />}
                      />
                      <Bar
                        dataKey="consultation"
                        name="Phí khám"
                        stackId="rev"
                        fill="#0d9488"
                        barSize={36}
                      />
                      <Bar
                        dataKey="labs"
                        name="Cận lâm sàng"
                        stackId="rev"
                        fill="#6366f1"
                        barSize={36}
                      />
                      <Bar
                        dataKey="inpatient"
                        name="Giường lưu"
                        stackId="rev"
                        fill="#3b82f6"
                        barSize={36}
                      />
                      <Bar
                        dataKey="medicine"
                        name="Tiền thuốc"
                        stackId="rev"
                        fill="#fbbf24"
                        radius={[6, 6, 0, 0]}
                        barSize={36}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Dải tóm tắt 4 nguồn thu, BHYT & phương thức thanh toán */}
              <div className="mt-4 pt-3.5 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-slate-500 block">Phí khám</span>
                  <span className="font-semibold text-slate-900 font-mono mt-0.5 block">
                    {formatCurrency(financeMetrics.consultationRevenue)}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-slate-500 block">Cận lâm sàng</span>
                  <span className="font-semibold text-indigo-700 font-mono mt-0.5 block">
                    {formatCurrency(financeMetrics.labRevenue)}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-slate-500 block">Giường lưu</span>
                  <span className="font-semibold text-blue-700 font-mono mt-0.5 block">
                    {formatCurrency(financeMetrics.bedRevenue)}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-slate-500 block">Tiền thuốc</span>
                  <span className="font-semibold text-amber-700 font-mono mt-0.5 block">
                    {formatCurrency(financeMetrics.medicineRevenue)}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-100">
                  <span className="text-emerald-700 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" /> BHYT trừ
                  </span>
                  <span className="font-semibold text-emerald-700 font-mono mt-0.5 block">
                    -{formatCurrency(financeMetrics.bhytDiscount)}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-slate-500 block">Thanh toán</span>
                  <div className="flex items-center gap-2 font-semibold text-slate-900 mt-0.5">
                    <span
                      className="inline-flex items-center gap-0.5"
                      title="Tiền mặt"
                    >
                      <Banknote className="w-3 h-3 text-teal-600" />
                      {financeMetrics.cashCount}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span
                      className="inline-flex items-center gap-0.5"
                      title="Chuyển khoản"
                    >
                      <CreditCard className="w-3 h-3 text-blue-600" />
                      {financeMetrics.transferCount}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Biểu đồ tròn Cơ cấu trạng thái (4/12) */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between">
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
            <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center shrink-0">
              <PieChartIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Cơ cấu trạng thái ca khám
              </h3>
              <p className="text-xs text-slate-500">
                Tỷ trọng phân bổ theo từng khâu xử lý
              </p>
            </div>
          </div>

          <div className="relative h-52 w-full my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={
                    activePieData.length > 0
                      ? activePieData
                      : [
                          {
                            name: "Chưa có dữ liệu",
                            count: 1,
                            color: "#e2e8f0",
                          },
                        ]
                  }
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={78}
                  paddingAngle={activePieData.length > 1 ? 3 : 0}
                  dataKey="count"
                >
                  {(activePieData.length > 0
                    ? activePieData
                    : [{ color: "#e2e8f0" }]
                  ).map((entry, index) => (
                    <Cell
                      key={`pie-cell-${index}`}
                      fill={entry.color}
                      stroke="none"
                    />
                  ))}
                </Pie>
                {activePieData.length > 0 && (
                  <Tooltip content={<CustomTooltip />} />
                )}
              </PieChart>
            </ResponsiveContainer>

            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-semibold text-slate-900">
                {totalAppointments}
              </span>
              <span className="text-xs text-slate-500">Tổng ca khám</span>
            </div>
          </div>

          <div className="space-y-2.5 pt-3.5 border-t border-slate-100">
            {statusChartData.map((item) => {
              const percent =
                totalAppointments > 0
                  ? Math.round((item.count / totalAppointments) * 100)
                  : 0;
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-700 font-medium">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {item.count} ca
                    </span>
                    <span className="text-slate-500 w-9 text-right font-mono">
                      ({percent}%)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. TẦNG PHÂN TÍCH VẬN HÀNH: HIỆU SUẤT BÁC SĨ (7/12) & PHÂN BỔ CHUYÊN KHOA (5/12) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Bảng Hiệu suất đội ngũ bác sĩ */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
                <Stethoscope className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Hiệu suất khám theo bác sĩ
                </h3>
                <p className="text-xs text-slate-500">
                  Khối lượng tiếp nhận và tỷ lệ hoàn thành ca khám
                </p>
              </div>
            </div>

            <Link
              to="/doctors"
              className="text-xs font-medium text-teal-600 hover:text-teal-700 inline-flex items-center gap-0.5"
            >
              Xem đội ngũ <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {doctorPerformance.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              Chưa có dữ liệu phân bổ ca khám trong kỳ này.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-medium text-slate-500">
                    <th className="py-3 px-5">Bác sĩ</th>
                    <th className="py-3 px-4">Chuyên khoa</th>
                    <th className="py-3 px-4 text-center">Số ca</th>
                    <th className="py-3 px-5 text-right">Hoàn thành</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {doctorPerformance.map((doc) => {
                    const badgeClass =
                      SPECIALTY_BADGES[doc.specialty] ||
                      SPECIALTY_BADGES.default;

                    return (
                      <tr
                        key={doc.id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3 px-5 font-medium text-slate-900">
                          {doc.name}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${badgeClass}`}
                          >
                            {doc.specialty}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center font-semibold text-slate-800">
                          {doc.total}
                        </td>
                        <td className="py-3 px-5">
                          <div className="flex items-center justify-end gap-2.5">
                            <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden hidden sm:block">
                              <div
                                className="h-full bg-teal-600 rounded-full"
                                style={{ width: `${doc.rate}%` }}
                              />
                            </div>
                            <span className="text-xs font-semibold text-slate-700 font-mono w-10 text-right">
                              {doc.rate}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Phân bổ nhân sự theo chuyên khoa */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-slate-100">
              <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center shrink-0">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Phân bổ nhân sự theo chuyên khoa
                </h3>
                <p className="text-xs text-slate-500">
                  Cơ cấu bác sĩ hiện đang công tác tại phòng khám
                </p>
              </div>
            </div>

            {specialtyStats.length === 0 ? (
              <div className="py-10 text-center text-slate-400 text-sm">
                Chưa có dữ liệu chuyên khoa.
              </div>
            ) : (
              <div className="space-y-3.5">
                {specialtyStats.map((spec, idx) => (
                  <div key={spec.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800">
                        {spec.name}
                      </span>
                      <span className="text-slate-600 font-medium">
                        {spec.count} bác sĩ{" "}
                        <span className="text-slate-400 font-mono">
                          ({spec.percent}%)
                        </span>
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          SPECIALTY_BAR_COLORS[
                            idx % SPECIALTY_BAR_COLORS.length
                          ]
                        }`}
                        style={{ width: `${spec.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Tổng số chuyên khoa hoạt động</span>
            <span className="font-semibold text-teal-700 text-sm">
              {specialtyStats.length} chuyên khoa
            </span>
          </div>
        </div>
      </div>

      {/* 5. TẦNG VẬN HÀNH CHUYÊN MÔN: GIƯỜNG LƯU · CẬN LÂM SÀNG · CẢNH BÁO KHO DƯỢC */}
      {miniHisReport && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Giường lưu & Theo dõi */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
                  <BedDouble className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Giường lưu & Theo dõi
                  </h3>
                  <p className="text-xs text-slate-500">
                    Công suất:{" "}
                    {miniHisReport.inpatientStats?.occupancyRate || 0}%
                  </p>
                </div>
              </div>
              <Link
                to="/inpatient"
                className="text-xs font-medium text-teal-600 hover:text-teal-700 inline-flex items-center gap-0.5"
              >
                Sơ đồ <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-lg bg-blue-50/60 border border-blue-100">
                <p className="text-lg font-bold font-mono text-blue-700">
                  {miniHisReport.inpatientStats?.occupiedBeds || 0}
                </p>
                <p className="text-[11px] text-slate-600">Đang lưu</p>
              </div>
              <div className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-100">
                <p className="text-lg font-bold font-mono text-emerald-700">
                  {miniHisReport.inpatientStats?.availableBeds || 0}
                </p>
                <p className="text-[11px] text-slate-600">Giường trống</p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                <p className="text-lg font-bold font-mono text-slate-700">
                  {miniHisReport.inpatientStats?.dischargedAdmissions || 0}
                </p>
                <p className="text-[11px] text-slate-600">Đã kết thúc</p>
              </div>
            </div>
          </div>

          {/* Cận lâm sàng */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
                  <FlaskConical className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Chỉ số Cận lâm sàng
                  </h3>
                  <p className="text-xs text-slate-500">
                    Tổng {miniHisReport.labStats?.total || 0} phiếu chỉ định
                  </p>
                </div>
              </div>
              <Link
                to="/labs"
                className="text-xs font-medium text-teal-600 hover:text-teal-700 inline-flex items-center gap-0.5"
              >
                Phòng XN <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Chờ tiếp nhận / Đang làm</span>
                <span className="font-mono font-semibold text-amber-600">
                  {(miniHisReport.labStats?.pending || 0) +
                    (miniHisReport.labStats?.inProgress || 0)}{" "}
                  phiếu
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Đã trả kết quả</span>
                <span className="font-mono font-semibold text-emerald-700">
                  {miniHisReport.labStats?.completed || 0} phiếu
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Cảnh báo bất thường</span>
                <span className="font-mono font-semibold text-red-600">
                  {miniHisReport.labStats?.abnormal || 0} phiếu
                </span>
              </div>
            </div>
          </div>

          {/* Cảnh báo Kho dược */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Thuốc sắp hết (
                    {miniHisReport.lowStockMedicines?.length || 0})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Tồn kho từ 20 đơn vị trở xuống
                  </p>
                </div>
              </div>
              <Link
                to="/medicines"
                className="text-xs font-medium text-teal-600 hover:text-teal-700 inline-flex items-center gap-0.5"
              >
                Kho dược <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {!miniHisReport.lowStockMedicines ||
            miniHisReport.lowStockMedicines.length === 0 ? (
              <p className="text-xs text-slate-500 py-3 text-center bg-slate-50 rounded-lg border border-slate-100">
                Tồn kho dược đang ở mức an toàn.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                {miniHisReport.lowStockMedicines.slice(0, 4).map((med) => (
                  <div
                    key={med.id}
                    className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-0"
                  >
                    <span className="text-slate-800 font-medium truncate pr-2">
                      {med.name}
                    </span>
                    <span
                      className={`font-mono font-semibold shrink-0 ${
                        med.stock === 0 ? "text-red-600" : "text-amber-600"
                      }`}
                    >
                      {med.stock} {med.unit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

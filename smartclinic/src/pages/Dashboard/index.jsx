import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  UserPlus,
  CalendarPlus,
  Users,
  Stethoscope,
  CalendarCheck,
  ChevronRight,
  Phone,
  Clock,
  BarChart3,
  ArrowUpRight,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";

const getInitial = (name) => {
  if (!name) return "U";
  const parts = name.trim().split(" ");
  return parts[parts.length - 1].charAt(0).toUpperCase();
};

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalPatients: 0,
    totalDoctors: 0,
    totalAppointments: 0,
    completedAppointments: 0,
    statusBreakdown: [],
  });
  const [recentAppointments, setRecentAppointments] = useState([]);
  const [doctorsList, setDoctorsList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const userStr = localStorage.getItem("user");
  const currentUser = userStr ? JSON.parse(userStr) : null;
  const role = currentUser?.role || "Receptionist";

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [statsRes, appointmentsRes, doctorsRes] = await Promise.all([
          api.get("/stats"),
          api.get("/appointments"),
          api.get("/doctors"),
        ]);

        setStats(statsRes.data);

        const sorted = (appointmentsRes.data || []).sort(
          (a, b) => new Date(b.date) - new Date(a.date),
        );
        setRecentAppointments(sorted.slice(0, 5));
        setDoctorsList((doctorsRes.data || []).slice(0, 4));
      } catch (error) {
        console.error("Lỗi khi tải trang chủ:", error);
        toast.error("Không thể tải dữ liệu bàn làm việc!");
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Chào buổi sáng";
    if (hour < 18) return "Chào buổi chiều";
    return "Chào buổi tối";
  };

  const getTodayFormatted = () => {
    const today = new Date();
    return today.toLocaleDateString("vi-VN", {
      weekday: "long",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const parts = dateString.split("-");
    if (parts.length !== 3) return dateString;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  };

  const rawChart =
    stats.chartData ||
    stats.statusBreakdown ||
    stats.appointmentsByStatus ||
    [];
  const pendingFromChart = rawChart
    .filter(
      (item) =>
        (item.name || item.status) === "Đã lên lịch" ||
        (item.name || item.status) === "Đã xác nhận" ||
        (item.name || item.status) === "Scheduled",
    )
    .reduce((sum, item) => sum + (item.count || item.value || 0), 0);

  const pendingCount =
    pendingFromChart > 0
      ? pendingFromChart
      : Math.max(
          0,
          (stats.totalAppointments || 0) - (stats.completedAppointments || 0),
        );

  const completionRate =
    stats.totalAppointments > 0
      ? Math.round(
          ((stats.completedAppointments || 0) / stats.totalAppointments) * 100,
        )
      : 0;

  const renderStatusBadge = (status) => {
    const statusMap = {
      Scheduled: {
        label: "Đã lên lịch",
        classes: "bg-blue-50 text-blue-700 border-blue-200/70",
      },
      Confirmed: {
        label: "Đã xác nhận",
        classes: "bg-amber-50 text-amber-700 border-amber-200/70",
      },
      Completed: {
        label: "Đã hoàn thành",
        classes: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
      },
      Cancelled: {
        label: "Đã hủy",
        classes: "bg-red-50 text-red-700 border-red-200/70",
      },
    };
    const current = statusMap[status] || {
      label: status,
      classes: "bg-slate-100 text-slate-700 border-slate-200",
    };
    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border ${current.classes}`}
      >
        {current.label}
      </span>
    );
  };

  if (isLoading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Đang khởi tạo không gian làm việc SmartClinic...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. THANH CHÀO HỎI & THAO TÁC NHANH */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 bg-teal-50 border border-teal-100 px-2.5 py-1 rounded-md">
            <CalendarDays className="w-3.5 h-3.5" />
            <span className="capitalize">{getTodayFormatted()}</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
            {getGreeting()}, {currentUser?.fullName || "Nhân viên y tế"}
          </h1>

          <p className="text-sm text-slate-500">
            Hệ thống đang hoạt động ổn định. Hiện có{" "}
            <span className="font-semibold text-slate-900">
              {pendingCount} ca khám
            </span>{" "}
            đang chờ xử lý tiếp đón và khám chữa bệnh.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {role === "Admin" || role === "Receptionist" ? (
            <>
              <Link
                to="/appointments/create"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-sm font-medium transition-colors"
              >
                <CalendarPlus className="w-4 h-4 text-slate-500" />
                <span>Đặt lịch hẹn</span>
              </Link>

              <Link
                to="/patients/create"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium shadow-sm transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                <span>Tiếp nhận bệnh nhân</span>
              </Link>
            </>
          ) : (
            <Link
              to="/appointments"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium shadow-sm transition-colors"
            >
              <CalendarCheck className="w-4 h-4" />
              <span>Xem lịch khám hôm nay</span>
            </Link>
          )}
        </div>
      </div>

      {/* 2. 4 THẺ KPI TỔNG QUAN */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Thẻ 1: Bệnh nhân */}
        <Link
          to="/patients"
          className="group bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-teal-300 hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Tổng hồ sơ bệnh nhân
            </span>
            <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-slate-900">
              {stats.totalPatients}
            </span>
            <span className="inline-flex items-center gap-0.5 text-xs font-medium text-teal-600 group-hover:translate-x-0.5 transition-transform">
              Quản lý <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </Link>

        {/* Thẻ 2: Bác sĩ */}
        <Link
          to="/doctors"
          className="group bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-blue-300 hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Đội ngũ bác sĩ
            </span>
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center">
              <Stethoscope className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-slate-900">
              {stats.totalDoctors}
            </span>
            <span className="inline-flex items-center gap-0.5 text-xs font-medium text-blue-600 group-hover:translate-x-0.5 transition-transform">
              Danh sách <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </Link>

        {/* Thẻ 3: Lịch hẹn */}
        <Link
          to="/appointments"
          className="group bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-amber-300 hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Lịch hẹn khám
            </span>
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-semibold text-slate-900">
                {stats.totalAppointments}
              </span>
              <span className="text-xs text-amber-600 font-medium">
                ({pendingCount} chờ)
              </span>
            </div>
            <span className="inline-flex items-center gap-0.5 text-xs font-medium text-amber-600 group-hover:translate-x-0.5 transition-transform">
              Điều phối <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </Link>

        {/* Thẻ 4: Thống kê */}
        <Link
          to="/statistics"
          className="group bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-purple-300 hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Tỷ lệ hoàn thành
            </span>
            <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center">
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-slate-900">
              {completionRate}%
            </span>
            <span className="inline-flex items-center gap-0.5 text-xs font-medium text-purple-600 group-hover:translate-x-0.5 transition-transform">
              Báo cáo <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </Link>
      </div>

      {/* 3. BẢNG CA KHÁM GẦN ĐÂY (2/3) & BÁC SĨ TIÊU BIỂU (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cột trái (2/3): Bảng Lịch hẹn gần đây */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Ca khám gần đây
                </h3>
                <p className="text-xs text-slate-500">
                  Các cuộc hẹn tiếp nhận mới nhất trong hệ thống
                </p>
              </div>
            </div>

            <Link
              to="/appointments"
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-600 hover:text-teal-700 hover:bg-teal-50 px-2.5 py-1.5 rounded-lg transition-colors"
            >
              Xem tất cả <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentAppointments.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">
              Chưa có lịch hẹn nào được ghi nhận.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 text-slate-500 text-xs border-b border-slate-100">
                    <th className="px-5 py-3 font-medium">Bệnh nhân</th>
                    <th className="px-5 py-3 font-medium">Bác sĩ phụ trách</th>
                    <th className="px-5 py-3 font-medium">Thời gian</th>
                    <th className="px-5 py-3 font-medium text-right">
                      Trạng thái
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {recentAppointments.map((app) => (
                    <tr
                      key={app.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center font-semibold text-xs shrink-0">
                            {getInitial(app.patientName)}
                          </div>
                          <div>
                            <p className="font-medium text-slate-900">
                              {app.patientName}
                            </p>
                            <span className="text-[11px] font-mono text-slate-400">
                              #{app.id}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700 text-sm">
                        {app.doctorName}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900 text-sm">
                          {app.time}
                        </p>
                        <p className="text-xs text-slate-400">
                          {formatDate(app.date)}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        {renderStatusBadge(app.status)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Cột phải (1/3): Đội ngũ Bác sĩ tiêu biểu */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Stethoscope className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Bác sĩ tiêu biểu
                  </h3>
                  <p className="text-xs text-slate-500">
                    Đội ngũ trực ban hôm nay
                  </p>
                </div>
              </div>

              <Link
                to="/doctors"
                className="text-xs font-medium text-teal-600 hover:text-teal-700 flex items-center gap-0.5"
              >
                Tất cả <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {doctorsList.length === 0 ? (
              <div className="py-10 text-center text-slate-400 text-sm">
                Chưa có dữ liệu bác sĩ.
              </div>
            ) : (
              <div className="p-4 space-y-2.5">
                {doctorsList.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3 rounded-lg border border-slate-100 hover:border-teal-200 hover:bg-slate-50/70 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center font-semibold text-sm shrink-0">
                        {getInitial(doc.fullName)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {doc.fullName}
                        </p>
                        <span className="inline-block text-xs text-slate-500 truncate">
                          {doc.specialty}
                        </span>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1 text-xs text-slate-500 font-mono shrink-0">
                      <Phone className="w-3 h-3 text-slate-400" />
                      {doc.phone}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 border-t border-slate-100">
            <Link
              to="/appointments/create"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-lg bg-teal-50 hover:bg-teal-600 text-teal-700 hover:text-white text-xs font-semibold transition-colors"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              Đặt lịch hẹn khám ngay
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

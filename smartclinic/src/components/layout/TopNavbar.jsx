import { useState, useEffect, useRef } from "react";
import { useLocation, Link } from "react-router-dom";
import { CalendarClock, Calendar, Clock, ChevronRight } from "lucide-react";
import api from "../../services/api";

export default function TopNavbar() {
  const location = useLocation();
  const pathname = location.pathname;

  const [isOpen, setIsOpen] = useState(false);
  const [appointments, setAppointments] = useState([]);
  const dropdownRef = useRef(null);

  const getPageTitle = () => {
    if (pathname.includes("/dashboard")) return "Trang chủ";
    if (pathname.includes("/statistics")) return "Báo cáo & Thống kê";
    if (pathname.includes("/patients")) return "Quản lý Hồ sơ Bệnh nhân";
    if (pathname.includes("/doctors")) return "Quản lý Đội ngũ Bác sĩ";
    if (pathname.includes("/appointments")) return "Quản lý Lịch hẹn Khám";
    if (pathname.includes("/medicines")) return "Quản lý Kho dược";
    if (pathname.includes("/invoices")) return "Viện phí & Hóa đơn";
    if (pathname.includes("/users")) return "Quản lý Tài khoản Nhân sự";
    if (pathname.includes("/labs")) return "Cận lâm sàng & Xét nghiệm";
    if (pathname.includes("/inpatient")) return "Quản lý Giường lưu & Theo dõi";
    return "SmartClinic";
  };

  const userStr = localStorage.getItem("user");
  const user = userStr ? JSON.parse(userStr) : null;
  const getInitial = (name) =>
    name ? name.trim().split(" ").pop().charAt(0).toUpperCase() : "U";

  useEffect(() => {
    const fetchRecentAppointments = async () => {
      try {
        const response = await api.get("/appointments");
        const sorted = response.data.sort(
          (a, b) => new Date(b.date) - new Date(a.date),
        );
        setAppointments(sorted.slice(0, 5));
      } catch (error) {
        console.error("Không thể tải lịch hẹn cho thông báo:", error);
      }
    };
    fetchRecentAppointments();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const parts = dateString.split("-");
    if (parts.length !== 3) return dateString;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-30 shrink-0">
      <h2 className="text-base font-semibold text-slate-900 tracking-tight">
        {getPageTitle()}
      </h2>

      <div className="flex items-center gap-3">
        {/* Nút và hộp Dropdown Lịch hẹn */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className={`relative p-2 rounded-lg transition-colors border focus:outline-none cursor-pointer ${
              isOpen
                ? "bg-teal-50 text-teal-700 border-teal-200"
                : "text-slate-500 hover:text-slate-800 hover:bg-slate-100 border-transparent"
            }`}
            title="Lịch hẹn mới nhất"
          >
            <CalendarClock className="w-5 h-5" />
            {appointments.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-teal-600 rounded-full ring-2 ring-white"></span>
            )}
          </button>

          {isOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-lg border border-slate-200 py-2 z-50">
              <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-slate-900 text-sm">
                    Lịch hẹn gần đây
                  </h3>
                  <span className="px-2 py-0.5 bg-teal-50 text-teal-700 rounded-md text-xs font-medium">
                    {appointments.length}
                  </span>
                </div>
                <Link
                  to="/appointments"
                  onClick={() => setIsOpen(false)}
                  className="text-xs text-teal-600 hover:text-teal-700 font-medium flex items-center gap-0.5"
                >
                  Xem tất cả <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {appointments.length === 0 ? (
                  <div className="py-8 text-center text-slate-400 text-sm">
                    Chưa có lịch hẹn nào trong hệ thống.
                  </div>
                ) : (
                  appointments.map((app) => (
                    <div
                      key={app.id}
                      className="px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-3"
                    >
                      <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 mt-0.5">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-slate-800 truncate">
                          {app.patientName}{" "}
                          <span className="font-normal text-slate-500">
                            với
                          </span>{" "}
                          {app.doctorName}
                        </p>
                        <div className="flex items-center gap-2.5 mt-1 text-[11px] text-slate-500">
                          <span className="flex items-center gap-1 font-medium text-slate-600">
                            <Clock className="w-3 h-3 text-slate-400" />{" "}
                            {app.time} · {formatDate(app.date)}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                              app.status === "Completed"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {app.status}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="px-4 pt-2 pb-1 border-t border-slate-100 text-center">
                <Link
                  to="/appointments/create"
                  onClick={() => setIsOpen(false)}
                  className="text-xs font-semibold text-teal-600 hover:text-teal-700 block py-1"
                >
                  + Đặt lịch hẹn khám mới
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="h-5 w-px bg-slate-200"></div>

        {/* Thông tin User */}
        <div className="flex items-center gap-2.5">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium text-slate-900 leading-tight">
              {user?.fullName || "Người dùng"}
            </p>
            <p className="text-xs text-slate-500">
              {user?.role === "Admin"
                ? "Quản trị viên"
                : user?.role === "Doctor"
                  ? "Bác sĩ chuyên khoa"
                  : user?.role === "Technician"
                    ? "Kỹ thuật viên CLS"
                    : "Lễ tân"}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-700 border border-teal-200 flex items-center justify-center font-semibold text-sm">
            {getInitial(user?.fullName)}
          </div>
        </div>
      </div>
    </header>
  );
}

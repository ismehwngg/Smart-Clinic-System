import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  CalendarDays,
  UserCog,
  LogOut,
  Activity,
  Banknote,
  BarChart3,
  Pill,
  FlaskConical,
  BedDouble,
} from "lucide-react";
import ConfirmModal from "../common/ConfirmModal";

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  const userStr = localStorage.getItem("user");
  const user = userStr ? JSON.parse(userStr) : null;

  const getMenuClass = (path) => {
    const isActive = location.pathname.includes(path);
    return `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40 ${
      isActive
        ? "bg-teal-50 text-teal-700 font-semibold"
        : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 font-medium"
    }`;
  };

  const handleConfirmLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    toast.success("Đã đăng xuất khỏi hệ thống!");
    navigate("/login");
  };

  return (
    <>
      <aside className="w-60 bg-white border-r border-slate-200 flex flex-col justify-between shrink-0">
        <div className="flex flex-col flex-1 overflow-y-auto">
          {/* Logo Header */}
          <div className="h-16 px-5 border-b border-slate-200 flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-teal-600 text-white flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
            <span className="text-lg font-bold text-slate-900 tracking-tight">
              Smart<span className="text-teal-600">Clinic</span>
            </span>
          </div>

          {/* Menu điều hướng */}
          <nav className="p-3 space-y-5">
            {/* Nhóm 1: Tổng quan */}
            <div className="space-y-1">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Tổng quan
              </p>
              <Link to="/dashboard" className={getMenuClass("/dashboard")}>
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                <span>Trang chủ</span>
              </Link>
              <Link to="/statistics" className={getMenuClass("/statistics")}>
                <BarChart3 className="w-4 h-4 shrink-0" />
                <span>Báo cáo & Thống kê</span>
              </Link>
            </div>

            {/* Nhóm 2: Nghiệp vụ */}
            <div className="space-y-1">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Nghiệp vụ
              </p>
              <Link to="/patients" className={getMenuClass("/patients")}>
                <Users className="w-4 h-4 shrink-0" />
                <span>Bệnh nhân</span>
              </Link>
              <Link to="/doctors" className={getMenuClass("/doctors")}>
                <Stethoscope className="w-4 h-4 shrink-0" />
                <span>Bác sĩ</span>
              </Link>
              <Link
                to="/appointments"
                className={getMenuClass("/appointments")}
              >
                <CalendarDays className="w-4 h-4 shrink-0" />
                <span>Lịch hẹn</span>
              </Link>
              <Link to="/labs" className={getMenuClass("/labs")}>
                <FlaskConical className="w-4 h-4 shrink-0" />
                <span>Cận lâm sàng</span>
              </Link>
              <Link to="/inpatient" className={getMenuClass("/inpatient")}>
                <BedDouble className="w-4 h-4 shrink-0" />
                <span>Giường lưu & Theo dõi</span>
              </Link>

              {/* Quản lý Kho dược */}
              <Link to="/medicines" className={getMenuClass("/medicines")}>
                <Pill className="w-4 h-4 shrink-0" />
                <span>Kho dược</span>
              </Link>

              {/* Chỉ Admin & Lễ tân xem được Hóa đơn */}
              {(user?.role === "Admin" || user?.role === "Receptionist") && (
                <Link to="/invoices" className={getMenuClass("/invoices")}>
                  <Banknote className="w-4 h-4 shrink-0" />
                  <span>Hóa đơn</span>
                </Link>
              )}
            </div>

            {/* Nhóm 3: Quản trị (Chỉ Admin) */}
            {user?.role === "Admin" && (
              <div className="space-y-1">
                <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Quản trị hệ thống
                </p>
                <Link to="/users" className={getMenuClass("/users")}>
                  <UserCog className="w-4 h-4 shrink-0" />
                  <span>Tài khoản nhân sự</span>
                </Link>
              </div>
            )}
          </nav>
        </div>

        {/* Footer Sidebar */}
        <div className="p-3 border-t border-slate-200">
          <button
            onClick={() => setIsLogoutModalOpen(true)}
            className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors focus:outline-none cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      <ConfirmModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
        title="Đăng xuất hệ thống"
        message="Bạn có chắc chắn muốn kết thúc phiên làm việc hiện tại không?"
        confirmText="Đăng xuất"
        variant="danger"
      />
    </>
  );
}

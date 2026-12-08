import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Users as UsersIcon,
  User,
  FlaskConical,
  UserPlus,
  ShieldCheck,
  Stethoscope,
  Headset,
  Search,
  RotateCcw,
  Edit3,
  Trash2,
  KeyRound,
  CheckCircle2,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import ConfirmModal from "../../components/common/ConfirmModal";

const getInitial = (name) => {
  if (!name) return "U";
  const parts = name.trim().split(" ");
  return parts[parts.length - 1].charAt(0).toUpperCase();
};

const ROLE_AVATAR_STYLES = {
  Admin: "bg-purple-50 text-purple-700 border-purple-200",
  Doctor: "bg-teal-50 text-teal-700 border-teal-200",
  Receptionist: "bg-amber-50 text-amber-700 border-amber-200",
  Technician: "bg-indigo-50 text-indigo-700 border-indigo-200",
  Patient: "bg-sky-50 text-sky-700 border-sky-200",
  default: "bg-slate-100 text-slate-700 border-slate-200",
};

export default function Users() {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [deleteId, setDeleteId] = useState(null);

  const userStr = localStorage.getItem("user");
  const currentUser = userStr ? JSON.parse(userStr) : null;

  const fetchUsers = async (showToast = false) => {
    setIsLoading(true);
    try {
      const response = await api.get("/auth/users");
      setUsers(response.data || []);
      if (showToast) toast.success("Đã làm mới danh sách tài khoản!");
    } catch (error) {
      console.error("Lỗi khi tải danh sách tài khoản:", error);
      toast.error("Không thể tải danh sách tài khoản nhân sự!");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteId) return;

    if (
      String(deleteId) === String(currentUser?.id) ||
      users.find((u) => u.id === deleteId)?.username === currentUser?.username
    ) {
      toast.error(
        "Bạn không thể tự xóa tài khoản đang đăng nhập của chính mình!",
      );
      setDeleteId(null);
      return;
    }

    try {
      await api.delete(`/auth/users/${deleteId}`);
      setUsers((prev) => prev.filter((u) => u.id !== deleteId));
      toast.success("Đã thu hồi và xóa tài khoản thành công!");
    } catch (error) {
      console.error("Lỗi khi xóa tài khoản:", error);
      toast.error("Không thể xóa tài khoản này!");
    } finally {
      setDeleteId(null);
    }
  };

  const renderRoleBadge = (role) => {
    const roleMap = {
      Admin: {
        label: "Quản trị viên",
        classes: "bg-purple-50 text-purple-700 border-purple-200/80",
        icon: ShieldCheck,
      },
      Doctor: {
        label: "Bác sĩ",
        classes: "bg-teal-50 text-teal-700 border-teal-200/80",
        icon: Stethoscope,
      },
      Receptionist: {
        label: "Lễ tân",
        classes: "bg-amber-50 text-amber-700 border-amber-200/80",
        icon: Headset,
      },
      Technician: {
        label: "Kỹ thuật viên",
        classes: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
        icon: FlaskConical,
      },
      Patient: {
        label: "Bệnh nhân",
        classes: "bg-sky-50 text-sky-700 border-sky-200/80",
        icon: User,
      },
    };

    const current = roleMap[role] || {
      label: role || "Nhân viên",
      classes: "bg-slate-100 text-slate-700 border-slate-200",
      icon: UsersIcon,
    };
    const IconComponent = current.icon;

    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium border ${current.classes}`}
      >
        <IconComponent className="w-3.5 h-3.5" />
        <span>{current.label}</span>
      </span>
    );
  };

  const getRolePermissionsText = (role) => {
    switch (role) {
      case "Admin":
        return "Toàn quyền hệ thống, nhân sự & thống kê";
      case "Doctor":
        return "Xem lịch khám, hồ sơ bệnh án & kê đơn";
      case "Receptionist":
        return "Tiếp đón bệnh nhân, đặt lịch & thu viện phí";
      case "Technician":
        return "Tiếp nhận phiếu chỉ định & trả kết quả cận lâm sàng";
      case "Patient":
        return "Đặt lịch khám, xem đơn thuốc & viện phí cá nhân";
      default:
        return "Tài khoản người dùng hệ thống";
    }
  };

  const roleCounts = {
    All: users.length,
    Admin: users.filter((u) => u.role === "Admin").length,
    Doctor: users.filter((u) => u.role === "Doctor").length,
    Receptionist: users.filter((u) => u.role === "Receptionist").length,
    Technician: users.filter((u) => u.role === "Technician").length,
    Patient: users.filter((u) => u.role === "Patient").length,
  };

  const roleTabs = [
    { key: "All", label: "Tất cả", count: roleCounts.All },
    { key: "Admin", label: "Quản trị viên", count: roleCounts.Admin },
    { key: "Doctor", label: "Bác sĩ", count: roleCounts.Doctor },
    { key: "Receptionist", label: "Lễ tân", count: roleCounts.Receptionist },
    { key: "Technician", label: "Kỹ thuật viên", count: roleCounts.Technician },
    { key: "Patient", label: "Bệnh nhân", count: roleCounts.Patient },
  ];

  const filteredUsers = users.filter((u) => {
    const matchesRole = roleFilter === "All" || u.role === roleFilter;
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      (u.fullName || "").toLowerCase().includes(q) ||
      (u.username || "").toLowerCase().includes(q) ||
      String(u.id || "")
        .toLowerCase()
        .includes(q);

    return matchesRole && matchesSearch;
  });

  if (isLoading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Đang tải danh sách tài khoản và phân quyền hệ thống...
      </div>
    );
  }

  return (
    <>
      <div className="space-y-5">
        {/* 1. 4 THẺ TÓM TẮT NHÂN SỰ THEO VAI TRÒ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Tổng tài khoản
              </p>
              <p className="text-2xl font-semibold text-slate-900 mt-1">
                {roleCounts.All}
              </p>
              <p className="text-xs text-emerald-600 font-medium mt-0.5">
                Đang kích hoạt
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 border border-slate-200/80 flex items-center justify-center shrink-0">
              <UsersIcon className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Quản trị viên
              </p>
              <p className="text-2xl font-semibold text-purple-700 mt-1">
                {roleCounts.Admin}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Toàn quyền hệ thống
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Tài khoản bác sĩ
              </p>
              <p className="text-2xl font-semibold text-teal-700 mt-1">
                {roleCounts.Doctor}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Khám & xem bệnh án
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center shrink-0">
              <Stethoscope className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Tài khoản lễ tân
              </p>
              <p className="text-2xl font-semibold text-amber-600 mt-1">
                {roleCounts.Receptionist}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Tiếp đón & điều phối
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shrink-0">
              <Headset className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* 2. BẢNG QUẢN LÝ TÀI KHOẢN & TOOLBAR TÍCH HỢP */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            {/* Bộ lọc vai trò */}
            <div className="flex flex-wrap items-center gap-1.5">
              {roleTabs.map((tab) => {
                const active = roleFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setRoleFilter(tab.key)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer focus:outline-none ${
                      active
                        ? "bg-teal-600 text-white shadow-sm"
                        : "bg-slate-50 text-slate-700 border border-slate-200/80 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-xs font-semibold leading-none ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-slate-200/80 text-slate-700"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Tìm kiếm + Làm mới + Nút Cấp tài khoản mới */}
            <div className="flex flex-wrap items-center gap-2 justify-end">
              <div className="relative flex-1 sm:flex-initial sm:w-64 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Tìm họ tên, username, mã NV..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setRoleFilter("All");
                  setSearchTerm("");
                  fetchUsers(true);
                }}
                title="Đặt lại bộ lọc"
                className="p-2 rounded-lg bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-800 border border-slate-200 transition-colors cursor-pointer focus:outline-none"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <Link
                to="/users/create"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-medium shadow-sm transition-colors whitespace-nowrap shrink-0"
              >
                <UserPlus className="w-4 h-4" />
                <span>Cấp tài khoản mới</span>
              </Link>
            </div>
          </div>

          {/* Bảng danh sách */}
          {filteredUsers.length === 0 ? (
            <div className="py-14 text-center text-slate-500 text-sm">
              Không tìm thấy tài khoản nhân sự nào khớp với bộ lọc hiện tại.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-medium text-slate-500">
                    <th className="py-3 px-5">Nhân sự</th>
                    <th className="py-3 px-5">Tên đăng nhập</th>
                    <th className="py-3 px-5">Vai trò & Phân quyền</th>
                    <th className="py-3 px-5">Trạng thái</th>
                    <th className="py-3 px-5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredUsers.map((u) => {
                    const isCurrentUser =
                      String(u.id) === String(currentUser?.id) ||
                      u.username === currentUser?.username;
                    const avatarStyle =
                      ROLE_AVATAR_STYLES[u.role] || ROLE_AVATAR_STYLES.default;

                    return (
                      <tr
                        key={u.id}
                        className={`transition-colors ${
                          isCurrentUser
                            ? "bg-teal-50/35"
                            : "hover:bg-slate-50/70"
                        }`}
                      >
                        {/* Cột 1: Avatar chữ cái đầu theo vai trò + Họ tên */}
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-10 h-10 rounded-lg border flex items-center justify-center font-semibold text-sm shrink-0 ${avatarStyle}`}
                            >
                              {getInitial(u.fullName || u.username)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-slate-900 truncate">
                                  {u.fullName || u.username}
                                </span>
                                {isCurrentUser && (
                                  <span className="px-1.5 py-0.5 rounded bg-teal-600 text-white text-[11px] font-medium">
                                    Bạn
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-500 font-mono mt-0.5">
                                #{u.id}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Cột 2: Username */}
                        <td className="py-3.5 px-5">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-mono text-xs font-medium border border-slate-200/60">
                            <KeyRound className="w-3 h-3 text-slate-500" />@
                            {u.username}
                          </span>
                        </td>

                        {/* Cột 3: Badge Vai trò & Mô tả quyền */}
                        <td className="py-3.5 px-5">
                          <div className="space-y-1">
                            {renderRoleBadge(u.role)}
                            <p className="text-xs text-slate-600">
                              {getRolePermissionsText(u.role)}
                            </p>
                          </div>
                        </td>

                        {/* Cột 4: Trạng thái */}
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2.5 py-0.5 rounded-md">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Đang hoạt động
                          </span>
                        </td>

                        {/* Cột 5: Thao tác */}
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Link
                              to={`/users/edit/${u.id}`}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-colors"
                              title="Chỉnh sửa tài khoản"
                            >
                              <Edit3 className="w-4 h-4" />
                            </Link>

                            <button
                              type="button"
                              onClick={() => setDeleteId(u.id)}
                              disabled={isCurrentUser}
                              className={`p-1.5 rounded-lg border border-transparent transition-colors focus:outline-none ${
                                isCurrentUser
                                  ? "text-slate-300 cursor-not-allowed"
                                  : "text-slate-500 hover:text-red-600 hover:bg-red-50 hover:border-red-100 cursor-pointer"
                              }`}
                              title={
                                isCurrentUser
                                  ? "Không thể xóa tài khoản đang đăng nhập"
                                  : "Thu hồi / Xóa tài khoản"
                              }
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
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
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteId)}
        title="Xác nhận thu hồi tài khoản"
        message="Bạn có chắc chắn muốn xóa tài khoản nhân sự này? Nhân viên này sẽ không thể đăng nhập vào hệ thống được nữa."
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteId(null)}
        onClose={() => setDeleteId(null)}
      />
    </>
  );
}

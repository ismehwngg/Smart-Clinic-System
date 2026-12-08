import { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  ShieldCheck,
  Stethoscope,
  Headset,
  KeyRound,
  User,
  Lock,
  Save,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";

const API_ENDPOINT = "/auth/users";

export default function UserForm() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: "",
    username: "",
    password: "",
    role: "Receptionist",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(isEditMode);
  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors = {};
    const usernameRegex = /^[a-zA-Z0-9_]+$/;

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Họ tên nhân sự không được để trống";
    }

    if (!formData.username.trim()) {
      newErrors.username = "Tên đăng nhập không được để trống";
    } else if (formData.username.trim().length < 4) {
      newErrors.username = "Tên đăng nhập phải từ 4 ký tự trở lên";
    } else if (!usernameRegex.test(formData.username.trim())) {
      newErrors.username =
        "Tên đăng nhập viết liền không dấu, không chứa ký tự đặc biệt";
    }

    if (!isEditMode && !formData.password.trim()) {
      newErrors.password = "Vui lòng khởi tạo mật khẩu cho tài khoản mới";
    } else if (
      formData.password.trim() &&
      formData.password.trim().length < 6
    ) {
      newErrors.password = "Mật khẩu bảo mật phải có ít nhất 6 ký tự";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  useEffect(() => {
    if (!isEditMode) return;

    const fetchUserDetail = async () => {
      try {
        const res = await api.get(API_ENDPOINT);
        const list = Array.isArray(res.data) ? res.data : res.data?.users || [];
        const found = list.find((u) => String(u.id) === String(id));

        if (found) {
          setFormData({
            fullName: found.fullName || "",
            username: found.username || "",
            password: "",
            role: found.role || "Receptionist",
          });
        } else {
          toast.error("Không tìm thấy tài khoản nhân sự này!");
          navigate("/users");
        }
      } catch (error) {
        console.error("Lỗi tải thông tin tài khoản:", error);
        toast.error("Không thể tải dữ liệu tài khoản!");
      } finally {
        setIsFetching(false);
      }
    };

    fetchUserDetail();
  }, [id, isEditMode, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Vui lòng kiểm tra lại các thông tin bị lỗi!");
      return;
    }

    setIsLoading(true);
    try {
      const payload = {
        fullName: formData.fullName.trim(),
        username: formData.username.trim(),
        role: formData.role,
      };

      if (formData.password.trim()) {
        payload.password = formData.password.trim();
      }

      if (isEditMode) {
        await api.put(`${API_ENDPOINT}/${id}`, payload);
        toast.success("Cập nhật thông tin tài khoản thành công!");
      } else {
        await api.post(API_ENDPOINT, payload);
        toast.success("Đã cấp tài khoản nhân sự mới thành công!");
      }

      navigate("/users");
    } catch (error) {
      console.error("Lỗi lưu tài khoản:", error);
      toast.error(
        error.response?.data?.message ||
          "Có lỗi xảy ra khi lưu thông tin tài khoản!",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const roles = [
    {
      value: "Admin",
      title: "Quản trị viên",
      code: "Admin",
      desc: "Toàn quyền quản trị hệ thống, nhân sự và báo cáo thống kê",
      icon: ShieldCheck,
      activeClass: "border-purple-500 bg-purple-50/60 text-purple-900",
      iconClass: "text-purple-600 bg-purple-100/80",
    },
    {
      value: "Doctor",
      title: "Bác sĩ",
      code: "Doctor",
      desc: "Xem lịch hẹn khám, quản lý hồ sơ bệnh án và chuyên môn",
      icon: Stethoscope,
      activeClass: "border-teal-600 bg-teal-50/60 text-teal-900",
      iconClass: "text-teal-600 bg-teal-100/80",
    },
    {
      value: "Receptionist",
      title: "Lễ tân",
      code: "Receptionist",
      desc: "Tiếp đón bệnh nhân, tạo mới và điều phối lịch hẹn khám",
      icon: Headset,
      activeClass: "border-amber-500 bg-amber-50/60 text-amber-900",
      iconClass: "text-amber-600 bg-amber-100/80",
    },
  ];

  const inputBaseClass = (hasError) =>
    `w-full pl-9 pr-3.5 py-2.5 rounded-lg border text-sm transition-colors focus:outline-none focus:ring-2 ${
      hasError
        ? "bg-rose-50/40 border-rose-300 text-rose-900 focus:ring-rose-500/15 focus:border-rose-500"
        : "bg-white border-slate-200 text-slate-800 placeholder:text-slate-400 focus:ring-teal-500/15 focus:border-teal-600"
    }`;

  if (isFetching) {
    return (
      <div className="max-w-3xl mx-auto p-12 text-center text-sm text-slate-500">
        Đang tải thông tin tài khoản nhân sự...
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Header điều hướng */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/users"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-teal-700 transition-colors"
            title="Quay lại danh sách tài khoản"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                {isEditMode
                  ? "Chỉnh sửa tài khoản và phân quyền"
                  : "Cấp tài khoản nhân sự mới"}
              </h1>
              {isEditMode && (
                <span className="px-2 py-0.5 rounded-md bg-teal-50 border border-teal-100 text-teal-700 font-mono text-xs font-semibold">
                  #{id}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {isEditMode
                ? "Cập nhật thông tin đăng nhập, mật khẩu hoặc vai trò truy cập hệ thống"
                : "Điền thông tin đăng nhập và gán vai trò truy cập cho nhân sự"}
            </p>
          </div>
        </div>
      </div>

      {/* Form chính */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden"
      >
        {/* Phần 1: Thông tin đăng nhập */}
        <div className="p-6 space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Thông tin tài khoản
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Các trường có dấu (*) là bắt buộc
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Họ và tên nhân sự <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User
                  className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${
                    errors.fullName ? "text-rose-500" : "text-slate-400"
                  }`}
                />
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => {
                    setFormData({ ...formData, fullName: e.target.value });
                    if (errors.fullName)
                      setErrors({ ...errors, fullName: null });
                  }}
                  placeholder="VD: Nguyễn Văn A"
                  className={inputBaseClass(errors.fullName)}
                />
              </div>
              {errors.fullName && (
                <p className="mt-1 text-xs text-rose-600">{errors.fullName}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tên đăng nhập <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <KeyRound
                  className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${
                    errors.username ? "text-rose-500" : "text-slate-400"
                  }`}
                />
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => {
                    setFormData({ ...formData, username: e.target.value });
                    if (errors.username)
                      setErrors({ ...errors, username: null });
                  }}
                  placeholder="VD: letan01, bacsi_minh"
                  className={`${inputBaseClass(errors.username)} font-mono placeholder:font-sans`}
                />
              </div>
              {errors.username && (
                <p className="mt-1 text-xs text-rose-600">{errors.username}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {isEditMode
                ? "Mật khẩu mới (Để trống nếu giữ nguyên)"
                : "Mật khẩu khởi tạo"}{" "}
              {!isEditMode && <span className="text-rose-500">*</span>}
            </label>
            <div className="relative">
              <Lock
                className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${
                  errors.password ? "text-rose-500" : "text-slate-400"
                }`}
              />
              <input
                type="password"
                value={formData.password}
                onChange={(e) => {
                  setFormData({ ...formData, password: e.target.value });
                  if (errors.password) setErrors({ ...errors, password: null });
                }}
                placeholder={
                  isEditMode
                    ? "Nhập mật khẩu mới nếu muốn cấp lại mật khẩu..."
                    : "Nhập mật khẩu tối thiểu 6 ký tự..."
                }
                className={inputBaseClass(errors.password)}
              />
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-rose-600">{errors.password}</p>
            )}
          </div>
        </div>

        {/* Phần 2: Chọn vai trò RBAC */}
        <div className="px-6 py-5 bg-slate-50/70 border-y border-slate-100 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Vai trò và quyền hạn truy cập{" "}
              <span className="text-rose-500">*</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Chọn nhóm quyền tương ứng với nghiệp vụ của nhân sự
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {roles.map((r) => {
              const IconComp = r.icon;
              const isSelected = formData.role === r.value;
              return (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, role: r.value })}
                  className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? r.activeClass
                      : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2.5">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center ${r.iconClass}`}
                      >
                        <IconComp className="w-4 h-4" />
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">
                        {r.code}
                      </span>
                    </div>
                    <h4 className="font-semibold text-sm">{r.title}</h4>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      {r.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer action bar */}
        <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <Link
            to="/users"
            className="px-4 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors"
          >
            Hủy bỏ
          </Link>
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>
              {isLoading
                ? "Đang lưu..."
                : isEditMode
                  ? "Lưu cập nhật"
                  : "Tạo tài khoản"}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}

import { useState } from "react";
import { Link, useNavigate, Navigate } from "react-router-dom";
import {
  Activity,
  User,
  Phone,
  Lock,
  Eye,
  EyeOff,
  Calendar,
  MapPin,
  ShieldCheck,
  AlertCircle,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";

export default function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    dob: "",
    gender: "Nam",
    address: "",
    username: "",
    password: "",
    confirmPassword: "",
    bhytNumber: "",
    bhytRate: 0,
  });
  const [errors, setErrors] = useState({});
  const [errorMsg, setErrorMsg] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const token = localStorage.getItem("token");
  const userStr = localStorage.getItem("user");
  const currentUser = userStr ? JSON.parse(userStr) : null;

  if (token) {
    return (
      <Navigate
        to={currentUser?.role === "Patient" ? "/portal" : "/dashboard"}
        replace
      />
    );
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "bhytRate" ? Number(value) : value,
    }));
    setErrorMsg("");
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    const cleanName = formData.fullName.trim();
    const cleanPhone = formData.phone.trim();
    const cleanUsername = formData.username.trim();
    const pwd = formData.password;

    if (!cleanName || cleanName.length < 2) {
      newErrors.fullName = "Vui lòng nhập họ và tên (tối thiểu 2 ký tự)";
    }

    if (!cleanPhone) {
      newErrors.phone = "Vui lòng nhập số điện thoại";
    } else if (!/^0[0-9]{9,10}$/.test(cleanPhone)) {
      newErrors.phone = "Số điện thoại phải bắt đầu bằng 0 và gồm 10–11 chữ số";
    }

    // Tên đăng nhập: 4–20 ký tự, chỉ chữ không dấu, số, dấu gạch dưới hoặc dấu chấm
    if (!cleanUsername) {
      newErrors.username = "Vui lòng nhập tên đăng nhập";
    } else if (!/^[a-zA-Z0-9._]{4,20}$/.test(cleanUsername)) {
      newErrors.username =
        "Tên đăng nhập gồm 4–20 ký tự, chỉ dùng chữ không dấu, số, dấu chấm (.) hoặc gạch dưới (_), không khoảng trắng";
    }

    // Mật khẩu: 6–50 ký tự, không khoảng trắng, không dấu tiếng Việt, gồm ít nhất 1 chữ và 1 số
    if (!pwd) {
      newErrors.password = "Vui lòng nhập mật khẩu";
    } else if (/\s/.test(pwd)) {
      newErrors.password = "Mật khẩu không được chứa khoảng trắng";
    } else if (!/^[\x21-\x7E]+$/.test(pwd)) {
      newErrors.password = "Mật khẩu không được chứa dấu tiếng Việt";
    } else if (pwd.length < 6) {
      newErrors.password = "Mật khẩu phải có ít nhất 6 ký tự";
    } else if (!/(?=.*[a-zA-Z])(?=.*[0-9])/.test(pwd)) {
      newErrors.password = "Mật khẩu phải gồm ít nhất 1 chữ cái và 1 chữ số";
    }

    if (pwd !== formData.confirmPassword) {
      newErrors.confirmPassword = "Mật khẩu xác nhận không khớp";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    setErrorMsg("");

    try {
      const payload = {
        fullName: formData.fullName.trim(),
        phone: formData.phone.trim(),
        dob: formData.dob,
        gender: formData.gender,
        address: formData.address.trim() || "Chưa cập nhật",
        username: formData.username.trim(),
        password: formData.password,
        bhytNumber: formData.bhytNumber.trim().toUpperCase(),
        bhytRate: formData.bhytNumber.trim()
          ? Number(formData.bhytRate) || 80
          : 0,
      };

      const response = await api.post("/auth/register", payload);

      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));

      toast.success("Đăng ký tài khoản thành công!");
      navigate("/portal");
    } catch (error) {
      const msg =
        error.response?.data?.message ||
        "Không thể đăng ký tài khoản. Vui lòng thử lại!";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 flex flex-col items-center justify-center p-4 py-10 text-slate-900">
      <div className="w-full max-w-lg space-y-6">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2.5">
          <div className="w-10 h-10 rounded-lg bg-teal-600 text-white flex items-center justify-center">
            <Activity className="w-5 h-5" />
          </div>
          <span className="text-xl font-semibold tracking-tight text-slate-900">
            SmartClinic
          </span>
        </div>

        {/* Khung Form Đăng ký */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-7 sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
              Đăng ký tài khoản bệnh nhân
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Tự đặt lịch khám, theo dõi đơn thuốc và tra cứu viện phí trực
              tuyến.
            </p>
          </div>

          {errorMsg && (
            <div className="mb-5 p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2 text-red-700 text-xs font-medium">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Hàng 1: Họ tên & SĐT */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Họ và tên <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Nguyễn Văn A"
                    className={`w-full pl-9 pr-3 py-2.5 rounded-lg border text-sm transition-colors focus:outline-none focus:ring-2 ${
                      errors.fullName
                        ? "bg-red-50/40 border-red-300 focus:ring-red-500/15 focus:border-red-500"
                        : "bg-white border-slate-200 focus:ring-teal-500/20 focus:border-teal-600"
                    }`}
                  />
                </div>
                {errors.fullName && (
                  <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Số điện thoại <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="0912345678"
                    className={`w-full pl-9 pr-3 py-2.5 rounded-lg border text-sm transition-colors focus:outline-none focus:ring-2 ${
                      errors.phone
                        ? "bg-red-50/40 border-red-300 focus:ring-red-500/15 focus:border-red-500"
                        : "bg-white border-slate-200 focus:ring-teal-500/20 focus:border-teal-600"
                    }`}
                  />
                </div>
                {errors.phone && (
                  <p className="mt-1 text-xs text-red-600">{errors.phone}</p>
                )}
              </div>
            </div>

            {/* Hàng 2: Ngày sinh & Giới tính */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Ngày sinh
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="date"
                    name="dob"
                    value={formData.dob}
                    onChange={handleChange}
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Giới tính
                </label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 cursor-pointer"
                >
                  <option value="Nam">Nam</option>
                  <option value="Nữ">Nữ</option>
                </select>
              </div>
            </div>

            {/* Hàng 3: Địa chỉ */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Địa chỉ liên hệ
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Số nhà, quận/huyện, tỉnh/thành phố"
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                />
              </div>
            </div>

            {/* Khối BHYT (Không bắt buộc) */}
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                <span>Thông tin Bảo hiểm Y tế (Không bắt buộc)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <input
                    type="text"
                    name="bhytNumber"
                    value={formData.bhytNumber}
                    onChange={handleChange}
                    placeholder="Mã số thẻ BHYT (VD: DN401...)"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                  />
                </div>
                <div>
                  <select
                    name="bhytRate"
                    value={formData.bhytRate}
                    onChange={handleChange}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 cursor-pointer"
                  >
                    <option value={0}>Không có (0%)</option>
                    <option value={80}>Mức 80%</option>
                    <option value={95}>Mức 95%</option>
                    <option value={100}>Mức 100%</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Khối Tài khoản đăng nhập */}
            <div className="pt-2 border-t border-slate-100 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Tên đăng nhập <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    name="username"
                    autoComplete="username"
                    value={formData.username}
                    onChange={handleChange}
                    placeholder="VD: nguyenvana"
                    className={`w-full pl-9 pr-3 py-2.5 rounded-lg border text-sm transition-colors focus:outline-none focus:ring-2 ${
                      errors.username
                        ? "bg-red-50/40 border-red-300 focus:ring-red-500/15 focus:border-red-500"
                        : "bg-white border-slate-200 focus:ring-teal-500/20 focus:border-teal-600"
                    }`}
                  />
                </div>
                {errors.username && (
                  <p className="mt-1 text-xs text-red-600">{errors.username}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Mật khẩu <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      autoComplete="new-password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Nhập mật khẩu"
                      className={`w-full pl-9 pr-9 py-2.5 rounded-lg border text-sm transition-colors focus:outline-none focus:ring-2 ${
                        errors.password
                          ? "bg-red-50/40 border-red-300 focus:ring-red-500/15 focus:border-red-500"
                          : "bg-white border-slate-200 focus:ring-teal-500/20 focus:border-teal-600"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      tabIndex={-1}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer focus:outline-none"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.password}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Xác nhận mật khẩu <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? "text" : "password"}
                      name="confirmPassword"
                      autoComplete="new-password"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder="Nhập lại mật khẩu"
                      className={`w-full pl-9 pr-3 py-2.5 rounded-lg border text-sm transition-colors focus:outline-none focus:ring-2 ${
                        errors.confirmPassword
                          ? "bg-red-50/40 border-red-300 focus:ring-red-500/15 focus:border-red-500"
                          : "bg-white border-slate-200 focus:ring-teal-500/20 focus:border-teal-600"
                      }`}
                    />
                  </div>
                  {errors.confirmPassword && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.confirmPassword}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 mt-2 rounded-lg bg-teal-600 hover:bg-teal-700 active:bg-teal-800 text-white font-medium text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang khởi tạo hồ sơ...</span>
                </>
              ) : (
                <span>Tạo tài khoản</span>
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Đã có tài khoản?{" "}
            <Link
              to="/login"
              className="font-medium text-teal-600 hover:text-teal-700"
            >
              Đăng nhập ngay
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

import { useState } from "react";
import { useNavigate, Navigate, Link } from "react-router-dom";
import {
  Activity,
  User,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";

const DEMO_ACCOUNTS = [
  { role: "Quản trị viên", username: "admin", password: "123" },
  { role: "Lễ tân", username: "letan", password: "123" },
  { role: "Bác sĩ", username: "bacsi", password: "123" },
  { role: "Bệnh nhân", username: "benhnhan", password: "123" },
];

export default function Login() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ username: "", password: "" });
  const [errors, setErrors] = useState({});
  const [errorMsg, setErrorMsg] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const token = localStorage.getItem("token");
  if (token) {
    const savedUser = JSON.parse(localStorage.getItem("user") || "{}");
    return (
      <Navigate
        to={savedUser.role === "Patient" ? "/portal" : "/dashboard"}
        replace
      />
    );
  }

  const validateForm = () => {
    const newErrors = {};
    if (!formData.username.trim()) {
      newErrors.username = "Vui lòng nhập tên đăng nhập";
    }
    if (!formData.password) {
      newErrors.password = "Vui lòng nhập mật khẩu";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrorMsg("");
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handleQuickFill = (acc) => {
    setFormData({ username: acc.username, password: acc.password });
    setErrors({});
    setErrorMsg("");
    toast.success(`Đã điền tài khoản ${acc.role} (${acc.username})`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    setErrorMsg("");

    try {
      const response = await api.post("/auth/login", formData);
      const loggedUser = response.data.user;

      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(loggedUser));

      toast.success(`Xin chào, ${loggedUser.fullName}!`);
      navigate(loggedUser.role === "Patient" ? "/portal" : "/dashboard");
    } catch (error) {
      const msg =
        error.response?.data?.message ||
        "Sai tài khoản hoặc không thể kết nối máy chủ!";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 flex flex-col items-center justify-center p-4 text-slate-900">
      <div className="w-full max-w-md space-y-6">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2.5">
          <div className="w-10 h-10 rounded-lg bg-teal-600 text-white flex items-center justify-center">
            <Activity className="w-5 h-5" />
          </div>
          <span className="text-xl font-semibold tracking-tight text-slate-900">
            SmartClinic
          </span>
        </div>

        {/* Khung Form chính */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-8 sm:p-9 pb-6">
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mb-6">
            Đăng nhập
          </h1>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2 text-red-700 text-xs font-medium">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* Tên đăng nhập */}
            <div>
              <label
                htmlFor="username"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Tên đăng nhập
              </label>
              <div className="relative">
                <User
                  className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${
                    errors.username ? "text-red-500" : "text-slate-400"
                  }`}
                />
                <input
                  id="username"
                  type="text"
                  name="username"
                  autoComplete="username"
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="Nhập tên đăng nhập"
                  className={`w-full pl-9 pr-3.5 py-3 rounded-lg border text-sm transition-colors focus:outline-none focus:ring-2 ${
                    errors.username
                      ? "bg-red-50/40 border-red-300 text-red-900 focus:ring-red-500/15 focus:border-red-500"
                      : "bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:ring-teal-500/20 focus:border-teal-600"
                  }`}
                />
              </div>
              {errors.username && (
                <p className="mt-1.5 text-xs text-red-600">{errors.username}</p>
              )}
            </div>

            {/* Mật khẩu */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <Lock
                  className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${
                    errors.password ? "text-red-500" : "text-slate-400"
                  }`}
                />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Nhập mật khẩu"
                  className={`w-full pl-9 pr-10 py-3 rounded-lg border text-sm transition-colors focus:outline-none focus:ring-2 ${
                    errors.password
                      ? "bg-red-50/40 border-red-300 text-red-900 focus:ring-red-500/15 focus:border-red-500"
                      : "bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:ring-teal-500/20 focus:border-teal-600"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-600 transition-colors cursor-pointer focus:outline-none"
                  title={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs text-red-600">{errors.password}</p>
              )}
            </div>

            {/* Nút Đăng nhập */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 mt-1 rounded-lg bg-teal-600 hover:bg-teal-700 active:bg-teal-800 text-white font-medium text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang xác thực...</span>
                </>
              ) : (
                <span>Đăng nhập</span>
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-600">
            Quên mật khẩu? Liên hệ quản trị viên.
          </p>

          <div className="mt-4 pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
            Bạn là bệnh nhân chưa có tài khoản?{" "}
            <Link
              to="/register"
              className="font-medium text-teal-600 hover:text-teal-700"
            >
              Đăng ký ngay
            </Link>
          </div>
        </div>

        {/* Chỉ hiện ở môi trường dev */}
        {import.meta.env.DEV && (
          <div className="bg-white rounded-xl border border-slate-200/80 p-3.5">
            <div className="flex items-center justify-between mb-2.5 text-xs text-slate-600">
              <span className="font-medium">Tài khoản kiểm thử (Dev)</span>
              <span className="font-mono">MK: 123</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => {
                const isSelected = formData.username === acc.username;
                return (
                  <button
                    key={acc.username}
                    type="button"
                    onClick={() => handleQuickFill(acc)}
                    className={`py-2 px-2.5 rounded-lg border text-left transition-colors cursor-pointer focus:outline-none ${
                      isSelected
                        ? "border-teal-600 bg-teal-50/60"
                        : "border-slate-200 bg-slate-50/70 hover:bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="text-xs font-medium text-slate-800 truncate">
                      {acc.role}
                    </div>
                    <div className="text-xs font-mono text-slate-600 mt-0.5">
                      @{acc.username}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

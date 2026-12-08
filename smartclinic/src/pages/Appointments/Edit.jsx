import { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  User,
  Stethoscope,
  Calendar,
  Clock,
  FileText,
  Save,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";

const QUICK_TIME_SLOTS = [
  "08:00",
  "08:30",
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
];

export default function AppointmentEdit() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingData, setIsFetchingData] = useState(true);

  const [formData, setFormData] = useState({
    patientId: "",
    patientName: "",
    doctorId: "",
    doctorName: "",
    date: "",
    time: "",
    status: "Scheduled",
    reason: "",
    notes: "",
  });

  useEffect(() => {
    const fetchEditData = async () => {
      setIsFetchingData(true);
      try {
        const [patientsRes, doctorsRes, appRes] = await Promise.all([
          api.get("/patients"),
          api.get("/doctors"),
          api.get("/appointments"),
        ]);

        const patientsList = patientsRes.data || [];
        const doctorsList = doctorsRes.data || [];
        const appList = appRes.data || [];

        setPatients(patientsList);
        setDoctors(doctorsList);

        const found = appList.find((a) => String(a.id) === String(id));
        if (found) {
          setFormData({
            patientId: found.patientId || "",
            patientName: found.patientName || "",
            doctorId: found.doctorId || "",
            doctorName: found.doctorName || "",
            date: found.date || "",
            time: found.time || "08:30",
            status: found.status || "Scheduled",
            reason: found.reason || found.notes || "",
            notes: found.notes || found.reason || "",
          });
        } else {
          toast.error("Không tìm thấy lịch hẹn khám này!");
          navigate("/appointments");
        }
      } catch (error) {
        console.error("Lỗi tải chi tiết lịch hẹn:", error);
        toast.error("Không thể tải thông tin lịch hẹn!");
      } finally {
        setIsFetchingData(false);
      }
    };

    fetchEditData();
  }, [id, navigate]);

  const handlePatientChange = (e) => {
    const selectedId = e.target.value;
    const foundPat = patients.find((p) => String(p.id) === String(selectedId));
    setFormData((prev) => ({
      ...prev,
      patientId: selectedId,
      patientName: foundPat ? foundPat.fullName : prev.patientName,
    }));
  };

  const handleDoctorChange = (e) => {
    const selectedId = e.target.value;
    const foundDoc = doctors.find((d) => String(d.id) === String(selectedId));
    setFormData((prev) => ({
      ...prev,
      doctorId: selectedId,
      doctorName: foundDoc ? foundDoc.fullName : prev.doctorName,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const payload = {
        ...formData,
        reason: formData.reason.trim(),
        notes: formData.notes,
      };

      await api.put(`/appointments/${id}`, payload);
      toast.success("Cập nhật lịch hẹn khám thành công!");
      navigate("/appointments");
    } catch (error) {
      console.error("Lỗi cập nhật lịch hẹn:", error);
      toast.error(
        error.response?.data?.message || "Không thể cập nhật lịch hẹn!",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const statusOptions = [
    {
      value: "Scheduled",
      label: "Chờ xác nhận",
      desc: "Mới đăng ký lịch",
      activeClass: "border-blue-500 bg-blue-50/70 text-blue-800",
      dot: "bg-blue-500",
    },
    {
      value: "Confirmed",
      label: "Đã xác nhận",
      desc: "Bác sĩ đã nhận lịch",
      activeClass: "border-amber-500 bg-amber-50/70 text-amber-800",
      dot: "bg-amber-500",
    },
    {
      value: "Completed",
      label: "Hoàn thành",
      desc: "Đã khám xong",
      activeClass: "border-emerald-500 bg-emerald-50/70 text-emerald-800",
      dot: "bg-emerald-500",
    },
    {
      value: "Cancelled",
      label: "Đã hủy",
      desc: "Hủy ca khám",
      activeClass: "border-rose-500 bg-rose-50/70 text-rose-800",
      dot: "bg-rose-500",
    },
  ];

  if (isFetchingData) {
    return (
      <div className="max-w-4xl mx-auto p-12 text-center text-sm text-slate-500">
        Đang tải dữ liệu lịch hẹn #{id}...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header điều hướng */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/appointments"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-teal-700 transition-colors"
            title="Quay lại danh sách lịch hẹn"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                Cập nhật thông tin lịch hẹn
              </h1>
              <span className="px-2 py-0.5 rounded-md bg-teal-50 border border-teal-100 text-teal-700 font-mono text-xs font-semibold">
                #{id}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Điều chỉnh thời gian, bác sĩ phụ trách hoặc trạng thái ca khám
            </p>
          </div>
        </div>
      </div>

      {/* Form chỉnh sửa */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden"
      >
        {/* Phần 1: Bệnh nhân & Bác sĩ */}
        <div className="p-6 space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Thông tin bệnh nhân và bác sĩ
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Các trường có dấu (*) là bắt buộc
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Hồ sơ bệnh nhân <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <select
                  value={formData.patientId}
                  onChange={handlePatientChange}
                  required
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/15 focus:border-teal-600 transition-colors cursor-pointer"
                >
                  <option value="" disabled>
                    -- Chọn bệnh nhân --
                  </option>
                  {patients.map((pat) => (
                    <option key={pat.id} value={pat.id}>
                      {pat.fullName}{" "}
                      {pat.phone ? `- (${pat.phone})` : `(#${pat.id})`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Bác sĩ chuyên khoa <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Stethoscope className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <select
                  value={formData.doctorId}
                  onChange={handleDoctorChange}
                  required
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/15 focus:border-teal-600 transition-colors cursor-pointer"
                >
                  <option value="" disabled>
                    -- Chọn bác sĩ khám --
                  </option>
                  {doctors.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.fullName} — [{doc.specialty || "Đa khoa"}]
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Phần 2: Thời gian khám */}
        <div className="px-6 py-5 bg-slate-50/70 border-y border-slate-100 space-y-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-teal-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Thời gian hẹn khám
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Ngày hẹn khám <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) =>
                    setFormData({ ...formData, date: e.target.value })
                  }
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/15 focus:border-teal-600 transition-colors cursor-pointer"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Giờ khám cụ thể <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="time"
                  required
                  value={formData.time}
                  onChange={(e) =>
                    setFormData({ ...formData, time: e.target.value })
                  }
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-lg bg-white border border-slate-200 text-sm font-semibold text-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500/15 focus:border-teal-600 transition-colors cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-500 mb-2">
              Đổi nhanh khung giờ ca khám
            </span>
            <div className="flex flex-wrap gap-2">
              {QUICK_TIME_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setFormData({ ...formData, time: slot })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    formData.time === slot
                      ? "bg-teal-600 text-white border border-teal-600"
                      : "bg-white text-slate-700 border border-slate-200 hover:border-teal-500 hover:text-teal-700"
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Phần 3: Trạng thái & Lý do khám */}
        <div className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-2.5">
              Trạng thái ca khám
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {statusOptions.map((st) => {
                const isSelected = formData.status === st.value;
                return (
                  <button
                    key={st.value}
                    type="button"
                    onClick={() =>
                      setFormData({ ...formData, status: st.value })
                    }
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? st.activeClass
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${st.dot}`}></span>
                      <span className="text-xs font-semibold">{st.label}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">{st.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <FileText className="w-4 h-4 text-teal-600" />
              <span>Lý do khám và ghi chú lâm sàng</span>
            </label>
            <textarea
              rows={3}
              value={formData.reason}
              onChange={(e) =>
                setFormData({ ...formData, reason: e.target.value })
              }
              placeholder="Nhập triệu chứng hoặc ghi chú điều chỉnh..."
              className="w-full p-3 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/15 focus:border-teal-600 transition-colors"
            />
          </div>
        </div>

        {/* Footer action bar */}
        <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <Link
            to="/appointments"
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
            <span>{isLoading ? "Đang lưu..." : "Lưu cập nhật lịch hẹn"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

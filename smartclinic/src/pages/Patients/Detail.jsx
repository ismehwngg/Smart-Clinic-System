import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Edit3,
  CalendarPlus,
  Phone,
  Calendar,
  MapPin,
  User,
  AlertTriangle,
  HeartPulse,
  Clock,
  Stethoscope,
  FileText,
  ShieldCheck,
  X,
  BriefcaseMedical,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";

export default function PatientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [patient, setPatient] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  useEffect(() => {
    const fetchPatientData = async () => {
      setIsLoading(true);
      try {
        const [patientsRes, appointmentsRes] = await Promise.all([
          api.get("/patients"),
          api.get("/appointments"),
        ]);

        const allPatients = patientsRes.data || [];
        const foundPatient = allPatients.find(
          (p) => String(p.id) === String(id),
        );

        if (!foundPatient) {
          toast.error("Không tìm thấy hồ sơ bệnh nhân!");
          navigate("/patients");
          return;
        }

        setPatient(foundPatient);

        const allAppointments = appointmentsRes.data || [];
        const patientApps = allAppointments.filter(
          (app) =>
            String(app.patientId) === String(foundPatient.id) ||
            (app.patientName &&
              foundPatient.fullName &&
              app.patientName.toLowerCase() ===
                foundPatient.fullName.toLowerCase()),
        );

        setAppointments(patientApps);
      } catch (error) {
        console.error("Lỗi khi tải chi tiết bệnh nhân:", error);
        toast.error("Không thể tải dữ liệu hồ sơ bệnh nhân!");
      } finally {
        setIsLoading(false);
      }
    };

    fetchPatientData();
  }, [id, navigate]);

  const formatDobAndAge = (dobString) => {
    if (!dobString) return { formatted: "Chưa cập nhật", age: null };
    const dob = new Date(dobString);
    if (isNaN(dob.getTime())) return { formatted: dobString, age: null };

    const formatted = dob.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
    const age = new Date().getFullYear() - dob.getFullYear();
    return { formatted, age };
  };

  const renderStatusBadge = (status) => {
    if (status === "Completed" || status === "Hoàn thành") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          Hoàn thành
        </span>
      );
    }
    if (status === "Confirmed" || status === "Đã xác nhận") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200/80">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
          Đã xác nhận
        </span>
      );
    }
    if (status === "Cancelled" || status === "Đã hủy") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200/80">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
          Đã hủy
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200/80">
        <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
        Chờ xác nhận
      </span>
    );
  };

  if (isLoading) {
    return (
      <div className="p-12 text-center text-sm text-slate-500">
        Đang tải hồ sơ bệnh án điện tử...
      </div>
    );
  }

  if (!patient) return null;

  const { formatted: dobFormatted, age } = formatDobAndAge(patient.dob);
  const completedCount = appointments.filter(
    (a) => a.status === "Completed" || a.status === "Hoàn thành",
  ).length;
  const upcomingCount = appointments.filter(
    (a) =>
      a.status === "Scheduled" ||
      a.status === "Confirmed" ||
      a.status === "Chờ xác nhận" ||
      a.status === "Đã xác nhận",
  ).length;

  const hasAllergies =
    patient.allergies &&
    patient.allergies.trim() !== "" &&
    patient.allergies.toLowerCase() !== "không có";

  const bhytRate = Number(patient.bhytRate) || 0;

  return (
    <div className="space-y-5">
      {/* Top bar phẳng */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/patients"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-teal-700 transition-colors"
            title="Quay lại danh sách bệnh nhân"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                Hồ sơ bệnh nhân
              </h1>
              <span className="px-2 py-0.5 rounded-md bg-teal-50 border border-teal-100 text-teal-700 font-mono text-xs font-semibold">
                #{patient.id}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Thông tin hành chính, thẻ BHYT, tiền sử sức khỏe và lịch sử khám
              bệnh
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/patients/edit/${patient.id}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-200 transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5 text-slate-500" />
            <span>Chỉnh sửa</span>
          </Link>
          <Link
            to={`/appointments/create?patientId=${patient.id}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            <span>Đặt lịch khám</span>
          </Link>
        </div>
      </div>

      {/* Bố cục 2 cột */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* CỘT TRÁI (4 CỘT) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Thẻ thông tin cá nhân */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 space-y-5">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-teal-600 text-white flex items-center justify-center text-lg font-bold shrink-0">
                {patient.fullName
                  ? patient.fullName.charAt(0).toUpperCase()
                  : "B"}
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-slate-900 truncate">
                  {patient.fullName}
                </h2>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-mono text-xs text-slate-500">
                    #{patient.id}
                  </span>
                  {age !== null && (
                    <span className="text-xs text-slate-400">• {age} tuổi</span>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-100 text-sm">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-500 text-xs">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  Giới tính
                </span>
                <span className="text-xs font-semibold text-slate-800">
                  {patient.gender || "Chưa cập nhật"}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-500 text-xs">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  Ngày sinh
                </span>
                <span className="text-xs font-semibold text-slate-800">
                  {dobFormatted}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-500 text-xs">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  Điện thoại
                </span>
                <a
                  href={`tel:${patient.phone}`}
                  className="font-mono text-xs font-semibold text-teal-700 hover:underline"
                >
                  {patient.phone || "---"}
                </a>
              </div>

              <div className="pt-1">
                <span className="flex items-center gap-2 text-slate-500 text-xs mb-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  Địa chỉ liên hệ
                </span>
                <p className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs text-slate-700 leading-relaxed">
                  {patient.address || "Chưa cập nhật địa chỉ cư trú"}
                </p>
              </div>
            </div>

            {/* Thống kê gọn */}
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100">
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-center">
                <p className="text-base font-bold text-slate-900">
                  {appointments.length}
                </p>
                <p className="text-[11px] text-slate-500">Tổng lượt</p>
              </div>
              <div className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-100 text-center">
                <p className="text-base font-bold text-emerald-700">
                  {completedCount}
                </p>
                <p className="text-[11px] text-slate-500">Hoàn thành</p>
              </div>
              <div className="p-2.5 rounded-lg bg-amber-50/60 border border-amber-100 text-center">
                <p className="text-base font-bold text-amber-700">
                  {upcomingCount}
                </p>
                <p className="text-[11px] text-slate-500">Chờ khám</p>
              </div>
            </div>
          </div>

          {/* Thẻ Bảo hiểm Y tế */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-teal-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                Thẻ Bảo hiểm Y tế
              </h3>
            </div>

            <div className="p-3.5 rounded-lg bg-teal-50/50 border border-teal-200/70 space-y-2">
              <div>
                <p className="text-[11px] text-slate-500">Số thẻ BHYT</p>
                <p className="font-mono text-sm font-bold text-slate-900 mt-0.5">
                  {patient.bhytNumber || "Chưa đăng ký thẻ BHYT"}
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-teal-100">
                <span className="text-xs text-slate-600">
                  Mức hưởng đồng chi trả
                </span>
                <span className="text-xs font-bold text-teal-700">
                  {bhytRate}%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* CỘT PHẢI (8 CỘT) */}
        <div className="lg:col-span-8 space-y-5">
          {/* Tóm tắt y tế */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              className={`p-4 rounded-xl border ${
                hasAllergies
                  ? "bg-amber-50/50 border-amber-200"
                  : "bg-white border-slate-200 shadow-2xs"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle
                    className={`w-4 h-4 ${hasAllergies ? "text-amber-600" : "text-slate-400"}`}
                  />
                  <h3 className="text-xs font-semibold text-slate-800 uppercase tracking-wide">
                    Tiền sử dị ứng
                  </h3>
                </div>
                {hasAllergies && (
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-100 text-amber-800">
                    Lưu ý
                  </span>
                )}
              </div>
              <p
                className={`text-sm leading-relaxed ${
                  hasAllergies
                    ? "font-medium text-amber-950"
                    : "text-slate-400 italic"
                }`}
              >
                {patient.allergies && patient.allergies.trim() !== ""
                  ? patient.allergies
                  : "Không ghi nhận tiền sử dị ứng thuốc hoặc thực phẩm."}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
              <div className="flex items-center gap-2 mb-2">
                <HeartPulse className="w-4 h-4 text-teal-600" />
                <h3 className="text-xs font-semibold text-slate-800 uppercase tracking-wide">
                  Tiền sử bệnh nền
                </h3>
              </div>
              <p
                className={`text-sm leading-relaxed ${
                  patient.medicalHistory
                    ? "font-medium text-slate-800"
                    : "text-slate-400 italic"
                }`}
              >
                {patient.medicalHistory && patient.medicalHistory.trim() !== ""
                  ? patient.medicalHistory
                  : "Chưa có ghi nhận bệnh lý nền hoặc bệnh mạn tính."}
              </p>
            </div>
          </div>

          {/* Bảng lịch sử khám bệnh */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Lịch sử khám bệnh và đặt hẹn
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Toàn bộ các ca khám gắn với bệnh nhân {patient.fullName}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 text-slate-700">
                {appointments.length} lượt khám
              </span>
            </div>

            {appointments.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                  <Calendar className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-slate-700">
                  Chưa có lịch sử khám bệnh
                </p>
                <p className="text-xs text-slate-500">
                  Chọn nút "Đặt lịch khám" ở góc trên để tạo lịch hẹn mới cho
                  bệnh nhân.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-5">Mã lịch hẹn</th>
                      <th className="py-3 px-5">Thời gian</th>
                      <th className="py-3 px-5">Bác sĩ & Lý do</th>
                      <th className="py-3 px-5">Trạng thái</th>
                      <th className="py-3 px-5 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {appointments.map((app) => (
                      <tr
                        key={app.id}
                        onClick={() => setSelectedAppointment(app)}
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 px-5 font-mono text-xs font-semibold text-slate-600">
                          #{app.id}
                        </td>
                        <td className="py-3.5 px-5">
                          <p className="text-xs font-semibold text-slate-900">
                            {app.date}
                          </p>
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {app.time}
                          </p>
                        </td>
                        <td className="py-3.5 px-5">
                          <p className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                            <Stethoscope className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                            <span>{app.doctorName}</span>
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                            {app.reason || "Khám tổng quát"}
                          </p>
                        </td>
                        <td className="py-3.5 px-5">
                          {renderStatusBadge(app.status)}
                        </td>
                        <td
                          className="py-3.5 px-5 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedAppointment(app)}
                              className="px-2.5 py-1 rounded-md bg-teal-50 hover:bg-teal-100 text-teal-700 text-xs font-medium transition-colors cursor-pointer"
                            >
                              Chi tiết
                            </button>
                            <Link
                              to={`/appointments/edit/${app.id}`}
                              className="px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors"
                            >
                              Sửa
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal chi tiết ca khám */}
      {selectedAppointment && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4"
          onClick={() => setSelectedAppointment(null)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Chi tiết ca khám #{selectedAppointment.id}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {patient.fullName} • {selectedAppointment.time} (
                  {selectedAppointment.date})
                </p>
              </div>
              <button
                onClick={() => setSelectedAppointment(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-teal-50 border border-teal-100 text-teal-600 flex items-center justify-center shrink-0">
                    <BriefcaseMedical className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {patient.fullName}
                    </p>
                    <p className="text-xs text-slate-500">
                      Mã BN: {patient.id} • {patient.gender}
                    </p>
                  </div>
                </div>
                {renderStatusBadge(selectedAppointment.status)}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg border border-slate-200/80">
                  <p className="text-slate-500 mb-1">Ngày khám</p>
                  <p className="font-semibold text-slate-900">
                    {selectedAppointment.date}
                  </p>
                </div>
                <div className="p-3 rounded-lg border border-slate-200/80">
                  <p className="text-slate-500 mb-1">Khung giờ</p>
                  <p className="font-semibold text-slate-900">
                    {selectedAppointment.time}
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-lg border border-slate-200/80 text-xs space-y-1">
                <p className="text-slate-500">Bác sĩ phụ trách</p>
                <p className="font-semibold text-slate-900">
                  {selectedAppointment.doctorName}
                </p>
              </div>

              <div className="p-3 rounded-lg border border-slate-200/80 text-xs space-y-1">
                <p className="text-slate-500">Lý do khám / Ghi chú</p>
                <p className="text-slate-800 leading-relaxed">
                  {selectedAppointment.reason || "Khám tổng quát"}
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  onClick={() => setSelectedAppointment(null)}
                  className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Đóng
                </button>
                <Link
                  to={`/appointments/edit/${selectedAppointment.id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Chỉnh sửa ca khám</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

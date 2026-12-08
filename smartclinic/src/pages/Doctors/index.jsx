import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Phone,
  Mail,
  CalendarPlus,
  Edit3,
  Trash2,
  Award,
  FileText,
  X,
  Eye,
  Search,
  Plus,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import ConfirmModal from "../../components/common/ConfirmModal";

const SPECIALTIES = [
  "Tai - Mũi - Họng",
  "Răng - Hàm - Mặt",
  "Sản phụ khoa",
  "Nội tổng quát",
  "Ngoại khoa",
  "Nhi khoa",
  "Da liễu",
];

const getInitial = (name) => {
  if (!name) return "BS";
  const parts = name.trim().split(" ");
  return parts[parts.length - 1].charAt(0).toUpperCase();
};

export default function Doctors() {
  const [doctors, setDoctors] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [specialtyFilter, setSpecialtyFilter] = useState("All");

  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const userStr = localStorage.getItem("user");
  const currentUser = userStr ? JSON.parse(userStr) : null;
  const role = currentUser?.role || "Receptionist";

  const fetchDoctors = async () => {
    setIsLoading(true);
    try {
      const response = await api.get("/doctors");
      setDoctors(response.data || []);
    } catch (error) {
      console.error("Lỗi khi tải danh sách bác sĩ:", error);
      toast.error("Không thể tải danh sách bác sĩ!");
    } finally {
      setIsLoading(false);
    }
  };

  const SPECIALTY_STYLES = {
    "Nội tổng quát": {
      avatar: "bg-teal-50 text-teal-700 border-teal-200",
      badge: "bg-teal-50 text-teal-700 border-teal-200/70",
    },
    "Ngoại khoa": {
      avatar: "bg-blue-50 text-blue-700 border-blue-200",
      badge: "bg-blue-50 text-blue-700 border-blue-200/70",
    },
    "Nhi khoa": {
      avatar: "bg-amber-50 text-amber-700 border-amber-200",
      badge: "bg-amber-50 text-amber-700 border-amber-200/70",
    },
    "Sản phụ khoa": {
      avatar: "bg-rose-50 text-rose-700 border-rose-200",
      badge: "bg-rose-50 text-rose-700 border-rose-200/70",
    },
    "Da liễu": {
      avatar: "bg-purple-50 text-purple-700 border-purple-200",
      badge: "bg-purple-50 text-purple-700 border-purple-200/70",
    },
    "Tai - Mũi - Họng": {
      avatar: "bg-cyan-50 text-cyan-700 border-cyan-200",
      badge: "bg-cyan-50 text-cyan-700 border-cyan-200/70",
    },
    "Răng - Hàm - Mặt": {
      avatar: "bg-indigo-50 text-indigo-700 border-indigo-200",
      badge: "bg-indigo-50 text-indigo-700 border-indigo-200/70",
    },
    default: {
      avatar: "bg-slate-100 text-slate-700 border-slate-200",
      badge: "bg-slate-100 text-slate-700 border-slate-200",
    },
  };

  const getSpecialtyStyle = (specialty) =>
    SPECIALTY_STYLES[specialty] || SPECIALTY_STYLES.default;

  useEffect(() => {
    fetchDoctors();
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/doctors/${deleteId}`);
      setDoctors((prev) => prev.filter((d) => d.id !== deleteId));
      toast.success("Đã xóa hồ sơ bác sĩ thành công!");
    } catch (error) {
      console.error("Lỗi khi xóa bác sĩ:", error);
      toast.error("Không thể xóa bác sĩ này!");
    } finally {
      setDeleteId(null);
    }
  };

  const filteredDoctors = doctors.filter((doc) => {
    const matchesSpecialty =
      specialtyFilter === "All" || doc.specialty === specialtyFilter;
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      (doc.fullName || "").toLowerCase().includes(q) ||
      (doc.phone || "").toLowerCase().includes(q) ||
      String(doc.id || "")
        .toLowerCase()
        .includes(q);

    return matchesSpecialty && matchesSearch;
  });

  if (isLoading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Đang tải danh sách bác sĩ...
      </div>
    );
  }

  return (
    <>
      <div className="space-y-5">
        {/* Thanh công cụ: Tìm kiếm + Nút thêm mới */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm tên bác sĩ, mã BS, SĐT..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
            />
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3">
            <span className="text-xs font-medium text-slate-500">
              Hiển thị{" "}
              <strong className="text-slate-800">
                {filteredDoctors.length}
              </strong>{" "}
              / {doctors.length} bác sĩ
            </span>

            {role === "Admin" && (
              <Link
                to="/doctors/create"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm bác sĩ</span>
              </Link>
            )}
          </div>
        </div>

        {/* Dãy lọc nhanh chuyên khoa */}
        <div className="flex flex-wrap items-center gap-1.5">
          {["All", ...SPECIALTIES].map((spec) => (
            <button
              key={spec}
              onClick={() => setSpecialtyFilter(spec)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                specialtyFilter === spec
                  ? "bg-teal-600 text-white shadow-sm"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              {spec === "All" ? "Tất cả chuyên khoa" : spec}
            </button>
          ))}
        </div>

        {/* Lưới thẻ Bác sĩ */}
        {filteredDoctors.length === 0 ? (
          <div className="bg-white rounded-xl p-12 text-center border border-slate-200 text-slate-400 text-sm">
            Không tìm thấy bác sĩ nào phù hợp với tiêu chí tìm kiếm.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDoctors.map((doc) => {
              const style = getSpecialtyStyle(doc.specialty);

              return (
                <div
                  key={doc.id}
                  onClick={() => setSelectedDoctor(doc)}
                  className="bg-white rounded-xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-teal-300 hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between cursor-pointer group"
                >
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Avatar theo màu chuyên khoa */}
                        <div
                          className={`w-11 h-11 rounded-xl border flex items-center justify-center font-semibold text-base shrink-0 ${style.avatar}`}
                        >
                          {getInitial(doc.fullName)}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-slate-900 group-hover:text-teal-700 transition-colors truncate">
                            {doc.fullName}
                          </h3>
                          <p className="text-xs text-slate-500 font-mono mt-0.5">
                            #{doc.id}
                          </p>
                        </div>
                      </div>

                      {/* Badge theo màu chuyên khoa */}
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-medium border shrink-0 ${style.badge}`}
                      >
                        {doc.specialty || "Đa khoa"}
                      </span>
                    </div>

                    {/* Học vị / Kinh nghiệm */}
                    <div className="mt-3.5 flex items-center gap-1.5 text-xs text-slate-700">
                      <Award className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate font-medium">
                        {doc.experience || "Bác sĩ Chuyên khoa"}
                      </span>
                    </div>

                    {/* Thông tin liên hệ */}
                    <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400 flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5" />
                          Điện thoại
                        </span>
                        <span className="font-medium text-slate-700 font-mono">
                          {doc.phone || "---"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400 flex items-center gap-1.5 shrink-0">
                          <Mail className="w-3.5 h-3.5" />
                          Email
                        </span>
                        <span className="text-slate-600 truncate">
                          {doc.email || "Chưa cập nhật"}
                        </span>
                      </div>
                    </div>

                    {/* Ghi chú chuyên môn */}
                    {doc.bio && (
                      <p className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {doc.bio}
                      </p>
                    )}
                  </div>

                  {/* Chân thẻ: Hành động */}
                  <div
                    className="px-5 py-3 bg-slate-50/70 border-t border-slate-100 rounded-b-xl flex items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Link
                      to={`/appointments/create?doctorId=${doc.id}`}
                      state={{
                        selectedDoctorId: doc.id,
                        selectedDoctorName: doc.fullName,
                      }}
                      className="inline-flex items-center justify-center gap-1.5 py-1.5 px-3.5 rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-600 hover:text-white text-xs font-semibold transition-colors"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      <span>Đặt lịch khám</span>
                    </Link>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedDoctor(doc)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-teal-700 hover:bg-white border border-transparent hover:border-slate-200 transition-colors cursor-pointer"
                        title="Xem chi tiết hồ sơ"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {role === "Admin" && (
                        <>
                          <Link
                            to={`/doctors/edit/${doc.id}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-white border border-transparent hover:border-slate-200 transition-colors"
                            title="Chỉnh sửa bác sĩ"
                          >
                            <Edit3 className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteId(doc.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 transition-colors cursor-pointer"
                            title="Xóa bác sĩ"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            ;
          </div>
        )}
      </div>

      {/* Modal Xem chi tiết hồ sơ Bác sĩ */}
      {selectedDoctor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4"
          onClick={() => setSelectedDoctor(null)}
        >
          <div
            className="bg-white rounded-xl shadow-xl max-w-lg w-full overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Modal */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center font-semibold text-lg shrink-0">
                  {getInitial(selectedDoctor.fullName)}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-semibold text-slate-900">
                      {selectedDoctor.fullName}
                    </h3>
                    <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 text-xs font-medium border border-teal-100">
                      {selectedDoctor.specialty || "Đa khoa"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">
                    Mã BS: #{selectedDoctor.id}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedDoctor(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Nội dung chi tiết */}
            <div className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-xs text-slate-500 block">
                    Số điện thoại
                  </span>
                  <span className="font-medium text-slate-900 font-mono mt-0.5 block">
                    {selectedDoctor.phone || "---"}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-xs text-slate-500 block">
                    Email công vụ
                  </span>
                  <span
                    className="font-medium text-slate-900 truncate block mt-0.5"
                    title={selectedDoctor.email}
                  >
                    {selectedDoctor.email || "Chưa cập nhật"}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-lg border border-slate-200 flex items-start gap-3">
                <Award className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Học vị & Kinh nghiệm
                  </p>
                  <p className="font-medium text-slate-900 mt-0.5">
                    {selectedDoctor.experience ||
                      "Bác sĩ Chuyên khoa — Đang cập nhật"}
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-lg border border-slate-200 flex items-start gap-3">
                <FileText className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Giới thiệu chuyên môn & Lịch trực
                  </p>
                  <p className="text-slate-700 mt-1 leading-relaxed whitespace-pre-line text-xs">
                    {selectedDoctor.bio ||
                      "Chưa có ghi chú thêm về lịch trực và tiểu sử chuyên môn."}
                  </p>
                </div>
              </div>
            </div>

            {/* Footer Modal */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
              {role === "Admin" && (
                <Link
                  to={`/doctors/edit/${selectedDoctor.id}`}
                  className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium transition-colors"
                >
                  Chỉnh sửa hồ sơ
                </Link>
              )}
              <Link
                to={`/appointments/create?doctorId=${selectedDoctor.id}`}
                state={{
                  selectedDoctorId: selectedDoctor.id,
                  selectedDoctorName: selectedDoctor.fullName,
                }}
                className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium transition-colors"
              >
                + Đặt lịch khám
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Modal Xác nhận xóa */}
      <ConfirmModal
        isOpen={Boolean(deleteId)}
        title="Xác nhận xóa Bác sĩ"
        message="Bạn có chắc chắn muốn xóa bác sĩ này khỏi hệ thống? Thao tác này không thể hoàn tác."
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteId(null)}
        onClose={() => setDeleteId(null)}
      />
    </>
  );
}

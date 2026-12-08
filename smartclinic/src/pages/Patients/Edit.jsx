import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  User,
  Phone,
  Calendar,
  MapPin,
  HeartPulse,
  AlertTriangle,
  ShieldCheck,
  Save
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

export default function PatientEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    dob: '',
    gender: 'Nam',
    address: '',
    bhytNumber: '',
    bhytRate: 0,
    allergies: '',
    medicalHistory: ''
  });

  useEffect(() => {
    const fetchPatient = async () => {
      try {
        const res = await api.get('/patients');
        const found = (res.data || []).find((p) => String(p.id) === String(id));
        if (found) {
          setFormData({
            fullName: found.fullName || '',
            phone: found.phone || '',
            dob: found.dob || '',
            gender: found.gender || 'Nam',
            address: found.address || '',
            bhytNumber: found.bhytNumber || '',
            bhytRate: found.bhytRate ?? 0,
            allergies: found.allergies || '',
            medicalHistory: found.medicalHistory || ''
          });
        } else {
          toast.error('Không tìm thấy bệnh nhân!');
          navigate('/patients');
        }
      } catch (error) {
        toast.error('Lỗi tải dữ liệu bệnh nhân!');
      } finally {
        setIsFetching(false);
      }
    };
    fetchPatient();
  }, [id, navigate]);

  const validateForm = () => {
    const newErrors = {};
    const phoneRegex = /^(0[3|5|7|8|9])+([0-9]{8})\b/;

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Họ tên không được để trống';
    } else if (formData.fullName.trim().length < 2) {
      newErrors.fullName = 'Họ tên phải từ 2 ký tự trở lên';
    }

    if (!formData.phone.trim()) {
      newErrors.phone = 'Số điện thoại không được để trống';
    } else if (!phoneRegex.test(formData.phone.trim())) {
      newErrors.phone = 'Số điện thoại không hợp lệ (gồm 10 số, bắt đầu bằng 0)';
    }

    if (!formData.dob) {
      newErrors.dob = 'Vui lòng chọn ngày sinh';
    } else {
      const today = new Date();
      const dobDate = new Date(formData.dob);
      if (dobDate >= today) {
        newErrors.dob = 'Ngày sinh phải nhỏ hơn ngày hiện tại';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error('Vui lòng kiểm tra lại các thông tin bị lỗi!');
      return;
    }

    setIsLoading(true);
    try {
      const payload = {
        ...formData,
        fullName: formData.fullName.trim(),
        phone: formData.phone.trim(),
        address: formData.address.trim(),
        bhytNumber: formData.bhytNumber.trim().toUpperCase(),
        bhytRate: Number(formData.bhytRate) || 0,
        allergies: formData.allergies.trim(),
        medicalHistory: formData.medicalHistory.trim()
      };

      await api.put(`/patients/${id}`, payload);
      toast.success('Cập nhật hồ sơ bệnh nhân thành công!');
      navigate('/patients');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Lỗi khi cập nhật hồ sơ bệnh nhân!');
    } finally {
      setIsLoading(false);
    }
  };

  const inputBaseClass = (hasError) =>
    `w-full pl-9 pr-3.5 py-2.5 rounded-lg border text-sm transition-colors focus:outline-none focus:ring-2 ${
      hasError
        ? 'bg-rose-50/40 border-rose-300 text-rose-900 focus:ring-rose-500/15 focus:border-rose-500'
        : 'bg-white border-slate-200 text-slate-800 placeholder:text-slate-400 focus:ring-teal-500/15 focus:border-teal-600'
    }`;

  if (isFetching) {
    return (
      <div className="max-w-4xl mx-auto p-12 text-center text-sm text-slate-500">
        Đang tải dữ liệu hồ sơ bệnh nhân...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header điều hướng */}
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
              <h1 className="text-lg font-bold text-slate-900">Chỉnh sửa hồ sơ bệnh nhân</h1>
              <span className="px-2 py-0.5 rounded-md bg-teal-50 border border-teal-100 text-teal-700 font-mono text-xs font-semibold">
                #{id}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Cập nhật thông tin hành chính, thẻ BHYT và tiền sử sức khỏe
            </p>
          </div>
        </div>

        <Link
          to={`/patients/${id}`}
          className="inline-flex items-center justify-center px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors self-start sm:self-auto"
        >
          Xem hồ sơ đầy đủ
        </Link>
      </div>

      {/* Form chỉnh sửa */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden"
      >
        {/* Phần 1: Thông tin hành chính */}
        <div className="p-6 space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-sm font-semibold text-slate-900">Thông tin hành chính</h2>
            <p className="text-xs text-slate-500 mt-0.5">Các trường có dấu (*) là bắt buộc</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Họ và tên <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User
                  className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${
                    errors.fullName ? 'text-rose-500' : 'text-slate-400'
                  }`}
                />
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => {
                    setFormData({ ...formData, fullName: e.target.value });
                    if (errors.fullName) setErrors({ ...errors, fullName: null });
                  }}
                  className={inputBaseClass(errors.fullName)}
                />
              </div>
              {errors.fullName && (
                <p className="mt-1 text-xs text-rose-600">{errors.fullName}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Số điện thoại <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Phone
                  className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${
                    errors.phone ? 'text-rose-500' : 'text-slate-400'
                  }`}
                />
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => {
                    setFormData({ ...formData, phone: e.target.value });
                    if (errors.phone) setErrors({ ...errors, phone: null });
                  }}
                  className={inputBaseClass(errors.phone)}
                />
              </div>
              {errors.phone && (
                <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Ngày sinh <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Calendar
                  className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${
                    errors.dob ? 'text-rose-500' : 'text-slate-400'
                  }`}
                />
                <input
                  type="date"
                  value={formData.dob}
                  onChange={(e) => {
                    setFormData({ ...formData, dob: e.target.value });
                    if (errors.dob) setErrors({ ...errors, dob: null });
                  }}
                  className={`${inputBaseClass(errors.dob)} cursor-pointer`}
                />
              </div>
              {errors.dob && (
                <p className="mt-1 text-xs text-rose-600">{errors.dob}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Giới tính
              </label>
              <select
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/15 focus:border-teal-600 transition-colors cursor-pointer"
              >
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
                <option value="Khác">Khác</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Địa chỉ cư trú
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="VD: Số 12 Chùa Bộc, Đống Đa, Hà Nội"
                className={inputBaseClass(false)}
              />
            </div>
          </div>
        </div>

        {/* Phần 2: Bảo hiểm Y tế */}
        <div className="px-6 py-5 bg-slate-50/70 border-y border-slate-100 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-600" />
            <h2 className="text-sm font-semibold text-slate-900">Thông tin Bảo hiểm Y tế</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mã số thẻ BHYT
              </label>
              <input
                type="text"
                value={formData.bhytNumber}
                onChange={(e) => setFormData({ ...formData, bhytNumber: e.target.value })}
                placeholder="VD: DN4010123456789"
                className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-200 text-sm font-mono text-slate-800 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/15 focus:border-teal-600 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mức hưởng BHYT
              </label>
              <select
                value={formData.bhytRate}
                onChange={(e) => setFormData({ ...formData, bhytRate: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/15 focus:border-teal-600 transition-colors cursor-pointer"
              >
                <option value={0}>Không có (0%)</option>
                <option value={80}>Mức hưởng 80%</option>
                <option value={95}>Mức hưởng 95%</option>
                <option value={100}>Mức hưởng 100%</option>
              </select>
            </div>
          </div>
        </div>

        {/* Phần 3: Tiền sử y tế */}
        <div className="p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Thông tin y tế và tiền sử bệnh lý</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 mb-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                <span>Tiền sử dị ứng (Thuốc, thực phẩm...)</span>
              </label>
              <textarea
                rows={3}
                value={formData.allergies}
                onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
                placeholder="VD: Penicillin, hải sản..."
                className="w-full p-3 rounded-lg bg-amber-50/30 border border-amber-200 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/15 focus:border-amber-500 transition-colors"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
                <HeartPulse className="w-3.5 h-3.5 text-teal-600" />
                <span>Tiền sử bệnh nền / Bệnh mạn tính</span>
              </label>
              <textarea
                rows={3}
                value={formData.medicalHistory}
                onChange={(e) => setFormData({ ...formData, medicalHistory: e.target.value })}
                placeholder="VD: Tăng huyết áp độ 1, Tiểu đường tuýp 2..."
                className="w-full p-3 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/15 focus:border-teal-600 transition-colors"
              />
            </div>
          </div>
        </div>

        {/* Footer action bar */}
        <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <Link
            to="/patients"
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
            <span>{isLoading ? 'Đang lưu...' : 'Lưu cập nhật'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
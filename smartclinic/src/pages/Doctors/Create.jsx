import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  User,
  Phone,
  Mail,
  Stethoscope,
  Award,
  FileText,
  Save
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

const SPECIALTIES = [
  'Tai - Mũi - Họng',
  'Răng - Hàm - Mặt',
  'Sản phụ khoa',
  'Nội tổng quát',
  'Ngoại khoa',
  'Nhi khoa',
  'Da liễu'
];

export default function DoctorCreate() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    fullName: '',
    specialty: 'Nội tổng quát',
    phone: '',
    email: '',
    experience: '',
    bio: ''
  });

  const validateForm = () => {
    const newErrors = {};
    const phoneRegex = /^(0[3|5|7|8|9])+([0-9]{8})\b/;

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Họ tên bác sĩ không được để trống';
    } else if (formData.fullName.trim().length < 2) {
      newErrors.fullName = 'Họ tên phải từ 2 ký tự trở lên';
    }

    if (!formData.phone.trim()) {
      newErrors.phone = 'Số điện thoại không được để trống';
    } else if (!phoneRegex.test(formData.phone.trim())) {
      newErrors.phone = 'Số điện thoại không hợp lệ (gồm 10 số, bắt đầu bằng 0)';
    }

    if (!formData.specialty || !formData.specialty.trim()) {
      newErrors.specialty = 'Vui lòng chọn chuyên khoa phụ trách';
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
        email: formData.email.trim(),
        experience: formData.experience.trim(),
        bio: formData.bio.trim()
      };

      await api.post('/doctors', payload);
      toast.success('Đã thêm hồ sơ bác sĩ mới thành công!');
      navigate('/doctors');
    } catch (error) {
      console.error('Lỗi thêm bác sĩ:', error);
      toast.error(error.response?.data?.message || 'Không thể thêm bác sĩ mới!');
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

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header điều hướng */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/doctors"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-teal-700 transition-colors"
            title="Quay lại danh sách bác sĩ"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Thêm hồ sơ bác sĩ mới</h1>
            <p className="text-xs text-slate-500">
              Khai báo thông tin định danh, phân bổ chuyên khoa và thông tin liên hệ
            </p>
          </div>
        </div>
      </div>

      {/* Form chính */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden"
      >
        {/* Phần 1: Thông tin cơ bản */}
        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Thông tin cá nhân và liên hệ</h2>
              <p className="text-xs text-slate-500 mt-0.5">Các trường có dấu (*) là bắt buộc</p>
            </div>
            {formData.fullName.trim() && (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-teal-50 border border-teal-100">
                <div className="w-6 h-6 rounded-md bg-teal-600 text-white flex items-center justify-center text-xs font-bold">
                  {formData.fullName.trim().charAt(0).toUpperCase()}
                </div>
                <div className="leading-tight">
                  <p className="text-xs font-semibold text-teal-900 max-w-[150px] truncate">
                    {formData.fullName}
                  </p>
                  <p className="text-[11px] text-teal-700">{formData.specialty}</p>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Họ và tên bác sĩ <span className="text-rose-500">*</span>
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
                  placeholder="Nguyễn Thế Minh"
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
                  placeholder="0901234567"
                  className={inputBaseClass(errors.phone)}
                />
              </div>
              {errors.phone && (
                <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Địa chỉ Email công vụ
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="VD: dr.minh@smartclinic.com"
                  className={inputBaseClass(false)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Học vị / Số năm kinh nghiệm
              </label>
              <div className="relative">
                <Award className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={formData.experience}
                  onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                  placeholder="VD: Thạc sĩ - 8 năm kinh nghiệm"
                  className={inputBaseClass(false)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Phần 2: Chuyên khoa phụ trách */}
        <div
          className={`px-6 py-5 border-y space-y-3 transition-colors ${
            errors.specialty
              ? 'bg-rose-50/40 border-rose-200'
              : 'bg-slate-50/70 border-slate-100'
          }`}
        >
          <div className="flex items-center gap-2">
            <Stethoscope
              className={`w-4 h-4 ${errors.specialty ? 'text-rose-500' : 'text-teal-600'}`}
            />
            <h2 className="text-sm font-semibold text-slate-900">
              Chuyên khoa phụ trách <span className="text-rose-500">*</span>
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {SPECIALTIES.map((spec) => {
              const active = formData.specialty === spec;
              return (
                <button
                  key={spec}
                  type="button"
                  onClick={() => {
                    setFormData({ ...formData, specialty: spec });
                    if (errors.specialty) setErrors({ ...errors, specialty: null });
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-teal-600 text-white border border-teal-600'
                      : 'bg-white text-slate-700 border border-slate-200 hover:border-teal-500 hover:text-teal-700'
                  }`}
                >
                  <span>{spec}</span>
                </button>
              );
            })}
          </div>

          {errors.specialty && (
            <p className="text-xs text-rose-600">{errors.specialty}</p>
          )}
        </div>

        {/* Phần 3: Ghi chú chuyên môn */}
        <div className="p-6 space-y-3">
          <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            <FileText className="w-4 h-4 text-teal-600" />
            <span>Ghi chú chuyên môn và lịch trực cố định</span>
          </label>
          <textarea
            rows={3}
            value={formData.bio}
            onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
            placeholder="Nhập thông tin giới thiệu chuyên môn hoặc lịch trực cố định của bác sĩ..."
            className="w-full p-3 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/15 focus:border-teal-600 transition-colors"
          />
        </div>

        {/* Footer action bar */}
        <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <Link
            to="/doctors"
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
            <span>{isLoading ? 'Đang lưu...' : 'Lưu hồ sơ bác sĩ'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
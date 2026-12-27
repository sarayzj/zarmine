import React, { useState } from 'react';
import { Lock, User, ShieldCheck, ArrowLeft, Database, WifiOff } from 'lucide-react';
import { apiRequest, setAuthToken } from '../utils/apiClient';
import type { TeamMember } from '../types/zarmine';

interface LoginViewProps {
  onLoginSuccess: (user: TeamMember) => void;
  onEnterDemoMode: () => void;
  backendAvailable: boolean;
}

const DEMO_ACCOUNTS = [
  { username: 'ceo', label: 'مدیرعامل (دسترسی کامل)', role: 'مهندس رضایی' },
  { username: 'tech', label: 'مدیر فنی و اکتشاف', role: 'مهندس شریفی' },
  { username: 'mine', label: 'کارشناس معادن', role: 'مهندس احمدی' },
  { username: 'admin', label: 'اداری و حقوقی', role: 'خانم کریمی' },
  { username: 'finance', label: 'مالی و بودجه', role: 'آقای مرادی' },
];

export const LoginView: React.FC<LoginViewProps> = ({
  onLoginSuccess,
  onEnterDemoMode,
  backendAvailable,
}) => {
  const [username, setUsername] = useState('ceo');
  const [password, setPassword] = useState('zarmine123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiRequest<{ accessToken: string; user: TeamMember }>('/api/auth/login', {
        method: 'POST',
        body: { username, password },
      });
      setAuthToken(data.accessToken);
      onLoginSuccess(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در اتصال به سرور احراز هویت');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D2229] flex items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-5 bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200">
        {/* Right Brand Panel */}
        <div className="lg:col-span-2 bg-gradient-to-b from-[#0D2229] to-[#12333D] text-white p-8 flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-[#D48A1E] flex items-center justify-center text-white font-black text-2xl shadow-lg mb-5">
              ز
            </div>
            <h1 className="text-2xl font-black tracking-tight">سامانه ZarMine</h1>
            <p className="text-amber-300 text-xs font-semibold mt-1">
              شرکت معدنی و صنعتی زر مس کانسار کیمیا
            </p>
            <p className="text-slate-300 text-xs leading-6 mt-5">
              سامانه جامع مدیریت محدوده‌های معدنی، پرونده‌های کاداستر، نقشه GIS، اتوماسیون مراحل، هشدارهای هوشمند و تحلیل اسناد با هوش مصنوعی.
            </p>
          </div>

          <div className="space-y-2.5 mt-8 pt-6 border-t border-white/10 text-xs">
            <div className="flex items-center gap-2 text-emerald-300">
              <Database className="w-4 h-4 shrink-0" />
              <span>دیتابیس دائمی SQLite / PostgreSQL + آپلود واقعی فایل</span>
            </div>
            <div className="flex items-center gap-2 text-amber-300">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>احراز هویت JWT + سطوح دسترسی سمت سرور (RBAC)</span>
            </div>
          </div>
        </div>

        {/* Left Login Form */}
        <div className="lg:col-span-3 p-8 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-xl font-black text-slate-900">ورود به حساب کاربری</h2>
            <p className="text-xs text-slate-500 mt-1">
              لطفاً نام کاربری و رمز عبور اختصاصی خود در شرکت را وارد کنید.
            </p>
          </div>

          {!backendAvailable && (
            <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>سرور بک‌اند در این محیط در دسترس نیست؛ می‌توانید وارد حالت نمایشی شوید.</span>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">نام کاربری</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  dir="ltr"
                  className="w-full pr-10 pl-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600 text-left"
                  placeholder="ceo"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">رمز عبور</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  dir="ltr"
                  className="w-full pr-10 pl-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600 text-left"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !backendAvailable}
              className="w-full py-3 rounded-xl bg-[#0D2229] hover:bg-[#163844] disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <span>{loading ? 'در حال بررسی احراز هویت...' : 'ورود امن به سامانه ZarMine'}</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Role Switcher for Testing */}
          <div className="mt-6 pt-5 border-t border-slate-200">
            <div className="text-[11px] font-bold text-slate-500 mb-2.5">
              حساب‌های آماده برای تست نقش‌ها و سطوح دسترسی (رمز همه: <span className="font-mono text-slate-700">zarmine123</span>):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  onClick={() => {
                    setUsername(acc.username);
                    setPassword('zarmine123');
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                    username === acc.username
                      ? 'bg-teal-50 border-teal-400 text-teal-800'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {acc.label} ({acc.username})
                </button>
              ))}
            </div>
          </div>

          {!backendAvailable && (
            <button
              type="button"
              onClick={onEnterDemoMode}
              className="mt-4 w-full py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50"
            >
              ادامه در حالت نمایشی آفلاین (بدون سرور)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

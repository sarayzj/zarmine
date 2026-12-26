import React, { useState } from 'react';
import { CalendarDays, CheckSquare, FileText, Plus, Search, Users } from 'lucide-react';
import type { DocumentItem, MeetingItem, MineFile, TeamMember } from '../types/zarmine';
import { toFaDigits } from '../utils/exportUtils';

interface MeetingsAndDocsViewProps {
  meetings: MeetingItem[];
  documents: DocumentItem[];
  mines: MineFile[];
  team: TeamMember[];
  onToggleResolution: (meetingId: string, resolutionId: string) => void;
  onAddMeeting: (title: string, summary: string, resolutionText: string, assigneeId: string) => void;
  onSelectMine: (mineId: string) => void;
}

export const MeetingsAndDocsView: React.FC<MeetingsAndDocsViewProps> = ({
  meetings,
  documents,
  mines,
  team,
  onToggleResolution,
  onAddMeeting,
  onSelectMine,
}) => {
  const [tab, setTab] = useState<'meetings' | 'docs'>('meetings');
  const [docSearch, setDocSearch] = useState('');
  const [showNewMeeting, setShowNewMeeting] = useState(false);
  const [mTitle, setMTitle] = useState('');
  const [mSummary, setMSummary] = useState('');
  const [mRes, setMRes] = useState('');
  const [mAssignee, setMAssignee] = useState(team[2]?.id || team[0].id);

  const getUser = (id: string) => team.find((u) => u.id === id);
  const getMine = (id: string) => mines.find((m) => m.id === id);

  const handleSaveMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim()) return;
    onAddMeeting(mTitle.trim(), mSummary.trim() || 'صورت‌جلسه مدیریتی ثبت‌شده در سامانه', mRes.trim(), mAssignee);
    setMTitle('');
    setMSummary('');
    setMRes('');
    setShowNewMeeting(false);
  };

  const filteredDocs = documents.filter(
    (d) =>
      !docSearch.trim() ||
      `${d.title} ${d.letterNumber} ${d.senderOrReceiver} ${getMine(d.mineId)?.name || ''}`.includes(docSearch.trim())
  );

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div>
          <h1 className="text-lg font-bold text-[#12333D]">جلسات، مصوبات و دبیرخانه مکاتبات</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            ثبت صورت‌جلسات مدیریتی، پیگیری اجرای مصوبات و آرشیو متمرکز نامه‌های وارده/صادره و نقشه‌های فنی
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-xl text-xs">
            <button
              onClick={() => setTab('meetings')}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                tab === 'meetings' ? 'bg-[#12333D] text-white' : 'text-slate-600'
              }`}
            >
              جلسات و مصوبات ({toFaDigits(meetings.length)})
            </button>
            <button
              onClick={() => setTab('docs')}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                tab === 'docs' ? 'bg-[#12333D] text-white' : 'text-slate-600'
              }`}
            >
              مکاتبات و مستندات ({toFaDigits(documents.length)})
            </button>
          </div>

          {tab === 'meetings' && (
            <button
              onClick={() => setShowNewMeeting(true)}
              className="inline-flex items-center gap-1 bg-[#1D7A6E] text-white text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              ثبت جلسه جدید
            </button>
          )}
        </div>
      </div>

      {tab === 'meetings' && (
        <div className="space-y-4">
          {meetings.map((mt) => {
            const doneCount = mt.resolutions.filter((r) => r.done).length;
            return (
              <div key={mt.id} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-bold text-base text-[#12333D]">{mt.title}</h2>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="w-3.5 h-3.5" />
                        {mt.date} • ساعت {mt.time}
                      </span>
                      <span>محل: {mt.location}</span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        {mt.attendeeIds.map((id) => getUser(id)?.name).join('، ')}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs bg-[#EEF6F4] text-[#1D7A6E] font-bold px-3 py-1 rounded-full">
                    اجرای مصوبات: {toFaDigits(doneCount)} از {toFaDigits(mt.resolutions.length)}
                  </span>
                </div>

                <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl leading-relaxed">{mt.summary}</p>

                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <CheckSquare className="w-4 h-4 text-[#1D7A6E]" />
                    مصوبات جلسه و پیگیری اجرا:
                  </div>
                  {mt.resolutions.map((r) => (
                    <label
                      key={r.id}
                      className="flex items-start justify-between gap-3 p-2.5 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer text-xs"
                    >
                      <div className="flex items-start gap-2">
                        <input
                          type="checkbox"
                          checked={r.done}
                          onChange={() => onToggleResolution(mt.id, r.id)}
                          className="mt-0.5 rounded accent-[#1D7A6E]"
                        />
                        <span className={r.done ? 'line-through text-slate-400' : 'text-slate-800 font-medium'}>
                          {r.text}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 whitespace-nowrap">
                        {getUser(r.assigneeId)?.name} • مهلت: {r.dueDate}
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'docs' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center gap-2">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                value={docSearch}
                onChange={(e) => setDocSearch(e.target.value)}
                placeholder="جستجو در شماره نامه، عنوان، مخاطب یا نام معدن..."
                className="w-full pr-9 pl-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#12333D] text-white">
                <tr>
                  <th className="py-3 px-4">عنوان مکاتبه / سند</th>
                  <th className="py-3 px-4">محدوده مرتبط</th>
                  <th className="py-3 px-4">نوع</th>
                  <th className="py-3 px-4">شماره ثبت</th>
                  <th className="py-3 px-4">فرستنده / گیرنده</th>
                  <th className="py-3 px-4">تاریخ</th>
                  <th className="py-3 px-4">وضعیت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDocs.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-[#12333D] flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-[#1D7A6E] shrink-0" />
                      {d.title}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => onSelectMine(d.mineId)}
                        className="font-bold text-[#1D7A6E] hover:underline cursor-pointer"
                      >
                        {getMine(d.mineId)?.name}
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded">{d.docType}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{d.letterNumber}</td>
                    <td className="py-3 px-4 text-slate-600">{d.senderOrReceiver}</td>
                    <td className="py-3 px-4 text-slate-500">{d.date}</td>
                    <td className="py-3 px-4">
                      <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-medium">
                        {d.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showNewMeeting && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveMeeting} className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-3 text-xs">
            <h3 className="font-bold text-base text-[#12333D]">ثبت صورت‌جلسه و مصوبه جدید</h3>
            <input
              value={mTitle}
              onChange={(e) => setMTitle(e.target.value)}
              required
              placeholder="عنوان جلسه..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
            />
            <textarea
              rows={3}
              value={mSummary}
              onChange={(e) => setMSummary(e.target.value)}
              placeholder="خلاصه مباحث مطرح‌شده..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3"
            />
            <input
              value={mRes}
              onChange={(e) => setMRes(e.target.value)}
              placeholder="مصوبه اصلی برای پیگیری (اختیاری)..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
            />
            <select
              value={mAssignee}
              onChange={(e) => setMAssignee(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
            >
              {team.map((u) => (
                <option key={u.id} value={u.id}>
                  مسئول اجرا: {u.name}
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowNewMeeting(false)} className="px-4 py-2 rounded-xl bg-slate-100 cursor-pointer">
                انصراف
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#1D7A6E] text-white font-semibold cursor-pointer">
                ثبت صورت‌جلسه
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

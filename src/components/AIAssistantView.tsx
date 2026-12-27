import React, { useState } from 'react';
import { AlertTriangle, Bot, CheckCircle2, FileText, KeyRound, Send, Sparkles, TrendingUp } from 'lucide-react';
import type { MineFile, StageDefinition, TaskItem, TeamMember } from '../types/zarmine';
import { apiRequest } from '../utils/apiClient';
import { formatToman, toFaDigits } from '../utils/exportUtils';

interface AIAssistantViewProps {
  mines: MineFile[];
  tasks: TaskItem[];
  stages: StageDefinition[];
  team: TeamMember[];
  useBackend?: boolean;
  onSelectMine: (mineId: string) => void;
}

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  time: string;
  provider?: string;
}

export const AIAssistantView: React.FC<AIAssistantViewProps> = ({
  mines,
  tasks,
  stages,
  team,
  useBackend = false,
  onSelectMine,
}) => {
  const getStage = (id: string) => stages.find((s) => s.id === id)?.shortTitle || '';
  const getUser = (id: string) => team.find((u) => u.id === id)?.name || '';

  const buildLocalFallback = (prompt: string): string => {
    const delayed = mines.filter((m) => m.isDelayed);
    const decisions = mines.filter((m) => m.needsManagerDecision);
    const stagnant = mines.filter((m) => m.daysSinceLastUpdate >= 10);
    const totalSpent = mines.reduce((a, m) => a + m.budgetSpentMillion, 0);
    const totalBudget = mines.reduce((a, m) => a + m.budgetAllocatedMillion, 0);

    if (prompt.includes('غنی‌آباد') || prompt.includes('غنی اباد')) {
      const m = mines.find((x) => x.id === 'm-ghaniabad');
      if (m) {
        return `تحلیل هوشمند پرونده غنی‌آباد:\n• مرحله فعلی: ${getStage(m.stageId)} (${toFaDigits(m.stageTasksCompleted)} از ${toFaDigits(m.stageTasksTotal)} فعالیت تأییدشده).\n• آخرین اقدام: ${m.lastAction} (${m.lastActionDate}).\n• پیشنهاد اقدام بعدی: پیگیری حضوری توسط ${getUser(m.nextActionOwnerId)} همراه با تسریع تأیید قرارداد برق ۳۳ کیلوولت.`;
      }
    }

    return `گزارش خلاصه مدیریتی هوشمند (۵ دی ۱۴۰۵):\n• کل محدوده‌ها: ${toFaDigits(mines.length)} پرونده فعال | بودجه مصرف‌شده: ${formatToman(totalSpent)} از ${formatToman(totalBudget)}.\n• اولویت ۱ (تصمیم مدیرعامل): ${decisions.map((d) => d.name).join(' و ') || 'ندارد'}.\n• اولویت ۲ (تأخیر/مانع): ${delayed.map((d) => d.name).join(' و ') || 'ندارد'}.\n• پرونده‌های بلاتکلیف (+۱۰ روز): ${stagnant.map((s) => `${s.name} (${toFaDigits(s.daysSinceLastUpdate)} روز)`).join('، ') || 'ندارد'}.\n• فعالیت‌های باز: ${toFaDigits(tasks.filter((t) => t.status !== 'تکمیل شده').length)} مورد.`;
  };

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      sender: 'ai',
      time: '۲۰:۳۵',
      text: buildLocalFallback('خلاصه مدیریتی'),
      provider: useBackend ? 'متصل به موتور تحلیل ZarMine' : 'تحلیلگر محلی',
    },
  ]);
  const [input, setInput] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [asking, setAsking] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [summarizingPdf, setSummarizingPdf] = useState(false);

  const handleAsk = async (question: string) => {
    const q = question.trim();
    if (!q || asking) return;
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, sender: 'user', text: q, time: 'الان' }]);
    setInput('');

    if (!useBackend) {
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now() + 1}`, sender: 'ai', text: buildLocalFallback(q), time: 'الان', provider: 'تحلیلگر محلی' },
      ]);
      return;
    }

    setAsking(true);
    try {
      const res = await apiRequest<{ reply: string; provider: string }>('/api/ai/chat', {
        method: 'POST',
        body: { question: q, apiKey: apiKey.trim() || undefined },
      });
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now() + 1}`, sender: 'ai', text: res.reply, time: 'الان', provider: res.provider },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now() + 1}`, sender: 'ai', text: buildLocalFallback(q), time: 'الان', provider: 'Fallback' },
      ]);
    } finally {
      setAsking(false);
    }
  };

  const handleSummarizePdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pdfFile || summarizingPdf) return;
    setSummarizingPdf(true);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: `خلاصه‌سازی سند PDF: ${pdfFile.name}`, time: 'الان' },
    ]);
    try {
      const fd = new FormData();
      fd.append('file', pdfFile);
      if (apiKey.trim()) fd.append('apiKey', apiKey.trim());
      const res = await apiRequest<{ summary: string; provider: string; pages: number }>('/api/ai/summarize-pdf', {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now() + 1}`,
          sender: 'ai',
          text: res.summary,
          time: 'الان',
          provider: `${res.provider} (${toFaDigits(res.pages)} صفحه)`,
        },
      ]);
      setPdfFile(null);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now() + 1}`,
          sender: 'ai',
          text: err instanceof Error ? err.message : 'خطا در خلاصه‌سازی PDF',
          time: 'الان',
        },
      ]);
    } finally {
      setSummarizingPdf(false);
    }
  };

  const quickPrompts = [
    'خلاصه مدیریتی هفته برای مدیرعامل بساز',
    'موانع بحرانی و پرونده‌های دارای تأخیر را تحلیل کن',
    'تحلیل وضعیت پرونده غنی‌آباد و پیشنهاد اقدام بعدی',
    'بررسی ریسک حقوقی محدوده ملوند',
  ];

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-l from-[#12333D] to-[#1D7A6E] text-white rounded-2xl p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-300" />
            دستیار هوشمند تحلیلی و خلاصه‌ساز PDF (ZarMine AI)
          </h1>
          <p className="text-xs text-slate-200 mt-1">
            تحلیل زنده دیتابیس معادن، خلاصه‌سازی نامه‌های اداری و گزارش‌های PDF، و اتصال مستقیم به مدل زبانی واقعی (OpenRouter LLM)
          </p>
        </div>
        {useBackend && (
          <div className="flex items-center gap-2 bg-white/10 px-3 py-2 rounded-xl text-xs">
            <KeyRound className="w-4 h-4 text-amber-300 shrink-0" />
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="کلید اختیاری OpenRouter API Key..."
              dir="ltr"
              className="bg-transparent text-white placeholder:text-slate-300 focus:outline-none w-52 text-left"
            />
          </div>
        )}
      </div>

      {/* Real PDF Summarizer Bar (Phase 4) */}
      {useBackend && (
        <form
          onSubmit={handleSummarizePdf}
          className="bg-white rounded-2xl border border-teal-200 p-4 flex flex-col sm:flex-row sm:items-center gap-3 text-xs shadow-xs"
        >
          <div className="flex items-center gap-2 font-bold text-[#12333D] shrink-0">
            <FileText className="w-4 h-4 text-[#1D7A6E]" />
            خلاصه‌سازی هوشمند نامه‌ها و گزارش‌های PDF:
          </div>
          <input
            type="file"
            accept=".pdf"
            onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
            className="flex-1 text-xs file:ml-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-teal-50 file:text-teal-800 file:font-semibold"
          />
          <button
            type="submit"
            disabled={!pdfFile || summarizingPdf}
            className="bg-[#12333D] hover:bg-[#1D7A6E] disabled:opacity-50 text-white font-semibold px-4 py-2 rounded-xl cursor-pointer shrink-0"
          >
            {summarizingPdf ? 'در حال استخراج و تحلیل PDF...' : 'استخراج متن و خلاصه‌سازی PDF'}
          </button>
        </form>
      )}

      {/* Live AI Insights Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div
          onClick={() => onSelectMine('m-neyzar')}
          className="bg-white rounded-2xl border border-rose-200 p-4 shadow-xs cursor-pointer hover:bg-rose-50/40 transition"
        >
          <div className="flex items-center gap-2 text-rose-700 text-xs font-bold">
            <AlertTriangle className="w-4 h-4" />
            گلوگاه شناسایی‌شده: نیزار
          </div>
          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
            ۴۵ روز تا انقضای قانونی پروانه اکتشاف نیزار باقی مانده و نقص بیمه مالک قبلی باعث تأخیر شده است.
          </p>
        </div>

        <div
          onClick={() => onSelectMine('m-koohsorkh')}
          className="bg-white rounded-2xl border border-amber-200 p-4 shadow-xs cursor-pointer hover:bg-amber-50/40 transition"
        >
          <div className="flex items-center gap-2 text-amber-800 text-xs font-bold">
            <TrendingUp className="w-4 h-4" />
            فرصت زمان‌دار: مزایده کوه سرخ
          </div>
          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
            عیار ۱.۰۵٪ مس اکسیدی و مهلت ۱۳ روزه تا بسته‌شدن سامانه ستاد. تأیید سقف قیمت پیشنهادی حیاتی است.
          </p>
        </div>

        <div
          onClick={() => onSelectMine('m-chahzard')}
          className="bg-white rounded-2xl border border-emerald-200 p-4 shadow-xs cursor-pointer hover:bg-emerald-50/40 transition"
        >
          <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold">
            <CheckCircle2 className="w-4 h-4" />
            بهترین پیشرفت عملیاتی: چاه‌زرد
          </div>
          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
            ۸۰٪ فعالیت‌های مرحله عملیات اکتشافی تکمیل شده است؛ آماده برنامه‌ریزی برای پرونده گواهی کشف.
          </p>
        </div>
      </div>

      {/* Interactive AI Chat */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
        <div className="p-4 border-b border-slate-100 flex flex-wrap gap-2">
          {quickPrompts.map((qp) => (
            <button
              key={qp}
              onClick={() => handleAsk(qp)}
              className="text-xs bg-[#EEF6F4] hover:bg-[#1D7A6E] hover:text-white text-[#12333D] font-medium px-3 py-1.5 rounded-full transition cursor-pointer"
            >
              {qp}
            </button>
          ))}
        </div>

        <div className="p-4 space-y-3 max-h-[380px] overflow-y-auto bg-slate-50/50">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-start' : 'justify-end'}`}>
              <div
                className={`max-w-2xl rounded-2xl p-3.5 text-xs leading-relaxed whitespace-pre-line shadow-xs ${
                  msg.sender === 'user'
                    ? 'bg-[#12333D] text-white'
                    : 'bg-white border border-slate-200 text-slate-800'
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold mb-1 text-[11px] opacity-80">
                  {msg.sender === 'ai' ? <Bot className="w-3.5 h-3.5 text-[#1D7A6E]" /> : null}
                  {msg.sender === 'ai' ? `دستیار ZarMine${msg.provider ? ` • ${msg.provider}` : ''}` : 'شما'} • {msg.time}
                </div>
                {msg.text}
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk(input);
          }}
          className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="سؤال مدیریتی خود را درباره وضعیت معادن، موانع، هزینه‌ها یا گزارش خلاصه بپرسید..."
            className="flex-1 text-xs bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#1D7A6E]/30"
          />
          <button
            type="submit"
            disabled={asking}
            className="inline-flex items-center gap-1.5 bg-[#1D7A6E] hover:bg-[#166258] disabled:opacity-50 text-white text-xs font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            {asking ? 'در حال تحلیل...' : 'ارسال'}
          </button>
        </form>
      </div>
    </div>
  );
};

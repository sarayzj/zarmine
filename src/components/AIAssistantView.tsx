import React, { useState } from 'react';
import { AlertTriangle, Bot, CheckCircle2, Send, Sparkles, TrendingUp } from 'lucide-react';
import type { MineFile, StageDefinition, TaskItem, TeamMember } from '../types/zarmine';
import { formatToman, toFaDigits } from '../utils/exportUtils';

interface AIAssistantViewProps {
  mines: MineFile[];
  tasks: TaskItem[];
  stages: StageDefinition[];
  team: TeamMember[];
  onSelectMine: (mineId: string) => void;
}

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  time: string;
}

export const AIAssistantView: React.FC<AIAssistantViewProps> = ({
  mines,
  tasks,
  stages,
  team,
  onSelectMine,
}) => {
  const getStage = (id: string) => stages.find((s) => s.id === id)?.shortTitle || '';
  const getUser = (id: string) => team.find((u) => u.id === id)?.name || '';

  const buildDynamicReply = (prompt: string): string => {
    const delayed = mines.filter((m) => m.isDelayed);
    const decisions = mines.filter((m) => m.needsManagerDecision);
    const stagnant = mines.filter((m) => m.daysSinceLastUpdate >= 10);
    const totalSpent = mines.reduce((a, m) => a + m.budgetSpentMillion, 0);
    const totalBudget = mines.reduce((a, m) => a + m.budgetAllocatedMillion, 0);

    if (prompt.includes('غنی‌آباد') || prompt.includes('غنی اباد')) {
      const m = mines.find((x) => x.id === 'm-ghaniabad');
      if (m) {
        return `تحلیل هوشمند پرونده غنی‌آباد:\n• مرحله فعلی: ${getStage(m.stageId)} (${toFaDigits(m.stageTasksCompleted)} از ${toFaDigits(m.stageTasksTotal)} فعالیت تأییدشده).\n• آخرین اقدام: ${m.lastAction} (${m.lastActionDate}).\n• ریسک اصلی: طولانی شدن بررسی کمیته فنی صمت استان. پیشنهاد اقدام بعدی: پیگیری حضوری توسط ${getUser(m.nextActionOwnerId)} همراه با تسریع تأیید قرارداد برق ۳۳ کیلوولت تا بلافاصله پس از صدور پروانه، تجهیز کارگاه بدون وقفه آغاز شود.`;
      }
    }

    if (prompt.includes('ملوند') || prompt.includes('حقوقی')) {
      const m = mines.find((x) => x.id === 'm-malvand');
      if (m) {
        return `ارزیابی ریسک حقوقی محدوده ملوند:\n• وضعیت: ${m.status} — دارای ادعای معارض روی ۲.۵ کیلومتر مربع بخش غربی.\n• مستندات آماده: نقشه UTM و نظر کارشناس رسمی دادگستری ثبت شده است.\n• پیشنهاد ZarMine AI: با توجه به عیار بالای مس (۰.۹۱٪) و زمان‌بر بودن دادرسی (۶ تا ۱۲ ماه)، پیشنهاد می‌شود در کارتابل تصمیمات، سقف توافق مالی کنترل‌شده (حداکثر ۱ میلیارد تومان) همراه با ثبت هم‌زمان اظهارنامه رسمی به تصویب برسد.`;
      }
    }

    if (prompt.includes('مانع') || prompt.includes('تأخیر') || prompt.includes('بحرانی')) {
      return `شناسایی موانع بحرانی و پرونده‌های دارای تأخیر (${toFaDigits(delayed.length)} مورد):\n${delayed
        .map(
          (m, idx) =>
            `${toFaDigits(idx + 1)}. ${m.name} (${m.province}): ${m.obstacles} — مسئول: ${getUser(m.nextActionOwnerId)} (موعد: ${m.nextActionDueDate}).`
        )
        .join('\n')}\n\nپیشنهاد اقدام فوری: رفع نقص مفاصاحساب بیمه نیزار پیش از سررسید قانونی پروانه (۲۰ بهمن) و تعیین تکلیف پرونده بلاتکلیف تخت‌سلیمان (${toFaDigits(stagnant[0]?.daysSinceLastUpdate || 14)} روز بدون گزارش).`;
    }

    return `گزارش خلاصه مدیریتی هوشمند (۵ دی ۱۴۰۵):\n• تعداد کل محدوده‌ها: ${toFaDigits(mines.length)} پرونده فعال | کل بودجه مصرف‌شده: ${formatToman(totalSpent)} از ${formatToman(totalBudget)} (${toFaDigits(Math.round((totalSpent / Math.max(totalBudget, 1)) * 100))}٪).\n• اولویت ۱ (تصمیم مدیرعامل): ${decisions.map((d) => d.name).join(' و ') || 'ندارد'}.\n• اولویت ۲ (رفع مانع و تأخیر): ${delayed.map((d) => d.name).join(' و ') || 'ندارد'}.\n• پرونده‌های بلاتکلیف (+۱۰ روز): ${stagnant.map((s) => `${s.name} (${toFaDigits(s.daysSinceLastUpdate)} روز)`).join('، ') || 'ندارد'}.\n• تعداد کل فعالیت‌های باز: ${toFaDigits(tasks.filter((t) => t.status !== 'تکمیل شده').length)} فعالیت.`;
  };

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      sender: 'ai',
      time: '۲۰:۳۵',
      text: buildDynamicReply('خلاصه مدیریتی'),
    },
  ]);
  const [input, setInput] = useState('');

  const handleAsk = (question: string) => {
    const q = question.trim();
    if (!q) return;
    const reply = buildDynamicReply(q);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: q, time: 'الان' },
      { id: `a-${Date.now() + 1}`, sender: 'ai', text: reply, time: 'الان' },
    ]);
    setInput('');
  };

  const quickPrompts = [
    'خلاصه مدیریتی هفته برای مدیرعامل بساز',
    'موانع بحرانی و پرونده‌های دارای تأخیر را تحلیل کن',
    'تحلیل وضعیت پرونده غنی‌آباد و پیشنهاد اقدام بعدی',
    'بررسی ریسک حقوقی محدوده ملوند',
  ];

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-l from-[#12333D] to-[#1D7A6E] text-white rounded-2xl p-5 shadow-xs">
        <h1 className="text-lg font-bold flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-300" />
          دستیار هوشمند تحلیلی ZarMine AI
        </h1>
        <p className="text-xs text-slate-200 mt-1">
          تحلیل لحظه‌ای وضعیت معادن، شناسایی گلوگاه‌ها و پرونده‌های بلاتکلیف، پیشنهاد اقدام بعدی و تولید گزارش مدیریتی
        </p>
      </div>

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
            ۴۵ روز تا انقضای قانونی پروانه اکتشاف نیزار باقی مانده و نقص بیمه مالک قبلی باعث تأخیر شده است. اولویت پیگیری
            فوری پیشنهاد می‌شود.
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
            عیار ۱.۰۵٪ مس اکسیدی و مهلت ۱۳ روزه تا بسته‌شدن سامانه ستاد. تأیید سقف قیمت پیشنهادی پیش از ۱۰ دی حیاتی است.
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
            ۸۰٪ فعالیت‌های مرحله عملیات اکتشافی تکمیل شده است؛ آماده برنامه‌ریزی برای پرونده گواهی کشف در بهمن‌ماه.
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
            <div
              key={msg.id}
              className={`flex ${msg.sender === 'user' ? 'justify-start' : 'justify-end'}`}
            >
              <div
                className={`max-w-2xl rounded-2xl p-3.5 text-xs leading-relaxed whitespace-pre-line shadow-xs ${
                  msg.sender === 'user'
                    ? 'bg-[#12333D] text-white'
                    : 'bg-white border border-slate-200 text-slate-800'
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold mb-1 text-[11px] opacity-80">
                  {msg.sender === 'ai' ? <Bot className="w-3.5 h-3.5 text-[#1D7A6E]" /> : null}
                  {msg.sender === 'ai' ? 'دستیار هوشمند ZarMine' : 'شما'} • {msg.time}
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
            className="inline-flex items-center gap-1.5 bg-[#1D7A6E] hover:bg-[#166258] text-white text-xs font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            ارسال
          </button>
        </form>
      </div>
    </div>
  );
};

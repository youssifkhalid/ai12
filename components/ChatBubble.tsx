
import React, { useState, useRef, useEffect } from 'react';
import { Message } from '../types';
import { Volume2, FileDown, Brain, Sparkles, Copy, Check, Loader2, Music, Zap, BookOpen, AlertTriangle, Square, CopyIcon } from 'lucide-react';
import { fetchAudioBuffer, getAudioCtx } from '../services/geminiService';

const ScientificText: React.FC<{ text: string }> = ({ text }) => {
  const formatted = text.split(/(\b[A-Z][a-z]?\d+\b)/g).map((part, i) => {
    if (part.match(/\b[A-Z][a-z]?\d+\b/)) {
      return (
        <span key={i} className="scientific-font tracking-tighter text-indigo-600 dark:text-indigo-400 font-bold">
          {part.split(/(\d+)/).map((subPart, j) => 
            /\d+/.test(subPart) ? <sub key={j} className="text-[0.7em] bottom-[-0.2em]">{subPart}</sub> : subPart
          )}
        </span>
      );
    }
    return part;
  });
  return <>{formatted}</>;
};

const MalzamaContent: React.FC<{ text: string }> = ({ text }) => {
  const lines = text.split('\n');
  return (
    <div className="space-y-4 text-right">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-2" />;
        if (trimmed.startsWith('##')) {
          return (
            <h2 key={i} className="text-2xl md:text-3xl font-black text-indigo-700 dark:text-indigo-400 mt-6 mb-4 pb-2 border-b-4 border-indigo-100 dark:border-indigo-900/50 flex items-center gap-2">
              <BookOpen size={24} />
              <ScientificText text={trimmed.replace('##', '')} />
            </h2>
          );
        }
        if (trimmed.includes('🎓')) {
          return (
            <div key={i} className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-2xl border-r-4 border-indigo-500 text-indigo-900 dark:text-indigo-100 font-bold text-xl mb-4 shadow-sm">
              <ScientificText text={trimmed} />
            </div>
          );
        }
        if (trimmed.includes('⚠️')) {
          return (
            <div key={i} className="bg-red-50 dark:bg-red-900/10 p-4 rounded-2xl border-r-4 border-red-500 text-red-700 dark:text-red-400 font-bold flex items-start gap-2 my-4">
              <AlertTriangle size={20} className="shrink-0 mt-1" />
              <p><ScientificText text={trimmed} /></p>
            </div>
          );
        }
        if (trimmed.includes('🎯')) {
          return (
            <div key={i} className="bg-amber-50 dark:bg-amber-900/20 p-5 rounded-[2rem] border-2 border-dashed border-amber-400 text-amber-800 dark:text-amber-300 font-black text-xl shadow-inner my-6 relative overflow-hidden group">
               <Zap size={40} className="absolute -left-2 -bottom-2 opacity-10 rotate-12 group-hover:scale-125 transition-transform" />
               <ScientificText text={trimmed} />
            </div>
          );
        }
        if (trimmed.startsWith('-') || trimmed.startsWith('*')) {
          return (
            <div key={i} className="flex items-start gap-2 mr-4 mb-2">
              <div className="w-2 h-2 rounded-full bg-indigo-500 mt-2.5 shrink-0 animate-pulse" />
              <p className="text-lg leading-relaxed"><ScientificText text={trimmed.substring(1)} /></p>
            </div>
          );
        }
        return <p key={i} className="text-lg leading-relaxed text-slate-700 dark:text-slate-300"><ScientificText text={trimmed} /></p>;
      })}
    </div>
  );
};

const ChatBubble: React.FC<{ message: Message }> = ({ message }) => {
  const isModel = message.role === 'model';
  const [isPlaying, setIsPlaying] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [copied, setCopied] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const startTimeRef = useRef<number>(0);
  const durationRef = useRef<number>(0);
  const progressIntervalRef = useRef<number | null>(null);

  const stopAudio = () => {
    if (audioSourceRef.current) {
      audioSourceRef.current.stop();
      audioSourceRef.current = null;
    }
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    setIsPlaying(false);
    setProgress(0);
  };

  const handleSpeak = async () => {
    if (isPlaying) {
      stopAudio();
      return;
    }

    setLoadingAudio(true);
    const buffer = await fetchAudioBuffer(message.text);
    setLoadingAudio(false);

    if (buffer) {
      const ctx = getAudioCtx();
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      
      durationRef.current = buffer.duration;
      startTimeRef.current = ctx.currentTime;
      
      source.onended = () => {
        stopAudio();
      };

      audioSourceRef.current = source;
      setIsPlaying(true);
      source.start(0);

      progressIntervalRef.current = window.setInterval(() => {
        const elapsed = ctx.currentTime - startTimeRef.current;
        const p = Math.min((elapsed / durationRef.current) * 100, 100);
        setProgress(p);
      }, 50);
    }
  };

  const exportPDF = () => {
    const studentName = localStorage.getItem('dahih_user_name') || 'طالب متفوق';
    const date = new Date().toLocaleDateString('ar-EG');
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const htmlContent = message.text.split('\n').map(line => {
      let l = line.trim();
      if (!l) return '<br/>';
      if (l.startsWith('##')) return `<h2 style="color:#4f46e5; border-bottom:2px solid #e2e8f0; padding-bottom:10px; margin-top:30px;">${l.replace('##','')}</h2>`;
      if (l.includes('🎯')) return `<div style="background:#fff7ed; border:2px dashed #f59e0b; padding:20px; border-radius:15px; margin:20px 0; font-weight:bold; color:#b45309;">${l}</div>`;
      if (l.includes('⚠️')) return `<div style="background:#fef2f2; border-right:5px solid #ef4444; padding:15px; margin:15px 0; color:#b91c1c;"><strong>تنبيه هام:</strong> ${l.replace('⚠️','')}</div>`;
      if (l.startsWith('-') || l.startsWith('*')) return `<li style="margin-bottom:10px; margin-right:20px;">${l.substring(1)}</li>`;
      return `<p style="margin-bottom:15px;">${l}</p>`;
    }).join('');

    printWindow.document.write(`
      <html dir="rtl">
        <head>
          <title>ملزمة الدحيح 2026 - ${date}</title>
          <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;900&display=swap" rel="stylesheet">
          <style>
            body { font-family: 'Cairo', sans-serif; padding: 40px; line-height: 1.8; color: #1e293b; background: #fff; }
            .malzama-border { border: 15px solid #4f46e5; padding: 40px; min-height: 90vh; position: relative; border-image: linear-gradient(to bottom, #4f46e5, #818cf8) 1; }
            .header { text-align: center; border-bottom: 5px double #4f46e5; padding-bottom: 20px; margin-bottom: 40px; }
            .header h1 { font-weight: 900; font-size: 35px; color: #4f46e5; margin: 0; }
            .content { font-size: 20px; }
            .footer { position: absolute; bottom: 20px; left: 0; right: 0; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #eee; padding-top: 10px; margin: 0 40px; }
            .watermark { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-45deg); font-size: 120px; opacity: 0.03; pointer-events: none; white-space: nowrap; font-weight: 900; }
          </style>
        </head>
        <body>
          <div class="malzama-border">
            <div class="watermark">الدحيح 2026</div>
            <div class="header">
              <h1>🎓 ملزمة الدحيح الرقمية 2026</h1>
              <p>محتوى تعليمي معتمد لطلاب الثانوية العامة</p>
              <div style="margin-top:15px; font-size:14px;">
                اسم الطالب: <strong>${studentName}</strong> | التاريخ: ${date}
              </div>
            </div>
            <div class="content">${htmlContent}</div>
          </div>
          <script>window.onload = () => { window.print(); window.close(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(message.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`flex w-full mb-8 message-transition ${isModel ? 'justify-start' : 'justify-end'}`}>
      <div className={`relative max-w-[95%] md:max-w-[85%] p-6 md:p-8 rounded-[2.5rem] shadow-2xl transition-all border-2 ${
        isModel 
          ? 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-tr-none' 
          : 'bg-indigo-600 border-transparent text-white rounded-tl-none shadow-indigo-600/30'
      }`}>
        
        {isModel && (
          <div className="flex items-center justify-between mb-6 pb-4 border-b-2 border-slate-50 dark:border-slate-700/50">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg rotate-3">
                <Brain size={24} />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black uppercase tracking-widest opacity-40 leading-none">المعلم الرقمي</span>
                <span className="text-sm font-black leading-tight">الدحيح 2026</span>
              </div>
              {message.isThinking && <Sparkles size={16} className="text-amber-500 animate-pulse ml-1" />}
            </div>
            <div className="flex gap-2">
              <button 
                onClick={handleSpeak} 
                disabled={loadingAudio}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${isPlaying ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-100 dark:bg-slate-700 text-slate-500 hover:text-indigo-600'}`}
                title="استماع"
              >
                {loadingAudio ? <Loader2 size={18} className="animate-spin" /> : isPlaying ? <Square size={14} fill="currentColor" /> : <Volume2 size={18} />}
              </button>
              <button onClick={exportPDF} className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-emerald-600 hover:bg-emerald-50 transition-all" title="تصدير ملزمة">
                <FileDown size={18} />
              </button>
              <button onClick={copyToClipboard} className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${copied ? 'bg-green-100 text-green-600' : 'bg-slate-100 dark:bg-slate-700 text-slate-500 hover:text-indigo-600'}`} title="نسخ">
                {copied ? <Check size={18} /> : <Copy size={18} />}
              </button>
            </div>
          </div>
        )}

        <div className="malzama-view">
          {isModel ? <MalzamaContent text={message.text} /> : <p className="text-xl font-bold">{message.text}</p>}
        </div>

        {isModel && isPlaying && (
          <div className="audio-progress-container mt-4">
            <div className="audio-progress-fill" style={{ width: `${progress}%` }} />
          </div>
        )}

        {message.image && (
          <div className="mt-6 rounded-3xl overflow-hidden border-4 border-slate-50 dark:border-slate-700 shadow-xl transition-transform hover:scale-[1.01] cursor-pointer">
            <img src={message.image} className="w-full h-auto object-cover" alt="شرح مصور" />
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatBubble;

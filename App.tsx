
import React, { useState, useRef, useEffect } from 'react';
import { Message } from './types';
import { sendMessageQuantum, startLiveCall } from './services/geminiService';
import { getUserId } from './services/firebaseService';
import ChatBubble from './components/ChatBubble';
import { 
  Send, X, Menu, Brain, Mic, Camera, Paperclip, 
  UserCircle2, Plus, Sun, Moon, PhoneOff, GraduationCap, Sparkles,
  BookOpen, Lightbulb, Loader2, ChevronLeft, Layout, ImageIcon, FileText, Phone, Clock, Calendar, History
} from 'lucide-react';

const App: React.FC = () => {
  const uid = getUserId();
  const [userName, setUserName] = useState(() => localStorage.getItem('dahih_user_name') || '');
  const [isNameModalOpen, setIsNameModalOpen] = useState(!localStorage.getItem('dahih_user_name'));
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [currentTheme, setCurrentTheme] = useState(() => localStorage.getItem('dahih_theme') || 'galaxy');
  const [isGenerating, setIsGenerating] = useState(false);
  const [useThinking, setUseThinking] = useState(false);
  const [isCallActive, setIsCallActive] = useState(false);
  const [callSession, setCallSession] = useState<any>(null);
  
  const [inputValue, setInputValue] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<{data: string, mime: string}[]>([]);
  
  const [sessions, setSessions] = useState<any[]>(() => {
    const saved = localStorage.getItem(`sessions_${uid}`);
    if (saved) return JSON.parse(saved);
    const now = new Date();
    const dateStr = now.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
    return [{ 
      id: 'init', 
      title: `بداية الرحلة - ${dateStr}`, 
      messages: [{ 
        id: 'w', role: 'model', 
        text: 'أهلاً بك يا دحيح! أنا هنا لمساعدتك في منهج الثانوية العامة 2026. صور مسألة، اطلب ملزمة، أو اسأل عن أي درس وهرد عليك فوراً. \n\nبإشراف البشمهندس يوسف خالد جابر.', 
        timestamp: Date.now() 
      }], 
      lastUpdated: Date.now() 
    }];
  });

  const [currentSessionId, setCurrentSessionId] = useState(sessions[0].id);
  const currentSession = sessions.find(s => s.id === currentSessionId) || sessions[0];
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.body.setAttribute('data-theme', currentTheme);
    localStorage.setItem('dahih_theme', currentTheme);
  }, [currentTheme]);

  useEffect(() => {
    localStorage.setItem(`sessions_${uid}`, JSON.stringify(sessions));
  }, [sessions, uid]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [currentSession.messages, isGenerating]);

  const handleSend = async () => {
    if ((!inputValue.trim() && selectedFiles.length === 0) || isGenerating) return;
    const prompt = inputValue.trim();
    setIsGenerating(true);
    setInputValue('');

    const userMsg: Message = { id: Date.now().toString(), role: 'user', text: prompt, image: selectedFiles[0]?.data, timestamp: Date.now() };
    
    setSessions(prev => prev.map(s => {
      if (s.id === currentSessionId) {
        let newTitle = s.title;
        // تحديث عنوان الجلسة تلقائياً بناءً على أول سؤال
        if (s.messages.length <= 1 && prompt.length > 2) {
          const now = new Date();
          const dateStr = now.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
          newTitle = prompt.substring(0, 25).trim() + (prompt.length > 25 ? '...' : '') + ` (${dateStr})`;
        }
        return { ...s, title: newTitle, messages: [...s.messages, userMsg], lastUpdated: Date.now() };
      }
      return s;
    }));

    const modelMsgId = (Date.now() + 1).toString();
    setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, messages: [...s.messages, { id: modelMsgId, role: 'model', text: '', timestamp: Date.now(), isThinking: useThinking }] } : s));
    
    try {
      await sendMessageQuantum(prompt, { files: selectedFiles, useThinking }, (text) => {
        setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, messages: s.messages.map(m => m.id === modelMsgId ? { ...m, text } : m) } : s));
      });
      setSelectedFiles([]);
    } catch (e) { console.error(e); } finally { setIsGenerating(false); }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="flex h-screen w-full overflow-hidden">
      
      {/* Sidebar Overlay */}
      <div 
        className={`sidebar-overlay fixed inset-0 z-[90] ${isSidebarOpen ? 'active' : ''}`} 
        onClick={() => setIsSidebarOpen(false)} 
      />

      {/* Sidebar - Navigation */}
      <aside className={`fixed lg:relative inset-y-0 right-0 z-[100] w-80 glass border-l border-slate-200 dark:border-slate-800 transition-all duration-500 transform ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'} flex flex-col p-6 shadow-2xl`}>
        <div className="flex items-center justify-between mb-8">
           <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-xl animate-float"><Brain size={28}/></div>
              <div className="flex flex-col">
                <span className="font-black text-xl leading-none">الدحيح 2026</span>
                <span className="text-[10px] opacity-40 font-bold tracking-widest">Quantum Hub</span>
              </div>
           </div>
           <button className="lg:hidden p-2 text-slate-400 hover:text-red-500 transition-colors" onClick={() => setIsSidebarOpen(false)}><X size={20}/></button>
        </div>

        <button onClick={() => { 
                  const id = Date.now().toString(); 
                  const dateStr = new Date().toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
                  setSessions([{ id, title: `درس جديد - ${dateStr}`, messages: [], lastUpdated: Date.now() }, ...sessions]); 
                  setCurrentSessionId(id); 
                  setIsSidebarOpen(false); 
                }}
                className="w-full py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black flex items-center justify-center gap-3 mb-8 transition-all active:scale-95 shadow-lg shadow-indigo-600/30">
          <Plus size={20}/> مذاكرة جديدة
        </button>

        <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 px-1">
          <div className="flex items-center gap-2 px-2 mb-4 opacity-40">
            <History size={14} />
            <span className="text-[10px] font-black uppercase tracking-widest">سجل المذاكرة</span>
          </div>
          {sessions.map(s => (
            <div key={s.id} onClick={() => { setCurrentSessionId(s.id); setIsSidebarOpen(false); }} 
                 className={`group p-4 rounded-2xl cursor-pointer transition-all border ${currentSessionId === s.id ? 'bg-indigo-600 text-white shadow-lg scale-[1.02] border-transparent' : 'hover:bg-slate-100 dark:hover:bg-slate-800/60 opacity-70 border-transparent'}`}>
              <div className="flex items-center gap-3">
                <div className={`w-2 h-2 rounded-full ${currentSessionId === s.id ? 'bg-white' : 'bg-indigo-400'}`} />
                <p className="text-sm truncate font-bold flex-1">{s.title}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-auto pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
           <button onClick={() => setCurrentTheme(currentTheme === 'light' ? 'galaxy' : 'light')} 
                   className="w-full py-3 rounded-2xl border border-slate-200 dark:border-slate-800 font-bold flex items-center justify-center gap-3 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all text-sm group">
             {currentTheme === 'light' ? <Moon size={18} className="group-hover:rotate-12 transition-transform" /> : <Sun size={18} className="group-hover:rotate-45 transition-transform" />}
             <span>{currentTheme === 'light' ? 'الوضع الليلي' : 'الوضع النهاري'}</span>
           </button>
           <div className="flex items-center gap-3 px-3 py-2 bg-slate-50 dark:bg-slate-900/50 rounded-xl">
              <UserCircle2 size={18} className="text-indigo-600"/>
              <span className="text-xs font-black truncate text-slate-500">{userName}</span>
           </div>
           <div className="text-[9px] text-center opacity-30 font-black tracking-widest uppercase">
              Dev: Youssef Khaled Jaber
           </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col relative bg-slate-50 dark:bg-[#020617] transition-all duration-500 overflow-hidden">
        
        {/* Header - Navigation */}
        <header className="h-16 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-6 glass z-50 no-print">
           <div className="flex items-center gap-4">
              <button className="lg:hidden p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl transition-all" onClick={() => setIsSidebarOpen(true)}><Menu size={22}/></button>
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-indigo-500 animate-pulse"/>
                <h1 className="font-black text-sm uppercase tracking-widest opacity-60">الدحيح Quantum Hub</h1>
              </div>
           </div>
           <div className="flex items-center gap-4">
              <button onClick={async () => {
                if(isCallActive) { await callSession.stop(); setIsCallActive(false); }
                else { const s = await startLiveCall(()=>{}); setCallSession(s); setIsCallActive(true); }
              }} className={`px-5 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2 transition-all shadow-lg ${isCallActive ? 'bg-red-500 text-white animate-pulse shadow-red-500/30' : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-600/20'}`}>
                {isCallActive ? <PhoneOff size={16} className="animate-bounce"/> : <Mic size={16}/>}
                {isCallActive ? 'إنهاء المكالمة' : 'مكالمة المعلم'}
              </button>
           </div>
        </header>

        {/* Workspace */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 md:p-10 space-y-6 custom-scrollbar print-area">
           <div className="max-w-4xl mx-auto w-full">
             {currentSession.messages.map(m => <ChatBubble key={m.id} message={m} />)}
             {isGenerating && (
               <div className="flex justify-start animate-slideUp">
                  <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl rounded-tr-none border border-slate-100 dark:border-slate-700 flex items-center gap-4 shadow-xl">
                     <Loader2 className="animate-spin text-indigo-500" size={20}/>
                     <span className="text-xs font-black opacity-40 uppercase tracking-[0.2em]">الدحيح يكتب الملزمة...</span>
                  </div>
               </div>
             )}
           </div>
        </div>

        {/* Input Bar */}
        <div className="p-4 md:p-8 no-print">
           <div className="max-w-4xl mx-auto">
             <div className="flex gap-2 mb-4 overflow-x-auto pb-2 no-scrollbar">
                <button onClick={() => setUseThinking(!useThinking)} className={`shrink-0 px-5 py-2.5 rounded-2xl text-xs font-black transition-all flex items-center gap-2 border ${useThinking ? 'bg-indigo-600 text-white border-transparent shadow-xl ring-2 ring-indigo-500/50' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 opacity-60 hover:opacity-100'}`}>
                   <Lightbulb size={16} className={useThinking ? 'text-amber-300 animate-pulse' : ''}/> {useThinking ? 'التفكير العميق مفعل' : 'تفعيل التفكير العميق'}
                </button>
                <div className="px-5 py-2.5 bg-indigo-50 dark:bg-indigo-900/30 rounded-2xl text-[10px] font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-2 border border-indigo-100 dark:border-indigo-800">
                   <BookOpen size={14}/> 3 ثانوي 2026
                </div>
             </div>

             <div className="relative glass p-3 md:p-4 rounded-[2.5rem] flex items-end gap-3 border-2 border-slate-200 dark:border-slate-800 shadow-2xl focus-within:border-indigo-500 transition-all hover:shadow-indigo-500/10">
                <div className="flex items-center">
                  <button onClick={() => fileInputRef.current?.click()} className="p-4 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-2xl transition-all" title="إرفاق ملف"><Paperclip size={24}/></button>
                  <button onClick={() => { fileInputRef.current?.setAttribute('capture', 'environment'); fileInputRef.current?.click(); }} className="p-4 text-slate-400 hover:text-pink-500 hover:bg-pink-50 dark:hover:bg-pink-900/20 rounded-2xl transition-all" title="فتح الكاميرا"><Camera size={24}/></button>
                  <input type="file" ref={fileInputRef} hidden multiple onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    files.forEach(file => {
                      const r = new FileReader();
                      r.onload = () => setSelectedFiles(prev => [...prev, { data: r.result as string, mime: file.type }]);
                      r.readAsDataURL(file);
                    });
                  }} />
                </div>
                <textarea 
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
                  placeholder="اسأل الدحيح في أي حاجة واقفة قدامك..."
                  className="flex-1 bg-transparent border-none focus:ring-0 py-4 px-2 text-xl resize-none max-h-48 min-h-[60px] font-bold"
                  rows={1}
                />
                <button onClick={handleSend} disabled={isGenerating} className="p-5 bg-indigo-600 hover:bg-indigo-700 rounded-3xl text-white shadow-xl shadow-indigo-600/30 active:scale-90 disabled:opacity-30 transition-all group">
                  <Send size={26} className="rotate-180 group-hover:-translate-y-1 group-hover:translate-x-1 transition-transform" />
                </button>
             </div>
             {selectedFiles.length > 0 && (
               <div className="mt-4 flex flex-wrap gap-4">
                  {selectedFiles.map((file, idx) => (
                    <div key={idx} className="relative group animate-slideUp">
                      <div className="w-24 h-24 rounded-2xl overflow-hidden border-4 border-indigo-500 shadow-lg bg-white dark:bg-slate-800 flex items-center justify-center transition-all hover:scale-105">
                        {file.mime.startsWith('image/') ? (
                          <img src={file.data} className="w-full h-full object-cover" />
                        ) : (
                          <div className="flex flex-col items-center gap-1">
                            <FileText className="text-indigo-500" size={32} />
                            <span className="text-[8px] font-bold opacity-40">DOC/PDF</span>
                          </div>
                        )}
                      </div>
                      <button 
                        onClick={() => removeFile(idx)} 
                        className="absolute -top-3 -right-3 bg-red-500 text-white rounded-full p-2 shadow-xl hover:scale-110 active:scale-90 transition-all"
                      >
                        <X size={14} strokeWidth={3}/>
                      </button>
                    </div>
                  ))}
               </div>
             )}
           </div>
        </div>

        {/* Live Call Overlay */}
        {isCallActive && (
          <div className="absolute inset-0 z-[150] bg-slate-900/95 backdrop-blur-3xl flex flex-col items-center justify-center p-8 text-center no-print animate-fadeIn">
             <div className="quantum-ring mb-14 flex items-center justify-center">
                <Brain size={64} className="text-white animate-pulse" />
             </div>
             <h2 className="text-white text-4xl font-black mb-6 tracking-tight">الدحيح 2026 سامعك يا وحش</h2>
             <div className="flex items-center gap-1 h-12 mb-10">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="w-2 bg-indigo-500 rounded-full animate-pulse" style={{ height: `${20 + Math.random() * 50}px`, animationDelay: `${i * 0.1}s` }} />
                ))}
             </div>
             <button onClick={async () => { await callSession.stop(); setIsCallActive(false); }} 
                     className="w-24 h-24 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center shadow-2xl shadow-red-500/40 border-8 border-white/10 active:scale-95 transition-all group">
                <PhoneOff size={36} className="text-white group-hover:scale-110 transition-transform" />
             </button>
          </div>
        )}
      </main>

      {/* Modern Portal - User Setup */}
      {isNameModalOpen && (
        <div className="fixed inset-0 z-[200] bg-white dark:bg-slate-950 flex items-center justify-center p-6 no-print animate-fadeIn">
           <div className="w-full max-w-lg text-center animate-slideUp">
              <div className="w-24 h-24 bg-indigo-600 rounded-[2rem] flex items-center justify-center mx-auto mb-10 text-white shadow-2xl shadow-indigo-600/40 animate-bounce">
                <GraduationCap size={48} />
              </div>
              <h2 className="text-5xl font-black mb-4 text-slate-900 dark:text-white tracking-tight">أهلاً بيك يا دحيح!</h2>
              <p className="text-slate-500 dark:text-slate-400 mb-10 font-bold text-xl leading-relaxed">أنا رفيقك في رحلة الـ 100% في الثانوية العامة.<br/>برمجة وتطوير: م. يوسف خالد جابر.</p>
              
              <div className="relative mb-8 text-left">
                <label className="block mb-3 text-xs font-black text-indigo-600 uppercase tracking-widest mr-4">اسمك إيه يا بطل؟</label>
                <input 
                  type="text" 
                  value={userName} 
                  onChange={(e) => setUserName(e.target.value)} 
                  placeholder="اكتب اسمك هنا" 
                  className="w-full bg-slate-50 dark:bg-slate-900 border-4 border-slate-900 dark:border-slate-100 px-8 py-6 rounded-[2.5rem] text-3xl font-black text-center text-black dark:text-white focus:border-indigo-600 focus:ring-8 ring-indigo-500/10 outline-none transition-all shadow-xl" 
                />
              </div>
              
              <button onClick={() => { if(userName.trim()){ setIsNameModalOpen(false); localStorage.setItem('dahih_user_name', userName); }}} 
                      className="w-full py-6 rounded-[2.5rem] bg-indigo-600 hover:bg-indigo-700 text-white font-black text-2xl shadow-2xl shadow-indigo-600/30 active:scale-95 transition-all group">
                يلا بينا نتفوق 🚀
              </button>
              
              <div className="mt-12 opacity-30 text-[10px] font-black uppercase tracking-[0.6em]">
                Developer: Youssef Khaled Jaber
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default App;

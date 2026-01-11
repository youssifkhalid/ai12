
import { GoogleGenAI, Modality, LiveServerMessage, GenerateContentResponse } from "@google/genai";
import { SYSTEM_INSTRUCTION } from "../constants";
import { loadUserMemory, saveUserMemory, getUserId } from "./firebaseService";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

let currentAudioCtx: AudioContext | null = null;

export const getAudioCtx = () => {
  if (!currentAudioCtx) {
    currentAudioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  }
  if (currentAudioCtx.state === 'suspended') {
    currentAudioCtx.resume();
  }
  return currentAudioCtx;
};

function decode(base64: string) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
}

function encode(bytes: Uint8Array) {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

async function decodeAudioData(data: Uint8Array, ctx: AudioContext): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const buffer = ctx.createBuffer(1, dataInt16.length, 24000);
  const channelData = buffer.getChannelData(0);
  for (let i = 0; i < dataInt16.length; i++) {
    channelData[i] = dataInt16[i] / 32768.0;
  }
  return buffer;
}

export const fetchAudioBuffer = async (text: string): Promise<AudioBuffer | null> => {
  const ctx = getAudioCtx();
  try {
    const ai = getAI();
    // تم زيادة الحد الأقصى للنص المنطوق لضمان قراءة الدروس الطويلة بالكامل
    const cleanedText = text
      .replace(/[#*`_⚠️🎯🎓]/g, '')
      .replace(/\n+/g, ' ')
      .substring(0, 3000); 

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `بلهجة معلم مصري خبير، اشرح بوضوح وهدوء للطلاب: ${cleanedText}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
      },
    });
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) return await decodeAudioData(decode(base64Audio), ctx);
  } catch (e) { 
    console.error("Audio Generation Error", e); 
  }
  return null;
};

export const sendMessageQuantum = async (
  prompt: string, 
  options: { files?: {data: string, mime: string}[], useThinking?: boolean }, 
  onChunk: (text: string) => void
) => {
  const ai = getAI();
  const uid = getUserId();
  const memory = loadUserMemory(uid);
  const userName = localStorage.getItem('dahih_user_name') || 'يا وحش';

  const parts: any[] = [{ text: prompt }];
  if (options.files) {
    options.files.forEach(f => parts.push({ inlineData: { data: f.data.split(',')[1], mimeType: f.mime } }));
  }

  const model = options.useThinking ? 'gemini-3-pro-preview' : 'gemini-3-flash-preview';
  const config: any = {
    systemInstruction: `${SYSTEM_INSTRUCTION}\nاسم الطالب: ${userName}\nمعلومات سابقة عن الطالب: ${memory}`,
  };

  if (options.useThinking) {
    config.thinkingConfig = { thinkingBudget: 32768 };
  }

  const result = await ai.models.generateContentStream({
    model,
    contents: [{ parts }],
    config,
  });

  let fullText = "";
  for await (const chunk of result) {
    const c = chunk as GenerateContentResponse;
    fullText += c.text || "";
    onChunk(fullText);
  }
  
  // حفظ سياق الحديث لتحسين الذاكرة المستمرة
  saveUserMemory(uid, `آخر درس تمت مناقشته: ${prompt.substring(0, 100)}... الرد كان حول: ${fullText.substring(0, 100)}`);
  return { text: fullText };
};

export const startLiveCall = async (onTranscription: (text: string, isUser: boolean) => void) => {
  const ai = getAI();
  const inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
  const outputAudioContext = getAudioCtx();
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  let nextStartTime = 0;
  
  const sessionPromise = ai.live.connect({
    model: 'gemini-2.5-flash-native-audio-preview-12-2025',
    callbacks: {
      onopen: () => {
        const source = inputAudioContext.createMediaStreamSource(stream);
        const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
        scriptProcessor.onaudioprocess = (e) => {
          const inputData = e.inputBuffer.getChannelData(0);
          const int16 = new Int16Array(inputData.length);
          for (let i = 0; i < inputData.length; i++) int16[i] = inputData[i] * 32768;
          sessionPromise.then(s => s.sendRealtimeInput({ media: { data: encode(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' } }));
        };
        source.connect(scriptProcessor);
        scriptProcessor.connect(inputAudioContext.destination);
      },
      onmessage: async (message: LiveServerMessage) => {
        if (message.serverContent?.outputTranscription) onTranscription(message.serverContent.outputTranscription.text, false);
        const audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
        if (audio) {
          nextStartTime = Math.max(nextStartTime, outputAudioContext.currentTime);
          const buffer = await decodeAudioData(decode(audio), outputAudioContext);
          const source = outputAudioContext.createBufferSource();
          source.buffer = buffer;
          source.connect(outputAudioContext.destination);
          source.start(nextStartTime);
          nextStartTime += buffer.duration;
        }
      },
    },
    config: {
      responseModalities: [Modality.AUDIO],
      systemInstruction: "أنت الدحيح 2026. في مكالمة صوتية حية مع طالب 3 ثانوي مصري. جاوب بذكاء وسرعة بلهجة مصرية.",
    }
  });
  return { stop: async () => { (await sessionPromise).close(); stream.getTracks().forEach(t => t.stop()); } };
};

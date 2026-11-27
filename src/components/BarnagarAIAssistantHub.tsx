import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Mic,
  MicOff,
  Search,
  MapPin,
  Send,
  Sparkles,
  Globe,
  ExternalLink,
  Volume2,
  Loader2,
  X,
  MessageSquare,
  Trash2,
  Compass,
  Radio,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { sanitizeUrl } from '../utils/security';

export type AIAssistantTab = 'CHAT' | 'LIVE_VOICE' | 'SEARCH' | 'MAPS';

interface ChatTurn {
  id: string;
  role: 'user' | 'model';
  text: string;
  modelUsed?: string;
  sources?: { uri: string; title: string }[];
  timestamp: string;
}

interface SearchGroundingResult {
  query: string;
  text: string;
  sources: { uri: string; title: string }[];
}

interface MapsPlaceLink {
  uri: string;
  title: string;
  reviewSnippets: string[];
}

interface MapsGroundingResult {
  query: string;
  text: string;
  places: MapsPlaceLink[];
  coordinatesUsed?: { latitude: number; longitude: number };
}

const CHATBOT_ROLES = [
  {
    id: 'CIVIC_HELPER',
    label: '🏛️ बड़नगर नागरिक सहायक',
    desc: 'रक्तदान, जनसमस्या, बस-ट्रेन समय सारणी व नागरिक सेवाएं',
  },
  {
    id: 'HERITAGE_GUIDE',
    label: '🛕 बड़नगर मंदिर, खान-पान व गौरव',
    desc: 'बड़नगर तहसील के प्रसिद्ध मंदिर, मालवी व्यंजन व गौरव इतिहास',
  },
  {
    id: 'KRISHI_MANDI',
    label: '🌾 कृषि एवं किसान सलाहकार',
    desc: 'उन्नत खेती, फसल सलाह, मौसम व किसान कल्याण योजनाएं',
  },
  {
    id: 'EMERGENCY_ADVISOR',
    label: '🚑 आपातकालीन व स्वास्थ्य मार्गदर्शक',
    desc: 'अस्पताल, एम्बुलेंस, हेल्पलाइन व प्राथमिक स्वास्थ्य जानकारी',
  },
];

const GEMINI_CHAT_MODELS = [
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen (स्मार्ट व विस्तृत उत्तर)',
    badge: 'General',
  },
  {
    id: 'gemini-3.1-flash-lite',
    label: 'Gemini 3.1 Flash Lite (सुपर फास्ट उत्तर)',
    badge: 'Fast',
  },
];

function downsampleFloat32(
  input: Float32Array,
  fromRate: number,
  toRate: number
): Float32Array {
  if (!fromRate || fromRate === toRate || fromRate < toRate) {
    return input;
  }
  const ratio = fromRate / toRate;
  const outputLength = Math.max(1, Math.round(input.length / ratio));
  const result = new Float32Array(outputLength);
  for (let i = 0; i < outputLength; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j++) {
      sum += input[j];
      count++;
    }
    result[i] = count > 0 ? sum / count : input[Math.min(start, input.length - 1)];
  }
  return result;
}

function float32ToPcm16Base64(float32Array: Float32Array): string {
  const buffer = new ArrayBuffer(float32Array.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32Array.length; i++) {
    const s = Math.max(-1, Math.min(1, float32Array[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const byteLength = binary.length;
  const bytes = new Uint8Array(byteLength);
  for (let i = 0; i < byteLength; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const sampleCount = Math.floor(byteLength / 2);
  const float32 = new Float32Array(sampleCount);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < sampleCount; i++) {
    const int16 = view.getInt16(i * 2, true);
    float32[i] = int16 / 32768;
  }
  return float32;
}

interface BarnagarAIAssistantHubProps {
  initialTab?: AIAssistantTab;
  onClose?: () => void;
  isModal?: boolean;
  currentUserName?: string;
}

export const BarnagarAIAssistantHub: React.FC<BarnagarAIAssistantHubProps> = ({
  initialTab = 'CHAT',
  onClose,
  isModal = false,
}) => {
  const [activeTab, setActiveTab] = useState<AIAssistantTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // ---------------------------------------------------------------------------
  // 1. MULTI-TURN GEMINI CHATBOT STATE
  // ---------------------------------------------------------------------------
  const [selectedRole, setSelectedRole] = useState<string>('CIVIC_HELPER');
  const [selectedModel, setSelectedModel] = useState<string>('gemini-4-hydrogen');
  const [useSearchInChat, setUseSearchInChat] = useState<boolean>(true);
  const [chatInput, setChatInput] = useState<string>('');
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatTurn[]>([
    {
      id: 'welcome-turn',
      role: 'model',
      text: 'जय श्री महाकाल! 🙏 मैं "हम बड़नगर वाले" पोर्टल का AI डिजिटल सहायक हूँ। आप मुझसे बड़नगर के प्रसिद्ध मंदिरों, खान-पान, गौरव (राष्ट्रकवि प्रदीप), बस-ट्रेन समय सारणी, रक्तदान, मंडी भाव या किसी भी विषय पर हिंदी में बातचीत कर सकते हैं।',
      modelUsed: 'gemini-4-hydrogen',
      timestamp: new Date().toLocaleTimeString('hi-IN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    },
  ]);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages, chatLoading]);

  const handleSendChatMessage = async (e?: React.FormEvent, presetText?: string) => {
    if (e) e.preventDefault();
    const textToSend = (presetText ?? chatInput).trim();
    if (!textToSend || chatLoading) return;

    const userTurn: ChatTurn = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString('hi-IN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    const historyPayload = chatMessages
      .filter((m) => m.id !== 'welcome-turn')
      .map((m) => ({
        role: m.role,
        text: m.text,
      }));

    setChatMessages((prev) => [...prev, userTurn]);
    if (!presetText) setChatInput('');
    setChatLoading(true);
    setChatError(null);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          history: historyPayload,
          model: selectedModel,
          roleKey: selectedRole,
          useSearchGrounding: useSearchInChat,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'उत्तर प्राप्त करने में समस्या आई। कृपया पुनः प्रयास करें।');
      }

      const modelTurn: ChatTurn = {
        id: `model-${Date.now()}`,
        role: 'model',
        text: data.text,
        modelUsed: data.modelUsed || selectedModel,
        sources: Array.isArray(data.sources) ? data.sources : [],
        timestamp: new Date().toLocaleTimeString('hi-IN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      setChatMessages((prev) => [...prev, modelTurn]);
    } catch (err: any) {
      setChatError(err?.message || 'AI चैटबॉट से संपर्क नहीं हो सका।');
    } finally {
      setChatLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // 2. GEMINI LIVE API (gemini-3.8-live) REAL-TIME VOICE CONVERSATION STATE
  // ---------------------------------------------------------------------------
  const [isVoiceActive, setIsVoiceActive] = useState<boolean>(false);
  const [voiceStatus, setVoiceStatus] = useState<string>('बंद है — बातचीत शुरू करने के लिए माइक बटन दबाएं');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [liveTranscripts, setLiveTranscripts] = useState<
    { speaker: 'आप (User)' | 'AI सहायक'; text: string }[]
  >([]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const isVoiceConnectedRef = useRef<boolean>(false);
  const turnCompletedRef = useRef<boolean>(true);

  const stopLiveVoiceSession = () => {
    isVoiceConnectedRef.current = false;
    setIsVoiceActive(false);
    setVoiceStatus('वॉइस संवाद बंद कर दिया गया है');

    if (processorRef.current) {
      try {
        processorRef.current.onaudioprocess = null;
        processorRef.current.disconnect();
      } catch {}
      processorRef.current = null;
    }
    if (mediaSourceRef.current) {
      try {
        mediaSourceRef.current.disconnect();
      } catch {}
      mediaSourceRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (inputAudioCtxRef.current) {
      try {
        inputAudioCtxRef.current.close();
      } catch {}
      inputAudioCtxRef.current = null;
    }
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {}
    });
    activeSourcesRef.current = [];
    if (outputAudioCtxRef.current) {
      try {
        outputAudioCtxRef.current.close();
      } catch {}
      outputAudioCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {}
      wsRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopLiveVoiceSession();
    };
  }, []);

  const appendLiveTranscriptChunk = (
    speaker: 'आप (User)' | 'AI सहायक',
    chunk: string
  ) => {
    const cleanChunk = String(chunk || '');
    if (!cleanChunk.trim()) return;
    setLiveTranscripts((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.speaker === speaker && !turnCompletedRef.current) {
        const needsSpace =
          last.text.length > 0 &&
          !/[\s\n]$/.test(last.text) &&
          !/^[\s.,!?।,]/.test(cleanChunk);
        const merged = {
          ...last,
          text: `${last.text}${needsSpace ? ' ' : ''}${cleanChunk.trimStart()}`,
        };
        return [...prev.slice(0, -1), merged];
      }
      turnCompletedRef.current = false;
      return [...prev.slice(-19), { speaker, text: cleanChunk.trim() }];
    });
  };

  const playPcm24kAudioChunk = (base64Audio: string) => {
    const outCtx = outputAudioCtxRef.current;
    if (!outCtx) return;

    if (outCtx.state === 'suspended') {
      outCtx.resume().catch(() => {});
    }

    const float32Samples = base64Pcm16ToFloat32(base64Audio);
    if (float32Samples.length === 0) return;

    const audioBuffer = outCtx.createBuffer(1, float32Samples.length, 24000);
    audioBuffer.getChannelData(0).set(float32Samples);

    const source = outCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(outCtx.destination);

    const now = outCtx.currentTime;
    const startTime = Math.max(now, nextStartTimeRef.current);
    source.start(startTime);
    nextStartTimeRef.current = startTime + audioBuffer.duration;

    activeSourcesRef.current.push(source);
    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
    };
  };

  const startLiveVoiceSession = async () => {
    setVoiceError(null);
    turnCompletedRef.current = true;
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setVoiceError(
          'इस ब्राउज़र या डिवाइस में माइक्रोफ़ोन API उपलब्ध नहीं है। कृपया HTTPS लिंक पर Chrome या Safari में खोलें।'
        );
        return;
      }

      setVoiceStatus('माइक्रोफ़ोन और Gemini Live (gemini-3.8-live) से जुड़ रहा है...');
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;

      const AudioCtxCtor =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      let inputCtx: AudioContext;
      try {
        inputCtx = new AudioCtxCtor({ sampleRate: 16000 });
      } catch {
        inputCtx = new AudioCtxCtor();
      }
      let outputCtx: AudioContext;
      try {
        outputCtx = new AudioCtxCtor({ sampleRate: 24000 });
      } catch {
        outputCtx = new AudioCtxCtor();
      }
      await inputCtx.resume().catch(() => {});
      await outputCtx.resume().catch(() => {});
      inputAudioCtxRef.current = inputCtx;
      outputAudioCtxRef.current = outputCtx;
      nextStartTimeRef.current = 0;

      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${wsProto}//${window.location.host}/api/live-voice`);
      wsRef.current = ws;

      ws.onopen = () => {
        isVoiceConnectedRef.current = true;
        setIsVoiceActive(true);
        setVoiceStatus('🟢 लाइव वॉइस चालू है — अब हिंदी या अंग्रेजी में बोलें...');

        const source = inputCtx.createMediaStreamSource(stream);
        mediaSourceRef.current = source;
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        processor.onaudioprocess = (e) => {
          if (!isVoiceConnectedRef.current || ws.readyState !== WebSocket.OPEN) return;
          const rawChannel = e.inputBuffer.getChannelData(0);
          const actualRate = inputCtx.sampleRate || 16000;
          const pcm16k =
            actualRate !== 16000
              ? downsampleFloat32(rawChannel, actualRate, 16000)
              : rawChannel;
          const base64Pcm = float32ToPcm16Base64(pcm16k);
          ws.send(JSON.stringify({ audio: base64Pcm }));
        };

        source.connect(processor);
        processor.connect(inputCtx.destination);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.error) {
            setVoiceError(msg.error);
            stopLiveVoiceSession();
            return;
          }
          if (msg.status === 'connected') {
            setVoiceStatus('🟢 Gemini Live तैयार है — अब सीधे अपनी आवाज़ में पूछें...');
          }
          if (msg.status === 'closed') {
            stopLiveVoiceSession();
            return;
          }
          if (msg.audio) {
            playPcm24kAudioChunk(msg.audio);
          }
          if (msg.interrupted) {
            activeSourcesRef.current.forEach((s) => {
              try {
                s.stop();
              } catch {}
            });
            activeSourcesRef.current = [];
            if (outputAudioCtxRef.current) {
              nextStartTimeRef.current = outputAudioCtxRef.current.currentTime;
            }
            turnCompletedRef.current = true;
          }
          if (msg.inputTranscript) {
            appendLiveTranscriptChunk('आप (User)', msg.inputTranscript);
          }
          if (msg.outputTranscript) {
            appendLiveTranscriptChunk('AI सहायक', msg.outputTranscript);
          }
          if (msg.turnComplete) {
            turnCompletedRef.current = true;
          }
        } catch {}
      };

      ws.onerror = () => {
        setVoiceError('Live Voice कनेक्शन में त्रुटि हुई। कृपया पुनः प्रयास करें।');
        stopLiveVoiceSession();
      };

      ws.onclose = () => {
        if (isVoiceConnectedRef.current) {
          stopLiveVoiceSession();
        }
      };
    } catch (err: any) {
      const errName = String(err?.name || '');
      const friendlyMicError =
        errName === 'NotAllowedError' || errName === 'PermissionDeniedError'
          ? 'माइक्रोफ़ोन की अनुमति अस्वीकार की गई है। कृपया ब्राउज़र सेटिंग्स में माइक्रोफ़ोन की अनुमति दें।'
          : errName === 'NotFoundError'
          ? 'इस डिवाइस में कोई माइक्रोफ़ोन नहीं मिला।'
          : err?.message || 'माइक्रोफ़ोन की अनुमति नहीं मिली या ऑडियो डिवाइस उपलब्ध नहीं है।';
      setVoiceError(friendlyMicError);
      stopLiveVoiceSession();
    }
  };

  // ---------------------------------------------------------------------------
  // 3. GOOGLE SEARCH GROUNDING STATE (gemini-4-hydrogen + googleSearch)
  // ---------------------------------------------------------------------------
  const [searchGroundingQuery, setSearchGroundingQuery] = useState<string>('');
  const [searchGroundingLoading, setSearchGroundingLoading] = useState<boolean>(false);
  const [searchGroundingError, setSearchGroundingError] = useState<string | null>(null);
  const [searchGroundingResult, setSearchGroundingResult] =
    useState<SearchGroundingResult | null>(null);

  const handleRunSearchGrounding = async (e?: React.FormEvent, presetQ?: string) => {
    if (e) e.preventDefault();
    const q = (presetQ ?? searchGroundingQuery).trim();
    if (!q || searchGroundingLoading) return;
    if (presetQ) setSearchGroundingQuery(presetQ);

    setSearchGroundingLoading(true);
    setSearchGroundingError(null);
    try {
      const res = await fetch('/api/ai/search-grounding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'गूगल सर्च ग्राउंडिंग में त्रुटि हुई। कृपया पुनः प्रयास करें।');
      }
      setSearchGroundingResult({
        query: q,
        text: data.text,
        sources: Array.isArray(data.sources) ? data.sources : [],
      });
    } catch (err: any) {
      setSearchGroundingError(err?.message || 'गूगल सर्च से डेटा प्राप्त नहीं हो सका।');
    } finally {
      setSearchGroundingLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // 4. GOOGLE MAPS GROUNDING STATE (gemini-4-hydrogen + googleMaps)
  // ---------------------------------------------------------------------------
  const [mapsQuery, setMapsQuery] = useState<string>('');
  const [mapsLoading, setMapsLoading] = useState<boolean>(false);
  const [mapsError, setMapsError] = useState<string | null>(null);
  const [mapsResult, setMapsResult] = useState<MapsGroundingResult | null>(null);
  const [userCoords, setUserCoords] = useState<{
    latitude: number;
    longitude: number;
  }>({
    latitude: 23.0667, // Barnagar default
    longitude: 75.3667,
  });
  const [usingLiveGps, setUsingLiveGps] = useState<boolean>(false);

  const handleDetectGpsForMaps = () => {
    if (!navigator.geolocation) {
      setMapsError('आपके ब्राउज़र में GPS लोकेशन सुविधा उपलब्ध नहीं है — डिफ़ॉल्ट रूप से बड़नगर लोकेशन उपयोग की जा रही है।');
      return;
    }
    setMapsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        setUsingLiveGps(true);
      },
      () => {
        setUsingLiveGps(false);
        setMapsError('GPS लोकेशन की अनुमति नहीं मिली — डिफ़ॉल्ट रूप से बड़नगर (उज्जैन) लोकेशन पर खोज जारी रहेगी।');
      },
      { timeout: 8000 }
    );
  };

  const handleRunMapsGrounding = async (e?: React.FormEvent, presetQ?: string) => {
    if (e) e.preventDefault();
    const q = (presetQ ?? mapsQuery).trim();
    if (!q || mapsLoading) return;
    if (presetQ) setMapsQuery(presetQ);

    setMapsLoading(true);
    setMapsError(null);
    try {
      const res = await fetch('/api/ai/maps-grounding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          latitude: userCoords.latitude,
          longitude: userCoords.longitude,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'गूगल मैप्स ग्राउंडिंग में त्रुटि हुई। कृपया पुनः प्रयास करें।');
      }
      setMapsResult({
        query: q,
        text: data.text,
        places: Array.isArray(data.places) ? data.places : [],
        coordinatesUsed: data.coordinatesUsed,
      });
    } catch (err: any) {
      setMapsError(err?.message || 'गूगल मैप्स से स्थान डेटा प्राप्त नहीं हो सका।');
    } finally {
      setMapsLoading(false);
    }
  };

  return (
    <div
      className={`bg-white rounded-3xl border-2 border-indigo-200 shadow-xl overflow-hidden ${
        isModal ? 'max-w-4xl w-full max-h-[92vh] flex flex-col' : ''
      }`}
    >
      {/* Top Header Banner */}
      <div className="bg-gradient-to-r from-[#1e3a8a] via-indigo-900 to-slate-900 text-white p-3.5 sm:p-5 shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-3 rounded-2xl bg-amber-400 text-slate-950 shadow-sm shrink-0">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-amber-300 text-[10px] font-black mb-1">
                <Sparkles className="w-3 h-3" />
                <span>हम बड़नगर वाले — स्मार्ट AI जनसेवा केंद्र</span>
              </div>
              <h2 className="text-lg sm:text-xl font-black tracking-tight">
                AI चैटबॉट, लाइव वॉइस संवाद, Google Search एवं Google Maps केंद्र
              </h2>
              <p className="text-xs text-blue-100/90 mt-0.5">
                बड़नगर नगर व तहसील की संपूर्ण जानकारी अब आवाज़ (Live Voice), स्मार्ट चैट, लाइव Google Search और Google Maps लोकेशन के साथ
              </p>
            </div>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* 4 Feature Navigation Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4 pt-3 border-t border-white/15">
          <button
            type="button"
            onClick={() => setActiveTab('CHAT')}
            className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'CHAT'
                ? 'bg-amber-400 text-slate-950 shadow-xs'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span>1. Gemini चैटबॉट</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('LIVE_VOICE')}
            className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'LIVE_VOICE'
                ? 'bg-rose-500 text-white shadow-xs'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Mic className="w-4 h-4 shrink-0" />
            <span>2. लाइव वॉइस बातचीत</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('SEARCH')}
            className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'SEARCH'
                ? 'bg-emerald-400 text-slate-950 shadow-xs'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Globe className="w-4 h-4 shrink-0" />
            <span>3. Google Search डेटा</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('MAPS')}
            className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'MAPS'
                ? 'bg-sky-400 text-slate-950 shadow-xs'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <MapPin className="w-4 h-4 shrink-0" />
            <span>4. Google Maps डेटा</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
        {/* ===================================================================
            TAB 1: MULTI-TURN GEMINI CHATBOT
           =================================================================== */}
        {activeTab === 'CHAT' && (
          <div className="space-y-4">
            {/* Role & Model Selector Bar */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
              <div>
                <label className="block text-[11px] font-black text-slate-700 mb-1">
                  चैटबॉट की भूमिका (Role / System Instruction):
                </label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="w-full p-2 text-xs font-bold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-indigo-600"
                >
                  {CHATBOT_ROLES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label} — {r.desc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-black text-slate-700 mb-1">
                  Gemini मॉडल चुनें (Smart / Fast):
                </label>
                <select
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  className="w-full p-2 text-xs font-bold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-indigo-600"
                >
                  {GEMINI_CHAT_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-2 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useSearchInChat}
                    onChange={(e) => setUseSearchInChat(e.target.checked)}
                    className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                  />
                  <span>🌐 ताज़ा जानकारी के लिए Google Search Grounding चालू रखें</span>
                </label>

                <button
                  type="button"
                  onClick={() =>
                    setChatMessages([
                      {
                        id: 'welcome-turn',
                        role: 'model',
                        text: 'चैट इतिहास साफ कर दिया गया है। अपना नया प्रश्न पूछें!',
                        modelUsed: selectedModel,
                        timestamp: new Date().toLocaleTimeString('hi-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        }),
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-[11px] font-bold cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>चैट रीसेट करें</span>
                </button>
              </div>
            </div>

            {/* Quick Suggestion Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {[
                'बड़नगर तहसील के प्रसिद्ध मंदिर कौन-कौन से हैं?',
                'बड़नगर से इंदौर और रतलाम की ट्रेन कब है?',
                'राष्ट्रकवि प्रदीप और बड़नगर के गौरव के बारे में बताएं',
                'बड़नगर में प्रसिद्ध खाने-पीने की चीजें क्या हैं?',
              ].map((promptText) => (
                <button
                  key={promptText}
                  type="button"
                  onClick={() => handleSendChatMessage(undefined, promptText)}
                  className="px-3 py-1.5 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-950 border border-indigo-200 text-xs font-bold whitespace-nowrap transition cursor-pointer"
                >
                  {promptText}
                </button>
              ))}
            </div>

            {/* Scrollable Multi-Turn Conversation Thread */}
            <div
              ref={chatScrollRef}
              className="h-80 sm:h-96 overflow-y-auto rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3"
            >
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm space-y-2 shadow-2xs ${
                      msg.role === 'user'
                        ? 'bg-[#1e3a8a] text-white rounded-br-xs'
                        : 'bg-white border border-slate-200 text-slate-900 rounded-bl-xs'
                    }`}
                  >
                    <p className="whitespace-pre-line leading-relaxed font-medium">
                      {msg.text}
                    </p>

                    {msg.sources && msg.sources.length > 0 && (
                      <div className="pt-2 border-t border-slate-200 space-y-1">
                        <span className="block text-[10px] font-black text-emerald-800">
                          🌐 Google Search स्रोत लिंक:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.sources.map((src, idx) => (
                            <a
                              key={idx}
                              href={sanitizeUrl(src.uri)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-[10px] font-bold"
                            >
                              <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                              <span className="truncate max-w-[180px]">
                                {src.title}
                              </span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 font-semibold mt-1 px-1">
                    {msg.role === 'user' ? 'आप' : `AI सहायक (${msg.modelUsed || 'gemini'})`} •{' '}
                    {msg.timestamp}
                  </span>
                </div>
              ))}

              {chatLoading && (
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-700 bg-white border border-indigo-200 px-3.5 py-2.5 rounded-2xl w-fit">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>AI सहायक उत्तर तैयार कर रहा है...</span>
                </div>
              )}

              {chatError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                  {chatError}
                </div>
              )}
            </div>

            {/* Chat Input Box */}
            <form onSubmit={(e) => handleSendChatMessage(e)} className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="यहाँ अपना सवाल लिखें..."
                className="flex-1 px-4 py-3 rounded-xl border-2 border-slate-300 focus:border-indigo-600 focus:outline-none text-xs sm:text-sm font-bold text-slate-900"
              />
              <button
                type="submit"
                disabled={chatLoading || !chatInput.trim()}
                className="px-5 py-3 rounded-xl bg-[#1e3a8a] hover:bg-blue-950 disabled:opacity-50 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
                <span>भेजें</span>
              </button>
            </form>
          </div>
        )}

        {/* ===================================================================
            TAB 2: REAL-TIME VOICE CONVERSATION (gemini-3.8-live)
           =================================================================== */}
        {activeTab === 'LIVE_VOICE' && (
          <div className="space-y-4">
            <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-rose-50 via-white to-indigo-50 border-2 border-rose-200 text-center space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-900 border border-rose-300 text-xs font-black">
                <Radio className="w-3.5 h-3.5 text-rose-600" />
                <span>Gemini Live API (gemini-3.8-live) — रियल-टाइम आवाज़ में बातचीत</span>
              </div>

              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-black text-slate-900">
                  बड़नगर AI सहायक से सीधे अपनी आवाज़ में बात करें
                </h3>
                <p className="text-xs text-slate-600 max-w-lg mx-auto">
                  नीचे दिए गए माइक बटन को दबाएं और सीधे बोलकर बड़नगर के मंदिर, ट्रेन-बस समय, मंडी भाव या जनसेवा के बारे में पूछें — AI तुरंत आपको आवाज़ में जवाब देगा।
                </p>
              </div>

              <div className="py-2">
                {!isVoiceActive ? (
                  <button
                    type="button"
                    onClick={startLiveVoiceSession}
                    className="inline-flex items-center gap-2.5 px-6 py-4 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-black shadow-lg transition cursor-pointer"
                  >
                    <Mic className="w-5 h-5" />
                    <span>🎙️ लाइव वॉइस बातचीत शुरू करें</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopLiveVoiceSession}
                    className="inline-flex items-center gap-2.5 px-6 py-4 rounded-2xl bg-slate-900 hover:bg-black text-white text-sm font-black shadow-lg transition cursor-pointer animate-pulse"
                  >
                    <MicOff className="w-5 h-5 text-rose-400" />
                    <span>⏹️ वॉइस बातचीत बंद करें</span>
                  </button>
                )}
              </div>

              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800">
                <Volume2 className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{voiceStatus}</span>
              </div>

              {voiceError && (
                <div className="p-3 rounded-xl bg-rose-100 border border-rose-300 text-xs font-bold text-rose-900 max-w-lg mx-auto">
                  {voiceError}
                </div>
              )}
            </div>

            {/* Live Voice Transcription Log */}
            {liveTranscripts.length > 0 && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 max-h-60 overflow-y-auto">
                <h4 className="text-xs font-black text-slate-700">
                  📝 लाइव बातचीत ट्रांसक्रिप्ट:
                </h4>
                {liveTranscripts.map((item, idx) => (
                  <div
                    key={idx}
                    className="text-xs bg-white p-2.5 rounded-xl border border-slate-200"
                  >
                    <span className="font-black text-indigo-900">
                      {item.speaker}:{' '}
                    </span>
                    <span className="font-medium text-slate-800">{item.text}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ===================================================================
            TAB 3: GOOGLE SEARCH GROUNDING (gemini-4-hydrogen + googleSearch)
           =================================================================== */}
        {activeTab === 'SEARCH' && (
          <div className="space-y-4">
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-emerald-700 shrink-0" />
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Google Search लाइव डेटा खोज (gemini-4-hydrogen + googleSearch)
                  </h3>
                  <p className="text-xs text-slate-600">
                    ताज़ा समाचार, शासकीय योजनाएँ, बड़नगर व उज्जैन जिले की नवीनतम जानकारी सीधे Google Search प्रमाणित स्रोतों के साथ खोजें।
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  'बड़नगर जिला उज्जैन के प्रमुख समाचार व विकास कार्य',
                  'उज्जैन बड़नगर तहसील के प्राचीन मंदिर और इतिहास',
                  'मध्य प्रदेश किसान कल्याण एवं मंडी भाव ताजा अपडेट',
                  'बड़नगर रेलवे स्टेशन से चलने वाली प्रमुख ट्रेनें',
                ].map((qOpt) => (
                  <button
                    key={qOpt}
                    type="button"
                    onClick={() => handleRunSearchGrounding(undefined, qOpt)}
                    className="px-3 py-1 rounded-full bg-white hover:bg-emerald-100 text-emerald-950 border border-emerald-300 text-xs font-bold transition cursor-pointer"
                  >
                    🔍 {qOpt}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => handleRunSearchGrounding(e)}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={searchGroundingQuery}
                  onChange={(e) => setSearchGroundingQuery(e.target.value)}
                  placeholder="Google Search से ताज़ा जानकारी खोजने के लिए यहाँ लिखें..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-white border border-emerald-300 text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-700"
                />
                <button
                  type="submit"
                  disabled={searchGroundingLoading || !searchGroundingQuery.trim()}
                  className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {searchGroundingLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  <span>Google से खोजें</span>
                </button>
              </form>
            </div>

            {searchGroundingError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                {searchGroundingError}
              </div>
            )}

            {searchGroundingResult && (
              <div className="p-4 rounded-2xl bg-white border-2 border-emerald-300 space-y-3 shadow-xs">
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <span className="text-xs font-black text-emerald-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>खोज परिणाम: "{searchGroundingResult.query}"</span>
                  </span>
                </div>

                <div className="text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed font-medium">
                  {searchGroundingResult.text}
                </div>

                {searchGroundingResult.sources.length > 0 && (
                  <div className="pt-3 border-t border-slate-200 space-y-2">
                    <h4 className="text-xs font-black text-slate-900">
                      🔗 सत्यापित Google वेब स्रोत (Grounding Links):
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {searchGroundingResult.sources.map((src, i) => (
                        <a
                          key={i}
                          href={sanitizeUrl(src.uri)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold text-emerald-950 transition"
                        >
                          <span className="truncate">{src.title}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ===================================================================
            TAB 4: GOOGLE MAPS GROUNDING (gemini-4-hydrogen + googleMaps)
           =================================================================== */}
        {activeTab === 'MAPS' && (
          <div className="space-y-4">
            <div className="bg-sky-50/80 border border-sky-200 rounded-2xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-sky-700 shrink-0" />
                  <div>
                    <h3 className="text-sm font-black text-slate-900">
                      Google Maps स्थान एवं मार्ग खोज (gemini-4-hydrogen + googleMaps)
                    </h3>
                    <p className="text-xs text-slate-600">
                      बड़नगर व आसपास के मंदिर, अस्पताल, रेस्टोरेंट, बस स्टैंड और प्रमुख स्थानों को सीधे Google Maps लिंक के साथ खोजें।
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDetectGpsForMaps}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-sky-100 text-sky-900 border border-sky-300 text-xs font-black cursor-pointer shrink-0"
                >
                  <Compass className="w-3.5 h-3.5 text-sky-700" />
                  <span>
                    {usingLiveGps
                      ? '✓ आपकी GPS लोकेशन सक्रिय है'
                      : '📍 मेरी लोकेशन उपयोग करें'}
                  </span>
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  'बड़नगर जिला उज्जैन के प्रसिद्ध मंदिर और दर्शनीय स्थल',
                  'बड़नगर में अस्पताल, मेडिकल और आपातकालीन केंद्र',
                  'बड़नगर बस स्टैंड और रेलवे स्टेशन के पास प्रसिद्ध भोजनालय व मिठाई की दुकानें',
                  'बड़नगर कृषि उपज मंडी और बैंक शाखाएं',
                ].map((qOpt) => (
                  <button
                    key={qOpt}
                    type="button"
                    onClick={() => handleRunMapsGrounding(undefined, qOpt)}
                    className="px-3 py-1 rounded-full bg-white hover:bg-sky-100 text-sky-950 border border-sky-300 text-xs font-bold transition cursor-pointer"
                  >
                    📍 {qOpt}
                  </button>
                ))}
              </div>

              <form onSubmit={(e) => handleRunMapsGrounding(e)} className="flex gap-2">
                <input
                  type="text"
                  value={mapsQuery}
                  onChange={(e) => setMapsQuery(e.target.value)}
                  placeholder="Google Maps पर स्थान खोजें (जैसे: बड़नगर के मंदिर, अस्पताल, होटल)..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-white border border-sky-300 text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:border-sky-700"
                />
                <button
                  type="submit"
                  disabled={mapsLoading || !mapsQuery.trim()}
                  className="px-4 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {mapsLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <MapPin className="w-4 h-4" />
                  )}
                  <span>Maps पर खोजें</span>
                </button>
              </form>
            </div>

            {mapsError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{mapsError}</span>
              </div>
            )}

            {mapsResult && (
              <div className="p-4 rounded-2xl bg-white border-2 border-sky-300 space-y-3 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <span className="text-xs font-black text-sky-950 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-sky-700" />
                    <span>Google Maps परिणाम: "{mapsResult.query}"</span>
                  </span>
                </div>

                <div className="text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed font-medium">
                  {mapsResult.text}
                </div>

                {mapsResult.places.length > 0 && (
                  <div className="pt-3 border-t border-slate-200 space-y-2.5">
                    <h4 className="text-xs font-black text-slate-900">
                      🗺️ Google Maps सत्यापित स्थान एवं दिशा-निर्देश लिंक:
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {mapsResult.places.map((pl, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-sky-50 border border-sky-200 space-y-1.5 flex flex-col justify-between"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-black text-slate-900">
                              📍 {pl.title}
                            </span>
                            <a
                              href={sanitizeUrl(pl.uri)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-[11px] font-black shrink-0"
                            >
                              <span>मैप खोलें</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                          {pl.reviewSnippets && pl.reviewSnippets.length > 0 && (
                            <div className="space-y-1 pt-1 border-t border-sky-200/70">
                              {pl.reviewSnippets.slice(0, 2).map((snip, sIdx) => (
                                <p
                                  key={sIdx}
                                  className="text-[11px] text-slate-600 italic line-clamp-2"
                                >
                                  "{snip}"
                                </p>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

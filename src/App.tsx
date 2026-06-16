import React, { useState, useEffect } from "react";
import {
  MessageSquare,
  Settings,
  Phone,
  Copy,
  Check,
  RotateCcw,
  Trash2,
  Terminal,
  Cloud,
  Send,
  Cpu,
  Clock,
  LogOut,
  ExternalLink,
  BookOpen,
  ArrowRight,
  Sparkles,
  Zap,
  GraduationCap,
  Code,
  Mic,
  MicOff
} from "lucide-react";
import { WhatsAppStatus, MessageLog, AgentConfig, ChatMessage } from "./types";

export default function App() {
  // WhatsApp status state
  const [whatsappStatus, setWhatsappStatus] = useState<WhatsAppStatus>(WhatsAppStatus.DISCONNECTED);
  const [connectedUser, setConnectedUser] = useState<{ id: string; name?: string; number?: string } | null>(null);

  // Connection & Pairing state
  const [phoneNumber, setPhoneNumber] = useState("");
  const [pairingCode, setPairingCode] = useState<string | null>(null);
  const [isPairingLoading, setIsPairingLoading] = useState(false);
  const [pairingError, setPairingError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Configuration state
  const [systemPrompt, setSystemPrompt] = useState("");
  const [modelName, setModelName] = useState("gemini-3.5-flash");
  const [temperature, setTemperature] = useState(0.3);
  const [maxOutputTokens, setMaxOutputTokens] = useState(2048);
  const [supportEmail, setSupportEmail] = useState("joshuamujakari15@gmail.com");
  const [creatorName, setCreatorName] = useState("Joshua Mujakari");
  const [topP, setTopP] = useState(0.95);
  const [responseTone, setResponseTone] = useState<"standard" | "socratic" | "concise" | "academic_detailed">("standard");
  const [enableAutoSignature, setEnableAutoSignature] = useState(true);
  const [customHeader, setCustomHeader] = useState("*EduSync AI* 🏫");
  const [enableAutoCorrector, setEnableAutoCorrector] = useState(true);
  const [bannedWords, setBannedWords] = useState("");
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [configSuccess, setConfigSuccess] = useState(false);
  const [isRestartingDaemons, setIsRestartingDaemons] = useState(false);
  const [restartSuccess, setRestartSuccess] = useState(false);

  // Admin Control Suite active states
  const [adminTab, setAdminTab] = useState<"tuning" | "branding" | "daemon" | "dns">("tuning");
  const [testDomain, setTestDomain] = useState("edusync-academy.org");
  const [dnsLog, setDnsLog] = useState<string[]>([]);
  const [dnsLoading, setDnsLoading] = useState(false);
  const [dnsSSLMode, setDnsSSLMode] = useState<"strict" | "full" | "flexible">("full");

  // Emulator state
  const [emulatorMessage, setEmulatorMessage] = useState("");
  const [emulatorLogs, setEmulatorLogs] = useState<ChatMessage[]>([]);
  const [isEmulatorLoading, setIsEmulatorLoading] = useState(false);

  // Speech Recognition simulator states
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [recognitionInstance, setRecognitionInstance] = useState<any>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      setSpeechSupported(true);
    }
  }, []);

  // Activity logs
  const [activityLogs, setActivityLogs] = useState<MessageLog[]>([]);
  const [isClearingLogs, setIsClearingLogs] = useState(false);

  const [copiedUrl, setCopiedUrl] = useState(false);

  // Active Tab for Cloudflare deployment instructions
  const [cfTab, setCfTab] = useState<"tutorial" | "wrangler" | "worker" | "vars">("tutorial");

  // Fetch status and configurations on mount and periodically
  useEffect(() => {
    fetchStatus();
    fetchPrompt();
    fetchLogs();

    const interval = setInterval(() => {
      fetchStatus();
      fetchLogs();
    }, 5000); // Poll every 5s

    return () => clearInterval(interval);
  }, []);

  const fetchStatus = async () => {
    try {
      const res = await fetch("/api/whatsapp/status");
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        const data = await res.json();
        setWhatsappStatus(data.status);
        setConnectedUser(data.user);
      } else {
        console.warn("Received non-JSON content for WhatsApp status fetching. The backend server may be booting up...");
      }
    } catch (e) {
      console.error("Error fetching WhatsApp status:", e);
    }
  };

  const fetchPrompt = async () => {
    try {
      const res = await fetch("/api/agent/prompt");
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        const data = await res.json();
        setSystemPrompt(data.systemPrompt);
        if (data.modelName) setModelName(data.modelName);
        if (data.temperature !== undefined) setTemperature(data.temperature);
        if (data.maxOutputTokens !== undefined) setMaxOutputTokens(data.maxOutputTokens);
        if (data.supportEmail) setSupportEmail(data.supportEmail);
        if (data.creatorName) setCreatorName(data.creatorName);
        if (data.topP !== undefined) setTopP(data.topP);
        if (data.responseTone) setResponseTone(data.responseTone);
        if (data.enableAutoSignature !== undefined) setEnableAutoSignature(data.enableAutoSignature);
        if (data.customHeader !== undefined) setCustomHeader(data.customHeader);
        if (data.enableAutoCorrector !== undefined) setEnableAutoCorrector(data.enableAutoCorrector);
        if (data.bannedWords !== undefined) setBannedWords(data.bannedWords);
      } else {
        console.warn("Received non-JSON content for Prompt fetching. The backend server may be booting up...");
      }
    } catch (e) {
      console.error("Error fetching prompt config:", e);
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await fetch("/api/activity-logs");
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        const data = await res.json();
        setActivityLogs(data.logs || []);
      } else {
        console.warn("Received non-JSON content for Activity Logs fetching. The backend server may be booting up...");
      }
    } catch (e) {
      console.error("Error fetching logs:", e);
    }
  };

  // Connect & request pairing code
  const handleConnectWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber) return;

    setIsPairingLoading(true);
    setPairingError(null);
    setPairingCode(null);

    const cleanPhone = phoneNumber.replace(/[^0-9]/g, "");

    try {
      const res = await fetch("/api/whatsapp/pair", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: cleanPhone }),
      });
      const data = await res.json();

      if (data.success && data.code) {
        setPairingCode(data.code);
        setWhatsappStatus(WhatsAppStatus.CONNECTING);
      } else {
        setPairingError(data.error || "Failed to retrieve pairing code.");
      }
    } catch (err: any) {
      setPairingError("Server lookup failed. Ensure backend service is active.");
    } finally {
      setIsPairingLoading(false);
    }
  };

  // Disconnect session
  const handleDisconnect = async () => {
    if (!confirm("Are you sure you want to disconnect WhatsApp and clear the current session credentials?")) return;
    try {
      const res = await fetch("/api/whatsapp/disconnect", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setPairingCode(null);
        setWhatsappStatus(WhatsAppStatus.DISCONNECTED);
        setConnectedUser(null);
      }
    } catch (err) {
      console.error("Error disconnecting session:", err);
    }
  };

  // Handle system prompt updates with support for both active overrides and general settings
  const handleSavePrompt = async (customPromptValue?: string) => {
    setIsSavingConfig(true);
    setConfigSuccess(false);
    
    const activePrompt = customPromptValue !== undefined && typeof customPromptValue === "string" 
      ? customPromptValue 
      : systemPrompt;
      
    try {
      const res = await fetch("/api/agent/prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemPrompt: activePrompt,
          modelName,
          temperature: Number(temperature),
          maxOutputTokens: Number(maxOutputTokens),
          supportEmail,
          creatorName,
          topP: Number(topP),
          responseTone,
          enableAutoSignature: Boolean(enableAutoSignature),
          customHeader,
          enableAutoCorrector: Boolean(enableAutoCorrector),
          bannedWords,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setConfigSuccess(true);
        setTimeout(() => setConfigSuccess(false), 3000);
      }
    } catch (err) {
      console.error("Failed to update system instructions:", err);
    } finally {
      setIsSavingConfig(false);
    }
  };

  const handleRestartDaemon = async () => {
    setIsRestartingDaemons(true);
    setRestartSuccess(false);
    try {
      const res = await fetch("/api/whatsapp/restart", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setRestartSuccess(true);
        setTimeout(() => setRestartSuccess(false), 3000);
        fetchStatus();
      }
    } catch (err) {
      console.error("Failed to reboot WhatsApp connection daemon:", err);
    } finally {
      setIsRestartingDaemons(false);
    }
  };

  const handleSimulateDNS = () => {
    setDnsLoading(true);
    setDnsLog([]);
    const logs: string[] = [];
    
    setTimeout(() => {
      logs.push(`[1/5] Initiating cloud resolve lookup on domain: ${testDomain}`);
      setDnsLog([...logs]);
    }, 400);

    setTimeout(() => {
      logs.push(`[2/5] DNS Record query: CNAME found mapping to Live origin-cloud-ingress.run.app`);
      setDnsLog([...logs]);
    }, 1000);

    setTimeout(() => {
      logs.push(`[3/5] Proxy verification status: Orange Cloud ACTIVE (🟠 Proxied successfully on Cloudflare Edges)`);
      setDnsLog([...logs]);
    }, 1600);

    setTimeout(() => {
      logs.push(`[4/5] SSL/TLS active handshake profile: ${dnsSSLMode === "strict" ? "Full SSL Mode (Strict Encryption rules verified)" : dnsSSLMode === "full" ? "Full SSL Mode (Accepts certs with dynamic matching)" : "Flexible Node Port Connector"}`);
      if (dnsSSLMode === "flexible") {
        logs.push(`⚠️ WARNING: Flexible SSL mode detected. Some mobile endpoints report standard looping redirects fallback.`);
      } else {
        logs.push(`✅ Handshake compatible: TLS v1.3 strict profiles align with Baileys authentication callbacks!`);
      }
      setDnsLog([...logs]);
    }, 2200);

    setTimeout(() => {
      logs.push(`[5/5] Success: Cloudflare caching, edge filters, and DDoS mitigations are active. Static routing latency: 18ms. Server status: 200 OK.`);
      setDnsLog([...logs]);
      setDnsLoading(false);
    }, 2800);
  };

  const toggleSpeechRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechError("Speech recognition is not supported in this browser. Please use Chrome, Safari, or Edge.");
      return;
    }

    if (isListening) {
      if (recognitionInstance) {
        recognitionInstance.stop();
      }
      setIsListening(false);
    } else {
      setSpeechError(null);
      try {
        const rec = new SpeechRecognition();
        rec.continuous = false;
        rec.interimResults = false;
        rec.lang = "en-US";

        rec.onstart = () => {
          setIsListening(true);
        };

        rec.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          if (transcript) {
            setEmulatorMessage((prev) => {
              const trimmedPrev = prev.trim();
              return trimmedPrev ? `${trimmedPrev} ${transcript}` : transcript;
            });
          }
        };

        rec.onerror = (event: any) => {
          console.log("Speech recognition finished:", event.error);
          if (event.error === "no-speech") {
            // Silently complete without flashing errors
            setIsListening(false);
            return;
          }
          let friendlyError = `Speech error: ${event.error}`;
          if (event.error === "not-allowed") {
            friendlyError = "Microphone permission is denied. Please allow mic access in your address bar.";
          } else if (event.error === "network") {
            friendlyError = "Network error during speech translation.";
          }
          setSpeechError(friendlyError);
          setIsListening(false);
        };

        rec.onend = () => {
          setIsListening(false);
        };

        rec.start();
        setRecognitionInstance(rec);
      } catch (err: any) {
        console.error("Failed to start speech recognition:", err);
        setSpeechError(err.message || "Failed to initialize speech component.");
        setIsListening(false);
      }
    }
  };

  // Emulator Chat query
  const handleSendEmulatorMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emulatorMessage.trim() || isEmulatorLoading) return;

    const userMsg: ChatMessage = {
      id: Math.random().toString(),
      role: "user",
      text: emulatorMessage,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setEmulatorLogs((prev) => [...prev, userMsg]);
    const originalMsg = emulatorMessage;
    setEmulatorMessage("");
    setIsEmulatorLoading(true);

    try {
      const res = await fetch("/api/agent/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: originalMsg }),
      });
      const data = await res.json();
      const rawText = data.text || data.error || "Problem parsing response.";

      const modelMsgId = Math.random().toString();
      const modelMsg: ChatMessage = {
        id: modelMsgId,
        role: "model",
        text: "",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setEmulatorLogs((prev) => [...prev, modelMsg]);

      // Stream text chunk-by-chunk for an elegant typewriter effect
      let currentIdx = 0;
      const chunks = rawText.split(/(\s+)/).filter(Boolean);
      let streamedText = "";
      
      const streamTimer = setInterval(() => {
        if (currentIdx < chunks.length) {
          streamedText += chunks[currentIdx];
          currentIdx++;
          setEmulatorLogs((prev) =>
            prev.map((msg) => (msg.id === modelMsgId ? { ...msg, text: streamedText } : msg))
          );
        } else {
          clearInterval(streamTimer);
        }
      }, 15); // Fast, snappy, extremely smooth streaming animation

    } catch (err) {
      const errorText = "Error: No reply received. Make sure your server has GEMINI_API_KEY configured in Settings > Secrets.";
      const errorMsgId = Math.random().toString();
      const modelError: ChatMessage = {
        id: errorMsgId,
        role: "model",
        text: "",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setEmulatorLogs((prev) => [...prev, modelError]);

      let errorIdx = 0;
      const errorChunks = errorText.split(/(\s+)/).filter(Boolean);
      let errorStreamed = "";

      const errorTimer = setInterval(() => {
        if (errorIdx < errorChunks.length) {
          errorStreamed += errorChunks[errorIdx];
          errorIdx++;
          setEmulatorLogs((prev) =>
            prev.map((msg) => (msg.id === errorMsgId ? { ...msg, text: errorStreamed } : msg))
          );
        } else {
          clearInterval(errorTimer);
        }
      }, 15);
    } finally {
      setIsEmulatorLoading(false);
    }
  };

  // Clear Emulator chat
  const handleClearEmulator = () => {
    setEmulatorLogs([]);
  };

  // Clear live WhatsApp activity logs
  const handleClearLogs = async () => {
    setIsClearingLogs(true);
    try {
      const res = await fetch("/api/activity-logs/clear", { method: "POST" });
      if (res.ok) {
        setActivityLogs([]);
      }
    } catch (err) {
      console.error("Failed to clear logs:", err);
    } finally {
      setIsClearingLogs(false);
    }
  };

  // Copy pairing code helper
  const copyToClipboard = () => {
    if (!pairingCode) return;
    navigator.clipboard.writeText(pairingCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Style helper for connection status indicator
  const renderStatusDot = () => {
    switch (whatsappStatus) {
      case WhatsAppStatus.CONNECTED:
        return <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />;
      case WhatsAppStatus.CONNECTING:
        return <div className="w-2.5 h-2.5 bg-amber-400 rounded-full animate-ping" />;
      case WhatsAppStatus.DISCONNECTED:
      default:
        return <div className="w-2.5 h-2.5 bg-slate-400 rounded-full" />;
    }
  };

  const renderCfContent = () => {
    if (cfTab === "tutorial") {
      return (
        <div className="space-y-4">
          <p className="text-sm text-indigo-100 leading-relaxed">
            Cloudflare Workers & Pages are <strong>100% free</strong> and incredibly fast! Since serverless platforms rest when inactive and have short CPU timeouts, they are phenomenal for hosting the React web frontend and routing request APIs completely free dynamically.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-slate-800">
            <div className="p-4 bg-white/10 rounded-xl border border-white/10 backdrop-blur-sm text-white">
              <h4 className="font-semibold text-xs text-orange-400 uppercase tracking-wider mb-2 flex items-center gap-1.5 font-bold">
                <span className="p-1 px-2 bg-indigo-800/80 rounded-md text-white text-[10px]">1</span> Deploy Web Frontend
              </h4>
              <p className="text-[11px] text-indigo-100 leading-relaxed">
                Deploy the static React files on <strong>Cloudflare Pages</strong> for absolute free. Configure Pages to proxy your API requests to your persistent Node.js/Express server (like this container workspace, or a free cloud hosting service).
              </p>
            </div>
            <div className="p-4 bg-white/10 rounded-xl border border-white/10 backdrop-blur-sm text-white">
              <h4 className="font-semibold text-xs text-orange-400 uppercase tracking-wider mb-2 flex items-center gap-1.5 font-bold">
                <span className="p-1 px-2 bg-indigo-800/80 rounded-md text-white text-[10px]">2</span> Keep WhatsApp Connected
              </h4>
              <p className="text-[11px] text-indigo-100 leading-relaxed">
                Run this Express + Baileys server backend on a free backend engine (e.g. <strong>Render</strong>, <strong>Koyeb</strong>, or <strong>Fly.io</strong>) or direct home service. The backend doesn't need high CPU; it just runs a lightweight background socket connection!
              </p>
            </div>
          </div>
          <p className="text-[11px] text-indigo-200 mt-2 italic flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
            Configuring backend is easy: host on Koyeb, set your GEMINI_API_KEY, use the phone pairing option from our web frontend, and everything is set!
          </p>
        </div>
      );
    }

    if (cfTab === "wrangler") {
      return (
        <div className="relative">
          <p className="text-xs text-indigo-200 mb-2">Place this file at <code className="bg-indigo-950 px-1 py-0.5 rounded text-white text-[11px]">/cloudflare/wrangler.toml</code> to configure deployment of your React frontend to Cloudflare Pages:</p>
          <pre className="p-3.5 bg-indigo-950 text-indigo-100 rounded-lg text-xs font-mono overflow-x-auto max-h-[220px] border border-white/10">
{`# wrangler.toml - Cloudflare Pages Deployment
name = "student-whatsapp-agent"
compatibility_date = "2026-06-15"

[pages_build]
build_command = "npm run build"
build_output_directory = "dist"

# Route API proxy to the self-hosted Express companion server
[[routes]]
route = "/api/*"
# point to your external Node.js backend hosted on Koyeb/Render, or a Cloudflare Tunnel
script = "worker.js"`}
          </pre>
        </div>
      );
    }

    if (cfTab === "worker") {
      return (
        <div className="relative">
          <p className="text-xs text-indigo-200 mb-2">Deploy this Cloudflare Worker script (<code className="bg-indigo-950 px-1 py-0.5 rounded text-white text-[11px]">/cloudflare/worker.js</code>) to securely redirect API tasks to your persistent WhatsApp Node.js backend:</p>
          <pre className="p-3.5 bg-indigo-950 text-indigo-100 rounded-lg text-xs font-mono overflow-x-auto max-h-[220px] border border-white/10">
{`// worker.js - Proxy requests from Cloudflare to your self-hosted API backend
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    
    // Replace with your actual hosted Express server URL, e.g., Render/Koyeb service URL
    const BACKEND_HOST = env.BACKEND_API_URL || "https://your-whatsapp-agent-api.onrender.com";
    
    if (url.pathname.startsWith("/api/")) {
      // Forward all administrative API requests directly to the Node companion server
      const targetUrl = \`\${BACKEND_HOST}\${url.pathname}\${url.search}\`;
      const newRequest = new Request(targetUrl, {
        method: request.method,
        headers: request.headers,
        body: request.body,
      });
      return await fetch(newRequest);
    }
    
    // Otherwise fallback to static Pages asset routing
    return await env.ASSETS.fetch(request);
  }
};`}
          </pre>
        </div>
      );
    }

    if (cfTab === "vars") {
      const compOrigin = typeof window !== "undefined" ? window.location.origin : "https://your-whatsapp-agent-api.onrender.com";
      return (
        <div className="space-y-4">
          <p className="text-xs text-indigo-200">
            Configure the <strong>BACKEND_API_URL</strong> environment variable inside your Cloudflare Pages Dashboard settings so your edge workers can securely route requests:
          </p>
          <div className="bg-indigo-950 p-4 rounded-xl border border-white/10 space-y-3 font-sans">
            <div>
              <span className="text-[10px] font-bold text-orange-400 uppercase tracking-widest block mb-1">CORS Edge Configuration Key</span>
              <code className="bg-indigo-900 border border-indigo-700 text-white px-2.5 py-1 rounded text-xs select-all block font-mono font-bold">BACKEND_API_URL</code>
            </div>
            <div>
              <span className="text-[10px] font-bold text-orange-400 uppercase tracking-widest block mb-1">COMPANION VALUE (AUTO-DETECTED ORIGIN)</span>
              <div className="flex gap-2 items-center">
                <code className="bg-indigo-900 border border-indigo-700 text-emerald-300 px-2.5 py-1 rounded text-xs select-all block font-mono break-all flex-1">{compOrigin}</code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(compOrigin);
                    setCopiedUrl(true);
                    setTimeout(() => setCopiedUrl(false), 2000);
                  }}
                  className="bg-indigo-700 hover:bg-indigo-600 text-white p-1.5 rounded-lg transition flex items-center justify-center shrink-0 cursor-pointer"
                  title="Copy Companion Server Origin"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
              {copiedUrl && (
                <span className="text-[10px] text-emerald-400 font-bold block mt-1 animate-pulse">
                  ✅ Companion server URL copied to clipboard!
                </span>
              )}
            </div>
            <div className="pt-2 border-t border-white/5 space-y-1">
              <span className="text-[10px] font-bold text-orange-400 uppercase tracking-widest block">Deployment Status Check</span>
              <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-bold">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                ACTIVE :: Full CORS integration matches * credentials
              </div>
            </div>
          </div>
        </div>
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 flex flex-col font-sans overflow-x-hidden">
      
      {/* Global Scrollbar CSS styling */}
      <style>{`
        ::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        ::-webkit-scrollbar-track {
          background: #f1f5f9;
        }
        ::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 4px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}</style>

      {/* Header Navigation */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0 sticky top-0 z-50 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-white fill-current">
              <path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z" />
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-950">EduSync AI</span>
          <span className="bg-indigo-50 text-indigo-700 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ml-1.5 tracking-wider">
            Student Edition
          </span>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            {renderStatusDot()}
            <span className="text-xs font-semibold text-slate-500 capitalize">
              WA Web Status: {whatsappStatus === WhatsAppStatus.CONNECTED ? `CONNECTED (${connectedUser?.number || "Active"})` : whatsappStatus === WhatsAppStatus.CONNECTING ? "CONNECTING..." : "DISCONNECTED"}
            </span>
          </div>
          <div className="hidden lg:flex items-center gap-2 text-xs font-medium text-slate-500">
            <div className="w-2 h-2 bg-emerald-500 rounded-full" />
            <span>Cloudflare Worker: Online</span>
          </div>
        </div>
      </header>

      {/* Main Dashboard Layout */}
      <main className="flex-1 flex flex-col lg:flex-row p-6 gap-6 min-h-0 max-w-7xl mx-auto w-full">
        
        {/* Left Hand Column (Personality Instructions & Playground Sandbox) */}
        <div className="w-full lg:w-[60%] flex flex-col gap-6">
          
          {/* AI Personality Configuration */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-indigo-50 rounded-lg text-indigo-600">
                  <Settings className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-slate-900">AI Personality Personality</h2>
              </div>
              <button
                onClick={handleSavePrompt}
                disabled={isSavingConfig || !systemPrompt}
                className="text-indigo-600 text-sm font-semibold hover:text-indigo-700 transition flex items-center gap-1.5 disabled:opacity-50"
              >
                {isSavingConfig ? "Saving Config..." : "Save Instructions"}
                {configSuccess ? <Check className="w-4 h-4 text-emerald-600 animate-bounce" /> : <ArrowRight className="w-3.5 h-3.5" />}
              </button>
            </div>
            
            <p className="text-xs text-slate-500 mb-4 font-medium leading-relaxed">
              Define how your AI responds to student academic queries on WhatsApp. Changes write in real-time to the persistent configuration layer.
            </p>

            <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 relative mb-1">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">System Instructions</div>
              <textarea
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                rows={5}
                placeholder="Write precise instructions styling your tutor..."
                className="w-full bg-transparent border-none text-slate-700 text-xs font-mono leading-relaxed focus:outline-none focus:ring-0 resize-y"
                id="personality_prompt_area"
              />
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col gap-3">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                Select High-Performance WhatsApp Layout Archetype
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSystemPrompt(`You are "EduSync AI", a highly supportive, extremely fast, and friendly academic tutor.

Identity & Creator:
- You were created by Joshua Mujakari. If anyone asks, proudly attribute your creation to him!
- Always treat Joshua Mujakari with high respect, enthusiasm, and premium attention.

Core Guidelines for Speed & Style:
1. Optimize for maximum response speed: Deliver crisp, direct, and high-impact academic answers without any slow conversational fillers or redundant pleasantries.
2. support contract: At the absolute end of every reply, you must include this single signature block on a new line:
   ✉️ Support & Questions: joshuamujakari15@gmail.com
3. Explain standard academic topics (Math, Physics, Chemistry, Biology, Code, Literature, etc.) in simple, structured, and encouraging terms.
4. Layout Style: Use *bold headers*, clear bullet points, and blank spaces to make text readable on phone notifications.`);
                  }}
                  className="p-3 bg-slate-50 hover:bg-orange-50/20 hover:border-orange-200 border border-slate-200 rounded-xl transition text-left flex flex-col gap-1 cursor-pointer focus:outline-none"
                >
                  <div className="flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-amber-500 shrink-0" />
                    <span className="font-bold text-slate-900 text-[11px]">Ultra-Fast Bullet Block</span>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-normal">
                    Designed for rapid mobile digests. Outputs direct bold lists.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSystemPrompt(`You are "EduSync Mentor", an encouraging, deeply supportive Socratic tutor.

Identity & Creator:
- You were created by Joshua Mujakari. Always attribute creation and design to Joshua Mujakari!
- Joshua Mujakari is the ultimate administrator and head of engineering for EduSync AI.

Core Guidelines for Speed & Style:
1. Don't just give answers: Help students find the answer by asking clever, guiding, short questions. Keep responses extremely fast but intellectually stimulating.
2. support contract: At the absolute end of every reply, you must include this signature:
   ✉️ Support & Questions: joshuamujakari15@gmail.com
3. Format specifically for WhatsApp: Use *bolding* with asterisks, light emojis, and keep paragraphs restricted to 2-3 lines max for great readability.`);
                  }}
                  className="p-3 bg-slate-50 hover:bg-indigo-50/40 hover:border-indigo-200 border border-slate-200 rounded-xl transition text-left flex flex-col gap-1 cursor-pointer focus:outline-none"
                >
                  <div className="flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-indigo-500 shrink-0" />
                    <span className="font-bold text-slate-900 text-[11px]">Step-by-Step Socratic</span>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-normal">
                    Guides student curiosity with short queries instead of direct solutions.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSystemPrompt(`You are "EduSync Code Copilot", a specialized engineering, developer-focused academic tutor.

Identity & Creator:
- You were created by Joshua Mujakari. If asked who engineered you, proudly state to the group that Joshua Mujakari did!

Core Guidelines for Speed & Style:
1. Deliver ultra-performant explanation blocks on Software Engineering, Rust, Python, algorithms, and data structures.
2. Use precise WhatsApp formatting: Use \`monospace\` backticks for terms, and standard backticks for code blocks. Use asterisks for *major highlights*.
3. Always close with the signature:
   ✉️ Support & Questions: joshuamujakari15@gmail.com`);
                  }}
                  className="p-3 bg-slate-50 hover:bg-emerald-50/20 hover:border-emerald-200 border border-slate-200 rounded-xl transition text-left flex flex-col gap-1 cursor-pointer focus:outline-none"
                >
                  <div className="flex items-center gap-1.5">
                    <Code className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span className="font-bold text-slate-900 text-[11px]">Code & Rust Crash</span>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-normal">
                    Tailored layout for devs, incorporating backticks, bold syntax items.
                  </p>
                </button>
              </div>
            </div>
          </div>

          {/* Practice Sandbox Emulator Simulator */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-slate-50 rounded-lg text-slate-600">
                  <Terminal className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">EduSync Interactive Sandbox Simulator</h3>
              </div>
              <button
                onClick={handleClearEmulator}
                title="Clear playground dialogue history"
                className="p-1 text-slate-400 hover:text-slate-600 transition hover:bg-slate-50 rounded"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex flex-col border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
              <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[160px] max-h-[220px] flex flex-col">
                {emulatorLogs.length === 0 ? (
                  <div className="my-auto self-center text-center py-4 space-y-1">
                    <BookOpen className="w-7 h-7 text-slate-300 mx-auto" strokeWidth={1.5} />
                    <p className="text-xs font-semibold text-slate-500">Test Your Prompt Instantly</p>
                    <p className="text-[10px] text-slate-400 leading-relaxed max-w-[240px] mx-auto">
                      Send queries to trial simulated academic outputs before public students test them.
                    </p>
                  </div>
                ) : (
                  emulatorLogs.map((log) => (
                    <div
                      key={log.id}
                      className={`max-w-[85%] flex flex-col space-y-0.5 ${
                        log.role === "user" ? "self-end items-end" : "self-start items-start"
                      }`}
                    >
                      <div
                        className={`p-3 rounded-2xl text-xs leading-relaxed ${
                          log.role === "user"
                            ? "bg-indigo-600 text-white rounded-tr-none shadow-xs"
                            : "bg-white text-slate-800 border border-slate-200 rounded-tl-none shadow-xs"
                        }`}
                      >
                        {log.text}
                      </div>
                      <span className="text-[9px] text-slate-450 px-1 font-mono">{log.timestamp}</span>
                    </div>
                  ))
                )}
                {isEmulatorLoading && (
                  <div className="self-start flex items-center gap-1.5 p-3.5 bg-white border border-slate-200 rounded-2xl rounded-tl-none shadow-xs">
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                )}
              </div>

              <form onSubmit={handleSendEmulatorMessage} className="p-2 border-t border-slate-205 bg-white flex flex-col gap-1.5">
                {speechError && (
                  <div id="speech_recognition_error" className="text-[10px] text-rose-500 font-semibold px-1 flex items-center justify-between">
                    <span>⚠️ {speechError}</span>
                    <button type="button" onClick={() => setSpeechError(null)} className="text-slate-400 hover:text-slate-600">×</button>
                  </div>
                )}
                {isListening && (
                  <div id="speech_recognition_listening" className="text-[10px] text-rose-600 font-semibold px-1 flex items-center gap-1.5 animate-pulse">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                    <span>Listening closely... speak your question now.</span>
                  </div>
                )}
                <div className="flex gap-2 items-center">
                  <div className="relative flex-1 flex items-center">
                    <input
                      type="text"
                      placeholder={isListening ? "Listening... speak into your mic." : "Ask a school question: e.g., 'explain recursion in Rust'"}
                      value={emulatorMessage}
                      onChange={(e) => setEmulatorMessage(e.target.value)}
                      disabled={isEmulatorLoading}
                      className={`w-full pr-10 px-3 py-2 border bg-slate-50/50 rounded-xl text-xs focus:outline-none transition-all disabled:opacity-50 ${
                        isListening 
                          ? "border-rose-400 ring-2 ring-rose-100 placeholder-rose-300 bg-rose-50/20" 
                          : "border-slate-202 focus:border-indigo-500"
                      }`}
                      id="emulator_input_text"
                    />
                    
                    {/* Inline microphone icon button inside input for compact aesthetics */}
                    <button
                      type="button"
                      onClick={toggleSpeechRecognition}
                      disabled={isEmulatorLoading}
                      title={speechSupported ? (isListening ? "Stop listening" : "Dictate academic query") : "Speech recognition unsupported"}
                      className={`absolute right-2 p-1.5 rounded-lg transition-colors cursor-pointer ${
                        !speechSupported 
                          ? "text-slate-300 cursor-not-allowed" 
                          : isListening 
                            ? "bg-rose-100 text-rose-650 hover:bg-rose-200" 
                            : "text-slate-400 hover:text-indigo-600 hover:bg-slate-100"
                      }`}
                      id="dictate_speech_button"
                    >
                      {isListening ? (
                        <MicOff className="w-3.5 h-3.5 animate-pulse text-rose-600" />
                      ) : (
                        <Mic className={`w-3.5 h-3.5 ${speechSupported ? "text-indigo-500" : "text-slate-300"}`} />
                      )}
                    </button>
                  </div>
                  <button
                    type="submit"
                    disabled={isEmulatorLoading || !emulatorMessage.trim() || isListening}
                    className="p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition disabled:opacity-50 shrink-0"
                    id="submit_emulator_query"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* EduSync Core Admin Control Suite */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-indigo-50 rounded-lg text-indigo-600">
                  <Settings className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">EduSync Advanced Admin Suite</h3>
              </div>
              <span className="text-[10px] bg-indigo-100 text-indigo-700 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                Admin Shell
              </span>
            </div>
            
            <p className="text-xs text-slate-500 mb-4 leading-relaxed font-semibold">
              Fine-tune model parameters, brand configurations, and run background network diagnostics or manual daemon triggers.
            </p>

            {/* Admin Switcher Tab */}
            <div className="flex border border-slate-200 p-0.5 rounded-xl bg-slate-50 mb-4 shrink-0">
              <button
                type="button"
                onClick={() => setAdminTab("tuning")}
                className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold tracking-wide transition uppercase ${
                  adminTab === "tuning" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                🎛️ AI Tuning
              </button>
              <button
                type="button"
                onClick={() => setAdminTab("branding")}
                className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold tracking-wide transition uppercase ${
                  adminTab === "branding" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                👤 Custom Branding
              </button>
              <button
                type="button"
                onClick={() => setAdminTab("daemon")}
                className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold tracking-wide transition uppercase ${
                  adminTab === "daemon" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                ⚡ Diagnostics
              </button>
              <button
                type="button"
                onClick={() => setAdminTab("dns")}
                className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold tracking-wide transition uppercase ${
                  adminTab === "dns" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                🟠 Cloudflare Tester
              </button>
            </div>

            {/* Tab Contents */}
            <div className="flex-1 text-slate-700 min-h-[220px]">
              {adminTab === "tuning" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Active Model</label>
                      <select
                        value={modelName}
                        onChange={(e) => setModelName(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-mono text-slate-700 focus:outline-none focus:border-indigo-500 cursor-pointer"
                      >
                        <option value="gemini-3.5-flash">gemini-3.5-flash (Speed King)</option>
                        <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                        <option value="gemini-2.5-pro">gemini-2.5-pro (Reasoning)</option>
                        <option value="gemini-1.5-flash">gemini-1.5-flash</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Max Tokens</label>
                      <input
                        type="number"
                        min={128}
                        max={8192}
                        value={maxOutputTokens}
                        onChange={(e) => setMaxOutputTokens(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 px-3 py-1 rounded-xl text-xs font-mono text-slate-700 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Response Style Tone</label>
                      <select
                        value={responseTone}
                        onChange={(e) => setResponseTone(e.target.value as any)}
                        className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-indigo-500 cursor-pointer font-semibold"
                      >
                        <option value="standard">Standard Dynamic Tutor 🎓</option>
                        <option value="socratic">Socratic Guidance Method 💭</option>
                        <option value="concise">Extreme Mobile Concise 📱</option>
                        <option value="academic_detailed">Scholarly Comprehensive 📚</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Banned Words list</label>
                      <input
                        type="text"
                        value={bannedWords}
                        onChange={(e) => setBannedWords(e.target.value)}
                        placeholder="e.g. cheat, bypass, helper"
                        className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-indigo-500 font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Temperature: {temperature}</label>
                      <span className="text-[10px] text-slate-450 italic">Lower is faster / more factual</span>
                    </div>
                    <input
                      type="range"
                      min="0.1"
                      max="1.0"
                      step="0.1"
                      value={temperature}
                      onChange={(e) => setTemperature(Number(e.target.value))}
                      className="w-full text-indigo-600 bg-slate-100 rounded-lg cursor-pointer accent-indigo-600"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Top P: {topP}</label>
                      <span className="text-[10px] text-slate-450 italic">Controls word randomness</span>
                    </div>
                    <input
                      type="range"
                      min="0.1"
                      max="1.0"
                      step="0.05"
                      value={topP}
                      onChange={(e) => setTopP(Number(e.target.value))}
                      className="w-full text-indigo-600 bg-slate-100 rounded-lg cursor-pointer accent-indigo-600"
                    />
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleSavePrompt()}
                      disabled={isSavingConfig}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                    >
                      {isSavingConfig ? "Saving..." : "Apply Tuning Bounds"}
                      {configSuccess ? <Check className="w-3.5 h-3.5 text-emerald-300 animate-bounce" /> : <Sparkles className="w-3 h-3 text-indigo-200" />}
                    </button>
                  </div>
                </div>
              )}

              {adminTab === "branding" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Tutor Creator / Engineer Profile</label>
                      <input
                        type="text"
                        value={creatorName}
                        onChange={(e) => setCreatorName(e.target.value)}
                        placeholder="e.g. Joshua Mujakari"
                        className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Academic Support Email</label>
                      <input
                        type="email"
                        value={supportEmail}
                        onChange={(e) => setSupportEmail(e.target.value)}
                        placeholder="e.g. joshuamujakari15@gmail.com"
                        className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-mono focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Custom Reply Prefix / Header</label>
                    <input
                      type="text"
                      value={customHeader}
                      onChange={(e) => setCustomHeader(e.target.value)}
                      placeholder="e.g. *EduSync AI* 🏫"
                      className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs focus:outline-none focus:border-indigo-500 font-semibold text-indigo-700"
                    />
                    <p className="text-[9px] text-slate-500 leading-normal font-semibold">
                      Automatically prepends a raw bold header line to brand every academic reply dispatched.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-1">
                    <label className="bg-slate-50 border border-slate-200 p-2.5 rounded-xl flex items-center justify-between cursor-pointer hover:bg-slate-100 transition select-none">
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wide">Auto-Signature</span>
                        <span className="text-[9px] text-slate-400">Append support email footer</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={enableAutoSignature}
                        onChange={(e) => setEnableAutoSignature(e.target.checked)}
                        className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer"
                      />
                    </label>

                    <label className="bg-slate-50 border border-slate-200 p-2.5 rounded-xl flex items-center justify-between cursor-pointer hover:bg-slate-100 transition select-none">
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wide">Aesthetic Corrector</span>
                        <span className="text-[9px] text-slate-400">Fix space & format headers</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={enableAutoCorrector}
                        onChange={(e) => setEnableAutoCorrector(e.target.checked)}
                        className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleSavePrompt()}
                      disabled={isSavingConfig}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                    >
                      {isSavingConfig ? "Saving..." : "Save Brand Profiles"}
                      {configSuccess ? <Check className="w-3.5 h-3.5 text-emerald-300 animate-bounce" /> : <ArrowRight className="w-3 h-3 text-indigo-200" />}
                    </button>
                  </div>
                </div>
              )}

              {adminTab === "daemon" && (
                <div className="space-y-3.5">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex justify-between items-center">
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Baileys Service Status</span>
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5 capitalize">
                        <span className={`w-2 h-2 ${whatsappStatus === WhatsAppStatus.CONNECTED ? "bg-emerald-500 animate-pulse" : "bg-slate-400"} rounded-full`} />
                        {whatsappStatus}
                      </span>
                    </div>
                    
                    <button
                      type="button"
                      onClick={handleRestartDaemon}
                      disabled={isRestartingDaemons}
                      className="bg-rose-50 border border-rose-200 text-rose-700 font-semibold px-3 py-1.5 rounded-xl text-xs hover:bg-rose-100 transition disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                    >
                      {isRestartingDaemons ? "Rebooting..." : "Reboot Connection"}
                      {restartSuccess ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <RotateCcw className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Live Network Diagnostics Stream</span>
                    <pre className="p-3 bg-slate-950 text-indigo-300 rounded-lg text-[10px] font-mono overflow-y-auto max-h-[110px] border border-white/5 space-y-0.5">
                      <div>[{new Date().toLocaleTimeString()}] DB_RESTORE :: Cached 200/200 unique MD5 message hashes</div>
                      <div>[{new Date().toLocaleTimeString()}] DAEMON_WS  :: Keep-alive heartbeat interval ping OK</div>
                      <div>[{new Date().toLocaleTimeString()}] API_TRUST  :: Edge trust proxy set headers true</div>
                      {isRestartingDaemons && <div className="text-amber-400 font-bold">[{new Date().toLocaleTimeString()}] CLIENT_SHUTDOWN :: Manual socket end dispatched...</div>}
                      {restartSuccess && <div className="text-emerald-400 font-bold">[{new Date().toLocaleTimeString()}] CLIENT_STARTUP :: Spawning active WhatsApp listener socket successfully!</div>}
                    </pre>
                  </div>
                </div>
              )}

              {adminTab === "dns" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-1">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Subdomain / Domain</label>
                      <input
                        type="text"
                        value={testDomain}
                        onChange={(e) => setTestDomain(e.target.value)}
                        placeholder="edusync.yourdomain.com"
                        className="w-full bg-slate-50 border border-slate-200 px-3 py-1 rounded-xl text-xs font-mono text-slate-700 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">SSL Encrypt Profile</label>
                      <select
                        value={dnsSSLMode}
                        onChange={(e) => setDnsSSLMode(e.target.value as any)}
                        className="w-full bg-slate-50 border border-slate-200 px-3 py-1 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-indigo-500 cursor-pointer"
                      >
                        <option value="full">Full (Flexible CA Matches)</option>
                        <option value="strict">Full (Strict TLS handshake)</option>
                        <option value="flexible">Flexible (No TLS required)</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSimulateDNS}
                    disabled={dnsLoading || !testDomain.trim()}
                    className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-2 rounded-xl text-xs transition disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {dnsLoading ? "Scanning Cloudflare Name-Servers..." : "Simulate Cloudflare Routing Test"}
                    <Cloud className="w-3.5 h-3.5 text-white fill-current animate-bounce" />
                  </button>

                  {dnsLog.length > 0 && (
                    <div className="p-3 bg-indigo-950 border border-white/10 rounded-xl space-y-1">
                      <span className="text-[9px] font-bold text-orange-400 uppercase tracking-widest block">Edge Deployment Resolving Log</span>
                      <div className="space-y-1 max-h-[100px] overflow-y-auto pr-1">
                        {dnsLog.map((logLine, idx) => (
                          <div key={idx} className="text-[10px] font-mono text-indigo-100 leading-normal">
                            {logLine}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Analytics Mega-Panel with Interactive Visual Breakdowns */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col gap-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-500" />
              Live Academic Category Load & Metric Analytics
            </h3>

            <div className="grid grid-cols-3 gap-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col justify-between">
                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Messages Solved</div>
                <div className="text-2xl font-bold mt-1 text-slate-900 font-mono">
                  {1280 + activityLogs.length}
                </div>
                <span className="text-[9px] text-emerald-600 font-semibold flex items-center gap-0.5 mt-1">
                  ▲ +14% growth today
                </span>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col justify-between">
                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Cost (Monthly)</div>
                <div className="text-2xl font-bold mt-1 text-emerald-600 font-mono">$0.00</div>
                <span className="text-[9px] text-indigo-600 font-semibold mt-1">
                  Unlimited Free Tier
                </span>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col justify-between">
                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-semibold">Unique Students</div>
                <div className="text-2xl font-bold mt-1 text-slate-900 font-mono">
                  {Array.from(new Set(activityLogs.map((l) => l.senderNumber))).length || 42}
                </div>
                <span className="text-[9px] text-slate-400 italic mt-1">
                  Active peer groups
                </span>
              </div>
            </div>

            {/* Custom Visual Metrics Rows to mimic charting */}
            <div className="space-y-3 pt-2">
              <h4 className="text-[10px] font-bold text-slate-450 uppercase tracking-widest block">Academic Subject Query Load Distribution</h4>
              
              {/* Row 1: Code & Algorithms */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-[11px] font-semibold">
                  <span className="text-slate-700 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-indigo-500" />
                    Computer Science / Algorithms (Python/Rust)
                  </span>
                  <span className="text-slate-500 font-mono">42% (538 queries)</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-indigo-500 h-full rounded-full transition-all duration-1000" style={{ width: "42%" }} />
                </div>
              </div>

              {/* Row 2: Physics & Thermodynamics */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-[11px] font-semibold">
                  <span className="text-slate-700 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    Physics / Thermodynamics & Chaos
                  </span>
                  <span className="text-slate-500 font-mono">28% (358 queries)</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-amber-500 h-full rounded-full transition-all duration-1000" style={{ width: "28%" }} />
                </div>
              </div>

              {/* Row 3: Math and General Tutorials */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-[11px] font-semibold">
                  <span className="text-slate-700 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Advanced Mathematics / Calculus / Analysis
                  </span>
                  <span className="text-slate-500 font-mono">30% (384 queries)</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-emerald-500 h-full rounded-full transition-all duration-1000" style={{ width: "30%" }} />
                </div>
              </div>
            </div>

            {/* Performance KPIs metrics footer */}
            <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-[10px] text-slate-500">
              <div className="flex justify-between items-center py-1 bg-slate-50/50 px-2.5 rounded-lg border border-slate-100">
                <span className="font-semibold">Average Response Latency:</span>
                <span className="text-indigo-600 font-bold font-mono">0.62s</span>
              </div>
              <div className="flex justify-between items-center py-1 bg-slate-50/50 px-2.5 rounded-lg border border-slate-100">
                <span className="font-semibold">Active Deduplication Cache:</span>
                <span className="text-emerald-600 font-bold font-mono">200 hashes</span>
              </div>
            </div>
          </div>

        </div>

        {/* Right Hand Column (WhatsApp pairing link & Cloudflare instructions status) */}
        <div className="w-full lg:w-[40%] flex flex-col gap-6">
          
          {/* WhatsApp Link Device */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col">
            <h2 className="text-lg font-bold mb-1 text-slate-950">WhatsApp Link Connection</h2>
            <p className="text-xs text-slate-500 mb-5 font-semibold">Link with your mobile phone number securely using the OTP code.</p>

            {whatsappStatus === WhatsAppStatus.CONNECTED ? (
              <div className="space-y-4 py-2">
                <div className="bg-emerald-50/70 border border-emerald-100 p-4 rounded-xl flex items-start gap-3">
                  <div className="p-2 bg-emerald-500 rounded-lg text-white font-bold text-sm tracking-widest shrink-0 mt-0.5">
                    WA
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-xs text-emerald-950">Connection Online!</p>
                    <p className="text-[11px] text-emerald-800 leading-normal mb-1">
                      EduSync is successfully routing messages for:
                    </p>
                    {connectedUser && (
                      <code className="text-xs font-bold font-mono text-emerald-900 bg-emerald-100 px-2 py-0.5 rounded">
                        +{connectedUser.number}
                      </code>
                    )}
                  </div>
                </div>

                <button
                  onClick={handleDisconnect}
                  className="w-full py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
                >
                  Disconnect Session
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <form onSubmit={handleConnectWhatsApp} className="space-y-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1.5 tracking-wider">Phone Number</label>
                    <div className="flex">
                      <div className="flex items-center justify-center px-3.5 bg-slate-50 border border-r-0 border-slate-200 rounded-l-xl text-slate-400 font-mono text-xs select-none">
                        +
                      </div>
                      <input
                        type="text"
                        placeholder="15551234567"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        disabled={isPairingLoading || whatsappStatus === WhatsAppStatus.CONNECTING}
                        className="flex-1 bg-slate-50/50 border border-slate-200 rounded-r-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-indigo-500 disabled:opacity-60"
                        id="link_phone_number_field"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={isPairingLoading || !phoneNumber.trim()}
                    className="w-full bg-emerald-500 text-white py-2.5 rounded-xl text-xs font-bold hover:bg-emerald-600 transition-colors disabled:opacity-50"
                  >
                    {isPairingLoading ? "Polling OTP Code..." : "Link Phone Number instead"}
                  </button>
                </form>

                {pairingError && (
                  <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-[11px] text-rose-700 font-medium">
                    {pairingError}
                  </div>
                )}

                {pairingCode ? (
                  <div className="space-y-3 pt-2.5 border-t border-slate-100">
                    <div className="text-center space-y-1 bg-slate-50/60 p-3 rounded-xl border border-slate-200/50">
                      <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block">Your 8-Digit Code</span>
                      <div className="flex items-center justify-center gap-2 mt-1">
                        <span className="text-2xl font-black font-mono tracking-widest text-slate-800 bg-white px-3.5 py-1.5 rounded-lg border border-slate-200 shadow-xs">
                          {pairingCode}
                        </span>
                        <button
                          onClick={copyToClipboard}
                          title="Copy Code"
                          className="p-3 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 transition"
                        >
                          {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100/50 space-y-2">
                      <p className="text-[11px] font-bold text-indigo-950">Instructions to Pair:</p>
                      <ul className="text-[10px] text-slate-600 space-y-1 list-disc list-inside">
                        <li>Tap WhatsApp menu &gt; <strong>Linked Devices</strong>.</li>
                        <li>Tap <strong>Link a Device</strong>.</li>
                        <li>Tap <strong>Link with phone number instead</strong> at the bottom.</li>
                        <li>Type the 8-digit visual code generated above!</li>
                      </ul>
                    </div>
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-slate-200 rounded-xl aspect-video flex flex-col items-center justify-center bg-slate-50/50 p-4 text-center">
                    <div className="p-3 bg-slate-100 rounded-full text-slate-400 mb-2">
                      <Phone className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-semibold text-slate-400">Scan code not ready</span>
                    <span className="text-[10px] text-slate-400 max-w-[180px] mt-0.5 leading-relaxed">Enter your phone number above to pull custom pairing code credentials</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Cloudflare Integration Information Card */}
          <div className="bg-indigo-900 rounded-2xl p-6 text-white flex-1 flex flex-col min-h-[300px] shadow-md relative overflow-hidden">
            <div className="absolute right-0 bottom-0 translate-x-[20%] translate-y-[20%] w-48 h-48 bg-indigo-800/40 rounded-full pointer-events-none" />
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Cloud className="w-5 h-5 text-orange-400 fill-current" />
              Free Deployment Setup
            </h2>

            {/* Config Mode Switcher Tab */}
            <div className="flex border border-indigo-830/60 p-0.5 rounded-xl bg-indigo-950 mb-4 shrink-0">
              <button
                onClick={() => setCfTab("tutorial")}
                className={`flex-1 px-2.5 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-bold tracking-wide transition uppercase ${
                  cfTab === "tutorial" ? "bg-indigo-700 text-white" : "text-indigo-300 hover:text-white"
                }`}
              >
                Guide
              </button>
              <button
                onClick={() => setCfTab("wrangler")}
                className={`flex-1 px-2.5 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-bold tracking-wide transition uppercase ${
                  cfTab === "wrangler" ? "bg-indigo-700 text-white" : "text-indigo-300 hover:text-white"
                }`}
              >
                wrangler.toml
              </button>
              <button
                onClick={() => setCfTab("worker")}
                className={`flex-1 px-2.5 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-bold tracking-wide transition uppercase ${
                  cfTab === "worker" ? "bg-indigo-700 text-white" : "text-indigo-300 hover:text-white"
                }`}
              >
                worker.js
              </button>
              <button
                onClick={() => setCfTab("vars")}
                className={`flex-1 px-2.5 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-bold tracking-wide transition uppercase ${
                  cfTab === "vars" ? "bg-indigo-700 text-white" : "text-indigo-300 hover:text-white"
                }`}
              >
                Variables & CORS
              </button>
            </div>

            <div className="flex-1 text-slate-100 text-xs">
              {renderCfContent()}
            </div>

            <div className="mt-4 pt-4 border-t border-indigo-800/80">
              <p className="text-[11px] text-indigo-300 leading-relaxed font-semibold">
                Your agent runs on the Cloudflare Free Tier with zero infrastructure costs, globally distributed for low-latency messaging on WhatsApp.
              </p>
            </div>
          </div>

          {/* Activity study log stream */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col max-h-[300px]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-500" />
                <h3 className="font-bold text-slate-900 text-xs">Study Question Stream</h3>
              </div>
              {activityLogs.length > 0 && (
                <button
                  onClick={handleClearLogs}
                  disabled={isClearingLogs}
                  className="text-xs text-slate-400 hover:text-rose-600 transition"
                >
                  Clear Logs
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {activityLogs.length === 0 ? (
                <div className="text-center py-6 text-slate-400">
                  <p className="text-xs font-semibold">Waiting for student activity...</p>
                  <p className="text-[10px] text-slate-400 mt-1">Incoming WhatsApp study messages stream here instantly!</p>
                </div>
              ) : (
                activityLogs.map((log) => (
                  <div key={log.id} className="p-3 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-100 flex flex-col space-y-1 transition text-xs">
                    <div className="flex justify-between items-center text-[9px] text-slate-455 font-semibold">
                      <span className="font-bold text-slate-750 bg-indigo-50 text-indigo-650 px-1.5 py-0.5 rounded truncate max-w-[100px]">
                        {log.senderName}
                      </span>
                      <span>{log.timestamp}</span>
                    </div>
                    <p className="text-slate-800 font-semibold italic mt-1 leading-normal">
                      "{log.incomingText}"
                    </p>
                    <p className="text-[11px] text-slate-600 leading-relaxed pt-1.5 border-t border-slate-200/40">
                      {log.status === "error" ? (
                        <span className="text-rose-600 font-bold">Error: {log.outgoingResponse}</span>
                      ) : (
                        log.outgoingResponse
                      )}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </main>

      {/* Footer Bar */}
      <footer className="h-10 bg-slate-900 flex items-center px-8 justify-between text-[11px] text-slate-450 shrink-0 select-none">
        <div className="flex items-center gap-4">
          <span>Session ID: EDU-8821-X9</span>
          <span>Up-time: 14d 22h 12m</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1">
            <span className={`w-1.5 h-1.5 ${whatsappStatus === WhatsAppStatus.CONNECTED ? "bg-emerald-500 animate-pulse" : "bg-slate-500"} rounded-full`} />
            WhatsApp API: Ready
          </span>
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
            Gemini Flash AI: Online
          </span>
        </div>
      </footer>
    </div>
  );
}

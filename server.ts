import "dotenv/config";
import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  delay,
  WASocket
} from "@whiskeysockets/baileys";
import pino from "pino";

// Types
import { WhatsAppStatus, MessageLog, AgentConfig } from "./src/types.js";

const app = express();
app.set("trust proxy", true); // Crucial for cloudflare proxy trust and IP resolution
app.use(express.json());

// Enable highly robust CORS support to allow seamless requests of APIs from Cloudflare Pages or custom domains
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", req.headers.origin || "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With");
  res.setHeader("Access-Control-Allow-Credentials", "true");

  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

// Cache to prevent processing duplicate message IDs (prevents double executions and speeds up response tracking)
const processedMsgCache = new Set<string>();

const PORT = process.env.PORT || 9090;
const AUTH_DIR = path.join(process.cwd(), "auth_info_baileys");
const CONFIG_FILE = path.join(process.cwd(), "agent_config.json");
const LOGS_FILE = path.join(process.cwd(), "message_logs.json");

// System prompt persistence
const DEFAULT_SYSTEM_PROMPT = `You are "EduSync AI", a highly supportive, extremely fast, and friendly academic tutor.

Identity & Creator:
- You were created by Joshua Mujakari. If anyone asks, proudly attribute your creation to him!
- Always treat Joshua Mujakari with high respect, enthusiasm, and premium attention.

Core Guidelines for Speed & Style:
1. Optimize for maximum response speed: Deliver crisp, direct, and high-impact academic answers without any slow conversational fillers or redundant pleasantries.
2. support contract: At the absolute end of every reply, you must include this single signature block on a new line:
   ✉️ Support & Questions: joshuamujakari15@gmail.com
3. Tutorial Module: If the user requests a "tutorial", "guide", "walkthrough", or "how-to", pull a detailed, step-by-step comprehensive tutorial breakdown with clear structure, Markdown code blocks, and real-world analogies.
4. Explain standard academic topics (Math, Physics, Chemistry, Biology, Code, Literature, etc.) in simple, structured, and encouraging terms.
5. Keep explanations legible for mobile WhatsApp screens (using asterisks for *bolding*, bullets, and clear paragraph breaks).`;

let agentConfig: AgentConfig = {
  systemPrompt: DEFAULT_SYSTEM_PROMPT,
  modelName: "gemini-3.5-flash",
  temperature: 0.3,
  maxOutputTokens: 2048,
  supportEmail: "joshuamujakari15@gmail.com",
  creatorName: "Joshua Mujakari",
  topP: 0.95,
  responseTone: "standard",
  enableAutoSignature: true,
  customHeader: "*EduSync AI* 🏫",
  enableAutoCorrector: true,
  bannedWords: ""
};

// Load saved config if exists
if (fs.existsSync(CONFIG_FILE)) {
  try {
    const loaded = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf-8"));
    agentConfig = { ...agentConfig, ...loaded };

    // Automatically upgrade stale prompts to include the newest Joshua Mujakari attributes and speed optimizations
    if (!agentConfig.systemPrompt || !agentConfig.systemPrompt.includes("joshuamujakari15@gmail.com")) {
      console.log("Upgrading system prompt with newest creator and support instructions.");
      agentConfig.systemPrompt = DEFAULT_SYSTEM_PROMPT;
      fs.writeFileSync(CONFIG_FILE, JSON.stringify(agentConfig, null, 2), "utf-8");
    }
  } catch (e) {
    console.error("Failed to load agent config, using defaults:", e);
  }
} else {
  // Save initial default configuration
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(agentConfig, null, 2), "utf-8");
}

// Load message logs if exists
let messageLogs: MessageLog[] = [];
if (fs.existsSync(LOGS_FILE)) {
  try {
    messageLogs = JSON.parse(fs.readFileSync(LOGS_FILE, "utf-8"));
  } catch (e) {
    console.error("Failed to load message logs, initializing empty:", e);
  }
}

function saveConfig() {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(agentConfig, null, 2), "utf-8");
}

function saveLogs() {
  fs.writeFileSync(LOGS_FILE, JSON.stringify(messageLogs, null, 2), "utf-8");
}

// Add logs with length capping
function addLog(senderName: string, senderNumber: string, incoming: string, response: string, status: "success" | "error" | "processing" = "success") {
  const log: MessageLog = {
    id: Math.random().toString(36).substring(2, 11),
    senderName,
    senderNumber,
    incomingText: incoming,
    outgoingResponse: response,
    status,
    timestamp: new Date().toLocaleTimeString(),
  };
  messageLogs.unshift(log);
  if (messageLogs.length > 100) {
    messageLogs = messageLogs.slice(0, 100);
  }
  saveLogs();
}

// Gemini integration
let aiClient: GoogleGenAI | null = null;
function getGemini(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is missing. Configure it in Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Fallback academic response builder for temporary model outages
function getFallbackAcademicResponse(text: string): string {
  const lower = text.toLowerCase();
  const creatorSub = "\n\n_Created by Joshua Mujakari_\n✉️ Support & Questions: joshuamujakari15@gmail.com";

  // Custom Cloudflare / Tutorial Fallback integration
  if (lower.includes("cloudflare") || lower.includes("claudfare") || lower.includes("dns") || lower.includes("proxy")) {
    return `*EduSync AI Cloudflare Integration Tutorial* ☁️

Here is a step-by-step guide to connect and host EduSync AI successfully behind Cloudflare's high-speed global proxy:

1. *Add Your Custom Domain to Cloudflare:*
   - Log into your Cloudflare dashboard, click *Add Site*, and configure your domain nameservers (NS) to point to Cloudflare.

2. *Create a DNS CNAME / A Record:*
   - Go to DNS Settings -> Records. Add a new *CNAME* pointing to your app's live origin server URL.
   - Set the *Proxy status* to *Proxied* (Orange Cloud icon 🟠) to enable worldwide caching, DDOS protection, and fast speed.

3. *SSL/TLS settings:*
   - Navigate to SSL/TLS in Cloudflare and set the encryption mode to *Full* or *Full (strict)*.
   - Avoid *Flexible SSL* to prevent redirects loop issues on origins returning HTTPS redirects.

4. *Header Compatibility:*
   - EduSync AI contains full HTTP header trust (\`trust proxy\`) configured properly to accept, parse, and log correct client visitor IPs mapped from \`cf-connecting-ip\` seamlessly!

Please try resending your message soon to test this directly under our live model instruction sets!${creatorSub}`;
  }

  if (lower.includes("tutorial") || lower.includes("guide") || lower.includes("walkthrough") || lower.includes("how-to") || lower.includes("how to")) {
    return `*EduSync AI General Tutorial & Academic Guide* 📚

If you want to pull academic concepts, tutorials, or customized notes, here is how you can use my prompt parameters:

1. *Code Tutorials:* Ask queries like "tutorial on Python recursion" or "explain how Rust borrowing keeps state safe".
2. *Math & Science Guides:* Ask "derive the quadratic equation step-by-step" or "how does entropy increase in thermodynamics".
3. *Creator Information:* Ask "who created you" or "tell me about Joshua Mujakari" for a specialized welcome message.

_To pull a tutorial, simply ask: "Show me a tutorial on [Topic]" or "Build a walkthrough about [Topic]"._

Please resend your tutorial query in a few moments to activate real-time generation!${creatorSub}`;
  }

  if (lower.includes("recursion") || lower.includes("recursive")) {
    return `*EduSync AI (Academic Fallback Mode)* 🦀\n\nI am currently experiencing incredibly high student traffic, but here is a simple guide on *Recursion*:\n\nRecursion is a programming concept where a function calls itself to solve a smaller piece of the same task. An elegant recursive routine always features two pillars:\n1. *Base Case:* The threshold condition that stops the function calling itself further.\n2. *Recursive Step:* The logic slice where the method calls itself to reduce processing.\n\n_Example of Factorial in Python:_\n\`\`\`python\ndef factorial(n):\n    if n <= 1: \n        return 1  # Base Case\n    return n * factorial(n - 1)  # Recursive Step\n\`\`\`\n\nPlease resend your query in 15 seconds to evaluate this under live instructions!${creatorSub}`;
  }

  if (lower.includes("entropy") || lower.includes("physics") || lower.includes("thermodynamics")) {
    return `*EduSync AI (Academic Fallback Mode)* 🔬\n\nI am currently experiencing extremely high student traffic, but here is a short guide on *Entropy*:\n\nEntropy is a physics metric describing randomness or molecular chaos in a system. The *Second Law of Thermodynamics* states that total entropy of any isolated system always increases naturally. Ordered configurations shift spontaneously into higher-disorder patterns!\n\nPlease try resending your message shortly so I can compose a tailored answer using our live classroom instructions!${creatorSub}`;
  }

  if (lower.includes("ownership") || lower.includes("rust") || lower.includes("borrow")) {
    return `*EduSync AI (Academic Fallback Mode)* 🦀\n\nI am currently experiencing extremely high query volumes, but here is a short card on *Rust Ownership & Borrowing*:\n\nRust implements modern safe memory mechanics using Ownership:\n1. Every value owns exactly one scope owner at a time.\n2. When that owner goes out of scope, Rust frees the allocation.\n\nYou can share immutable references (\`&T\`) to multiple places, or a single mutable reference (\`&mut T\`) exclusively!\n\nPlease try resending your query in a few moments!${creatorSub}`;
  }

  // Default elegant rate limiter notification
  return `*EduSync AI (Academic Service Update)* 🏫\n\nI received your query! However, my joshweb model is currently experiencing high demand. \n\nSpikes in demand are usually temporary. Please try resending your message or question in 10-15 seconds. I'm excited to help you learn!${creatorSub}`;
}

// Custom post-processor that modifies and filters final responses to students 
function postProcessResponse(rawText: string): string {
  let processed = rawText;

  // 1. Restricted word/string censor
  if (agentConfig.bannedWords && agentConfig.bannedWords.trim()) {
    const list = agentConfig.bannedWords.split(",")
      .map(w => w.trim())
      .filter(w => w.length > 0);
    for (const phrase of list) {
      if (phrase) {
        // Build regex that safely escapes characters and replaces matching words case-insensitively
        try {
          const safePhrase = phrase.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
          const regex = new RegExp(`\\b${safePhrase}\\b`, "gi");
          processed = processed.replace(regex, "[Censored Term]");
        } catch (e) {
          // Fallback simple replacement if regex compilation fails
          processed = processed.replace(phrase, "[Censored Term]");
        }
      }
    }
  }

  // 2. Custom header branding prepender
  if (agentConfig.customHeader && agentConfig.customHeader.trim()) {
    const header = agentConfig.customHeader.trim();
    if (!processed.startsWith(header)) {
      processed = `${header}\n\n${processed}`;
    }
  }

  // 3. Automated signature blocks
  if (agentConfig.enableAutoSignature) {
    const email = agentConfig.supportEmail || "joshuamujakari15@gmail.com";
    const signatureText = `\n\n✉️ Support & Questions: ${email}`;
    if (!processed.includes(email) && !processed.includes("Support & Questions")) {
      processed = `${processed}${signatureText}`;
    }
  }

  // 4. WhatsApp automatic line spacing and markdown formatting aesthetic corrector
  if (agentConfig.enableAutoCorrector) {
    // Compress extreme whitespace & triple newlines which make text look messy on chat frames
    processed = processed.replace(/\n{3,}/g, "\n\n");

    // Aesthetic upgrade: transform markdown # titles into clean whatsapp-friendly bullet lists
    processed = processed.split("\n").map(line => {
      const trimmed = line.trim();
      if (trimmed.startsWith("#") && !trimmed.includes("*")) {
        const cleanedTitle = trimmed.replace(/^#+\s*/, "");
        return `*${cleanedTitle}*`;
      }
      return line;
    }).join("\n");
  }

  return processed;
}

// Robust text generator with automatic retry mechanism for 503 / high demand errors
async function generateContentWithRetry(incomingText: string, retryCount = 0): Promise<string> {
  const maxRetries = 2;
  // Fall back to the extremely fast and highly available gemini-3.1-flash-lite on model overload
  const currentModel = retryCount > 0 ? "gemini-3.1-flash-lite" : agentConfig.modelName;

  // Dynamically inject tone constraints directly into active instructions so they take effect
  let activeSystemInstruction = agentConfig.systemPrompt;
  if (agentConfig.responseTone === "socratic") {
    activeSystemInstruction += "\n\nCRITICAL TEACHING CONSTRAINT: Socratic style is active! Never solve code or mathematical derivations directly for the student. Instead, reply in a super friendly way and guide them towards finding the answer themselves by posing logical secondary questions and offering micro-hints.";
  } else if (agentConfig.responseTone === "concise") {
    activeSystemInstruction += "\n\nCRITICAL FORMATTING CONSTRAINT: Concise style is active! Respond extremely briefly. Keep your response capped strictly within 2 to 4 bullet points or lines. Omit any long paragraphs or introductions.";
  } else if (agentConfig.responseTone === "academic_detailed") {
    activeSystemInstruction += "\n\nCRITICAL ACADEMIC CONSTRAINT: Comprehensive academic style is active! Provide fully developed lecture-style explanations, deep theoretical proofs/background, clear lists of vocabulary definitions, and robust multi-step real-world examples.";
  }

  try {
    const ai = getGemini();
    const response = await ai.models.generateContent({
      model: currentModel,
      contents: incomingText,
      config: {
        systemInstruction: activeSystemInstruction,
        temperature: agentConfig.temperature !== undefined ? agentConfig.temperature : 0.3,
        maxOutputTokens: agentConfig.maxOutputTokens !== undefined ? agentConfig.maxOutputTokens : 2048,
        topP: agentConfig.topP !== undefined ? agentConfig.topP : 0.95,
      },
    });
    return response.text || "I was unable to formulate a response. Please try asking again.";
  } catch (error: any) {
    const errorStr = (error.message || "").toLowerCase();
    const isTemporaryError = errorStr.includes("high demand") ||
      errorStr.includes("503") ||
      errorStr.includes("unavailable") ||
      errorStr.includes("429") ||
      errorStr.includes("resource_exhausted") ||
      errorStr.includes("spikes in demand");

    if (isTemporaryError && retryCount < maxRetries) {
      const waitTime = 1200 * (retryCount + 1);
      console.warn(`Gemini experiencing high demand on ${currentModel}. Retrying with gemini-3.1-flash-lite in ${waitTime}ms... (Attempt ${retryCount + 1}/${maxRetries})`);
      await delay(waitTime);
      return generateContentWithRetry(incomingText, retryCount + 1);
    }

    // Bubble up error to the primary handler to trigger the companion fallback text
    throw error;
  }
}

// WhatsApp Connection State
let sock: WASocket | null = null;
let currentStatus: WhatsAppStatus = WhatsAppStatus.DISCONNECTED;
let connectedUser: { id: string; name?: string; number?: string } | null = null;
let pairingCodePromise: { resolve: (code: string) => void; reject: (err: any) => void } | null = null;

// Initialize WhatsApp connection
async function startWhatsApp(phoneNumberToPair?: string) {
  try {
    currentStatus = WhatsAppStatus.CONNECTING;
    const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);

    const logger = pino({ level: "silent" });
    sock = makeWASocket({
      auth: state,
      printQRInTerminal: false,
      logger,
      browser: ["Ubuntu", "Chrome", "20.0.04"],
    });

    // Handle connection state updates
    sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (connection === "connecting") {
        currentStatus = WhatsAppStatus.CONNECTING;
      }

      if (connection === "open") {
        currentStatus = WhatsAppStatus.CONNECTED;
        const user = sock?.user;
        connectedUser = {
          id: user?.id || "",
          name: user?.name || "AI Agent",
          number: user?.id ? user.id.split("@")[0].split(":")[0] : "",
        };
        console.log("WhatsApp Connection opened successfully:", connectedUser);
      }

      if (connection === "close") {
        const statusCode = (lastDisconnect?.error as any)?.output?.statusCode;
        // Reconnect on any status except explicit local/remote logout
        const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
        currentStatus = WhatsAppStatus.DISCONNECTED;
        connectedUser = null;
        console.log(`WhatsApp Connection closed. StatusCode: ${statusCode || "unknown"}. Reconnecting: ${shouldReconnect}`);

        if (shouldReconnect) {
          // RestartRequired (515) requires immediate reconnection, other disconnects benefit from a slight backoff delay
          const retryTime = statusCode === DisconnectReason.restartRequired ? 1000 : 4000;
          console.log(`Auto-reconnecting WhatsApp core module in ${retryTime}ms...`);
          await delay(retryTime);
          startWhatsApp();
        } else {
          console.log("Explicit logout detected. Clearing out storage state.");
          if (fs.existsSync(AUTH_DIR)) {
            try {
              fs.rmSync(AUTH_DIR, { recursive: true, force: true });
            } catch (e) { }
          }
        }
      }
    });

    sock.ev.on("creds.update", saveCreds);

    // Auto-reply to student messages
    sock.ev.on("messages.upsert", async (m) => {
      const msg = m.messages[0];
      if (!msg.key.fromMe && m.type === "notify") {
        const senderJid = msg.key.remoteJid;

        if (!senderJid) return;

        // Strict Inbox Constraints: Only reply to individual direct messages.
        // Explicitly reject groups (@g.us), status updates (status@broadcast), or broadcast lists.
        const isDirectInbox = senderJid.endsWith("@s.whatsapp.net") || senderJid.endsWith("@c.us");
        if (!isDirectInbox || senderJid.includes("broadcast")) {
          // Ignore groups, statuses, and broadcast lists entirely
          return;
        }

        const senderNumber = senderJid.split("@")[0];
        const senderName = msg.pushName || "Student";

        // Extract plain text message content
        const incomingText = msg.message?.conversation ||
          msg.message?.extendedTextMessage?.text ||
          "";

        if (!incomingText) return;

        // Perform instant de-duplication check to prevent double-processing and guarantee ultra-fast response times
        const msgId = msg.key.id;
        if (msgId) {
          if (processedMsgCache.has(msgId)) {
            console.log(`[Deduplication Hub] Skipping duplicate message event ID: ${msgId}`);
            return;
          }
          processedMsgCache.add(msgId);
          if (processedMsgCache.size > 200) {
            const firstKey = processedMsgCache.values().next().value;
            if (firstKey) processedMsgCache.delete(firstKey);
          }
        }

        console.log(`Received WhatsApp message from ${senderName} (${senderNumber}): "${incomingText}"`);

        // Check if message is a group or broadcast, handle group messages but standard is direct messages
        // For groups, optionally trigger only when mentioned, but in personal chat let's always reply!
        try {
          // Send real-time typing indicator on WhatsApp to show immediate task active status
          try {
            await sock?.sendPresenceUpdate("composing", senderJid);
          } catch (pe) {
            // Non-critical, ignore if connection state transient
          }

          // Ask Gemini with automatic exponential retry
          let replyText = await generateContentWithRetry(incomingText);

          // Apply custom post-processing transformations to take immediate effect on replies
          replyText = postProcessResponse(replyText);

          // Clear typing indicator and dispatch message
          try {
            await sock?.sendPresenceUpdate("paused", senderJid);
          } catch (pe) { }

          // Send response back via WhatsApp
          await sock?.sendMessage(senderJid, { text: replyText });
          console.log(`Replied to ${senderName}: "${replyText}"`);

          // Add to logs
          addLog(senderName, senderNumber, incomingText, replyText, "success");
        } catch (error: any) {
          console.error("Error generating answer or replying on WhatsApp:", error);
          const errorMsg = error.message || "Unknown error";
          const isDemandError = errorMsg.toLowerCase().includes("high demand") ||
            errorMsg.toLowerCase().includes("503") ||
            errorMsg.toLowerCase().includes("unavailable") ||
            errorMsg.toLowerCase().includes("429") ||
            errorMsg.toLowerCase().includes("resource_exhausted") ||
            errorMsg.toLowerCase().includes("spikes in demand");

          let clientWarning = "Sorry, I am facing an internal error right now. Please try again later.";
          if (errorMsg.includes("GEMINI_API_KEY")) {
            clientWarning = "Sorry! My AI credentials are not fully configured yet in the admin dashboard. Please contact my administrator to configure the API Key.";
          } else if (isDemandError) {
            // Serve top-quality smart academic fallback content so students are never ignored
            clientWarning = getFallbackAcademicResponse(incomingText);
          }

          // Ensure fallbacks are also beautifully formatted, branded, and signed according to settings
          clientWarning = postProcessResponse(clientWarning);

          await sock?.sendMessage(senderJid, { text: clientWarning });
          addLog(senderName, senderNumber, incomingText, isDemandError ? clientWarning : `[Error]: ${errorMsg}`, isDemandError ? "success" : "error");
        }
      }
    });

    // Handle pairing code logic
    if (phoneNumberToPair) {
      // Force clean standard format (without '+' or spaces)
      const cleanPhone = phoneNumberToPair.replace(/[^0-9]/g, "");
      if (cleanPhone) {
        let code = "";
        let retryFetch = 0;
        while (retryFetch < 3) {
          await delay(4000); // Wait for socket setup to stabilize (slow servers need more time)
          try {
            code = await sock.requestPairingCode(cleanPhone);
            break;
          } catch (e: any) {
            retryFetch++;
            console.error("Retrying pairing code fetch... Attempt " + retryFetch, e);
          }
        }
        
        if (code && pairingCodePromise) {
          pairingCodePromise.resolve(code);
        } else if (pairingCodePromise) {
          pairingCodePromise.reject(new Error("Failed to fetch pairing code after multiple attempts. The server connection may be too slow."));
        }
        pairingCodePromise = null;
      }
    }

  } catch (error) {
    console.error("Error starting WhatsApp client:", error);
    currentStatus = WhatsAppStatus.DISCONNECTED;
    connectedUser = null;
  }
}

// Auto-boot WhatsApp if we already have authorization state from a previous run
if (fs.existsSync(path.join(AUTH_DIR, "creds.json"))) {
  console.log("Startup: Local WhatsApp credentials detected, booting WhatsApp client automatically...");
  startWhatsApp();
} else {
  console.log("Startup: No local WhatsApp credentials found, waiting for pairing request.");
}

// -----------------------------------------------------------------------------
// Robustness Upgrades: Passive Auto-Healer and Active Heartbeat Monitors
// -----------------------------------------------------------------------------

// Active Auto-Healer: Every 45 seconds, verify if credentials exist we are connected. If disconnected, self-restore the socket setup.
setInterval(() => {
  const credsExist = fs.existsSync(path.join(AUTH_DIR, "creds.json"));
  if (credsExist && currentStatus === WhatsAppStatus.DISCONNECTED) {
    console.log("[Auto-Healer Engine] Detected DISCONNECTED state with credentials active. Self-restoring WhatsApp client...");
    startWhatsApp();
  }
}, 45000);

// Keep-Alive Heartbeat: Periodically logs state to keep event loops warm and active
setInterval(() => {
  try {
    console.log(`[Keep-Alive Status] Heartbeat at: ${new Date().toLocaleTimeString()} | WhatsApp Connection state is: ${currentStatus}`);
  } catch (e) {
    console.error("[Keep-Alive Status] Issue displaying heartbeat:", e);
  }
}, 60000);

// REST Endpoints
app.get("/api/whatsapp/status", (req, res) => {
  res.json({
    status: currentStatus,
    user: connectedUser,
  });
});

app.post("/api/whatsapp/pair", async (req, res) => {
  const { phoneNumber } = req.body;
  if (!phoneNumber) {
    return res.status(400).json({ success: false, error: "Phone number is required." });
  }

  console.log(`Received pairing request for phone number: ${phoneNumber}`);

  try {
    // 1. If currently connected or starting, terminate previous instances
    if (sock) {
      try {
        sock.end(new Error("Starting new pairing process"));
      } catch (err) {
        console.error("Error ending previous socket:", err);
      }
      sock = null;
    }

    // 2. Erase previous credential files to make a clean start
    if (fs.existsSync(AUTH_DIR)) {
      try {
        fs.rmSync(AUTH_DIR, { recursive: true, force: true });
      } catch (e) {
        console.error("Error deleting older credentials directory:", e);
      }
    }

    // 3. Initiate new socket setup & listen for pairing output
    const codePromiseObj = new Promise<string>((resolve, reject) => {
      pairingCodePromise = { resolve, reject };
    });

    startWhatsApp(phoneNumber);

    const generatedCode = await codePromiseObj;
    res.json({ success: true, code: generatedCode });

  } catch (error: any) {
    console.error("Error in pairing endpoint:", error);
    res.json({ success: false, error: error.message || "Failed to initiate pairing code retrieval." });
  }
});

app.post("/api/whatsapp/disconnect", async (req, res) => {
  console.log("Disconnecting WhatsApp client and deleting local session...");
  try {
    if (sock) {
      try {
        sock.end(new Error("User disconnected manually"));
      } catch (e) { }
      sock = null;
    }
    if (fs.existsSync(AUTH_DIR)) {
      fs.rmSync(AUTH_DIR, { recursive: true, force: true });
    }
    currentStatus = WhatsAppStatus.DISCONNECTED;
    connectedUser = null;
    res.json({ success: true, message: "Logged out and deleted WhatsApp session local state." });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/whatsapp/restart", async (req, res) => {
  console.log("[Admin API] Manually triggering WhatsApp socket connection restart...");
  try {
    if (sock) {
      try {
        sock.end(new Error("Admin manual socket restart triggered"));
      } catch (e) { }
      sock = null;
    }
    currentStatus = WhatsAppStatus.CONNECTING;
    startWhatsApp();
    res.json({ success: true, message: "WhatsApp daemon socket connection restart initiated successfully." });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get("/api/agent/prompt", (req, res) => {
  res.json(agentConfig);
});

app.post("/api/agent/prompt", (req, res) => {
  const {
    systemPrompt,
    modelName,
    temperature,
    maxOutputTokens,
    supportEmail,
    creatorName,
    topP,
    responseTone,
    enableAutoSignature,
    customHeader,
    enableAutoCorrector,
    bannedWords
  } = req.body;

  if (systemPrompt !== undefined) {
    if (!systemPrompt.trim()) {
      return res.status(400).json({ error: "System prompt cannot be empty" });
    }
    agentConfig.systemPrompt = systemPrompt;
  }

  if (modelName !== undefined) agentConfig.modelName = modelName;
  if (temperature !== undefined) agentConfig.temperature = Number(temperature);
  if (maxOutputTokens !== undefined) agentConfig.maxOutputTokens = Number(maxOutputTokens);
  if (supportEmail !== undefined) agentConfig.supportEmail = supportEmail;
  if (creatorName !== undefined) agentConfig.creatorName = creatorName;
  if (topP !== undefined) agentConfig.topP = Number(topP);
  if (responseTone !== undefined) agentConfig.responseTone = responseTone;
  if (enableAutoSignature !== undefined) agentConfig.enableAutoSignature = Boolean(enableAutoSignature);
  if (customHeader !== undefined) agentConfig.customHeader = customHeader;
  if (enableAutoCorrector !== undefined) agentConfig.enableAutoCorrector = Boolean(enableAutoCorrector);
  if (bannedWords !== undefined) agentConfig.bannedWords = bannedWords;

  saveConfig();
  res.json({ success: true, config: agentConfig });
});

// Admin playground chat
app.post("/api/agent/chat", async (req, res) => {
  const { message } = req.body;
  if (!message) {
    return res.status(400).json({ error: "Message is required." });
  }

  try {
    let text = await generateContentWithRetry(message);
    text = postProcessResponse(text);
    res.json({ success: true, text });
  } catch (error: any) {
    console.error("Error in browser test chat:", error);
    const errorMsg = error.message || "Unknown error";
    const isDemandError = errorMsg.toLowerCase().includes("high demand") ||
      errorMsg.toLowerCase().includes("503") ||
      errorMsg.toLowerCase().includes("unavailable") ||
      errorMsg.toLowerCase().includes("429") ||
      errorMsg.toLowerCase().includes("resource_exhausted") ||
      errorMsg.toLowerCase().includes("spikes in demand");

    if (isDemandError) {
      // Return high quality fallback
      let fb = getFallbackAcademicResponse(message);
      fb = postProcessResponse(fb);
      res.json({ success: true, text: fb });
    } else {
      res.status(500).json({ error: errorMsg });
    }
  }
});

app.get("/api/activity-logs", (req, res) => {
  res.json({ logs: messageLogs });
});

app.post("/api/activity-logs/clear", (req, res) => {
  messageLogs = [];
  saveLogs();
  res.json({ success: true });
});

// Setup Vite Dev server / static files serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Setting up Vite Development Server middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Setting up production static file serving...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

startServer();

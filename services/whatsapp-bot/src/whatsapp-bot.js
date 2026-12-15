import makeWASocket, {
  DisconnectReason,
  downloadMediaMessage,
  fetchLatestBaileysVersion,
  getContentType,
  useMultiFileAuthState
} from "@whiskeysockets/baileys";
import { rm, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { Boom } from "@hapi/boom";
import pino from "pino";
import qrcode from "qrcode-terminal";
import { generateAiReply } from "./ai-client.js";
import { extractMessageText, shouldReplyToMessage, unwrapMessageContent } from "./message-filter.js";
import { buildAssistantInstructions } from "./academy-knowledge.js";

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const EXT_BY_MIME = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
  "audio/mpeg": "mp3",
  "video/mp4": "mp4",
  "application/pdf": "pdf"
};

function extFor(mime, fallback = "bin") {
  const clean = String(mime || "").split(";")[0].trim().toLowerCase();
  return EXT_BY_MIME[clean] || fallback;
}

function describeMessage(msg) {
  const m = unwrapMessageContent(msg?.message || {}) || {};
  const rawType = getContentType(m) || "unknown";
  // System/protocol payloads are not conversation messages - never store them.
  if (
    rawType === "protocolMessage" ||
    rawType === "senderKeyDistributionMessage" ||
    rawType === "messageContextInfo"
  ) {
    return null;
  }
  const content = m[rawType] || {};
  const map = {
    conversation: "text",
    extendedTextMessage: "text",
    imageMessage: "image",
    videoMessage: "video",
    ptvMessage: "video",
    audioMessage: "audio",
    documentMessage: "document",
    stickerMessage: "sticker",
    locationMessage: "location",
    contactMessage: "contact",
    contactsArrayMessage: "contact",
    reactionMessage: "reaction",
    buttonsResponseMessage: "text",
    listResponseMessage: "text",
    interactiveResponseMessage: "text",
    templateButtonReplyMessage: "text"
  };
  const type = map[rawType] || "other";
  let text = "";
  if (rawType === "conversation") text = m.conversation || "";
  else if (rawType === "extendedTextMessage") text = content.text || "";
  else if (rawType === "buttonsResponseMessage") text = content.selectedDisplayText || "";
  else if (rawType === "listResponseMessage") {
    text = content.singleSelectReply?.selectedRowId || content.title || content.description || "";
  } else if (rawType === "interactiveResponseMessage") {
    text = content.body?.text || content.nativeFlowResponseMessage?.name || "";
  } else if (rawType === "templateButtonReplyMessage") text = content.selectedDisplayText || "";
  else if (content.caption) text = content.caption;
  else if (type === "audio") text = content.ptt ? "Voice message" : "Audio";
  else if (type === "image") text = "Photo";
  else if (type === "video") text = "Video";
  else if (type === "document") text = content.fileName || "Document";
  else if (type === "sticker") text = "Sticker";
  else if (type === "location") text = content.name || "Location";
  else if (type === "reaction") text = content.text || "";
  else if (type === "text") text = "";
  else text = "";
  return {
    rawType,
    type,
    text,
    isMedia: ["image", "video", "audio", "document", "sticker"].includes(type),
    mime: content.mimetype || "",
    fileName: content.fileName || ""
  };
}

const EMOJI_RE = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu;

function cleanReplyText(raw) {
  let text = String(raw || "");
  // Headings -> plain lines (WhatsApp has no markdown headings).
  text = text.replace(/^#{1,6}\s+/gm, "");
  // No emojis anywhere in bot replies.
  text = text.replace(EMOJI_RE, "");
  return text.replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

function extractBookingBlock(raw) {
  const text = String(raw || "");
  const match = text.match(/```academy-booking\s*([\s\S]*?)```/i);
  if (!match) return { visible: text, booking: null };
  const visible = text.replace(match[0], "").trim();
  try {
    const parsed = JSON.parse(match[1].trim());
    if (parsed && typeof parsed === "object") return { visible, booking: parsed };
  } catch {
    // Malformed booking block - ignore it and keep the visible reply.
  }
  return { visible, booking: null };
}

/**
 * Starts the WhatsApp Business socket client, records every chat/message for
 * the web inbox, and answers incoming text messages with the AI assistant.
 * @param {object} config
 * @param {object} [botState] - optional dashboard status/log state
 * @param {object} [store] - persistent chat store (from createWhatsAppStore)
 * @returns {Promise<object>} control handle
 */
export async function startWhatsAppBot(config, botState, store, academySync = null) {
  const perChatQueues = new Map();
  const processedMessageIds = new Set();
  botState?.setAutoReply?.(config.autoReply !== false);
  const logger = pino({ level: "silent" });
  let currentSock = null;
  let shouldReconnect = true;

  const log = (level, msg) => {
    if (botState) botState.addLog(level, msg);
    else if (level === "error") console.error(msg);
    else console.log(msg);
  };

  const jidToNumber = (jid) => {
    const s = String(jid || "");
    if (s.endsWith("@g.us")) return s.replace(/@g\.us$/, "");
    return s.replace(/@s\.whatsapp\.net$/, "").replace(/@lid$/, "").replace(/@c\.us$/, "");
  };

  const numberToJid = (input) => {
    const raw = String(input || "").trim();
    if (!raw) return "";
    if (raw.includes("@")) return raw;
    const digits = raw.replace(/[^0-9]/g, "");
    if (!digits) return "";
    return `${digits}@s.whatsapp.net`;
  };

  function pnJidOf(key) {
    const candidates = [key?.remoteJidAlt, key?.participantAlt, key?.remoteJid, key?.participant];
    for (const c of candidates) {
      if (typeof c === "string" && c.endsWith("@s.whatsapp.net")) return c;
    }
    return "";
  }

  async function pnForLid(sock, lidJid) {
    const mapping = sock?.signalRepository?.lidMapping;
    const digits = String(lidJid || "").replace(/@lid$/, "");
    const tries = [mapping?.getPNForLID, mapping?.getNumberForLID];
    for (const fn of tries) {
      if (typeof fn !== "function") continue;
      try {
        const num = await fn.call(mapping, digits);
        if (num) {
          const pn = typeof num === "string" && num.includes("@") ? num : `${String(num).replace(/[^0-9]/g, "")}@s.whatsapp.net`;
          if (pn.endsWith("@s.whatsapp.net")) return pn;
        }
      } catch {
        // Best-effort.
      }
    }
    return "";
  }

  async function seedLidMappingsFromFiles() {
    if (!store?.setLidNumber) return;
    try {
      const entries = await readdir("auth_info_baileys");
      let seeded = 0;
      for (const name of entries) {
        const reverse = name.match(/^lid-mapping-(\d+)_reverse\.json$/);
        const forward = name.match(/^lid-mapping-(\d+)\.json$/);
        try {
          if (reverse) {
            const content = (await readFile(join("auth_info_baileys", name), "utf8")).trim().replace(/^"|"$/g, "").replace(/[^0-9]/g, "");
            if (content && store.setLidNumber(`${reverse[1]}@lid`, `${content}@s.whatsapp.net`)) seeded += 1;
          } else if (forward) {
            const content = (await readFile(join("auth_info_baileys", name), "utf8")).trim().replace(/^"|"$/g, "").replace(/[^0-9]/g, "");
            if (content && store.setLidNumber(`${content}@lid`, `${forward[1]}@s.whatsapp.net`)) seeded += 1;
          }
        } catch {
          // Best-effort per file.
        }
      }
      if (seeded) log("info", `[LID] Seeded ${seeded} number mapping(s) from session files`);
    } catch {
      // Auth dir may not exist yet (first pairing).
    }
  }

  async function resolveCanonicalJid(sock, msg) {
    const key = msg?.key || {};
    const remote = key.remoteJid || "";
    if (!remote) return "";
    const altPn = pnJidOf(key);
    if (altPn) {
      if (remote.endsWith("@lid")) store?.setLidNumber?.(remote, altPn);
      return altPn;
    }
    if (remote.endsWith("@lid")) {
      const pn = await pnForLid(sock, remote);
      if (pn) {
        store?.setLidNumber?.(remote, pn);
        return pn;
      }
    }
    return remote;
  }

  function dedupeKey(msg) {
    const key = msg?.key || {};
    return key.id ? `${key.remoteJid || ""}:${key.id}` : null;
  }

  function markProcessed(msg) {
    const key = dedupeKey(msg);
    if (!key) return;
    processedMessageIds.add(key);
    if (processedMessageIds.size > 800) {
      const oldest = processedMessageIds.values().next().value;
      processedMessageIds.delete(oldest);
    }
  }

  async function storeMedia(sock, msg, id, mime) {
    if (!store) return "";
    try {
      const buffer = await downloadMediaMessage(
        msg,
        "buffer",
        {},
        { logger, reuploadRequest: sock.updateMediaMessage }
      );
      if (!buffer) return "";
      const fileName = `${String(id || Date.now()).replace(/[^a-zA-Z0-9_-]/g, "")}.${extFor(mime)}`;
      store.saveMedia(fileName, buffer);
      return fileName;
    } catch (err) {
      log("error", `[MEDIA] Could not download media: ${err.message}`);
      return "";
    }
  }

  async function recordMessage(sock, msg, { download = false, read = false } = {}) {
    if (!store) return;
    const remoteJid = msg?.key?.remoteJid;
    if (!remoteJid || remoteJid === "status@broadcast" || remoteJid.endsWith("@newsletter")) return;
    const info = describeMessage(msg);
    if (!info || info.type === "reaction") return;
    const jid = await resolveCanonicalJid(sock, msg);
    const id = msg.key?.id || "";
    const fromMe = Boolean(msg.key?.fromMe);
    const rawTs = msg.messageTimestamp?.toNumber ? msg.messageTimestamp.toNumber() : Number(msg.messageTimestamp);
    const ts = (Number(rawTs) || Math.floor(Date.now() / 1000)) * 1000;
    let media = "";
    if (info.isMedia && download) {
      media = await storeMedia(sock, msg, id, info.mime);
    }
    store.addMessage({
      jid,
      id,
      fromMe,
      ts,
      type: info.type,
      text: info.text,
      sender: fromMe ? "You" : msg.pushName || "",
      pushName: !fromMe && msg.pushName ? msg.pushName : "",
      media,
      mediaMime: info.mime,
      fileName: info.fileName,
      read
    });
  }

  async function buildConversationContext(sock, msg, canonicalJid, userText) {
    const limit = Math.max(2, Number(config.maxHistoryMessages) || 20);
    let history = [];
    if (store) {
      const stored = store.getMessages(canonicalJid, limit + 1);
      const prior = stored.slice(0, Math.max(0, stored.length - 1)).slice(-limit);
      history = prior
        .filter((m) => String(m.text || "").trim())
        .map((m) => ({ role: m.fromMe ? "assistant" : "user", text: String(m.text) }));
    }
    let personContext = "";
    const phone = canonicalJid && canonicalJid.endsWith("@s.whatsapp.net")
      ? canonicalJid.replace(/@s\.whatsapp\.net$/, "")
      : jidToNumber(msg?.key?.remoteJid);
    if (academySync?.enabled && phone) {
      try {
        const person = await academySync.findPersonByPhone(phone);
        if (person) {
          personContext = "\n\nPERSON CONTEXT (only for THIS conversation - their own details, never share with anyone else): " + JSON.stringify(person);
        }
      } catch {
        personContext = "";
      }
    }
    let summaryContext = "";
    if (academySync?.enabled) {
      try {
        summaryContext = "\n\nACADEMY LIVE SUMMARY (counts only): " + await academySync.getSummaryForPrompt();
      } catch {
        summaryContext = "";
      }
    }
    const composedPrompt = [
      String(config.systemPrompt || ""),
      buildAssistantInstructions(),
      personContext,
      summaryContext,
    ].filter(Boolean).join("\n\n");
    return { history, composedPrompt };
  }

  async function notifyAdmins(sock, lines) {
    const numbers = Array.isArray(config.adminNotifyNumbers) ? config.adminNotifyNumbers : [];
    if (!numbers.length || !sock) return;
    const text = lines.filter(Boolean).join("\n");
    for (const number of numbers) {
      try {
        const jid = numberToJid(number);
        if (jid) await sock.sendMessage(jid, { text });
      } catch (err) {
        log("error", `[NOTIFY] Could not alert admin ${number}: ${err.message}`);
      }
    }
  }

  async function handleBooking(sock, booking, canonicalJid, remoteJid) {
    const phone = jidToNumber(canonicalJid) || "";
    const record = {
      name: String(booking.name || "").trim(),
      age: String(booking.age || "").trim(),
      course: String(booking.course || "").trim(),
      teacherPreference: String(booking.teacherPreference || "").trim(),
      date: String(booking.date || "").trim(),
      time: String(booking.time || "").trim(),
      country: String(booking.country || "").trim(),
      timezone: String(booking.timezone || "").trim(),
      plan: String(booking.plan || "").trim(),
      notes: String(booking.notes || "").trim(),
      contact: phone,
      whatsapp: phone,
      source: "WhatsApp Bot",
    };
    if (!record.name || !record.date) {
      log("error", "[BOOKING] Ignored booking block without name/date");
      return;
    }
    let saved = null;
    if (academySync?.enabled) {
      try {
        const res = await academySync.createLeadAndDemo(record, { note: "Booked on WhatsApp" });
        if (res?.ok) saved = res;
        else log("error", `[BOOKING] Academy save failed: ${res?.reason || "unknown"}`);
      } catch (err) {
        log("error", `[BOOKING] Academy save failed: ${err.message}`);
      }
    }
    if (!saved && store) {
      const pending = store.addPendingBooking(record);
      saved = { pending: true, demo: { id: pending.id } };
    }
    const demoLine = record.date
      ? `- Demo details: ${record.name}${record.course ? ` - ${record.course}` : ""} on ${record.date}${record.time ? ` at ${record.time} PKT` : ""}`
      : "";
    await notifyAdmins(sock, [
      "New demo booking on WhatsApp",
      demoLine,
      phone ? `- WhatsApp: ${phone}` : "",
      saved?.pending ? "Waiting in WhatsApp Bot pending bookings - add it to Demos from the website." : "Saved in Demos on the website.",
    ]);
    log("info", `[BOOKING] ${record.name} demo captured (${saved?.pending ? "pending" : "saved"})`);
  }

  async function handleIncomingMessage(sock, msg) {
    if (!shouldReplyToMessage(msg, { allowGroups: config.allowGroups })) {
      return;
    }
    if (botState?.getAutoReply && !botState.getAutoReply()) {
      return;
    }

    const remoteJid = msg.key.remoteJid;
    const text = extractMessageText(msg);
    if (!text) return;

    const dedupe = dedupeKey(msg);
    if (dedupe && processedMessageIds.has(dedupe)) return;
    markProcessed(msg);

    const canonicalJid = await resolveCanonicalJid(sock, msg);
    const queueJid = canonicalJid || remoteJid;
    const previousTask = perChatQueues.get(queueJid) || Promise.resolve();
    const currentTask = previousTask
      .then(async () => {
        log("info", `[IN] ${remoteJid}: ${text}`);
        await sock.sendPresenceUpdate("composing", remoteJid);

        if (config.replyDelayMs > 0) {
          await delay(config.replyDelayMs);
        }

        const { history, composedPrompt } = await buildConversationContext(sock, msg, queueJid, text);
        const requestConfig = { ...config, systemPrompt: composedPrompt };

        let reply = null;
        let lastError = null;
        for (let attempt = 0; attempt < 2 && !reply; attempt += 1) {
          try {
            reply = await generateAiReply({
              config: requestConfig,
              history,
              userMessage: text
            });
          } catch (err) {
            lastError = err;
            if (attempt === 0) await delay(1500);
          }
        }
        if (!reply) {
          throw lastError || new Error("AI reply failed");
        }

        const { visible, booking } = extractBookingBlock(reply);
        const cleanReply = cleanReplyText(visible);
        if (!cleanReply) return;

        const sent = await sock.sendMessage(remoteJid, { text: cleanReply }, { quoted: msg });
        await sock.sendPresenceUpdate("paused", remoteJid);
        log("info", `[OUT] ${remoteJid}: ${cleanReply}`);
        if (store) {
          store.addMessage({
            jid: queueJid,
            id: sent?.key?.id,
            fromMe: true,
            ts: Date.now(),
            type: "text",
            text: cleanReply,
            sender: "Bot",
            read: true
          });
        }
        if (booking) {
          await handleBooking(sock, booking, queueJid, remoteJid);
        }
      })
      .catch(async (err) => {
        log("error", `[ERROR] Failed replying to ${remoteJid}: ${err.message}`);
        try {
          await sock.sendMessage(remoteJid, {
            text: "Assalamu Alaikum, *SYB Hedayat Academy* ki team aapka message dekh rahi hai. Humari team jald hi aapko guide kar degi, InshaAllah."
          });
        } catch {
          // Ignore fallback send failures (socket may be closing).
        }
        try {
          await sock.sendPresenceUpdate("paused", remoteJid);
        } catch {
          // Ignore presence reset failures when socket is closing.
        }
      })
      .finally(() => {
        if (perChatQueues.get(queueJid) === currentTask) {
          perChatQueues.delete(queueJid);
        }
      });

    perChatQueues.set(queueJid, currentTask);
    await currentTask;
  }

  async function connect() {
    await seedLidMappingsFromFiles();
    const { state, saveCreds } = await useMultiFileAuthState("auth_info_baileys");
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
      version,
      auth: state,
      logger,
      printQRInTerminal: false,
      syncFullHistory: true,
      markOnlineOnConnect: false
    });
    currentSock = sock;
    botState?.setStatus("connecting", { qr: null, lastError: null });

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        log("info", "QR code received. Scan with WhatsApp Business -> Linked Devices.");
        console.log("\nScan this QR code with WhatsApp Business -> Linked Devices -> Link a Device:\n");
        qrcode.generate(qr, { small: true });
        if (botState) botState.setQr(qr);
      }

      if (connection === "open") {
        log("info", "WhatsApp Business AI bot is connected and listening for messages.");
        botState?.setStatus("connected", { qr: null, lastError: null });
        // Resolve phone numbers for chats still keyed by LID.
        (async () => {
          try {
            await seedLidMappingsFromFiles();
            if (!store?.listLidJids) return;
            for (const lidJid of store.listLidJids()) {
              const pn = await pnForLid(sock, lidJid);
              if (pn) store.setLidNumber(lidJid, pn);
            }
          } catch {
            // Best-effort.
          }
        })();
      }

      if (connection === "close") {
        const statusCode = new Boom(lastDisconnect?.error)?.output?.statusCode;
        const isLoggedOut = statusCode === DisconnectReason.loggedOut;

        if (isLoggedOut) {
          log("error", "Session logged out. Delete 'auth_info_baileys' and restart to scan a new QR code.");
          botState?.setStatus("logged_out", { qr: null, lastError: "Session logged out" });
          shouldReconnect = false;
          return;
        }

        const reason = lastDisconnect?.error?.message || "unknown";
        log("info", `Connection closed (${reason}). Reconnecting in 3 seconds...`);
        botState?.setStatus("disconnected", { lastError: reason });
        if (!shouldReconnect) return;
        setTimeout(() => {
          connect().catch((err) => {
            log("error", `Reconnect failed: ${err.message}`);
            botState?.setStatus("error", { lastError: err.message });
          });
        }, 3000);
      }
    });

    // Contacts and chat names (live + history sync).
    const applyContacts = (list) => {
      for (const c of list || []) {
        const name = c.name || c.verifiedName || c.notify || "";
        const pnJid = [c.phoneNumber, c.id].find((v) => typeof v === "string" && v.endsWith("@s.whatsapp.net")) || "";
        const lidJid = [c.lid, c.id].find((v) => typeof v === "string" && v.endsWith("@lid")) || "";
        if (lidJid && pnJid) store?.setLidNumber?.(lidJid, pnJid);
        if (pnJid && name) store?.setContactName(pnJid, name);
        if (c.id && name) store?.setContactName(c.id, name);
        if (lidJid && name) store?.setContactName(lidJid, name);
      }
    };
    sock.ev.on("contacts.upsert", applyContacts);
    sock.ev.on("contacts.update", applyContacts);
    sock.ev.on("groups.upsert", (groups) => {
      for (const g of groups || []) if (g.id && g.subject) store?.setContactName(g.id, g.subject);
    });
    sock.ev.on("groups.update", (groups) => {
      for (const g of groups || []) if (g.id && g.subject) store?.setContactName(g.id, g.subject);
    });

    sock.ev.on("messaging-history.set", async ({ chats, contacts, messages }) => {
      applyContacts(contacts);
      for (const c of chats || []) {
        const name = c.name || c.subject || "";
        const pnJid = [c.phoneNumber, c.id].find((v) => typeof v === "string" && v.endsWith("@s.whatsapp.net")) || "";
        const lidJid = [c.lid, c.id].find((v) => typeof v === "string" && v.endsWith("@lid")) || "";
        if (lidJid && pnJid) store?.setLidNumber?.(lidJid, pnJid);
        if (c.id && name) store?.setContactName(c.id, name);
      }
      let count = 0;
      for (const msg of messages || []) {
        if (msg.key?.remoteJid === "status@broadcast") continue;
        await recordMessage(sock, msg, { download: false, read: true });
        count += 1;
      }
      log("info", `[HISTORY] Synced ${count} old message(s) from phone`);
      store?.saveNow();
    });

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (!Array.isArray(messages)) return;

      for (const msg of messages) {
        if (!msg?.message || msg.key?.remoteJid === "status@broadcast") continue;
        // Live messages are downloaded (media) and unread; history is marked read.
        await recordMessage(sock, msg, { download: type === "notify", read: type !== "notify" });

        if (type !== "notify") continue;
        handleIncomingMessage(sock, msg);
      }
    });

    sock.ev.on("messages.update", (updates) => {
      for (const u of updates || []) {
        const jid = u.key?.remoteJid;
        const id = u.key?.id;
        const code = u.update?.status;
        if (!jid || !id || code == null) continue;
        const label = code >= 4 ? "read" : code >= 3 ? "delivered" : code >= 2 ? "sent" : "";
        if (label) store?.setMessageStatus(jid, id, label);
      }
    });
  }

  await connect();

  return {
    async logout() {
      shouldReconnect = false;
      try {
        if (currentSock) {
          await currentSock.logout();
        }
      } finally {
        botState?.setStatus("logged_out", { qr: null, lastError: "Logged out by user" });
      }
    },
    async sendMessage(jid, text) {
      if (!currentSock) throw new Error("WhatsApp is not connected yet.");
      if (botState?.getStatus?.() !== "connected") {
        throw new Error("WhatsApp is not connected. Scan the QR code first.");
      }
      const cleanText = String(text || "").trim();
      if (!cleanText) throw new Error("Message cannot be empty.");
      const sent = await currentSock.sendMessage(jid, { text: cleanText });
      if (store) {
        store.addMessage({
          jid,
          id: sent?.key?.id,
          fromMe: true,
          ts: Date.now(),
          type: "text",
          text: cleanText,
          sender: "You",
          read: true
        });
      }
      botState?.addLog("info", `[MANUAL OUT] ${jid}: ${cleanText}`);
      return { jid, sent: true };
    },
    async sendMedia(jid, { buffer, mimetype, fileName, caption }) {
      if (!currentSock) throw new Error("WhatsApp is not connected yet.");
      if (botState?.getStatus?.() !== "connected") {
        throw new Error("WhatsApp is not connected. Scan the QR code first.");
      }
      const mime = String(mimetype || "application/octet-stream");
      const payload = {};
      let type = "document";
      if (mime.startsWith("image/")) {
        type = "image";
        payload.image = buffer;
      } else if (mime.startsWith("video/")) {
        type = "video";
        payload.video = buffer;
      } else if (mime.startsWith("audio/")) {
        type = "audio";
        payload.audio = buffer;
        payload.mimetype = mime;
      } else {
        payload.document = buffer;
        payload.fileName = fileName || "file";
        payload.mimetype = mime;
      }
      if (caption) payload.caption = caption;
      const sent = await currentSock.sendMessage(jid, payload);
      if (store) {
        const savedName = `${String(sent?.key?.id || Date.now()).replace(/[^a-zA-Z0-9_-]/g, "")}.${extFor(mime)}`;
        try {
          store.saveMedia(savedName, buffer);
        } catch {
          // Ignore media save failures; message is still sent.
        }
        store.addMessage({
          jid,
          id: sent?.key?.id,
          fromMe: true,
          ts: Date.now(),
          type,
          text: caption || fileName || "",
          sender: "You",
          media: savedName,
          mediaMime: mime,
          fileName: fileName || "",
          read: true
        });
      }
      botState?.addLog("info", `[MANUAL OUT] ${jid}: sent ${type}`);
      return { jid, sent: true };
    },
    markRead(jid) {
      store?.markRead(jid);
      return { ok: true };
    },
    setAutoReply(enabled) {
      const value = Boolean(enabled);
      botState?.setAutoReply?.(value);
      log("info", `Auto-reply ${value ? "enabled" : "paused"}`);
      return { ok: true, autoReplyEnabled: value };
    },
    getAutoReply() {
      return botState?.getAutoReply ? botState.getAutoReply() : config.autoReply !== false;
    },
    async relink() {
      // Logs out and wipes the saved session, then reconnects so a fresh QR
      // appears. Scanning again triggers WhatsApp's full history sync.
      shouldReconnect = false;
      try {
        if (currentSock) await currentSock.logout();
      } catch {
        // Session may already be invalid.
      }
      try {
        currentSock?.end?.(undefined);
      } catch {
        // Ignore close errors.
      }
      await delay(1000);

      // auth_info_baileys is a Docker volume mount point, so only its
      // contents can be removed - never the directory itself.
      const authDir = "auth_info_baileys";
      for (let attempt = 0; attempt < 6; attempt += 1) {
        try {
          const entries = await readdir(authDir, { withFileTypes: true });
          if (!entries.length) break;
          for (const entry of entries) {
            await rm(join(authDir, entry.name), { recursive: true, force: true });
          }
        } catch (err) {
          log("error", `[RELINK] Could not clear session (attempt ${attempt + 1}): ${err.message}`);
        }
        await delay(800);
        const left = await readdir(authDir).catch(() => []);
        if (!left.length) break;
      }

      store?.reset?.();
      botState?.setStatus("connecting", { qr: null, lastError: null });
      shouldReconnect = true;
      connect().catch((err) => {
        log("error", `[RELINK] Reconnect failed: ${err.message}`);
        botState?.setStatus("error", { lastError: err.message });
      });
      return { ok: true, message: "Session cleared. Scan the new QR code to import chats." };
    },
    jidToNumber,
    numberToJid
  };
}

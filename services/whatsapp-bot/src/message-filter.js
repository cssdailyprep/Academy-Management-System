/**
 * Unwraps wrapper message types (disappearing/view-once/edited/document-with-
 * caption) down to the real content message, if any.
 */
export function unwrapMessageContent(content) {
  let current = content || null;
  for (let depth = 0; depth < 6 && current; depth += 1) {
    if (current.ephemeralMessage?.message) {
      current = current.ephemeralMessage.message;
    } else if (current.viewOnceMessage?.message) {
      current = current.viewOnceMessage.message;
    } else if (current.viewOnceMessageV2?.message) {
      current = current.viewOnceMessageV2.message;
    } else if (current.viewOnceMessageV2Extension?.message) {
      current = current.viewOnceMessageV2Extension.message;
    } else if (current.documentWithCaptionMessage?.message) {
      current = current.documentWithCaptionMessage.message;
    } else if (current.editedMessage?.message?.protocolMessage?.editedMessage) {
      current = current.editedMessage.message.protocolMessage.editedMessage;
    } else {
      break;
    }
  }
  return current;
}

/**
 * Extracts readable text or media caption from an incoming Baileys message.
 * Returns null when no text content is present.
 */
export function extractMessageText(msg) {
  const content = unwrapMessageContent(msg?.message);
  if (!content) return null;

  const rawText =
    content.conversation ??
    content.extendedTextMessage?.text ??
    content.imageMessage?.caption ??
    content.videoMessage?.caption ??
    content.documentMessage?.caption ??
    content.buttonsResponseMessage?.selectedDisplayText ??
    content.listResponseMessage?.singleSelectReply?.selectedRowId ??
    content.listResponseMessage?.title ??
    content.interactiveResponseMessage?.body?.text ??
    null;

  if (typeof rawText !== "string") return null;

  const trimmed = rawText.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Determines whether the bot should reply to an incoming WhatsApp message.
 * Ignores self-messages, status broadcasts, newsletters, empty payloads, and groups (unless enabled).
 */
export function shouldReplyToMessage(msg, { allowGroups = false } = {}) {
  if (!msg?.message) return false;
  if (msg.key?.fromMe) return false;

  const remoteJid = msg.key?.remoteJid;
  if (!remoteJid || typeof remoteJid !== "string") return false;
  if (remoteJid === "status@broadcast") return false;
  if (remoteJid.endsWith("@newsletter")) return false;
  if (remoteJid.endsWith("@g.us") && !allowGroups) return false;

  return extractMessageText(msg) !== null;
}

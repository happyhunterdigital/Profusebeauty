import { HttpsError, onCall, onRequest } from "firebase-functions/v2/https";
import { initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import * as crypto from "crypto";
import {
  formatCents,
  parseMoneyToCents,
  parseStoredTotalToCents,
  priceOrderDraft,
  type PricedOrder,
} from "./payfastPricing";

initializeApp();
const db = getFirestore();

// AI Beauty Assistant: see chatEndpoint.ts / knowledge.ts / deepseekService.ts
export { beautyChat } from "./chatEndpoint";
// Server-only booking email queue (clients cannot write to /mail)
export { queueBookingEmail } from "./bookingEmail";

// Headless CMS endpoints: Google reviews sync, Merchant feed, popup analytics.
export { syncGoogleReviews, googleMerchantFeed, recordPopupEvent } from "./cms";

const PAYFAST_LIVE_URL = "https://www.payfast.co.za/eng/process";
const PAYFAST_SANDBOX_URL = "https://sandbox.payfast.co.za/eng/process";

const PAYFAST_VALID_IPS = [
  "197.97.145.144",
  "41.74.179.194",
  "41.74.179.195",
  "41.74.179.198",
  "41.74.179.199",
  "41.74.179.200",
  "41.74.179.201",
  "41.74.179.202",
  "41.74.179.203",
  "41.74.179.204",
  "41.74.179.209",
  "41.74.179.210",
  "41.74.179.211",
  "41.74.179.212",
  "41.74.179.213",
  "41.74.179.214",
  "102.216.42.68",
  "196.6.247.130",
];

/**
 * SITE_DOMAIN is operator-supplied, so it arrives in whatever shape someone typed
 * into Cloud Secret Manager — "profusebeauty-682fb.web.app", "https://…/", even
 * "http://localhost:5173". Normalise it once so the redirect URLs are never
 * double-schemed ("https://https://…") or double-slashed.
 */
function normaliseSiteOrigin(rawDomain: string, isProduction: boolean): string {
  const trimmed = (rawDomain || "").trim().replace(/\/+$/, "");
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${isProduction ? "https" : "http"}://${trimmed}`;
}

/**
 * Only these destinations may be used after a payment. The client sends a path,
 * never a full URL, so a tampered request cannot turn Payfast's return_url into
 * an open redirect.
 */
const ALLOWED_AFTER_PAYMENT_PATHS: RegExp[] = [
  /^\/$/,
  /^\/cart\/?$/,
  /^\/christmas\/?$/,
  /^\/thanks(\?ref=[A-Za-z0-9_-]{1,64})?$/,
];

function safeRedirectPath(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const candidate = value.trim();
  if (candidate.length > 120) return fallback;
  if (!candidate.startsWith("/") || candidate.startsWith("//")) return fallback;
  return ALLOWED_AFTER_PAYMENT_PATHS.some((pattern) => pattern.test(candidate))
    ? candidate
    : fallback;
}

function validatePayfastSignature(pfData: Record<string, string>, passphrase: string): boolean {
  const receivedSignature = pfData.signature;
  if (!receivedSignature) return false;

  const keys = Object.keys(pfData).filter((k) => k !== "signature").sort();
  let paramString = "";
  for (const key of keys) {
    const val = pfData[key];
    if (val !== "" && val !== undefined && val !== null) {
      paramString += `${key}=${encodeURIComponent(String(val).trim()).replace(/%20/g, "+")}&`;
    }
  }
  paramString = paramString.slice(0, -1);
  if (passphrase) {
    paramString += `&passphrase=${encodeURIComponent(passphrase.trim()).replace(/%20/g, "+")}`;
  }

  const computedSignature = crypto.createHash("md5").update(paramString).digest("hex");
  return computedSignature === receivedSignature;
}

function buildOrderDocument(pricing: PricedOrder, userId?: string): Record<string, unknown> {
  const order: Record<string, unknown> = {
    status: "PENDING",
    currency: "ZAR",
    channel: pricing.channel,
    total: pricing.totalCents / 100,
    totalCents: pricing.totalCents,
    subtotalCents: pricing.subtotalCents,
    discountCents: pricing.discountCents,
    deliveryCents: pricing.deliveryCents,
    items: pricing.items.map((item) => ({
      ...(item.productId ? { productId: item.productId } : {}),
      ...(item.comboId ? { comboId: item.comboId } : {}),
      name: item.name,
      unitPriceCents: item.unitPriceCents,
      qty: item.qty,
      lineTotalCents: item.lineTotalCents,
    })),
    createdAt: FieldValue.serverTimestamp(),
  };
  if (pricing.promoCode) order.promoCode = pricing.promoCode;
  if (pricing.affiliateCode) order.affiliateCode = pricing.affiliateCode;
  if (pricing.fulfillment) order.fulfillment = pricing.fulfillment;
  if (pricing.orderRef) order.orderRef = pricing.orderRef;
  if (userId) order.userId = userId;
  return order;
}

function truncateText(value: string, maxLength: number): string {
  const trimmed = value.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return trimmed.slice(0, Math.max(0, maxLength - 1)).trimEnd() + "…";
}

function buildPayfastItemFields(
  orderId: string,
  storedOrder: Record<string, unknown>,
): { itemName: string; itemDescription: string } {
  const channel = storedOrder.channel === "christmas" ? "christmas" : "store";
  const storedItems = Array.isArray(storedOrder.items) ? storedOrder.items : [];
  const itemCount = storedItems.length;
  const defaultName =
    channel === "christmas"
      ? `Profuse Beauty Christmas Order ${orderId}`
      : `Profusebeauty Order (${itemCount} item${itemCount === 1 ? "" : "s"})`;

  const lines: string[] = [];
  for (const rawItem of storedItems.slice(0, 10)) {
    if (typeof rawItem !== "object" || rawItem === null) continue;
    const item = rawItem as Record<string, unknown>;
    const name = typeof item.name === "string" ? item.name.trim() : "";
    const qty = typeof item.qty === "number" && Number.isInteger(item.qty) ? item.qty : 0;
    if (name && qty > 0) lines.push(`${name} x${qty}`);
  }

  const description =
    lines.length > 0
      ? `${channel === "christmas" ? "Christmas order" : "Order"} ${orderId}: ${lines.join(", ")}`
      : `${channel === "christmas" ? "Christmas order" : "Order"} ${orderId}`;

  return {
    itemName: truncateText(defaultName, 100),
    itemDescription: truncateText(description, 240),
  };
}

function readExpectedCents(orderData: Record<string, unknown>): number | null {
  const totalCents = orderData.totalCents;
  if (typeof totalCents === "number" && Number.isSafeInteger(totalCents) && totalCents >= 0) {
    return totalCents;
  }
  return parseStoredTotalToCents(orderData.total);
}

/**
 * Callable function to price an order server-side and generate an MD5 signature
 * for Payfast checkout. Credentials are stored in Cloud Secret Manager, never in
 * source code. Client-supplied amounts, payment IDs and labels are ignored.
 */
export const generatePayfastSignature = onCall(
  {
    region: "us-central1",
    secrets: ["PAYFAST_MERCHANT_ID", "PAYFAST_MERCHANT_KEY", "PAYFAST_PASSPHRASE", "PAYFAST_ENV", "SITE_DOMAIN"],
  },
  async (request) => {
    const merchantId = process.env.PAYFAST_MERCHANT_ID;
    const merchantKey = process.env.PAYFAST_MERCHANT_KEY;
    const passphrase = process.env.PAYFAST_PASSPHRASE;
    const payfastEnv = (process.env.PAYFAST_ENV || "sandbox").toLowerCase();
    const siteDomain = process.env.SITE_DOMAIN || "localhost:5173";

    if (!merchantId || !merchantKey || !passphrase) {
      throw new HttpsError("internal", "Payment configuration is incomplete.");
    }

    const requestData: Record<string, unknown> =
      typeof request.data === "object" && request.data !== null
        ? (request.data as Record<string, unknown>)
        : {};
    const pricing = await priceOrderDraft(requestData.order, db);

    const isProduction = payfastEnv === "production";
    const notifyPath = `https://us-central1-${process.env.GCLOUD_PROJECT || ""}.cloudfunctions.net/payfastWebhook`;
    const siteOrigin = normaliseSiteOrigin(siteDomain, isProduction);
    const orderDocument = buildOrderDocument(pricing, request.auth?.uid);

    let orderId: string;
    let storedOrder: Record<string, unknown>;

    if (pricing.channel === "christmas" && pricing.orderRef) {
      orderId = pricing.orderRef;
      const orderRef = db.collection("orders").doc(orderId);
      storedOrder = await db.runTransaction(async (transaction) => {
        const snapshot = await transaction.get(orderRef);
        if (!snapshot.exists) {
          transaction.create(orderRef, orderDocument);
          return orderDocument;
        }
        const existing = snapshot.data() ?? {};
        const canReuse =
          existing.status === "PENDING" &&
          !existing.paidAt &&
          !existing.payfastReference &&
          typeof existing.totalCents === "number" &&
          Number.isSafeInteger(existing.totalCents) &&
          existing.totalCents >= 0 &&
          existing.totalCents === pricing.totalCents;
        if (!canReuse) {
          throw new HttpsError("failed-precondition", "Order reference cannot be reused.");
        }
        return existing;
      });
    } else {
      const orderRef = db.collection("orders").doc();
      orderId = orderRef.id;
      await orderRef.create(orderDocument);
      storedOrder = orderDocument;
    }

    const storedTotalCents = storedOrder.totalCents;
    if (
      typeof storedTotalCents !== "number" ||
      !Number.isSafeInteger(storedTotalCents) ||
      storedTotalCents <= 0
    ) {
      throw new HttpsError("failed-precondition", "Stored order total is invalid.");
    }

    const { itemName, itemDescription } = buildPayfastItemFields(orderId, storedOrder);
    const payload: Record<string, string> = {
      merchant_id: merchantId,
      merchant_key: merchantKey,
      // Shoppers land on the thank-you page (or the page they paid from), never on /admin.
      return_url: `${siteOrigin}${safeRedirectPath(requestData.returnPath, "/thanks")}`,
      cancel_url: `${siteOrigin}${safeRedirectPath(requestData.cancelPath, "/cart")}`,
      notify_url: notifyPath,
      m_payment_id: orderId,
      amount: formatCents(storedTotalCents),
      item_name: itemName,
      item_description: itemDescription,
    };

    let payloadString = "";
    for (const key in payload) {
      if (payload[key] !== "") {
        payloadString += `${key}=${encodeURIComponent(payload[key].trim()).replace(/%20/g, "+")}&`;
      }
    }
    payloadString += `passphrase=${encodeURIComponent(passphrase.trim()).replace(/%20/g, "+")}`;

    const signature = crypto.createHash("md5").update(payloadString).digest("hex");

    return {
      signature,
      payload,
      payfastUrl: isProduction ? PAYFAST_LIVE_URL : PAYFAST_SANDBOX_URL,
      orderId,
      totalCents: storedTotalCents,
    };
  });

/**
 * Webhook (ITN) to listen for silent Payfast notifications when a payment succeeds.
 * Implements full signature validation, IP checking, and pfValid verification.
 */
export const payfastWebhook = onRequest(
  {
    region: "us-central1",
    invoker: "public",
    secrets: ["PAYFAST_PASSPHRASE"],
  },
  async (req, res) => {
    const pfData: Record<string, string> = req.body;
    const passphrase = process.env.PAYFAST_PASSPHRASE || "";

    if (!pfData || Object.keys(pfData).length === 0) {
      res.status(400).send("Bad Request");
      return;
    }

    const clientIp = req.ip || req.connection.remoteAddress || "";
    const isKnownIp = PAYFAST_VALID_IPS.some((ip) => clientIp.includes(ip));

    if (!isKnownIp) {
      console.warn("Payfast webhook: rejected request from unknown IP:", clientIp);
      res.status(403).send("Forbidden");
      return;
    }

    if (!validatePayfastSignature(pfData, passphrase)) {
      console.warn("Payfast webhook: invalid signature from IP", clientIp);
      res.status(403).send("Invalid signature");
      return;
    }

    if (pfData.pfValid !== "true") {
      console.warn("Payfast webhook: pfValid is not true", pfData.pf_payment_id);
      res.status(400).send("Validation failed");
      return;
    }

    if (pfData.payment_status === "COMPLETE") {
      const rawOrderId = pfData.m_payment_id;
      const orderId = typeof rawOrderId === "string" ? rawOrderId.trim() : "";
      const receivedCents = parseMoneyToCents(pfData.amount_gross);

      if (
        !orderId ||
        !/^[A-Za-z0-9_-]{1,64}$/.test(orderId) ||
        receivedCents === null ||
        receivedCents <= 0
      ) {
        res.status(400).send("Invalid order data");
        return;
      }

      try {
        const outcome = await db.runTransaction(async (transaction) => {
          const orderRef = db.collection("orders").doc(orderId);
          const snapshot = await transaction.get(orderRef);

          if (!snapshot.exists) {
            console.warn(`Payfast webhook: order not found: order=${orderId}`);
            return { status: 400, message: "Order not found" };
          }

          const orderData = (snapshot.data() ?? {}) as Record<string, unknown>;
          if (orderData.paidAt || orderData.payfastReference) {
            return { status: 200, message: "Already processed" };
          }

          const expectedCents = readExpectedCents(orderData);
          if (expectedCents === null) {
            console.error(`Payfast webhook: stored total unavailable for order=${orderId}`);
            return { status: 400, message: "Order total unavailable" };
          }

          if (expectedCents !== receivedCents) {
            console.error(
              `Payfast webhook: amount mismatch for order=${orderId}, expected=${expectedCents}, received=${receivedCents}`,
            );
            return { status: 400, message: "Amount mismatch" };
          }

          transaction.update(orderRef, {
            status: "PAID",
            payfastReference: pfData.pf_payment_id || "",
            amountPaid: pfData.amount_gross,
            amountPaidCents: receivedCents,
            buyerEmail: pfData.email_address || "",
            paidAt: FieldValue.serverTimestamp(),
            webhookIp: clientIp,
            webhookValidated: true,
          });
          return { status: 200, message: "OK" };
        });

        if (outcome.status === 200) {
          console.log(`Payfast payment confirmed: order=${orderId}, ref=${pfData.pf_payment_id}, ip=${clientIp}`);
        }
        res.status(outcome.status).send(outcome.message);
        return;
      } catch (error) {
        console.error("Error updating order in Firestore:", error);
        res.status(500).send("Internal error");
        return;
      }
    }

    res.status(200).send("OK");
  });

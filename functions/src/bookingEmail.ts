import { HttpsError, onCall } from "firebase-functions/v2/https";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

const ADMIN_EMAIL = "info@profusebeauty.co.za";
const EVENT_DATE = "25 July 2026";
const BOOKING_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;
const EMAIL_PATTERN = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/;

type BookingKind = "booking" | "shadeMatchingBooking";

interface BookingRecord {
  kind: BookingKind;
  fullName: string;
  phone: string;
  time: string;
  locationName: string;
  city: string;
  availability: string;
  rawEmail: unknown;
}

const LOCATION_FALLBACKS: Record<string, { name: string; city: string }> = {
  edenvinne: { name: "Edenvinne Shopping Centre", city: "Pretoria" },
  menlyn: { name: "Menlyn Park Shopping Centre", city: "Pretoria" },
  randburg: { name: "Randburg Square Shopping Centre", city: "Johannesburg" },
  pretoria: { name: "Edenvinne, Menlyn Park Shopping Centre (Pretoria)", city: "Pretoria" },
  johannesburg: { name: "Randburg Square Shopping Centre (Johannesburg)", city: "Johannesburg" },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function normaliseCustomerEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const candidate = value.trim();
  if (!candidate || candidate.length > 254) return null;
  if (!EMAIL_PATTERN.test(candidate)) return null;
  return candidate;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildBookingRecord(kind: BookingKind, data: Record<string, unknown>): BookingRecord {
  const fullName = readString(data.fullName, 100);
  const phone = readString(data.phone, 30);
  const time = readString(data.time, 40);
  if (fullName.length < 2 || phone.length < 7 || !time) {
    throw new HttpsError("failed-precondition", "Booking record is missing required fields.");
  }

  const locationKey = readString(data.location, 40).toLowerCase();
  const fallback = LOCATION_FALLBACKS[locationKey];
  const locationName = readString(data.locationName, 160) || fallback?.name || "Profuse Beauty";
  const city = readString(data.city, 80) || fallback?.city || "";
  const availability = readString(data.availability, 120) || "Every day, 10:00am - 4:30pm";

  return {
    kind,
    fullName,
    phone,
    time,
    locationName,
    city,
    availability,
    rawEmail: data.email,
  };
}

function buildCustomerText(record: BookingRecord, email: string): string {
  const dateLine =
    record.kind === "booking"
      ? `Date: ${EVENT_DATE}`
      : `Available: ${record.availability}`;
  return [
    `Hi ${record.fullName},`,
    "",
    record.kind === "booking"
      ? "Your shade matching session has been confirmed."
      : "Your shade matching session has been reserved.",
    "",
    `Location: ${record.locationName}`,
    ...(record.city ? [`City: ${record.city}`] : []),
    dateLine,
    `Time: ${record.time}`,
    `Phone: ${record.phone}`,
    `Email: ${email}`,
    "",
    "See you there!",
    "",
    "Profuse Beauty",
    "info@profusebeauty.co.za",
    "https://profusebeauty.co.za",
  ].join("\n");
}

function buildCustomerHtml(record: BookingRecord, email: string): string {
  const name = escapeHtml(record.fullName);
  const locationName = escapeHtml(record.locationName);
  const city = escapeHtml(record.city);
  const time = escapeHtml(record.time);
  const phone = escapeHtml(record.phone);
  const safeEmail = escapeHtml(email);
  const dateLabel = escapeHtml(record.kind === "booking" ? EVENT_DATE : record.availability);
  const heading =
    record.kind === "booking" ? "Your Session is Confirmed" : "Your Shade Matching Session is Confirmed";
  const intro =
    record.kind === "booking"
      ? "We are so excited to welcome you to your personalised shade matching session! Below are your booking details. Please save this email for your records."
      : "Your shade matching session has been reserved. Below are your booking details. Please save this email for your records.";
  const dateRowLabel = record.kind === "booking" ? "DATE &amp; TIME" : "AVAILABLE";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>${heading} — Profuse Beauty</title>
</head>
<body style="margin:0;padding:0;background:#f9f5f0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9f5f0;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);max-width:600px;width:100%;">
          <tr>
            <td style="background:linear-gradient(135deg,#0a0a0a 0%,#1a1a1a 100%);padding:40px 48px;text-align:center;">
              <p style="margin:0 0 8px;font-size:11px;letter-spacing:4px;text-transform:uppercase;color:#C9A96E;">Profuse Beauty</p>
              <h1 style="margin:0;font-size:26px;font-weight:700;color:#ffffff;line-height:1.2;">${heading}</h1>
              <p style="margin:12px 0 0;font-size:14px;color:rgba(255,255,255,0.6);">Free HD Liquid Foundation Shade Matching</p>
            </td>
          </tr>
          <tr>
            <td style="padding:40px 48px;">
              <p style="margin:0 0 24px;font-size:16px;color:#333;line-height:1.6;">Hi <strong>${name}</strong>,</p>
              <p style="margin:0 0 28px;font-size:15px;color:#555;line-height:1.7;">${intro}</p>
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#faf7f2;border:1px solid #e8d9c0;border-radius:12px;overflow:hidden;margin-bottom:32px;">
                <tr>
                  <td style="padding:24px 28px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid #f0e8d8;">
                          <span style="font-size:12px;color:#999;display:block;margin-bottom:2px;">EVENT</span>
                          <span style="font-size:15px;font-weight:600;color:#0a0a0a;">HD Liquid Foundation Shade Matching</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid #f0e8d8;">
                          <span style="font-size:12px;color:#999;display:block;margin-bottom:2px;">${dateRowLabel}</span>
                          <span style="font-size:15px;font-weight:600;color:#0a0a0a;">${dateLabel}${record.kind === "booking" ? ` · ${time}` : ""}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid #f0e8d8;">
                          <span style="font-size:12px;color:#999;display:block;margin-bottom:2px;">LOCATION</span>
                          <span style="font-size:15px;font-weight:600;color:#0a0a0a;">${locationName}</span>
                          ${city ? `<span style="font-size:13px;color:#777;">${city}</span>` : ""}
                        </td>
                      </tr>
                      ${record.kind !== "booking" ? `<tr><td style="padding:8px 0;border-bottom:1px solid #f0e8d8;"><span style="font-size:12px;color:#999;display:block;margin-bottom:2px;">TIME</span><span style="font-size:15px;font-weight:600;color:#0a0a0a;">${time}</span></td></tr>` : ""}
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid #f0e8d8;">
                          <span style="font-size:12px;color:#999;display:block;margin-bottom:2px;">CONTACT</span>
                          <span style="font-size:15px;font-weight:600;color:#0a0a0a;">${phone}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;">
                          <span style="font-size:12px;color:#999;display:block;margin-bottom:2px;">EMAIL</span>
                          <span style="font-size:15px;font-weight:600;color:#0a0a0a;">${safeEmail}</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 28px;font-size:14px;color:#777;line-height:1.7;">Our beauty consultants will be ready for you. We recommend arriving 5 minutes early. No preparation needed — just come as you are!</p>
            </td>
          </tr>
          <tr>
            <td style="background:#0a0a0a;padding:24px 48px;text-align:center;">
              <p style="margin:0;font-size:11px;color:rgba(255,255,255,0.4);line-height:1.8;">
                © 2026 Profuse Beauty · Proudly formulated for South African skin tones<br/>
                Questions? <a href="mailto:info@profusebeauty.co.za" style="color:#C9A96E;text-decoration:none;">info@profusebeauty.co.za</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildAdminText(record: BookingRecord): string {
  return [
    "New Shade Matching Booking (no email provided)",
    "",
    `Name: ${record.fullName}`,
    `Phone: ${record.phone}`,
    `Location: ${record.locationName}${record.city ? ` (${record.city})` : ""}`,
    `Available: ${record.availability}`,
    `Time: ${record.time}`,
  ].join("\n");
}

function buildAdminHtml(record: BookingRecord): string {
  const rows: Array<[string, string]> = [
    ["Name", record.fullName],
    ["Phone", record.phone],
    ["Location", record.city ? `${record.locationName} (${record.city})` : record.locationName],
    ["Available", record.availability],
    ["Time", record.time],
  ];
  const tableRows = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #f0e8d8;font-size:14px;color:#555;"><strong>${escapeHtml(
          label,
        )}</strong></td><td style="padding:8px 0;border-bottom:1px solid #f0e8d8;font-size:14px;color:#0a0a0a;">${escapeHtml(
          value,
        )}</td></tr>`,
    )
    .join("");
  return `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#333;"><h2 style="color:#C9A96E;">New Shade Matching Booking</h2><p>No customer email was provided. Contact the customer directly.</p><table style="width:100%;border-collapse:collapse;">${tableRows}</table></div>`;
}

/**
 * Server-only queue for booking confirmation emails.
 * Clients can no longer write to /mail; this callable reads the stored booking
 * and builds every recipient and message field on the server.
 */
export const queueBookingEmail = onCall({ region: "us-central1" }, async (request) => {
  const payload: Record<string, unknown> = isRecord(request.data) ? request.data : {};
  const kind = payload.kind;
  const bookingId = payload.bookingId;

  if (kind !== "booking" && kind !== "shadeMatchingBooking") {
    throw new HttpsError("invalid-argument", "Invalid booking kind.");
  }
  if (typeof bookingId !== "string" || !BOOKING_ID_PATTERN.test(bookingId)) {
    throw new HttpsError("invalid-argument", "Invalid booking ID.");
  }

  const collectionName = kind === "booking" ? "bookings" : "shadeMatchingBookings";
  const snapshot = await getFirestore().collection(collectionName).doc(bookingId).get();
  if (!snapshot.exists) {
    throw new HttpsError("not-found", "Booking not found.");
  }

  const record = buildBookingRecord(kind, snapshot.data() ?? {});
  const customerEmail = normaliseCustomerEmail(record.rawEmail);

  const mailDoc: Record<string, unknown> = {
    from: ADMIN_EMAIL,
    replyTo: ADMIN_EMAIL,
    message: customerEmail
      ? {
          subject:
            kind === "booking"
              ? `Booking Confirmed: Your Shade Matching Session — ${EVENT_DATE}`
              : "Your Shade Matching Session is Confirmed!",
          html: buildCustomerHtml(record, customerEmail),
          text: buildCustomerText(record, customerEmail),
        }
      : {
          subject: "New Shade Matching Booking (no email provided)",
          html: buildAdminHtml(record),
          text: buildAdminText(record),
        },
    createdAt: FieldValue.serverTimestamp(),
  };

  if (customerEmail) {
    mailDoc.to = [customerEmail];
    mailDoc.bcc = [ADMIN_EMAIL];
  } else {
    mailDoc.to = [ADMIN_EMAIL];
  }

  const mailRef = getFirestore().collection("mail").doc(`booking-${kind}-${bookingId}`);
  try {
    await mailRef.create(mailDoc);
    return { queued: true, duplicate: false };
  } catch (error) {
    const code = (error as { code?: unknown }).code;
    if (code === 6 || code === "already-exists" || code === "ALREADY_EXISTS") {
      return { queued: true, duplicate: true };
    }
    throw error;
  }
});

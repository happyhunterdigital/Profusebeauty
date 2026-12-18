import { HttpsError, onCall, onRequest } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import { getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import * as crypto from "crypto";

if (!getApps().length) initializeApp();
const db = getFirestore();

/** Set with: firebase functions:secrets:set GOOGLE_PLACES_API_KEY */
const googlePlacesApiKey = defineSecret("GOOGLE_PLACES_API_KEY");

const SITE_ORIGIN = process.env.SITE_ORIGIN || "https://profusebeauty.co.za";

function requireAdmin(auth: { token?: Record<string, unknown> } | undefined): void {
  if (!auth || auth.token?.admin !== true) {
    throw new HttpsError("permission-denied", "Admin access required.");
  }
}

function escapeXml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Pulls Google Business Profile reviews through the Places API and caches
 * them in `google_reviews` for the storefront and the CMS.
 *
 * Required: the GOOGLE_PLACES_API_KEY secret and the business's Google Place
 * ID in cms_settings/store.googleBusinessProfileId.
 */
export const syncGoogleReviews = onCall({ secrets: [googlePlacesApiKey] }, async (request) => {
  requireAdmin(request.auth ?? undefined);

  const settings = await db.collection("cms_settings").doc("store").get();
  const placeId = settings.data()?.googleBusinessProfileId as string | undefined;
  const apiKey = googlePlacesApiKey.value();

  if (!placeId) {
    throw new HttpsError("failed-precondition", "Add your Google Place ID in Settings first.");
  }
  if (!apiKey) {
    throw new HttpsError("failed-precondition", "GOOGLE_PLACES_API_KEY is not configured on the server.");
  }

  const response = await fetch(
    `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?fields=displayName,rating,userRatingCount,reviews&key=${encodeURIComponent(apiKey)}`,
  );
  if (!response.ok) {
    const detail = await response.text();
    throw new HttpsError("internal", `Google Places API error (${response.status}): ${detail.slice(0, 300)}`);
  }

  const payload = (await response.json()) as {
    reviews?: {
      name?: string;
      rating?: number;
      text?: { text?: string };
      relativePublishTimeDescription?: string;
      authorAttribution?: { displayName?: string; photoUri?: string };
    }[];
    rating?: number;
    userRatingCount?: number;
  };

  const reviews = payload.reviews || [];
  const syncedAt = new Date().toISOString();
  const batch = db.batch();
  for (const review of reviews) {
    const author = review.authorAttribution?.displayName || "Google reviewer";
    const text = review.text?.text || "";
    const fingerprint = crypto
      .createHash("sha1")
      .update(`${author}|${review.relativePublishTimeDescription || ""}|${text}`)
      .digest("hex")
      .slice(0, 18);
    batch.set(
      db.collection("google_reviews").doc(fingerprint),
      {
        authorName: author,
        rating: Number(review.rating || 0),
        text,
        relativeTime: review.relativePublishTimeDescription || "",
        profilePhotoUrl: review.authorAttribution?.photoUri || "",
        syncedAt,
      },
      { merge: true },
    );
  }
  await batch.commit();
  await settings.ref.set(
    {
      googleRating: payload.rating ?? null,
      googleReviewCount: payload.userRatingCount ?? reviews.length,
      googleReviewsSyncedAt: syncedAt,
    },
    { merge: true },
  );

  return { imported: reviews.length, rating: payload.rating ?? null };
});

/**
 * Google Merchant Center product feed (RSS 2.0 + g: namespace).
 * Submit https://…cloudfunctions.net/googleMerchantFeed in Merchant Center.
 */
export const googleMerchantFeed = onRequest({ cors: true }, async (_request, response) => {
  const settings = await db.collection("cms_settings").doc("store").get();
  if (settings.data()?.merchantFeedEnabled === false) {
    response.status(503).send("Merchant feed disabled.");
    return;
  }

  const snapshot = await db.collection("products").get();
  type ProductData = Record<string, any> & { id: string };
  const items = snapshot.docs
    .map((doc): ProductData => ({ id: doc.id, ...(doc.data() as Record<string, any>) }))
    .filter((product) => (product.status ?? "published") === "published")
    .map((product) => {
      const price = Number(product.price || 0).toFixed(2);
      const link = `${SITE_ORIGIN}/?product=${encodeURIComponent(String(product.slug || product.id))}`;
      const image = product.image || `${SITE_ORIGIN}/favicon.ico`;
      const availability = product.inStock === false ? "out_of_stock" : "in stock";
      return `
    <item>
      <g:id>${escapeXml(product.id)}</g:id>
      <g:title>${escapeXml(product.name)}</g:title>
      <g:description>${escapeXml(product.desc || product.name)}</g:description>
      <g:link>${escapeXml(link)}</g:link>
      <g:image_link>${escapeXml(image)}</g:image_link>
      <g:availability>${escapeXml(availability)}</g:availability>
      <g:price>${price} ZAR</g:price>
      <g:brand>Profuse Beauty</g:brand>
      <g:condition>new</g:condition>
      <g:identifier_exists>no</g:identifier_exists>
      <g:product_type>${escapeXml(product.category || "Beauty")}</g:product_type>
      <g:google_product_category>Health &amp; Beauty &gt; Personal Care</g:google_product_category>
    </item>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Profuse Beauty</title>
    <link>${escapeXml(SITE_ORIGIN)}</link>
    <description>HD makeup for South African skin</description>${items}
  </channel>
</rss>`;

  response.set("Content-Type", "application/xml; charset=utf-8");
  response.set("Cache-Control", "public, max-age=900, s-maxage=900");
  response.status(200).send(xml);
});

/** Best-effort popup impression / click counters. */
export const recordPopupEvent = onCall(async (request) => {
  const { popupId, type } = (request.data || {}) as { popupId?: string; type?: string };
  if (!popupId || (type !== "impression" && type !== "click")) {
    throw new HttpsError("invalid-argument", "popupId and a valid type are required.");
  }
  const ref = db.collection("popups").doc(popupId);
  const snapshot = await ref.get();
  if (!snapshot.exists) throw new HttpsError("not-found", "Popup not found.");
  await ref.set(
    { [type === "impression" ? "impressions" : "clicks"]: FieldValue.increment(1) },
    { merge: true },
  );
  return { ok: true };
});

# Social Feed Setup Guide (Live Instagram 3×2 Grid & Post Embeds)

## 1. Live Instagram 3×2 Grid (`IG_ACCESS_TOKEN`)

The **Live from Instagram** section queries your latest 6 posts and Reels from the Instagram Graph API (`https://graph.instagram.com/me/media`) on the Express server (`GET /api/instagram/feed`), caches metadata for 15 minutes (`data/instagram-cache.json`), and re-hosts thumbnails in `public/uploads/instagram/` so images stay fast and reliable.

> **Requirement:** The `@prettymakeup_kigali` Instagram account must be a **Business** or **Creator** account (switch in Instagram app → Settings → Account type and tools).

1. **Create a Meta App**
   - Go to [developers.facebook.com](https://developers.facebook.com/) and log in.
   - Click **My Apps → Create App**, select **Other → Business**, and name it `Pretty Makeup Kigali Feed`.

2. **Add Instagram API with Instagram Login**
   - In the App Dashboard, find **Instagram** and click **Set up**.
   - Choose **API setup with Instagram login**.
   - Under **Business / Creator accounts**, add `@prettymakeup_kigali` with the **`instagram_business_basic`** permission.

3. **Generate a Long-Lived Access Token**
   - In **API setup with Instagram login → Generate access tokens**, authorize `@prettymakeup_kigali` and copy the generated token.
   - If you start with a short-lived token, exchange it once for a 60-day token:
     ```bash
     curl -G "https://graph.instagram.com/access_token" \
       -d "grant_type=ig_exchange_token" \
       -d "client_secret=YOUR_INSTAGRAM_APP_SECRET" \
       -d "access_token=SHORT_LIVED_TOKEN"
     ```

4. **Set the Server Secret**
   - Add `IG_ACCESS_TOKEN="..."` to your server `.env` or AI Studio Secrets panel (never expose this token in `VITE_*` client variables).
   - Restart the server or click **Refresh now** inside **Admin → Settings**.

---

## 2. Individual Instagram Post & Reel Embeds (`/api/instagram-oembed`)

Staff can also pin specific Instagram posts (`/p/...`), Reels (`/reel/...`), or profile cards directly from **Admin → Gallery → Embed Instagram Posts or Reels**.

- **Zero-config embed mode**: Renders via Instagram's official `embed.js` script (`instgrm.Embeds.process()`), requiring no extra keys.
- **Optional Meta oEmbed API enrichment**: Add `META_OEMBED_ACCESS_TOKEN` (your Meta App Access Token or Client Token) on the server so `GET /api/instagram-oembed` fetches `https://graph.facebook.com/v27.0/instagram_oembed?url=...&omitscript=true&maxwidth=420` server-side.

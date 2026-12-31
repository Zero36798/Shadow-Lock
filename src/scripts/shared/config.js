// Google sign-in configuration.
//
// 1) Chrome (and browsers that support chrome.identity.getAuthToken):
//    client ID + scopes live in manifest.json under "oauth2". The OAuth client
//    type there is "Chrome Extension". No redirect URI, no client secret.
//
// 2) Edge, Brave, Opera, Vivaldi, etc. (getAuthToken missing or unusable):
//    the code falls back to chrome.identity.launchWebAuthFlow, which needs a
//    SECOND OAuth client of type "Web application" whose Authorized redirect URI
//    is chrome.identity.getRedirectURL() (shown on the Calendar card). Paste that
//    client's ID below. Leave it empty if you only use Chrome.
const GOOGLE_WEB_CLIENT_ID = "877641803691-88s2mtfvvsobe1i5vaojlh4r5ph570m9.apps.googleusercontent.com";

// Mirrors manifest oauth2.client_id so the rest of the code can ask
// "is Google sign-in configured?".
const GOOGLE_DRIVE_CLIENT_ID =
  (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.getManifest &&
    (chrome.runtime.getManifest().oauth2 || {}).client_id) || "";

const GoogleAuth = (() => {
  const MODE_KEY = "googleAuthMode"; // "web" once the fallback has been used
  const WEB_KEY = "googleWebToken";
  const unsupportedRe = /not supported|unsupported|not signed in|sign.?in|browser signin|not available/i;
  const cancelRe = /did not approve|cancel|closed|denied|access_denied|dismissed/i;
  const manifestAuth = () => chrome.runtime.getManifest().oauth2 || {};

  function nativeToken(interactive) {
    return new Promise((resolve, reject) => {
      if (!chrome.identity || typeof chrome.identity.getAuthToken !== "function") {
        reject(new Error("getAuthToken is not supported in this browser"));
        return;
      }
      try {
        chrome.identity.getAuthToken({ interactive }, (r) => {
          const err = chrome.runtime.lastError;
          const t = typeof r === "string" ? r : r && r.token;
          if (err || !t) reject(new Error((err && err.message) || "auth-cancelled"));
          else resolve(t);
        });
      } catch (e) { reject(e); }
    });
  }

  async function webToken(interactive) {
    if (!GOOGLE_WEB_CLIENT_ID) throw new Error("no-web-client-id");
    const { [WEB_KEY]: cached } = await chrome.storage.local.get(WEB_KEY);
    if (cached && cached.expiresAt > Date.now() + 60000) return cached.access_token;
    const params = new URLSearchParams({
      client_id: GOOGLE_WEB_CLIENT_ID,
      response_type: "token",
      redirect_uri: chrome.identity.getRedirectURL(),
      scope: (manifestAuth().scopes || []).join(" "),
      include_granted_scopes: "true",
      prompt: interactive ? "consent" : "none"
    });
    const url = "https://accounts.google.com/o/oauth2/v2/auth?" + params.toString();
    const redirect = await new Promise((resolve, reject) => {
      chrome.identity.launchWebAuthFlow({ url, interactive }, (r) => {
        const err = chrome.runtime.lastError;
        if (err || !r) reject(new Error((err && err.message) || "auth-cancelled"));
        else resolve(r);
      });
    });
    const p = new URLSearchParams(new URL(redirect).hash.replace(/^#/, ""));
    const at = p.get("access_token");
    if (!at) throw new Error(p.get("error") || "no-access-token");
    const tok = { access_token: at, expiresAt: Date.now() + parseInt(p.get("expires_in") || "3600", 10) * 1000 };
    await chrome.storage.local.set({ [WEB_KEY]: tok });
    return at;
  }

  async function getToken(interactive) {
    const { [MODE_KEY]: mode } = await chrome.storage.local.get(MODE_KEY);
    if (mode === "web") return webToken(interactive);
    try {
      return await nativeToken(interactive);
    } catch (e) {
      const msg = String((e && e.message) || e);
      if (cancelRe.test(msg)) throw e;
      const unsupported = unsupportedRe.test(msg);
      if (!unsupported && !interactive) throw e;
      if (!GOOGLE_WEB_CLIENT_ID) throw new Error(unsupported ? "no-web-client-id" : msg);
      const t = await webToken(interactive);
      await chrome.storage.local.set({ [MODE_KEY]: "web" });
      return t;
    }
  }

  function dropToken(token) {
    return new Promise((resolve) => {
      chrome.storage.local.remove(WEB_KEY, () => {
        if (!token || !chrome.identity || typeof chrome.identity.removeCachedAuthToken !== "function") return resolve();
        try {
          chrome.identity.removeCachedAuthToken({ token }, () => { void chrome.runtime.lastError; resolve(); });
        } catch (e) { resolve(); }
      });
    });
  }

  async function signOut() {
    let t = null;
    try { t = await getToken(false); } catch (e) { /* not signed in */ }
    if (t) {
      try { await fetch("https://accounts.google.com/o/oauth2/revoke?token=" + encodeURIComponent(t)); } catch (e) { /* best effort */ }
      await dropToken(t);
    }
    await chrome.storage.local.remove([MODE_KEY, WEB_KEY]);
  }

  async function isSignedIn() {
    try { await getToken(false); return true; } catch (e) { return false; }
  }

  return { getToken, dropToken, signOut, isSignedIn, redirectUrl: () => chrome.identity.getRedirectURL() };
})();

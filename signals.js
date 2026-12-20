const SIGNALS_ENDPOINT = document.querySelector('meta[name="signals-endpoint"]')?.getAttribute("content")?.trim() || "https://signals.lknzmzd.xyz/subscribe";
const SIGNALS_BASE = document.querySelector('meta[name="signals-base"]')?.getAttribute("content")?.trim() || SIGNALS_ENDPOINT.replace(/\/subscribe\/?$/, "");
const UNSUBSCRIBE_ENDPOINT = `${SIGNALS_BASE}/unsubscribe`;
const SIGNALS_COUNT_ENDPOINT = `${SIGNALS_BASE}/count`;
const ADMIN_COUNTS_ENDPOINT = `${SIGNALS_BASE}/admin/counts`;
const ADMIN_EXPORT_ENDPOINT = `${SIGNALS_BASE}/admin/export`;
const ADMIN_EMAIL_STATUS_ENDPOINT = `${SIGNALS_BASE}/admin/email/status`;
const ADMIN_EMAIL_TEST_ENDPOINT = `${SIGNALS_BASE}/admin/email/test`;
const ADMIN_EMAIL_BROADCAST_ENDPOINT = `${SIGNALS_BASE}/admin/email/broadcast`;
const ADMIN_CAMPAIGNS_ENDPOINT = `${SIGNALS_BASE}/admin/campaigns`;
const SIGNALS_CONTACT_EMAIL = "ilkinazimzade@lknzmzd.com";


export function initSignals() {
  initSubscribeForm();
  initUnsubscribeForm();
  initAdminPanel();
  $("#adminForm")?.addEventListener("submit", event => event.preventDefault());
}

function $(selector) {return document.querySelector(selector);}
function escapeHtml(value="") {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
}

function initSubscribeForm() {
  const form = $("#subscribeForm");
  const output = $("#subscribeOutput");
  if (!form || !output) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const formData = new FormData(form);
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const interests = formData.getAll("interests").map(String);
    const honeypot = String(formData.get("company") || "").trim();
    const consent = formData.get("consent") === "yes";
    const submitButton = form.querySelector('button[type="submit"]');
    const originalButtonText = submitButton ? submitButton.textContent : "Subscribe to Signals";

    function setButtonLoading(isLoading) {
      if (!submitButton) return;
      submitButton.disabled = isLoading;
      submitButton.classList.toggle("is-loading", isLoading);
      submitButton.textContent = isLoading ? "Submitting..." : originalButtonText;
    }

    if (honeypot) {
      output.innerHTML = `<p class="form-error">Bot check failed. Submission ignored.</p>`;
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      output.innerHTML = `<p class="form-error">Invalid email format. Check the address and try again.</p>`;
      return;
    }

    if (!consent) {
      output.innerHTML = `<p class="form-error">Consent is required before storing this subscription request.</p>`;
      return;
    }

    const payload = {
      email,
      interests: interests.length ? interests : ["All Updates"],
      source: "lknzmzd.xyz/v2.7.1-signals",
      consent_version: "signals-v1",
      referrer: document.referrer || "direct",
      created_at: new Date().toISOString()
    };

    if (SIGNALS_ENDPOINT) {
      try {
        output.innerHTML = `<p class="form-pending">Activating signal subscription...</p>`;
        setButtonLoading(true);

        const response = await fetch(SIGNALS_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        const result = await response.json().catch(() => ({}));

        if (!response.ok || result.ok === false) {
          throw new Error(result.error || `Endpoint returned ${response.status}`);
        }

        const mode = result.mode || "subscribe";
        const duplicate = Boolean(result.duplicate);

        let title = "Signal access confirmed.";
        let detail = "Your subscription is active. A confirmation email has been sent — check your inbox, and if needed, your spam or promotions folder.";

        if (mode === "resubscribe") {
          title = "Signal access reactivated.";
          detail = "Your subscription is active again. A confirmation email has been sent — check your inbox, and if needed, your spam or promotions folder.";
        }

        if (duplicate || mode === "update") {
          title = "Subscription preferences updated.";
          detail = "This email was already subscribed, so the selected signal channels were updated. If you recently subscribed, check the confirmation email already sent to your inbox or spam/promotions folder.";
        }

        output.innerHTML = `
          <div class="form-success">
            <p><b>${escapeHtml(title)}</b> ${escapeHtml(detail)}</p>
            <div class="success-actions">
              <a href="./updates.html">Open Signals Archive</a>
              <a href="./index.html">Return to Gateway</a>
              <a href="./unsubscribe.html">Unsubscribe Control</a>
            </div>
          </div>
        `;

        form.reset();

        const allUpdates = form.querySelector('input[name="interests"][value="All Updates"]');
        if (allUpdates) allUpdates.checked = true;

        const consentBox = form.querySelector('input[name="consent"]');
        if (consentBox) consentBox.checked = false;

        return;
      } catch (error) {
        output.innerHTML = `
          <p class="form-error">
            Subscription endpoint failed: ${escapeHtml(error.message || "unknown error")}.
            Try again in a few minutes. If it still fails, contact ${escapeHtml(SIGNALS_CONTACT_EMAIL)}.
          </p>
        `;
      } finally {
        setButtonLoading(false);
      }
    }

    const existing = JSON.parse(localStorage.getItem("lknzmzd-signal-intake") || "[]");
    existing.push(payload);
    localStorage.setItem("lknzmzd-signal-intake", JSON.stringify(existing.slice(-25)));

    const subject = encodeURIComponent("LKNZMZD Signals subscription request");
    const body = encodeURIComponent(`Subscribe request\n\nEmail: ${payload.email}\nInterests: ${payload.interests.join(", ")}\nSource: ${payload.source}\nCreated: ${payload.created_at}`);
    const mailto = `mailto:${SIGNALS_CONTACT_EMAIL}?subject=${subject}&body=${body}`;

    output.innerHTML = `
      <p class="form-error"><b>Live intake is unavailable.</b> Use the fallback link below to send the subscription request manually.</p>
      <a class="module-link subscribe-mailto" href="${mailto}"><span>SEND SUBSCRIPTION REQUEST</span><span>→</span></a>
    `;
  });
}

function initUnsubscribeForm() {
  const form = $("#unsubscribeForm");
  const output = $("#unsubscribeOutput");
  if (!form || !output) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const token = String(formData.get("token") || "").trim();
    const submitButton = form.querySelector('button[type="submit"]');

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      output.innerHTML = `<p class="form-error">Invalid email format. Fix the input before sending unsubscribe request.</p>`;
      return;
    }

    try {
      output.innerHTML = `<p class="form-pending">Transmitting unsubscribe request...</p>`;
      if (submitButton) submitButton.disabled = true;
      const response = await fetch(UNSUBSCRIBE_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token, source: "lknzmzd.xyz/unsubscribe" })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.ok === false) throw new Error(result.error || `Endpoint returned ${response.status}`);
      output.innerHTML = `<p class="form-success"><b>Unsubscribe request accepted.</b> Status: <code>${escapeHtml(result.status || "unsubscribed")}</code>.</p>`;
      form.reset();
    } catch (error) {
      output.innerHTML = `<p class="form-error">Unsubscribe failed: ${escapeHtml(error.message || "unknown error")}. Email ${SIGNALS_CONTACT_EMAIL} if the issue continues.</p>`;
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });
}

function initAdminPanel() {
  const form = $("#adminForm");
  const output = $("#adminOutput");
  const countsBtn = $("#adminLoadCounts");
  const csvBtn = $("#adminExportCsv");
  const jsonBtn = $("#adminExportJson");
  const emailStatusBtn = $("#adminEmailStatus");
  const sendTestBtn = $("#adminSendTest");
  const sendBroadcastBtn = $("#adminSendBroadcast");
  const campaignsBtn = $("#adminLoadCampaigns");
  if (!form || !output) return;

  const getForm = () => new FormData(form);
  const getToken = () => String(getForm().get("adminToken") || "").trim();
  const headers = () => ({ Authorization: `Bearer ${getToken()}` });
  const jsonHeaders = () => ({ ...headers(), "Content-Type": "application/json" });

  async function requireToken() {
    if (!getToken()) throw new Error("Admin token is required.");
  }

  function getEmailPayload(mode = "test") {
    const data = getForm();
    return {
      to: String(data.get("testTo") || "").trim(),
      subject: String(data.get("emailSubject") || "").trim(),
      title: String(data.get("emailTitle") || "").trim(),
      preheader: String(data.get("emailPreheader") || "").trim(),
      body_text: String(data.get("emailBody") || "").trim(),
      cta_url: String(data.get("ctaUrl") || "https://lknzmzd.xyz/updates.html").trim(),
      cta_label: String(data.get("ctaLabel") || "Open Signals Feed").trim(),
      limit: Number(data.get("broadcastLimit") || 50),
      confirm: mode === "broadcast" ? String(data.get("broadcastConfirm") || "").trim() : undefined,
      status: "active"
    };
  }

  countsBtn?.addEventListener("click", async () => {
    try {
      await requireToken();
      output.innerHTML = `<p class="form-pending">Loading subscriber counts...</p>`;
      const response = await fetch(ADMIN_COUNTS_ENDPOINT, { headers: headers() });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.ok === false) throw new Error(result.error || `Endpoint returned ${response.status}`);
      const counts = result.counts || {};
      output.innerHTML = `
        <div class="admin-count-grid">
          <div><span>ACTIVE</span><strong>${Number(counts.active || 0)}</strong></div>
          <div><span>UNSUB</span><strong>${Number(counts.unsubscribed || 0)}</strong></div>
          <div><span>BOUNCED</span><strong>${Number(counts.bounced || 0)}</strong></div>
          <div><span>TOTAL</span><strong>${Number(counts.total || 0)}</strong></div>
        </div>
        <p class="form-note">Generated: ${escapeHtml(result.generated_at || new Date().toISOString())}</p>
      `;
    } catch (error) {
      output.innerHTML = `<p class="form-error">Admin count failed: ${escapeHtml(error.message || "unknown error")}</p>`;
    }
  });

  csvBtn?.addEventListener("click", async () => {
    try {
      await requireToken();
      output.innerHTML = `<p class="form-pending">Preparing CSV export...</p>`;
      const response = await fetch(`${ADMIN_EXPORT_ENDPOINT}?format=csv&status=active`, { headers: headers() });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || `Endpoint returned ${response.status}`);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `lknzmzd-signals-active-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.append(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      output.innerHTML = `<p class="form-success"><b>CSV export generated.</b> Active subscriber file downloaded.</p>`;
    } catch (error) {
      output.innerHTML = `<p class="form-error">CSV export failed: ${escapeHtml(error.message || "unknown error")}</p>`;
    }
  });

  jsonBtn?.addEventListener("click", async () => {
    try {
      await requireToken();
      output.innerHTML = `<p class="form-pending">Loading JSON preview...</p>`;
      const response = await fetch(`${ADMIN_EXPORT_ENDPOINT}?format=json&status=all`, { headers: headers() });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.ok === false) throw new Error(result.error || `Endpoint returned ${response.status}`);
      output.innerHTML = `<pre class="admin-json">${escapeHtml(JSON.stringify(result, null, 2))}</pre>`;
    } catch (error) {
      output.innerHTML = `<p class="form-error">JSON preview failed: ${escapeHtml(error.message || "unknown error")}</p>`;
    }
  });

  emailStatusBtn?.addEventListener("click", async () => {
    try {
      await requireToken();
      output.innerHTML = `<p class="form-pending">Checking email provider configuration...</p>`;
      const response = await fetch(ADMIN_EMAIL_STATUS_ENDPOINT, { headers: headers() });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.ok === false) throw new Error(result.error || `Endpoint returned ${response.status}`);
      output.innerHTML = `
        <div class="email-status-grid">
          <div><span>PROVIDER</span><strong>${escapeHtml(result.provider || "unknown")}</strong></div>
          <div><span>SENDING</span><strong>${result.sending_enabled ? "ENABLED" : "DISABLED"}</strong></div>
          <div><span>DRY RUN</span><strong>${result.dry_run ? "YES" : "NO"}</strong></div>
          <div><span>RESEND KEY</span><strong>${result.resend_configured ? "SET" : "MISSING"}</strong></div>
        </div>
        <p class="form-note">Public base: <code>${escapeHtml(result.public_base || SIGNALS_BASE)}</code></p>
      `;
    } catch (error) {
      output.innerHTML = `<p class="form-error">Email status failed: ${escapeHtml(error.message || "unknown error")}</p>`;
    }
  });

  sendTestBtn?.addEventListener("click", async () => {
    try {
      await requireToken();
      const payload = getEmailPayload("test");
      if (!/^\S+@\S+\.\S+$/.test(payload.to)) throw new Error("Valid test recipient is required.");
      output.innerHTML = `<p class="form-pending">Sending test email...</p>`;
      const response = await fetch(ADMIN_EMAIL_TEST_ENDPOINT, {
        method: "POST",
        headers: jsonHeaders(),
        body: JSON.stringify(payload)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.ok === false) throw new Error(result.error || `Endpoint returned ${response.status}`);
      output.innerHTML = `<p class="form-success"><b>Test email ${escapeHtml(result.mode || "sent")}.</b> Campaign: <code>${escapeHtml(result.campaign_id || "n/a")}</code></p>`;
    } catch (error) {
      output.innerHTML = `<p class="form-error">Test send failed: ${escapeHtml(error.message || "unknown error")}</p>`;
    }
  });

  sendBroadcastBtn?.addEventListener("click", async () => {
    try {
      await requireToken();
      const payload = getEmailPayload("broadcast");
      if (payload.confirm !== "SEND_LKNZMZD_SIGNAL") throw new Error("Broadcast confirmation phrase must be SEND_LKNZMZD_SIGNAL.");
      output.innerHTML = `<p class="form-pending">Broadcast request accepted. Sending to active subscribers...</p>`;
      const response = await fetch(ADMIN_EMAIL_BROADCAST_ENDPOINT, {
        method: "POST",
        headers: jsonHeaders(),
        body: JSON.stringify(payload)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.ok === false) throw new Error(result.error || `Endpoint returned ${response.status}`);
      output.innerHTML = `<p class="form-success"><b>Broadcast ${escapeHtml(result.mode || "completed")}.</b> Target: ${Number(result.target_count || 0)}, sent: ${Number(result.sent_count || 0)}, failed: ${Number(result.failed_count || 0)}. Campaign: <code>${escapeHtml(result.campaign_id || "n/a")}</code></p>`;
    } catch (error) {
      output.innerHTML = `<p class="form-error">Broadcast failed: ${escapeHtml(error.message || "unknown error")}</p>`;
    }
  });

  campaignsBtn?.addEventListener("click", async () => {
    try {
      await requireToken();
      output.innerHTML = `<p class="form-pending">Loading campaign logs...</p>`;
      const response = await fetch(`${ADMIN_CAMPAIGNS_ENDPOINT}?limit=20`, { headers: headers() });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.ok === false) throw new Error(result.error || `Endpoint returned ${response.status}`);
      output.innerHTML = `<pre class="admin-json">${escapeHtml(JSON.stringify(result, null, 2))}</pre>`;
    } catch (error) {
      output.innerHTML = `<p class="form-error">Campaign fetch failed: ${escapeHtml(error.message || "unknown error")}</p>`;
    }
  });
}

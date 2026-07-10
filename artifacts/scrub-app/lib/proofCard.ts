import { ExifField } from "@/context/ScrubContext";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fieldRow(field: ExifField, isHidden: boolean): string {
  const isPurgedSensitive = field.isSensitive;
  const statusColor = isPurgedSensitive ? "#00875A" : "#888";
  const statusText = isPurgedSensitive ? "✓ Purged" : escapeHtml(field.value);
  const labelColor = isHidden && isPurgedSensitive ? "#C05800" : "#333";
  const bg = isHidden ? "#FFF9F4" : "white";
  return `<tr style="background:${bg};">
    <td style="padding:9px 14px;border-bottom:1px solid #EAEAEA;color:${labelColor};font-size:13px;">${escapeHtml(field.label)}</td>
    <td style="padding:9px 14px;border-bottom:1px solid #EAEAEA;color:${statusColor};font-size:13px;font-weight:600;text-align:right;">${statusText}</td>
  </tr>`;
}

export function generateProofCardHtml(
  exifFields: ExifField[],
  fileName: string | undefined,
  cleanedAt: Date
): string {
  const primaryFields = exifFields.filter((f) => !f.isHidden);
  const hiddenFields = exifFields.filter((f) => f.isHidden);
  const purgedCount = exifFields.filter((f) => f.isSensitive).length;
  const dateStr = cleanedAt.toLocaleString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const primaryRows = primaryFields.map((f) => fieldRow(f, false)).join("");
  const hiddenSection =
    hiddenFields.length > 0
      ? `<div style="margin-top:20px;">
          <div style="background:#FFF3E8;border-left:3px solid #FF8C00;padding:8px 14px;margin-bottom:0px;border-radius:4px 4px 0 0;">
            <span style="color:#C05800;font-size:11px;font-weight:700;letter-spacing:0.5px;text-transform:uppercase;">
              ⚠ Additional Hidden Fields (${hiddenFields.length})
            </span>
          </div>
          <table style="width:100%;border-collapse:collapse;border:1px solid #EAEAEA;border-top:none;border-radius:0 0 8px 8px;overflow:hidden;">
            ${hiddenFields.map((f) => fieldRow(f, true)).join("")}
          </table>
        </div>`
      : "";

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: #F4F6FA;
      padding: 24px;
      min-height: 100vh;
    }
    .card {
      max-width: 540px;
      margin: 0 auto;
      background: white;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 4px 24px rgba(0,0,0,0.10);
    }
    .header {
      background: linear-gradient(135deg, #00D4AA, #00875A);
      padding: 24px 24px 20px;
    }
    .logo {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 14px;
    }
    .shield {
      width: 36px;
      height: 36px;
      background: rgba(255,255,255,0.2);
      border-radius: 9px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
    }
    .logo-text {
      color: white;
      font-size: 16px;
      font-weight: 800;
      letter-spacing: 2px;
    }
    .cert-title {
      color: white;
      font-size: 22px;
      font-weight: 700;
      margin-bottom: 4px;
    }
    .cert-sub {
      color: rgba(255,255,255,0.75);
      font-size: 12px;
      letter-spacing: 0.3px;
    }
    .meta-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 20px;
      border-bottom: 1px solid #F0F0F5;
      font-size: 13px;
    }
    .meta-label { color: #888; }
    .meta-value { color: #222; font-weight: 600; }
    .section-label {
      padding: 10px 14px 6px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.7px;
      text-transform: uppercase;
      color: #AAA;
      background: #F8F8FB;
      border-bottom: 1px solid #EAEAEA;
    }
    .badge {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      background: #E8FBF5;
      border: 1.5px solid #00D4AA;
      border-radius: 8px;
      padding: 12px 20px;
      margin: 20px;
    }
    .badge-text {
      color: #00875A;
      font-size: 14px;
      font-weight: 700;
      letter-spacing: 0.3px;
    }
    .footer {
      padding: 12px 20px 16px;
      text-align: center;
      font-size: 10px;
      color: #BBB;
      border-top: 1px solid #F0F0F5;
    }
    table { width: 100%; border-collapse: collapse; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo">
        <div class="shield">🛡</div>
        <span class="logo-text">SCRUB</span>
      </div>
      <div class="cert-title">Privacy Purge Certificate</div>
      <div class="cert-sub">Metadata has been permanently stripped from this file</div>
    </div>

    <div class="meta-row">
      <span class="meta-label">File</span>
      <span class="meta-value">${escapeHtml(fileName ?? "Photo")}</span>
    </div>
    <div class="meta-row">
      <span class="meta-label">Cleaned</span>
      <span class="meta-value">${dateStr}</span>
    </div>
    <div class="meta-row">
      <span class="meta-label">Fields Removed</span>
      <span class="meta-value" style="color:#00875A;">${purgedCount} sensitive field${purgedCount !== 1 ? "s" : ""}</span>
    </div>

    <div style="margin-top:12px;">
      <div class="section-label">Primary Metadata</div>
      <table>
        ${primaryRows}
      </table>
    </div>

    ${hiddenSection}

    <div class="badge">
      <span style="font-size:18px;">✅</span>
      <span class="badge-text">${purgedCount} metadata field${purgedCount !== 1 ? "s" : ""} permanently removed</span>
    </div>

    <div class="footer">
      Generated by Scrub: Privacy Guard · ${dateStr}
    </div>
  </div>
</body>
</html>`;
}

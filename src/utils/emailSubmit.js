// ============================================================================
// Email Submission Configuration
// Paste your Formspree endpoint URL below so every submitted form (including
// uploaded files and the drawn/typed signature PNG) arrives in your inbox.
//
// Example (Formspree — free, hides your email, supports file uploads):
//   export const EMAIL_ENDPOINT = 'https://formspree.io/f/YOUR_FORM_ID';
//
// Example (FormSubmit — no signup, email visible in source):
//   export const EMAIL_ENDPOINT = 'https://formsubmit.co/ajax/you@example.com';
// ============================================================================

export const EMAIL_ENDPOINT = '';

function dataUrlToBlob(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
    return null;
  }
  const [header, base64] = dataUrl.split(',');
  if (!base64) return null;
  const mimeMatch = header.match(/data:([^;]+);base64/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

function humanizeKey(key) {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (ch) => ch.toUpperCase())
    .trim();
}

export async function submitFormToEmail({
  endpoint = EMAIL_ENDPOINT,
  data,
  files = {},
}) {
  const trimmed = (endpoint || '').trim();
  if (!trimmed) {
    return { ok: true, mode: 'local' };
  }

  const formData = new FormData();
  formData.append(
    '_subject',
    `New Intake Request — ${data.referenceId || 'Range Media Partners'} (${data.fullName || 'Client'})`
  );

  Object.entries(data).forEach(([key, value]) => {
    if (
      key === 'signatureDataUrl' ||
      key === '_version' ||
      key === 'id' ||
      value === null ||
      value === undefined
    ) {
      return;
    }
    if (Array.isArray(value)) {
      if (value.length > 0) formData.append(humanizeKey(key), value.join(', '));
      return;
    }
    if (typeof value === 'boolean') {
      formData.append(humanizeKey(key), value ? 'Yes' : 'No');
      return;
    }
    if (String(value).trim().length > 0) {
      formData.append(humanizeKey(key), String(value));
    }
  });

  // Attach real uploaded files when present
  Object.entries(files).forEach(([fieldName, file]) => {
    if (file instanceof File) {
      formData.append(humanizeKey(fieldName), file, file.name);
    }
  });

  // Attach captured signature image as a real PNG
  const sigBlob = dataUrlToBlob(data.signatureDataUrl);
  if (sigBlob) {
    formData.append('Signature', sigBlob, `${data.referenceId || 'intake'}-signature.png`);
  }

  try {
    const response = await fetch(trimmed, {
      method: 'POST',
      body: formData,
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      let detail = '';
      try {
        const json = await response.json();
        detail = json?.error || json?.errors?.[0]?.message || '';
      } catch {
        // Ignore JSON parse failure
      }
      return {
        ok: false,
        mode: 'error',
        error: detail || `Email server returned status ${response.status}.`,
      };
    }

    return { ok: true, mode: 'emailed' };
  } catch (err) {
    return {
      ok: false,
      mode: 'error',
      error: err?.message || 'Network error while sending email.',
    };
  }
}

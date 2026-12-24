import { google } from 'googleapis';
import { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN } from '$env/static/private';
import { PUBLIC_GOOGLE_EMAIL } from '$env/static/public';
import { randomUUID } from 'node:crypto';

const MIN_RECAPTCHA_SCORE = 0.5;

const oauth2Client = new google.auth.OAuth2(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET);
oauth2Client.setCredentials({ refresh_token: GOOGLE_REFRESH_TOKEN });
const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

const normalizeEmails = (value) => {
    if (!value) return [];
    return [...new Set((Array.isArray(value) ? value : [value]).map(email => email.trim().toLowerCase()).filter(Boolean))];
};

const encodeSubject = (subject) => `=?UTF-8?B?${Buffer.from(subject, 'utf8').toString('base64')}?=`;
const encodeBody = (content) => (Buffer.from(content, 'utf8').toString('base64').match(/.{1,76}/g) || []).join('\r\n');

function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[char]);
}

function textToHtml(text) {
    return `
        <!DOCTYPE html>
        <html lang="cs">
            <head>
                <meta charset="UTF-8">
            </head>
            <body>
                <p>${escapeHtml(text).replace(/\r?\n/g, '<br>')}</p>
            </body>
        </html>
    `;
}

// Verify Google reCAPTCHA v3.
export async function verifyRecaptcha(token) {
    if (typeof token !== 'string' || !token || token.length > 10000) return false;

    const response = await fetch(
        'https://www.google.com/recaptcha/api/siteverify',
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ secret: RECAPTCHA_SECRET_KEY, response: token })
        }
    );

    if (!response.ok) throw new Error('reCAPTCHA verification service unavailable.');
    const result = await response.json();
    return (
        result.success === true &&
        typeof result.score === 'number' &&
        result.score >= MIN_RECAPTCHA_SCORE
    );
}


export async function sendEmailGmailAPI({ to, cc, bcc, subject, text, html }) {
    const toEmails = normalizeEmails(to);
    const ccEmails = normalizeEmails(cc);
    const bccEmails = normalizeEmails(bcc);
    if (!toEmails.length) throw new Error('At least one recipient is required.');
    const allEmails = [...toEmails, ...ccEmails, ...bccEmails];
    const emailRegex = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
    if (allEmails.some(email => !emailRegex.test(email))) throw new Error('Invalid recipient email address.');
    if (typeof subject !== 'string' || !subject.trim() || /[\r\n]/.test(subject)) throw new Error('Invalid email subject.');
    if (typeof text !== 'string' || !text.trim()) throw new Error('Invalid email content.');
    if (html !== undefined && typeof html !== 'string') throw new Error('Invalid HTML content.');

    const boundary = `boundary_${randomUUID()}`;
    const htmlContent = html || textToHtml(text);
    const rawMessage = [
        `From: Noreply Ferman NS <${PUBLIC_GOOGLE_EMAIL}>`,
        `To: ${toEmails.join(', ')}`,
        ...(ccEmails.length ? [`Cc: ${ccEmails.join(', ')}`] : []),
        ...(bccEmails.length ? [`Bcc: ${bccEmails.join(', ')}`] : []),
        `Subject: ${encodeSubject(subject.trim())}`,
        `Date: ${new Date().toUTCString()}`,
        'MIME-Version: 1.0',
        `Content-Type: multipart/alternative; boundary="${boundary}"`,
        '',
        // Plain text version
        `--${boundary}`,
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
        'Content-Language: cs',
        '',
        encodeBody(text),
        '',
        // HTML version
        `--${boundary}`,
        'Content-Type: text/html; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
        'Content-Language: cs',
        '',
        encodeBody(htmlContent),
        '',
        // End MIME message
        `--${boundary}--`,
        ''
    ].join('\r\n');

    const encodedMessage = Buffer.from(rawMessage, 'utf8').toString('base64url');
    return await gmail.users.messages.send({ userId: 'me', requestBody: { raw: encodedMessage } });
}
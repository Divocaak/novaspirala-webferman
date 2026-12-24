
import { sendEmailGmailAPI } from '$lib/server/mailSendingHelpers.js';
import { json } from '@sveltejs/kit';

const MAX_REQUEST_SIZE = 32 * 1024;
const MAX_SUBJECT_LENGTH = 200;
const MAX_TEXT_LENGTH = 10000;

export async function POST({ request }) {
    try {
        if (!request.headers.get('content-type')?.includes('application/json')) return json({ ok: false, error: 'Invalid content type.' }, { status: 415 });
        const contentLength = Number(request.headers.get('content-length'));
        if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_SIZE) return json({ ok: false, error: 'Request too large.' }, { status: 413 });
        const rawBody = await request.text();
        if (Buffer.byteLength(rawBody, 'utf8') > MAX_REQUEST_SIZE) return json({ ok: false, error: 'Request too large.' }, { status: 413 });

        let data;

        try {
            data = JSON.parse(rawBody);
        } catch {
            return json({ ok: false, error: 'Invalid request body.' }, { status: 400 });
        }

        // Validate input.
        if (!data.to) return json({ ok: false, error: 'Missing recipients.' }, { status: 400 });
        const subject = typeof data.subject === 'string' ? data.subject.trim() : 'No Subject';
        if (!subject || subject.length > MAX_SUBJECT_LENGTH || /[\r\n]/.test(subject)) return json({ ok: false, error: 'Invalid subject.' }, { status: 400 });
        if (typeof data.text !== 'string' || !data.text.trim() || data.text.length > MAX_TEXT_LENGTH) return json({ ok: false, error: 'Invalid message.' }, { status: 400 });
        if (data.html !== undefined && (typeof data.html !== 'string' || data.html.length > 200000)) return json({ ok: false, error: 'Invalid HTML content.' }, { status: 400 });
        //if (typeof data.recaptcha !== 'string') return json({ ok: false, error: 'Missing reCAPTCHA token.' }, { status: 400 });

        // Verify reCAPTCHA.
        /* if (!await verifyRecaptcha(data.recaptcha)) return json({ ok: false, error: 'Bot detection failed.' }, { status: 400 }); */

        // Send email.
        const result = await sendEmailGmailAPI({
            to: data.to,
            cc: data.cc,
            bcc: data.bcc,
            subject,
            text: data.text.trim(),
            html: data.html
        });
        return json({ ok: true, messageId: result.data.id });

    } catch (error) {
        console.error('Email sending failed:', error);
        return json({ ok: false, error: 'Failed to send email.' }, { status: 500 });
    }
}

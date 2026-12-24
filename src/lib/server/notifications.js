import { PUBLIC_GOOGLE_EMAIL } from "$env/static/public";
import { getActionPillData } from "$lib/notifications/notificationActionResolvers";
import { sendEmailGmailAPI } from "$lib/server/mailSendingHelpers";

const ALLOWED_ACTIONS = [
    'event_created',
    'event_updated',
    'user_registered',
    'it_support_requested',
    'feedback_added',
    'booking_announcement',
    'user_event_added',
    "user_event_removed"
];

const ALLOWED_RELATIONS = [
    'event',
    'user',
    'role',
    'it_task',
    "feedback"
];

/**
 * Creates an activity and its polymorphic relations.
 * @param {object} connection MySQL connection
 * @param {object} options
 * @param {number} options.id_user_actor
 * @param {string} options.action
 * @param {string|null} options.message
 * @param {Array<{relate_with: string, relation_id: number}>} options.relations
 * @returns {Promise<number>} ID of created activity
 */
export async function createActivity(connection, { id_user_actor, action, message = null, relations = [] }) {
    if (!id_user_actor || !Number.isInteger(id_user_actor)) throw new Error('Invalid activity actor.');
    if (!ALLOWED_ACTIONS.includes(action)) throw new Error('Invalid activity action.');
    if (message !== null && typeof message !== 'string') throw new Error('Invalid activity message.');
    if (message && message.length > 256) throw new Error('Activity message cannot exceed 256 characters.');
    if (!Array.isArray(relations)) throw new Error('Relations must be an array.');
    for (const relation of relations)
        if (!ALLOWED_RELATIONS.includes(relation.relate_with) || !Number.isInteger(relation.relation_id) || relation.relation_id <= 0) throw new Error('Invalid activity relation.');

    const [activityResult] = await connection.execute(
        `INSERT INTO notification_activity
            (id_user_actor, action, message)
         VALUES (?, ?, ?)`,
        [id_user_actor, action, message]
    );

    const id_activity = activityResult.insertId;
    if (relations.length > 0) {
        const values = relations.map(relation => [id_activity, relation.relate_with, relation.relation_id]);
        await connection.query(
            `INSERT INTO notification_activity_relation
                (id_activity, relate_with, relation_id)
             VALUES ?`,
            [values]
        );
    }

    return id_activity;
}

/**
 * Creates an activity and notifications for its recipients.
 * Does not begin, commit, or rollback a transaction.
 * @param {object} connection MySQL connection
 * @param {object} options
 * @param {number} options.id_user_actor
 * @param {string} options.action
 * @param {string|null} options.message
 * @param {Array} options.relations
 * @param {number[]} options.recipients
 * @returns {Promise<{id_activity: number, notifications_created: number}>}
 */
export async function createNotification(connection, { id_user_actor, action, message = null, relations = [], recipients }) {
    if (!Array.isArray(recipients) || recipients.length === 0) throw new Error('At least one notification recipient is required.');
    if (recipients.some(id => !Number.isInteger(id) || id <= 0)) throw new Error('Invalid notification recipient.');
    recipients = [...new Set(recipients)];
    const placeholders = recipients.map(() => '?').join(', ');
    const [users] = await connection.execute(
        `SELECT id
         FROM user
         WHERE id IN (${placeholders})`,
        recipients
    );

    if (users.length !== recipients.length) throw new Error('One or more notification recipients do not exist.');
    const id_activity = await createActivity(connection, { id_user_actor, action, message, relations });
    const values = recipients.map(id_user_recipient => [id_activity, id_user_recipient, 0]);

    await connection.query(
        `INSERT INTO notification
            (id_activity, id_user_recipient, isRead)
         VALUES ?`,
        [values]
    );

    const eventRelation = relations.find(relation => relation.relate_with === 'event');
    const eventId = eventRelation?.relation_id ?? null;
    const htmlLinkAddress = eventId != null ? `https://fermannovaspirala.cz/home?eventId=${eventId}` : null;
    await sendEmails(connection, { recipientsIds: recipients, subject: getActionPillData(action).label, text: message, htmlLinkAddress })

    return { id_activity, notifications_created: recipients.length };
}

/*
    let connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
        // const [result] = await connection.query();

        const notification = await createNotification(connection, {
            id_user_actor: locals.user.id,
            action: 'user_event_added',
            message: 'You have been assigned to an event.',
            relations: [
                { relate_with: 'event', relation_id: eventId },
                { relate_with: 'user', relation_id: assignedUserId }
            ],
            recipients: [Number(USER_ADMIN_ID), Number(USER_MADMIN_ID)]
        });

        await connection.commit();
        return json({ message: 'Úspěch' }, { status: 201 });
    } catch (error) {
        await connection.rollback();
        console.error(error);
        return json({ message: 'Stala se chyba.' }, { status: 500 });
    } finally {
        connection.release();
    }
*/

async function sendEmails(connection, { recipientsIds, subject, text, htmlLinkAddress }) {
    if (!Array.isArray(recipientsIds) || recipientsIds.length === 0) return;
    const uniqueIds = [...new Set(recipientsIds)];
    const [users] = await connection.query('SELECT email FROM user WHERE id IN (?) AND email IS NOT NULL AND email != ?', [uniqueIds, '']);
    const recipientsAddresses = users.map(user => user.email);
    if (recipientsAddresses.length === 0) return;

    const noreply = "Zpráva je generovaná automaticky, neodopovídejte na ni - nikdo si to nepřečte.";
    return await sendEmailGmailAPI({
        to: PUBLIC_GOOGLE_EMAIL,
        bcc: recipientsAddresses,
        subject,
        text: `${text}\n\n${noreply}`,
        html: `${text}${htmlLinkAddress != null ? `<br/><br/><a href="${htmlLinkAddress}">Detail</a>` : ""}<br/><br/>${noreply}`
    });
}
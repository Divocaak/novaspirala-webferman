
import { pool } from '$lib/db/mysql.js';
import { json } from '@sveltejs/kit';

export async function GET({ locals }) {
    try {
        if (!locals.user) return json({ message: 'Unauthorized' }, { status: 401 });

        const [notifications] = await pool.query(
            `SELECT
                n.id,
                n.id_activity,
                n.isRead,
                a.action,
                a.message,
                a.created_at,
                a.id_user_actor
            FROM notification n
            INNER JOIN notification_activity a
                ON a.id = n.id_activity
            WHERE n.id_user_recipient = ?
            ORDER BY a.created_at DESC`,
            [locals.user.id]
        );

        // --------------------------------------------------
        // Get activity relations
        // --------------------------------------------------

        if (notifications.length > 0) {
            const activityIds = notifications.map(notification => notification.id_activity);
            const placeholders = activityIds.map(() => '?').join(', ');
            const [relations] = await pool.query(
                `SELECT
                    id_activity,
                    relate_with,
                    relation_id
                FROM notification_activity_relation
                WHERE id_activity IN (${placeholders})`,
                activityIds
            );

            const relationsByActivity = {};
            for (const relation of relations) {
                if (!relationsByActivity[relation.id_activity]) relationsByActivity[relation.id_activity] = [];

                relationsByActivity[relation.id_activity].push({
                    relate_with: relation.relate_with,
                    relation_id: relation.relation_id
                });
            }

            // Attach relations to their notifications.
            for (const notification of notifications) {
                notification.relations =
                    relationsByActivity[notification.id_activity] ?? [];
            }
        }

        return json(notifications);

    } catch (error) {
        console.error(error);
        return json({ message: 'Stala se chyba' }, { status: 500 });
    }
}

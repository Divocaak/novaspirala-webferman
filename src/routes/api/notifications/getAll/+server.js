
import { pool } from '$lib/db/mysql.js';
import { actionDataResolvers } from '$lib/notifications/notificationActionResolvers.js';
import { json } from '@sveltejs/kit';

export async function GET({ locals }) {
    try {
        if (!locals.user) return json({ message: 'Unauthorized' }, { status: 401 });

        const connection = await pool.getConnection();
        try {
            // --------------------------------------------------
            // 1. Get notifications and activities
            // --------------------------------------------------

            const [notifications] = await connection.query(
                `SELECT
                    n.id,
                    n.id_activity,
                    n.isRead,
                    a.action,
                    a.message,
                    a.created_at,
                    u.email AS actor_email,
                    u.phone AS actor_phone,
                    u.f_name AS actor_f_name,
                    u.l_name AS actor_l_name
                FROM notification n
                INNER JOIN notification_activity a
                    ON a.id = n.id_activity
                INNER JOIN user u
                    ON a.id_user_actor = u.id
                WHERE n.id_user_recipient = ?
                ORDER BY a.created_at DESC`,
                [locals.user.id]
            );

            const [[{ unreadCount }]] = await connection.query(
                `SELECT COUNT(*) AS unreadCount
                FROM notification
                WHERE id_user_recipient = ?
                AND isRead IS NOT TRUE;`,
                [locals.user.id]
            );

            if (notifications.length === 0) {
                return json({
                    notifications: [],
                    unreadCount
                });
            }

            // --------------------------------------------------
            // 2. Get all activity relations
            // --------------------------------------------------

            const activityIds = notifications.map(notification => notification.id_activity);
            const placeholders = activityIds.map(() => '?').join(', ');
            const [relations] = await connection.query(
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

            // --------------------------------------------------
            // 3. Resolve action-specific data
            // --------------------------------------------------

            for (const notification of notifications) {
                const activityRelations =
                    relationsByActivity[notification.id_activity] ?? [];
                notification.relations = activityRelations;

                const resolver = actionDataResolvers[notification.action];
                notification.data = resolver
                    ? await resolver(connection, activityRelations, notification)
                    : {};
            }

            return json({
                notifications,
                unreadCount
            });

        } finally {
            connection.release();
        }

    } catch (error) {
        console.error(error);

        return json(
            { message: 'Stala se chyba' },
            { status: 500 }
        );
    }
}

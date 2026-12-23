import { pool } from '$lib/db/mysql.js';
import { createNotification } from '$lib/server/notifications.js';
import { json } from '@sveltejs/kit';

async function insertMultiple(connection, table, columns, rows, suffix = '') {
    if (!rows.length) return;
    const placeholders = rows.map(() => `(${columns.map(() => '?').join(', ')}${suffix})`).join(', ');
    const values = rows.flat();
    await connection.query(`INSERT INTO ${table} (${columns.join(', ')}) VALUES ${placeholders}`, values);
}

export async function POST({ request }) {
    let connection;

    try {
        const { id_created_by, id_venue, id_genre, id_order, label, date_ranges, description, text_color, background_color, roles, role_limits, notifyUsers, subtitles_name } = await request.json();
        connection = await pool.getConnection();
        await connection.beginTransaction();

        for (const range of date_ranges) {
            // 1. Create event
            const [result] = await connection.query(
                `INSERT INTO event (
                    id_created_by, id_venue, id_genre, id_order,
                    label, date_from, date_to, description,
                    text_color, background_color, subtitles_name, active
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
                [id_created_by, id_venue, id_genre, id_order, label, range.date_from, range.date_to, description, text_color, background_color, subtitles_name]
            );
            const eventId = result.insertId;

            // 2. Save role limits
            const limits = Object.entries(role_limits ?? {})
                .filter(([, limit]) => limit !== null && limit !== '' && limit !== undefined)
                .map(([roleId, limit]) => [eventId, Number(roleId), Number(limit)]);

            await insertMultiple(
                connection,
                'event_role_limit',
                ['id_event', 'id_role', '`limit`'],
                limits
            );

            // 3. Assign users and send role notifications
            const eventDate = range.date_from.slice(0, 10);
            const eventRoles = roles.filter((role) => role.date === eventDate);

            if (eventRoles.length) {
                const usersByRole = new Map();
                const assignments = eventRoles.map(({ uid, rid, note }) => {
                    if (!usersByRole.has(rid)) usersByRole.set(rid, new Set());
                    usersByRole.get(rid).add(uid);
                    return [uid, rid, eventId, note, 1];
                });

                await insertMultiple(
                    connection,
                    'user_event',
                    ['id_user', 'id_role', 'id_event', 'comment', "active"],
                    assignments
                );

                for (const [roleId, recipients] of usersByRole) {
                    await createNotification(connection, {
                        id_user_actor: id_created_by,
                        action: 'user_event_added',
                        message: `Přiřazení k události: ${label}`,
                        relations: [
                            { relate_with: 'event', relation_id: eventId },
                            { relate_with: 'role', relation_id: roleId }
                        ],
                        recipients: [...recipients]
                    });
                }
            }

            // 4. Notify users about the new event
            if (notifyUsers?.length) {
                await createNotification(connection, {
                    id_user_actor: id_created_by,
                    action: 'event_created',
                    message: `Vytvořena nová událost: ${label}`,
                    relations: [{ relate_with: 'event', relation_id: eventId }],
                    recipients: notifyUsers.map(({ id }) => id)
                });
            }
        }

        await connection.commit();
        return json({ message: 'Event přidán.' });

    } catch (error) {
        if (connection) await connection.rollback();
        console.error(error);
        return json({ message: 'Stala se chyba' }, { status: 500 });
    } finally {
        if (connection) connection.release();
    }
}
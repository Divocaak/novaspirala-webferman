import { pool } from '$lib/db/mysql.js';
import { createNotification } from '$lib/server/notifications.js';
import { json } from '@sveltejs/kit';

// --------------------------------------------------
// Helpers
// --------------------------------------------------

async function insertRows(connection, table, columns, rows, onDuplicate = '') {
    if (!rows.length) return;
    const placeholders = rows.map(() => `(${columns.map(() => '?').join(', ')})`).join(', ');
    await connection.query(`INSERT INTO ${table} (${columns.join(', ')})VALUES ${placeholders}${onDuplicate}`, rows.flat());
}

function groupUsersByRole(assignments) {
    const grouped = new Map();
    for (const { uid, rid } of assignments) {
        if (!grouped.has(rid)) grouped.set(rid, new Set());
        grouped.get(rid).add(uid);
    }
    return grouped;
}

async function notifyAssignmentChanges(connection, { assignments, action, id_created_by, eventId, label, roleLabels, message }) {
    const usersByRole = groupUsersByRole(assignments);
    for (const [roleId, userIds] of usersByRole) {
        const roleLabel = roleLabels.get(roleId) ?? roleId;
        await createNotification(connection, {
            id_user_actor: id_created_by,
            action,
            message,
            relations: [
                { relate_with: 'event', relation_id: eventId },
                { relate_with: 'role', relation_id: roleId }
            ],
            recipients: [...userIds]
        });
    }
}

// --------------------------------------------------
// Update event
// --------------------------------------------------

export async function POST({ request }) {
    let connection;

    try {
        const { id, id_venue, id_genre, id_order, label, date_ranges, description, text_color, background_color, roles, role_limits, notifyUsers, id_created_by, subtitles_name } = await request.json();
        const range = date_ranges?.[0];
        if (!range?.date_from || !range?.date_to) throw new Error('Event musí obsahovat datum.');

        connection = await pool.getConnection();
        await connection.beginTransaction();

        // --------------------------------------------------
        // 1. Update event
        // --------------------------------------------------

        await connection.query(
            `UPDATE event
             SET id_venue = ?, id_genre = ?, id_order = ?, label = ?, date_from = ?, date_to = ?,
                description = ?, text_color = ?, background_color = ?, id_created_by = ?, subtitles_name = ?
             WHERE id = ?`,
            [id_venue, id_genre, id_order, label, range.date_from, range.date_to, description, text_color, background_color, id_created_by, subtitles_name, id]
        );

        // --------------------------------------------------
        // 2. Update role limits
        // --------------------------------------------------

        const limits = Object.entries(role_limits ?? {}).map(([roleId, limit]) => [id, Number(roleId), limit === '' || limit === undefined ? null : Number(limit)]);
        await insertRows(
            connection,
            'event_role_limit',
            ['id_event', 'id_role', '`limit`'],
            limits,
            `ON DUPLICATE KEY UPDATE
                \`limit\` = VALUES(\`limit\`)`
        );

        // --------------------------------------------------
        // 3. Synchronize user assignments
        // --------------------------------------------------

        const [currentAssignments] = await connection.query(
            `SELECT id_user AS uid, id_role AS rid, comment AS note
             FROM user_event
             WHERE id_event = ? AND active = 1`,
            [id]
        );

        const currentByAssignment = new Map(currentAssignments.map((assignment) => [`${assignment.uid}:${assignment.rid}`, assignment]));
        const desiredByAssignment = new Map((roles ?? []).map((role) => [`${role.uid}:${role.rid}`, { ...role, note: role.note ?? '' }]));
        const addedAssignments = [];
        const removedAssignments = [];
        const assignmentsToUpsert = [];

        // Find new assignments and changed comments
        for (const [key, role] of desiredByAssignment) {
            const current = currentByAssignment.get(key);

            if (!current) {
                addedAssignments.push(role);
                assignmentsToUpsert.push(role);
            } else if (current.note !== role.note) {
                assignmentsToUpsert.push(role);
            }
        }

        // Find removed assignments
        for (const [key, assignment] of currentByAssignment) if (!desiredByAssignment.has(key)) removedAssignments.push(assignment);

        // Insert new assignments or update changed comments
        await insertRows(
            connection,
            'user_event',
            ['id_user', 'id_role', 'id_event', 'comment', 'active'],
            assignmentsToUpsert.map(({ uid, rid, note }) => [uid, rid, id, note, 1]),
            `ON DUPLICATE KEY UPDATE
                active = VALUES(active),
                comment = VALUES(comment)`
        );

        // Deactivate removed assignments
        if (removedAssignments.length) {
            const conditions = removedAssignments.map(() => '(id_user = ? AND id_role = ?)').join(' OR ');
            await connection.query(
                `UPDATE user_event
                 SET active = 0
                 WHERE id_event = ? AND active = 1
                 AND (${conditions})`,
                [id, ...removedAssignments.flatMap(({ uid, rid }) => [uid, rid])]
            );
        }

        // --------------------------------------------------
        // 4. Notify users about assignment changes
        // --------------------------------------------------

        if (addedAssignments.length || removedAssignments.length) {
            const roleIds = [...new Set([...addedAssignments.map(({ rid }) => rid), ...removedAssignments.map(({ rid }) => rid)])];
            const [roleRows] = await connection.query(
                `SELECT id, label FROM role WHERE id IN (${roleIds.map(() => '?').join(', ')})`,
                roleIds
            );
            const roleLabels = new Map(roleRows.map((role) => [role.id, role.label]));
            if (addedAssignments.length) {
                await notifyAssignmentChanges(connection, {
                    assignments: addedAssignments,
                    action: 'user_event_added',
                    id_created_by,
                    eventId: id,
                    label,
                    roleLabels,
                    message: `Přiřazení k události: ${label}`
                });
            }

            if (removedAssignments.length) {
                await notifyAssignmentChanges(connection, {
                    assignments: removedAssignments,
                    action: 'user_event_removed',
                    id_created_by,
                    eventId: id,
                    label,
                    roleLabels,
                    message: `Odebrání z události: ${label}`
                });
            }
        }

        // --------------------------------------------------
        // 5. Notify users about the event update
        // --------------------------------------------------

        if (notifyUsers?.length) {
            await createNotification(connection, {
                id_user_actor: id_created_by,
                action: 'event_updated',
                message: `Upravena událost: ${label}`,
                relations: [{ relate_with: 'event', relation_id: id }],
                recipients: notifyUsers.map(({ id }) => id)
            });
        }

        await connection.commit();
        return json({ message: 'Event upraven' });

    } catch (error) {
        if (connection) await connection.rollback();
        console.error(error);
        return json({ message: 'Stala se chyba' }, { status: 500 });

    } finally {
        if (connection) connection.release();
    }
}
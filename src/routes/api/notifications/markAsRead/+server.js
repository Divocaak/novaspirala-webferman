
import { pool } from '$lib/db/mysql.js';
import { json } from '@sveltejs/kit';

export async function POST({ request, locals }) {
    try {
        if (!locals.user) return json({ message: 'Unauthorized' }, { status: 401 });

        const { id } = await request.json();
        if (!Number.isInteger(id) || id <= 0) return json({ message: 'Invalid notification ID.' }, { status: 400 });

        const [result] = await pool.query(
            `UPDATE notification
             SET isRead = 1
             WHERE id = ?
             AND id_user_recipient = ?`,
            [id, locals.user.id]
        );

        if (result.affectedRows === 0) return json({ message: 'Notification not found.' }, { status: 404 });

        return json({ message: 'Notification marked as read.' }, { status: 200 });

    } catch (error) {
        console.error(error);
        return json({ message: 'Stala se chyba' }, { status: 500 });
    }
}

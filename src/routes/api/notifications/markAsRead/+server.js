
import { pool } from '$lib/db/mysql.js';
import { json } from '@sveltejs/kit';

export async function POST({ request, locals }) {
    try {
        if (!locals.user) return json({ message: 'Unauthorized' }, { status: 401 });

        const { id } = await request.json();
        if (!Number.isInteger(id) || id <= 0) return json({ message: 'Neplatné ID notifikace.' }, { status: 400 });

        const [result] = await pool.query(
            `UPDATE notification
             SET isRead = 1
             WHERE id = ?
             AND id_user_recipient = ?`,
            [id, locals.user.id]
        );

        if (result.affectedRows === 0) return json({ message: 'Notifikace nenalezena.' }, { status: 404 });
        return json({ message: 'Označeno jako přečtené.' }, { status: 200 });

    } catch (error) {
        console.error(error);
        return json({ message: 'Stala se chyba' }, { status: 500 });
    }
}

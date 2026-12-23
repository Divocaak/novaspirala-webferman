import { USER_ADMIN_ID } from "$env/static/private";
import { USER_MADMIN_ID } from "$env/static/private";
import { pool } from "$lib/db/mysql.js";
import { createNotification } from "$lib/server/notifications.js";
import { json } from "@sveltejs/kit";

export async function POST({ request, locals }) {

    const { id_created_by, feedback } = await request.json();
    if (!feedback?.trim()) return json({ error: 'Empty feedback' }, { status: 400 });

    let connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
        const [result] = await connection.query(`INSERT INTO feedback (id_user, description) VALUES (?, ?)`,
            [id_created_by, feedback]);

        const notification = await createNotification(connection, {
            id_user_actor: locals.user.id,
            action: 'feedback_added',
            message: 'Nová zpětná vazba',
            relations: [
                { relate_with: 'feedback', relation_id: result.insertId },
            ],
            recipients: [Number(USER_ADMIN_ID), Number(USER_MADMIN_ID)]
        });

        await connection.commit();
        return json({ message: 'Úspěšně uloženo' }, { status: 201 });
    } catch (error) {
        await connection.rollback();
        console.error(error);
        return json({ message: 'Stala se chyba.' }, { status: 500 });
    } finally {
        connection.release();
    }

}
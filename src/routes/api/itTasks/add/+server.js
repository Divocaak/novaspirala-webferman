import { USER_ADMIN_ID, USER_MADMIN_ID } from "$env/static/private";
import { pool } from "$lib/db/mysql.js";
import { createNotification } from "$lib/server/notifications.js";
import { json } from "@sveltejs/kit";

export async function POST({ request, locals }) {
    let connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
        const data = await request.json();
        const [result] = await connection.query("INSERT INTO it_task (label, description, id_created_by) VALUES (?, ?, ?);", [
            data.label,
            data.description,
            data.uid,
        ]);

        const notification = await createNotification(connection, {
            id_user_actor: locals.user.id,
            action: 'it_support_requested',
            message: 'Nový IT support požadavek',
            relations: [
                { relate_with: 'it_task', relation_id: result.insertId }
            ],
            recipients: [Number(USER_ADMIN_ID), Number(USER_MADMIN_ID)]
        });

        await connection.commit();
        return json({ message: 'Úspěšně uloženo.' }, { status: 201 });
    } catch (error) {
        await connection.rollback();
        console.error(error);
        return json({ message: 'Stala se chyba.' }, { status: 500 });
    } finally {
        connection.release();
    }
}
import { pool } from "$lib/db/mysql.js";
import { createNotification } from "$lib/server/notifications.js";
import { json } from "@sveltejs/kit";

/* NOTE use ONLY if there is no other endpoint where to add the createNotification() logic */
export async function POST({ request }) {

    const { id_user_actor, action, message, relations, recipients } = await request.json();

    let connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
        const notification = await createNotification(connection, {
            id_user_actor,
            action,
            message,
            relations,
            recipients
        });

        await connection.commit();
        return json({ message: 'Notifikace rozeslány' }, { status: 201 });
    } catch (error) {
        await connection.rollback();
        console.error(error);
        return json({ message: 'Stala se chyba.' }, { status: 500 });
    } finally {
        connection.release();
    }

}
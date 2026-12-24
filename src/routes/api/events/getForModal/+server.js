import { pool } from '$lib/db/mysql.js';

export async function GET({ url }) {
    const id = url.searchParams.get('id');

    if (!id) {
        return new Response(JSON.stringify({ message: 'Missing event ID' }), {
            status: 400
        });
    }

    try {
        const [rows] = await pool.query(`
            SELECT
                e.id,
                e.id_order,
                e.label,
                e.date_from,
                e.date_to,
                UNIX_TIMESTAMP(e.date_from) * 1000 AS date_from_timestamp,
                e.description,
                e.text_color AS txtClr,
                e.background_color AS bgClr,
                e.subtitles_name,

                u.id AS createdById,
                u.login,
                u.email,
                u.phone,
                u.f_name,
                u.l_name,

                v.label AS vLabel,
                v.addr_label,
                v.addr_street,
                v.addr_town,
                v.addr_postal,
                v.addr_country_code,
                v.text_color AS vTxtClr,
                v.background_color AS vBgClr,

                g.label AS gLabel,
                g.note,
                g.text_color AS gTxtClr,
                g.background_color AS gBgClr

            FROM event e
            INNER JOIN user u ON e.id_created_by = u.id
            INNER JOIN venue v ON e.id_venue = v.id
            INNER JOIN genre g ON e.id_genre = g.id
            WHERE e.id = ? AND e.active IS TRUE
            LIMIT 1
        `, [id]);

        if (!rows.length) {
            return new Response(JSON.stringify({ message: 'Event not found' }), {
                status: 404
            });
        }

        const event = rows[0];

        const [enrichedUsers] = await pool.query(`
            SELECT
                ue.id_user,
                ue.id_role,
                ue.comment AS note,

                u.login,
                u.email,
                u.phone,
                u.f_name,
                u.l_name,

                r.label AS role_label,
                r.note AS role_note,
                r.text_color AS role_txtClr,
                r.background_color AS role_bgClr

            FROM user_event ue
            INNER JOIN user u ON ue.id_user = u.id
            INNER JOIN role r ON ue.id_role = r.id
            WHERE ue.id_event = ? AND ue.active IS TRUE
        `, [id]);

        event.enrichedUsers = enrichedUsers.map((user) => ({
            ...user,
            role: {
                label: user.role_label,
                note: user.role_note,
                txtClr: user.role_txtClr,
                bgClr: user.role_bgClr
            }
        }));

        return new Response(JSON.stringify(event));

    } catch (error) {
        console.error(error);

        return new Response(JSON.stringify({ message: 'Internal server error' }), {
            status: 500
        });
    }
}
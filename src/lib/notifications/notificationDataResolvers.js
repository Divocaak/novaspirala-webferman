async function resolveEventData(connection, eventId) {
    const [result] = await connection.query(
        `SELECT e.id, e.label, e.date_from, e.date_to,
            e.text_color, e.background_color,
            v.label AS venue_label,
            v.background_color AS venue_background_color,
            v.text_color AS venue_text_color
         FROM event e
         INNER JOIN venue v ON e.id_venue = v.id
         WHERE e.id = ?`,
        [eventId]
    );

    return result[0] ?? null;
}

async function resolveRoleData(connection, roleId) {
    const [result] = await connection.query(
        `SELECT label, note, text_color, background_color FROM role WHERE id = ?`,
        [roleId]
    );
    return result[0] ?? null;
}

// --------------------------------------------------
// Resolvers
// --------------------------------------------------

export async function resolveEvent(connection, relations) {
    const relation = relations.find(r => r.relate_with === 'event');
    if (!relation) return {};
    return { event: await resolveEventData(connection, relation.relation_id) };
}

export async function resolveUserRegistered(connection, relations) {
    const userRelation = relations.find(relation => relation.relate_with === 'user');
    if (!userRelation) return {};
    const [result] = await connection.query(
        `SELECT id, login, email, phone, f_name, l_name FROM user WHERE id = ?;`,
        [userRelation.relation_id]
    );
    return { userRegistered: result[0] ?? null };
}

export async function resolveNewItSupport(connection, relations) {
    const requestRelation = relations.find(relation => relation.relate_with === 'it_task');
    if (!requestRelation) return {};
    const [result] = await connection.query(
        `SELECT label, description FROM it_task WHERE id = ?;`,
        [requestRelation.relation_id]
    );
    return { itRequest: result[0] ?? null };
}

export async function resolveFeedback(connection, relations) {
    const feedbackRelation = relations.find(relation => relation.relate_with === 'feedback');
    if (!feedbackRelation) return {};
    const [result] = await connection.query(
        `SELECT description FROM feedback WHERE id = ?;`,
        [feedbackRelation.relation_id]
    );
    return { feedback: result[0] ?? null };
}

export async function resolveBookingAnnouncement(connection, relations) {
    const relation = relations.find(r => r.relate_with === 'role');
    if (!relation) return {};
    return { role: await resolveRoleData(connection, relation.relation_id) };
}

export async function resolveUserEvent(connection, relations) {
    const eventRelation = relations.find(r => r.relate_with === 'event');
    const roleRelation = relations.find(r => r.relate_with === 'role');
    if (!eventRelation || !roleRelation) return {};
    const [event, role] = await Promise.all([
        resolveEventData(connection, eventRelation.relation_id),
        resolveRoleData(connection, roleRelation.relation_id)
    ]);
    return { event, role };
}
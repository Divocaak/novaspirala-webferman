import { User } from '$lib/classes/user';
import { redirect } from '@sveltejs/kit';

export async function handle({ event, resolve }) {
    const session = event.cookies.get('session');
    event.locals.user = session ? JSON.parse(session) : null;

    const pathname = event.route?.id ?? event.url.pathname;
    if (pathname == "/") throw redirect(302, !event.locals.user ? '/login' : "/home");
    if (pathname.startsWith('/(designed)/(protected)')) {
        if (!event.locals.user) {
            const redirectTo = encodeURIComponent(event.url.pathname + event.url.search);
            throw redirect(302, `/login?redirect=${redirectTo}`);
        }

        const user = User.fromJSON(event.locals.user);
        if (pathname.includes('/sysadmin') && !user.isSysAdmin()) throw redirect(302, '/403'); // Redirect to Forbidden page
        if (pathname.includes('/form') && !(user.isAllowedToCreate() || user.hasManagingRole)) throw redirect(302, '/403'); // Redirect to Forbidden page
        if (pathname.includes('/itsupport') && !(user.isAllowedToITSupport() || user.isSysAdmin())) throw redirect(302, '/403'); // Redirect to Forbidden page
        if (pathname.includes('/vacation') && !(user.isAllowedToWriteVacation() || user.isSysAdmin())) throw redirect(302, '/403'); // Redirect to Forbidden page
        if (pathname.includes('/booking') && !(user.hasManagingRole || user.isSysAdmin())) throw redirect(302, '/403'); // Redirect to Forbidden page
        if (pathname.includes("/subtitles") && !(user.hasSubtitlesRole() || user.isSysAdmin())) throw redirect(302, '/403'); // Redirect to Forbidden page
        if (pathname.includes("/subtitles/management") && !(user.isSubtitlesRoleManager || user.isSysAdmin())) throw redirect(302, '/403'); // Redirect to Forbidden page
    }

    return resolve(event);
}
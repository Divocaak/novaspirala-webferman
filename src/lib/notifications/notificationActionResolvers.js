import { resolveBookingAnnouncement, resolveEvent, resolveFeedback, resolveNewItSupport, resolveUserRegistered } from "./notificationDataResolvers";

const availablePillData = {
    event_created: {
        label: 'Vytvořena událost',
        txtClr: '#24543F',
        bgClr: '#C8EAD8'
    },
    event_updated: {
        label: 'Upravena událost',
        txtClr: '#70521B',
        bgClr: '#F8E7B0'
    },
    user_registered: {
        label: 'Nový uživatel',
        txtClr: '#354F78',
        bgClr: '#D5E3F8'
    },
    it_support_requested: {
        label: 'IT podpora',
        txtClr: '#75435C',
        bgClr: '#F1D5E4'
    },
    feedback_added: {
        label: 'Zpětná vazba',
        txtClr: '#59477A',
        bgClr: '#E4D9F5'
    },
    booking_announcement: {
        label: 'Oznámení bookingu',
        txtClr: '#315F68',
        bgClr: '#CDE9EB'
    },
    user_event_added: {
        label: 'Přiřazení k eventu',
        txtClr: '#76502F',
        bgClr: '#F3DEC9'
    }
};

export function getActionPillData(action) {
    return availablePillData[action] ?? {
        label: '?',
        txtClr: "#fff",
        bgClr: "#000"
    }
}

export const actionDataResolvers = {
    event_created: resolveEvent,
    event_updated: resolveEvent,
    user_registered: resolveUserRegistered,
    it_support_requested: resolveNewItSupport,
    feedback_added: resolveFeedback,
    booking_announcement: resolveBookingAnnouncement,

    user_event_added: async () => {
        return {};
    }
};
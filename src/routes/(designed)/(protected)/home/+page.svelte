<script>
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { User } from '$lib/classes/user';
	import EventCalendar from '$lib/calendar/EventCalendar.svelte';
	import EventTable from '$lib/EventTable.svelte';
	import { findInSelect } from '$lib/form/findInSelect.js';
	import StyledSelect from '$lib/form/StyledSelect.svelte';
	import BookingModal from '$lib/modal/BookingModal.svelte';
	import NotificationsModal from '$lib/modal/NotificationsModal.svelte';
	import ExportAttendanceButton from '$lib/buttons/ExportAttendanceButton.svelte';
	import DateFilter from '$lib/DateFilter.svelte';
	import EventModal from '$lib/modal/EventModal.svelte';

	export let data;
	const user = User.fromJSON(data.user);

	let showEmptyDays = true;
	let showTable = false;
	let id_venue, id_genre;
	$: params = $page.url.searchParams;
	$: id_venue = findInSelect(data.venues, params.get('id_venue'));
	$: id_genre = findInSelect(data.genres, params.get('id_genre'));
	$: date_from = params.get('date_from');
	$: date_to = params.get('date_to');
	$: onlyWhereAssigned = params.get('only_uid') === String(user.id);

	const now = new Date();
	const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
	function updateParams(updates) {
		const next = new URLSearchParams(params);
		for (const [key, value] of Object.entries(updates)) {
			if (!value) next.delete(key);
			else next.set(key, value);
		}
		goto(`/home?${next.toString()}`);
	}

	$: eventId = $page.url.searchParams.get('eventId');
	const openEventModal = (id) => {
		if (!id) return;
		const url = new URL($page.url);
		url.searchParams.set('eventId', id);
		goto(url, { keepfocus: true, noScroll: true });
	};

	const closeEventModal = () => {
		const url = new URL($page.url);
		url.searchParams.delete('eventId');
		goto(url, { keepfocus: true, noScroll: true });
	};

	let showBookingModal = false;
	let selectedEvent = null;
	const openBookingModal = (eventData) => {
		selectedEvent = eventData;
		showBookingModal = true;
	};
	const closeBookingModal = () => {
		showBookingModal = false;
		selectedEvent = null;
	};

	let notificationsModalShown = false;
	const switchNotificationsModal = () => (notificationsModalShown = !notificationsModalShown);

	const toggleOnlyWhereAssigned = (checked) => updateParams({ only_uid: checked ? user.id : null });
</script>

<h2>home</h2>
<br />
<button class="custom-btn" on:click={switchNotificationsModal}>
	Notifikace
	{#if data.notifications?.unreadCount > 0}&nbsp;(✦ <b>{data.notifications.unreadCount}</b>){/if}
</button>
<br />
{#if user.isSysAdmin()}<a href="/sysadmin">sysadmin</a><br /><br />{/if}
{#if user.hasSubtitlesRole()}<a href="/subtitles">Titulky</a><br />{/if}
{#if user.isAllowedToITSupport()}<a href="/itsupport">IT podpora</a><br />{/if}
{#if user.isAllowedToWriteVacation()}<a href="/vacation">Dovolená</a><br />{/if}
{#if user.hasManagingRole || user.isSysAdmin()}<a href="/booking">Booking</a><br />{/if}
{#if user.hasManagingRole}<ExportAttendanceButton {user} />{/if}
{#if user.isAllowedToCreate()}<a href="/form"><br />Přidat event</a><br />{/if}
{#if user.isAllowedToRead()}
	<DateFilter {params} onChange={updateParams} />
	<br />
	<StyledSelect
		label="Prostor"
		value={id_venue}
		options={data.venues}
		on:change={(e) => updateParams({ id_venue: e.detail?.value?.id })}
	/>
	<StyledSelect
		label="Žánr/typ"
		value={id_genre}
		options={data.genres}
		on:change={(e) => updateParams({ id_genre: e.detail?.value?.id })}
	/>
	<label>
		<input type="checkbox" bind:checked={showEmptyDays} />
		Zobrazit volné dny
	</label><br />
	<label>
		<input type="checkbox" on:change={(e) => toggleOnlyWhereAssigned(e.currentTarget.checked)} />
		Filtr já
	</label><br />
	<button on:click={() => (showTable = !showTable)}>{showTable ? 'Kalendář' : 'Tabulka'}</button>
	{#if !showTable}
		<EventCalendar
			events={data.events}
			roles={data.roles}
			vacations={data.vacations}
			{date_from}
			{date_to}
			{user}
			{startOfDay}
			{showEmptyDays}
			openBookingModalFunction={openBookingModal}
			openEventModalFunction={openEventModal}
		/>
	{:else}
		<EventTable
			events={data.events}
			roles={data.roles}
			vacations={data.vacations}
			{user}
			{startOfDay}
			{date_from}
			{date_to}
			{showEmptyDays}
			openBookingModalFunction={openBookingModal}
		/>
	{/if}
	{#if eventId}
		<EventModal
			eventId={Number(eventId)}
			closeModalFunction={closeEventModal}
			{user}
			{startOfDay}
			openBookingModalFunction={openBookingModal}
		/>
	{/if}
	{#if showBookingModal}
		<BookingModal {selectedEvent} closeModalFunction={closeBookingModal} {user} />
	{/if}
	{#if notificationsModalShown}
		<NotificationsModal
			closeModalFunction={switchNotificationsModal}
			{user}
			notifications={data.notifications.notifications}
			openEventModalFunction={openEventModal}
		/>
	{/if}
{/if}

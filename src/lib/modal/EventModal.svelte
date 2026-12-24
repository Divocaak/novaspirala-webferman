<script>
	import Pill from '$lib/Pill.svelte';
	import EventBookButton from '$lib/buttons/EventBookButton.svelte';
	import EventDeleteButton from '$lib/buttons/EventDeleteButton.svelte';
	import EventEditButton from '$lib/buttons/EventEditButton.svelte';
	import EventFilesButton from '$lib/buttons/EventFilesButton.svelte';
	import ExportToCalendarsButton from '$lib/buttons/ExportToCalendarsButton.svelte';
	import LocalisedDateRange from '$lib/locale/LocalisedDateRange.svelte';
	import Modal from '$lib/modal/Modal.svelte';
	import Tooltip from '$lib/tooltip/Tooltip.svelte';
	import TooltipGenre from '$lib/tooltip/TooltipGenre.svelte';
	import TooltipUser from '$lib/tooltip/TooltipUser.svelte';
	import TooltipVenue from '$lib/tooltip/TooltipVenue.svelte';
	import { onDestroy } from 'svelte';

	export let eventId = null;
	export let closeModalFunction;
	export let user;
	export let startOfDay;
	export let openBookingModalFunction;
	let selectedData = null;
	let loading = true;
	let error = '';

	let requestId = 0;

	$: if (eventId) loadEvent(eventId);
	else {
		selectedData = null;
		loading = false;
	}

	$: event = selectedData ?? null;
	$: enrichedUsers = event?.enrichedUsers ?? [];
	$: pastEditable = event ? event.date_from_timestamp >= startOfDay : false;
	$: pastBookable = pastEditable;

	async function loadEvent(id) {
		const currentRequest = ++requestId;

		selectedData = null;
		loading = true;
		error = '';

		try {
			const response = await fetch(`/api/events/getForModal?id=${id}`);
			if (!response.ok) throw new Error('Failed to load event');
			const data = await response.json();
			if (currentRequest !== requestId) return;
			if (!data?.id) throw new Error('Event nenalezen');
			selectedData = data;
		} catch (err) {
			if (currentRequest !== requestId) return;
			console.error(err);
			error = 'Nepodařilo se načíst informace o události.';
		} finally {
			if (currentRequest === requestId) loading = false;
		}
	}

	onDestroy(() => requestId++);
</script>

<Modal {closeModalFunction}>
	{#if loading}
		<p>Načítám informace o události...</p>
	{:else if error}
		<p>{error}</p>
	{:else if event}
		<h1>
			<Pill label={event.label} txtClr={event.txtClr} bgClr={event.bgClr} />
		</h1>
		<p>
			<TooltipVenue
				bgClr={event.vBgClr}
				txtClr={event.vTxtClr}
				label={event.vLabel}
				addr_label={event.addr_label}
				addr_street={event.addr_street}
				addr_postal={event.addr_postal}
				addr_town={event.addr_town}
				addr_country_code={event.addr_country_code}
			/>
			<TooltipGenre
				bgClr={event.gBgClr}
				txtClr={event.gTxtClr}
				label={event.gLabel}
				note={event.note}
			/>
		</p>
		{#if event.id_order}
			<p>ID objednávky:&nbsp;<i>{event.id_order}</i></p>
		{/if}
		<p>
			<LocalisedDateRange from={event.date_from} to={event.date_to} />
		</p>
		<p style="white-space: pre-line;">{event.description}</p>
		<p>
			Vytvořil:
			<TooltipUser
				l_name={event.l_name}
				f_name={event.f_name}
				email={event.email}
				phone={event.phone}
				{user}
			/>
		</p>
		{#if event.subtitles_name}
			<p>Titulky:&nbsp;<i>{event.subtitles_name}</i></p>
		{/if}
		{#each selectedData.enrichedUsers as userInEvent}
			<p>
				<Tooltip>
					<Pill
						bgClr={userInEvent.role.bgClr}
						txtClr={userInEvent.role.txtClr}
						label="{userInEvent.role.label}&nbsp;(?)"
					/>
					<span slot="tooltip">{userInEvent.role.note}</span>
				</Tooltip>
				&rarr;
				<TooltipUser
					l_name={userInEvent.l_name}
					f_name={userInEvent.f_name}
					email={userInEvent.email}
					phone={userInEvent.phone}
					{user}
				/>
				{#if userInEvent.note}
					({userInEvent.note})
				{/if}
			</p>
		{/each}
		<EventEditButton id={event.id} {user} />
		<EventDeleteButton id={event.id} createdById={event.createdById} {user} {pastEditable} />
		<EventBookButton
			id={event.id}
			{user}
			{pastBookable}
			openModalFunction={() => openBookingModalFunction(event)}
		/>
		<EventFilesButton id={event.id} />
		<ExportToCalendarsButton {event} />
	{/if}
</Modal>

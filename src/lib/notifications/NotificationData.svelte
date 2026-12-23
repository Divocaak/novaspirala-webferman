<script>
	import { User } from '$lib/classes/user';
	import LocalisedDateRange from '$lib/locale/LocalisedDateRange.svelte';
	import Pill from '$lib/Pill.svelte';
	import TooltipUser from '$lib/tooltip/TooltipUser.svelte';

	export let user;
	const userData = User.fromJSON(user);

	export let data;
	export let openEventModalFunction;
	export let closeModalFunction;
</script>

{#if data?.event}
	<Pill
		label={data.event.label}
		txtClr={data.event.text_color}
		bgClr={data.event.background_color}
	/>
	<Pill
		label={data.event.venue_label}
		txtClr={data.event.venue_text_color}
		bgClr={data.event.venue_background_color}
	/>
	<br />
	<LocalisedDateRange from={data.event.date_from} to={data.event.date_to} wrap={true} />
	<button
		on:click={() => {
			closeModalFunction();
			openEventModalFunction(data.event.id);
		}}>Detail</button
	>
{:else if data?.userRegistered}
	<TooltipUser
		l_name={data.userRegistered.l_name}
		f_name={data.userRegistered.f_name}
		email={data.userRegistered.email}
		phone={data.userRegistered.phone}
		{user}
	/>
{:else if data?.itRequest}
	<p><b>{data.itRequest.label}</b></p>
	<p>{data.itRequest.description}</p>
	<a href="/itsupport">Detail</a>
{:else if data?.feedback}
	<p>{data.feedback.description}</p>
{/if}

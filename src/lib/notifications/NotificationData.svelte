<script>
	import LocalisedDateRange from '$lib/locale/LocalisedDateRange.svelte';
	import Pill from '$lib/Pill.svelte';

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
{/if}

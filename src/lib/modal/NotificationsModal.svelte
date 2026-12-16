<script>
	import { User } from '$lib/classes/user';
	import Modal from '$lib/modal/Modal.svelte';
	import Pill from '$lib/Pill.svelte';
	import LocalisedDateRange from '$lib/locale/LocalisedDateRange.svelte';

	export let closeModalFunction;
	export let notifications;

	export let user;
	const userData = User.fromJSON(user);

	let error = '';
	let success = '';

	let selectedNotifications = new Set();
	function toggleNotification(id) {
		const updated = new Set(selectedNotifications);
		if (updated.has(id)) updated.delete(id);
		else updated.add(id);
		selectedNotifications = updated;
	}
	function selectAll() {
		selectedNotifications = new Set(notifications.map((n) => n.id));
	}
	function resetAll() {
		selectedNotifications = new Set();
	}

	function getActionLabel(action) {
		const labels = {
			event_created: 'Vytvořeno',
			event_updated: 'Aktualizováno',
			user_registered: 'Nový uživatel',
			it_support_requested: 'IT podpora',
			feedback_added: 'Zpětná vazba',
			booking_opened: 'Rezervace otevřena',
			user_event_added: 'Přiřazení k eventu'
		};

		return labels[action] ?? action;
	}

	async function markAsRead(notifs) {
		const notificationsToRead = Array.isArray(notifs) ? notifs : [notifs];
		const unreadNotifications = notificationsToRead.filter((notif) => !notif.isRead);
		const results = await Promise.all(
			unreadNotifications.map((notif) =>
				fetch('/api/notifications/markAsRead', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ id: notif.id })
				})
			)
		);

		if (results.every((response) => response.ok)) {
			const ids = new Set(unreadNotifications.map((notif) => notif.id));
			notifications = notifications.map((notif) =>
				ids.has(notif.id) ? { ...notif, isRead: 1 } : notif
			);
			selectedNotifications = new Set([...selectedNotifications].filter((id) => !ids.has(id)));
		} else {
			error = 'Některé notifikace se nepodařilo označit jako přečtené.';
		}
	}
</script>

<Modal {closeModalFunction}>
	<h1>Event notifikace</h1>
	<div class="actions">
		<button type="button" on:click={selectAll}>Vybrat vše</button>
		<button type="button" on:click={resetAll}>Zrušit výběr</button>
	</div>
	<table>
		<thead>
			<tr>
				<th></th>
				<th scope="col">Zpráva</th>
				<th scope="col">Typ</th>
				<th scope="col">Datum</th>
				<th scope="col">Stav</th>
				<th></th>
			</tr>
		</thead>
		<tbody>
			{#each notifications as notif}
				<tr class:read={notif.isRead}>
					<td>
						<input
							type="checkbox"
							checked={selectedNotifications.has(notif.id)}
							on:change={() => toggleNotification(notif.id)}
						/>
					</td>

					<td>{notif.message}</td>

					<td>
						<Pill
							label={getActionLabel(notif.action)}
							txtClr="#1F2937"
							bgClr={notif.action === 'event_created' ? '#A8E6CF' : '#F7DC6F'}
						/>
					</td>

					<td><LocalisedDateRange from={notif.created_at} /></td>

					<td>
						{#if notif.isRead}
							Přečteno
						{:else}
							Nepřečteno
						{/if}
					</td>

					<td>
						{#if !notif.isRead}
							<button type="button" on:click={() => markAsRead(notif)}> Označit přečtené </button>
						{/if}
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
	{#if selectedNotifications.size > 0}
		<br />
		<button
			type="button"
			on:click={() => markAsRead(notifications.filter((n) => selectedNotifications.has(n.id)))}
		>
			Označit vybrané jako přečtené ({selectedNotifications.size})
		</button>
	{/if}
</Modal>

<style>
	.actions {
		display: flex;
		gap: 0.5rem;
		margin-bottom: 0.5rem;
	}

	tr.read {
		opacity: 0.55;
	}
</style>

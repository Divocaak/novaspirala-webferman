<script>
	import { User } from '$lib/classes/user';
	import { getLocalisedDate } from '$lib/locale/localisedDateRangeText';
	import Modal from '$lib/modal/Modal.svelte';
	import { getActionPillData } from '$lib/notifications/notificationActionResolvers';
	import NotificationData from '$lib/notifications/NotificationData.svelte';
	import Pill from '$lib/Pill.svelte';
	import TooltipUser from '$lib/tooltip/TooltipUser.svelte';

	export let closeModalFunction;
	export let notifications;
	export let openEventModalFunction;

	export let user;
	const userData = User.fromJSON(user);

	let selectedNotifications = new Set();
	function toggleNotification(id) {
		const updated = new Set(selectedNotifications);
		if (updated.has(id)) updated.delete(id);
		else updated.add(id);
		selectedNotifications = updated;
	}
	const selectAll = () => (selectedNotifications = new Set(notifications.map((n) => n.id)));
	const resetAll = () => (selectedNotifications = new Set());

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
			alert('Některé notifikace se nepodařilo označit jako přečtené.');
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
				<th scope="col">Doručeno</th>
				<th scope="col">Odesílatel</th>
				<th scope="col">Data</th>
				<th scope="col"></th>
				<th></th>
			</tr>
		</thead>
		<tbody>
			{#each notifications as notif}
				<tr class:read={notif.isRead}>
					<td>
						{#if !notif.isRead}
							<input
								type="checkbox"
								checked={selectedNotifications.has(notif.id)}
								on:change={() => toggleNotification(notif.id)}
							/>
						{/if}
					</td>
					<td>{notif.message}</td>
					<td><Pill {...getActionPillData(notif.action)} /></td>
					<td>{getLocalisedDate(notif.created_at, true)}</td>
					<td>
						<TooltipUser
							l_name={notif.actor_l_name}
							f_name={notif.actor_f_name}
							email={notif.actor_email}
							phone={notif.actor_phone}
							{user}
						/>
					</td>
					<td>
						<NotificationData
							data={notif.data}
							{openEventModalFunction}
							{closeModalFunction}
							{user}
						/>
					</td>
					<td>
						{#if !notif.isRead}
							<button type="button" on:click={() => markAsRead(notif)}> Přečteno </button>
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
			Označit {selectedNotifications.size} jako přečtené
		</button>
	{/if}
</Modal>

<style>
	tr.read {
		opacity: 0.55;
	}
</style>

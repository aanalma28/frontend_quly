<script lang="ts">
	import { AlertTriangle, Link2, X } from '@lucide/svelte';
	import Spinner from '#lib/components/ui/Spinner.svelte';
	import GmailIcon from '#lib/components/ui/GmailIcon.svelte';

	interface Props {
		open: boolean;
		connecting: boolean;
		error: string | null;
		onconnect: () => void;
		onclose: () => void;
	}

	let { open, connecting, error, onconnect, onclose }: Props = $props();
</script>

{#if open}
	<div
		class="fixed inset-0 z-[97] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
		role="alertdialog"
		aria-modal="true"
		aria-labelledby="gmail-reconnect-title"
		aria-describedby="gmail-reconnect-description"
	>
		<div class="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
			<div class="flex items-start justify-between gap-3">
				<div class="flex items-start gap-3">
					<span class="flex size-11 shrink-0 items-center justify-center rounded-xl border border-slate-100 bg-white shadow-sm">
						<GmailIcon size={27} />
					</span>
					<div>
						<p class="text-[10px] font-bold uppercase tracking-[0.15em] text-amber-600">
							Koneksi terputus
						</p>
						<h2 id="gmail-reconnect-title" class="mt-1 text-lg font-bold tracking-tight text-slate-950">
							Hubungkan ulang Gmail
						</h2>
						<p id="gmail-reconnect-description" class="mt-1 text-xs leading-5 text-slate-500">
							Draft email yang sudah kamu buat tetap tersimpan. Hubungkan ulang Gmail untuk
							melanjutkan pengiriman tanpa mengoreksi ulang draft.
						</p>
					</div>
				</div>
				<button
					type="button"
					onclick={onclose}
					disabled={connecting}
					class="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
					aria-label="Tutup"
				>
					<X size={17} />
				</button>
			</div>

			<div class="mt-4 flex items-start gap-2 rounded-xl border border-amber-100 bg-amber-50 px-3 py-2.5 text-[11px] leading-5 text-amber-800">
				<AlertTriangle size={15} class="mt-0.5 shrink-0" />
				<span>
					Setelah kembali, draft dan koreksi subjek/body tetap tersedia. Kamu hanya perlu
					melanjutkan review dan mengirim.
				</span>
			</div>

			{#if error}
				<div class="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] leading-5 text-rose-700" role="alert">
					{error}
				</div>
			{/if}

			<div class="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
				<button
					type="button"
					onclick={onclose}
					disabled={connecting}
					class="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
				>
					Nanti
				</button>
				<button
					type="button"
					onclick={onconnect}
					disabled={connecting}
					class="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
				>
					{#if connecting}
						<Spinner label="Membuka koneksi Gmail" /> Menghubungkan...
					{:else}
						<Link2 size={14} /> Hubungkan Gmail
					{/if}
				</button>
			</div>
		</div>
	</div>
{/if}

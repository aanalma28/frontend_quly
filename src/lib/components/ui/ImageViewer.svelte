<script lang="ts">
	import { Download, Minus, Plus, RotateCcw, X } from '@lucide/svelte';

	interface Props {
		src: string;
		alt: string;
		onclose: () => void;
	}

	let { src, alt, onclose }: Props = $props();

	const minScale = 1;
	const maxScale = 6;

	let scale = $state(1);
	let x = $state(0);
	let y = $state(0);
	let animate = $state(true);
	let stage = $state<HTMLDivElement | null>(null);
	let image = $state<HTMLImageElement | null>(null);

	const pointers = new Map<number, { x: number; y: number }>();
	let panStart: { x: number; y: number; originX: number; originY: number } | null = null;
	let pinchStart: { distance: number; scale: number; midX: number; midY: number; originX: number; originY: number } | null =
		null;
	let lastTap = 0;
	let moved = false;

	const percent = $derived(Math.round(scale * 100));

	function clamp(value: number, min: number, max: number) {
		return Math.min(Math.max(value, min), max);
	}

	/** Keep the image from being dragged completely out of view. */
	function clampOffset(nextX: number, nextY: number, nextScale: number) {
		if (!stage || !image || nextScale <= 1) return { x: 0, y: 0 };
		const maxX = Math.max(0, (image.offsetWidth * nextScale - stage.clientWidth) / 2);
		const maxY = Math.max(0, (image.offsetHeight * nextScale - stage.clientHeight) / 2);
		return { x: clamp(nextX, -maxX, maxX), y: clamp(nextY, -maxY, maxY) };
	}

	/** Zoom toward a point (client coordinates) so that point stays under the cursor/fingers. */
	function zoomAt(nextScale: number, clientX?: number, clientY?: number) {
		const target = clamp(nextScale, minScale, maxScale);
		if (!stage) return;
		const rect = stage.getBoundingClientRect();
		const px = (clientX ?? rect.left + rect.width / 2) - (rect.left + rect.width / 2);
		const py = (clientY ?? rect.top + rect.height / 2) - (rect.top + rect.height / 2);
		const ratio = target / scale;
		const next = clampOffset(px - (px - x) * ratio, py - (py - y) * ratio, target);
		scale = target;
		x = next.x;
		y = next.y;
	}

	function reset() {
		animate = true;
		scale = 1;
		x = 0;
		y = 0;
	}

	function onWheel(event: WheelEvent) {
		event.preventDefault();
		animate = false;
		const factor = Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0025));
		zoomAt(scale * factor, event.clientX, event.clientY);
	}

	function onPointerDown(event: PointerEvent) {
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
		animate = false;
		moved = false;
		if (pointers.size === 1) {
			panStart = { x: event.clientX, y: event.clientY, originX: x, originY: y };
		} else if (pointers.size === 2) {
			const [a, b] = [...pointers.values()];
			pinchStart = {
				distance: Math.hypot(a.x - b.x, a.y - b.y),
				scale,
				midX: (a.x + b.x) / 2,
				midY: (a.y + b.y) / 2,
				originX: x,
				originY: y
			};
			panStart = null;
		}
	}

	function onPointerMove(event: PointerEvent) {
		if (!pointers.has(event.pointerId)) return;
		pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

		if (pointers.size >= 2 && pinchStart && stage) {
			const [a, b] = [...pointers.values()];
			const distance = Math.hypot(a.x - b.x, a.y - b.y);
			const target = clamp((pinchStart.scale * distance) / pinchStart.distance, minScale, maxScale);
			const rect = stage.getBoundingClientRect();
			const px = pinchStart.midX - (rect.left + rect.width / 2);
			const py = pinchStart.midY - (rect.top + rect.height / 2);
			const ratio = target / pinchStart.scale;
			const midX = (a.x + b.x) / 2;
			const midY = (a.y + b.y) / 2;
			const next = clampOffset(
				px - (px - pinchStart.originX) * ratio + (midX - pinchStart.midX),
				py - (py - pinchStart.originY) * ratio + (midY - pinchStart.midY),
				target
			);
			scale = target;
			x = next.x;
			y = next.y;
			moved = true;
			return;
		}

		if (panStart && scale > 1) {
			const dx = event.clientX - panStart.x;
			const dy = event.clientY - panStart.y;
			if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
			const next = clampOffset(panStart.originX + dx, panStart.originY + dy, scale);
			x = next.x;
			y = next.y;
		}
	}

	function onPointerUp(event: PointerEvent) {
		pointers.delete(event.pointerId);
		if (pointers.size < 2) pinchStart = null;
		if (pointers.size === 1) {
			const [rest] = [...pointers.values()];
			panStart = { x: rest.x, y: rest.y, originX: x, originY: y };
			return;
		}
		if (pointers.size > 0) return;
		panStart = null;

		// Double tap / double click toggles between fit and 2.5x at that point.
		if (!moved && event.type === 'pointerup') {
			const now = Date.now();
			if (now - lastTap < 300) {
				animate = true;
				if (scale > 1) reset();
				else zoomAt(2.5, event.clientX, event.clientY);
				lastTap = 0;
			} else {
				lastTap = now;
			}
		}
	}

	function zoomBy(factor: number) {
		animate = true;
		zoomAt(scale * factor);
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') onclose();
		else if (event.key === '+' || event.key === '=') zoomBy(1.4);
		else if (event.key === '-') zoomBy(1 / 1.4);
		else if (event.key === '0') reset();
	}

	$effect(() => {
		if (typeof document === 'undefined') return;
		const previous = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		return () => {
			document.body.style.overflow = previous;
		};
	});

	// Wheel needs a non-passive listener so the page does not scroll/zoom.
	$effect(() => {
		if (!stage) return;
		const element = stage;
		element.addEventListener('wheel', onWheel, { passive: false });
		return () => element.removeEventListener('wheel', onWheel);
	});
</script>

<svelte:window onkeydown={onKeydown} />

<div class="fixed inset-0 z-[90] flex flex-col bg-slate-950/95" role="dialog" aria-modal="true" aria-label={alt}>
	<div class="flex shrink-0 items-center justify-between gap-2 px-3 py-2 text-white sm:px-4">
		<p class="truncate text-xs text-slate-300">{alt}</p>
		<div class="flex items-center gap-1">
			<button type="button" class="viewer-btn" onclick={() => zoomBy(1 / 1.4)} disabled={scale <= minScale} aria-label="Perkecil">
				<Minus size={16} />
			</button>
			<span class="w-12 text-center text-xs tabular-nums text-slate-300">{percent}%</span>
			<button type="button" class="viewer-btn" onclick={() => zoomBy(1.4)} disabled={scale >= maxScale} aria-label="Perbesar">
				<Plus size={16} />
			</button>
			<button type="button" class="viewer-btn" onclick={reset} disabled={scale === 1} aria-label="Kembalikan ukuran">
				<RotateCcw size={15} />
			</button>
			<a class="viewer-btn" href={src} target="_blank" rel="noreferrer" aria-label="Buka gambar asli">
				<Download size={15} />
			</a>
			<button type="button" class="viewer-btn ml-1 bg-white/15" onclick={onclose} aria-label="Tutup">
				<X size={17} />
			</button>
		</div>
	</div>

	<div
		bind:this={stage}
		class="relative min-h-0 flex-1 touch-none select-none overflow-hidden"
		class:cursor-grab={scale > 1}
		role="presentation"
		onpointerdown={onPointerDown}
		onpointermove={onPointerMove}
		onpointerup={onPointerUp}
		onpointercancel={onPointerUp}
	>
		<div class="flex h-full w-full items-center justify-center p-2 sm:p-4">
			<img
				bind:this={image}
				{src}
				{alt}
				draggable="false"
				class="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
				style:transform="translate3d({x}px, {y}px, 0) scale({scale})"
				style:transition={animate ? 'transform 180ms ease-out' : 'none'}
			/>
		</div>
	</div>

	<p class="shrink-0 pb-3 text-center text-[11px] text-slate-400">
		Cubit atau scroll untuk zoom · geser untuk melihat bagian lain · ketuk dua kali untuk perbesar
	</p>
</div>

<style>
	.viewer-btn {
		display: inline-grid;
		width: 34px;
		height: 34px;
		place-items: center;
		border-radius: 999px;
		color: white;
		transition: background 150ms ease;
	}

	.viewer-btn:hover:not(:disabled) {
		background: rgb(255 255 255 / 15%);
	}

	.viewer-btn:disabled {
		opacity: 0.35;
	}
</style>

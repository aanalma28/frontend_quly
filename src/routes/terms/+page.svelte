<script lang="ts">
	import { ExternalLink } from '@lucide/svelte';
	import LegalPageShell from '#lib/components/legal/LegalPageShell.svelte';

	const linkClass =
		'inline-flex items-center gap-1 font-semibold text-indigo-700 underline decoration-indigo-200 underline-offset-2';
</script>

<LegalPageShell
	title="Syarat & Ketentuan"
	eyebrow="Terms of Service"
	description="Ketentuan ini mengatur penggunaan layanan Quly. Dengan mendaftar atau menggunakan Quly, kamu menyetujui syarat dan ketentuan di bawah ini."
	updated="26 Desember 2026"
	active="terms"
>
	<section class="border-b border-slate-100 py-7 first:pt-4">
		<h2 class="text-lg font-bold tracking-tight text-slate-950">1. Ketentuan Penggunaan</h2>
		<div class="mt-3 space-y-3 text-sm leading-7 text-slate-600">
			<p>
				Dengan membuat akun, mengakses, atau menggunakan layanan Quly, kamu menyatakan telah
				membaca, memahami, dan menyetujui Syarat &amp; Ketentuan ini. Jika kamu tidak setuju,
				mohon berhenti menggunakan layanan Quly.
			</p>
			<p>
				Kamu wajib memberikan data yang benar, lengkap, dan terbaru, serta bertanggung jawab
				menjaga kerahasiaan kredensial akun dan seluruh aktivitas yang dilakukan melalui akunmu.
				Akun bersifat pribadi dan tidak boleh digunakan bersama, dipinjamkan, atau
				diperjualbelikan kepada pihak lain.
			</p>
		</div>
	</section>

	<section class="border-b border-slate-100 py-7">
		<h2 class="text-lg font-bold tracking-tight text-slate-950">2. Deskripsi Layanan</h2>
		<div class="mt-3 space-y-3 text-sm leading-7 text-slate-600">
			<p>
				Quly adalah layanan perangkat lunak (SaaS) berbasis AI untuk membantu pencari kerja
				menemukan lowongan, menyiapkan profil dan CV, menilai kecocokan lowongan, serta
				mengotomatiskan pengiriman dan pelacakan status lamaran kerja.
			</p>
			<p>
				Quly bukan perusahaan rekrutmen, agen tenaga kerja, atau perwakilan pemberi kerja.
				Keputusan akhir mengenai proses seleksi dan penerimaan kerja tetap berada pada
				perusahaan tujuan.
			</p>
		</div>
	</section>

	<section class="border-b border-slate-100 py-7">
		<h2 class="text-lg font-bold tracking-tight text-slate-950">3. Pembayaran, Paket &amp; Kredit</h2>
		<div class="mt-3 space-y-3 text-sm leading-7 text-slate-600">
			<p>
				Quly menyediakan paket berlangganan dan kredit untuk beberapa fitur AI. Harga, komposisi
				paket, dan biaya fitur ditampilkan pada halaman Paket &amp; Kredit sebelum transaksi
				dilakukan dan dapat berubah dari waktu ke waktu.
			</p>

			<div class="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
				<h3 class="text-sm font-bold text-slate-900">Mitra pembayaran</h3>
				<p class="mt-1.5">
					Pembayaran di Quly diproses melalui <strong>DOIT</strong>, layanan
					<em>merchant aggregator</em> yang dikelola oleh <strong>PT Jawara Solusi Nusantara</strong>.
					DOIT terhubung dengan <strong>PT Manjo Teknologi Indonesia</strong>, Penyedia Jasa
					Pembayaran (PJP) Kategori 2 dengan layanan <em>Payment Gateway</em> yang memiliki izin
					dari Bank Indonesia.
				</p>
				<p class="mt-2">
					Pembayaran dilakukan di halaman pembayaran DOIT menggunakan QRIS atau metode lain yang
					tersedia di halaman tersebut. Otorisasi, kliring, dan penyelesaian (settlement)
					transaksi dilaksanakan sesuai ketentuan mitra pembayaran. Quly tidak menerima maupun
					menyimpan PIN, kata sandi, data kartu, atau kredensial rekening/dompet digitalmu.
				</p>
			</div>

			<ul class="list-disc space-y-1.5 pl-5">
				<li>
					Harga yang tertera adalah harga final. Quly <strong>tidak membebankan biaya
					tambahan</strong> (surcharge) atas penggunaan metode pembayaran apa pun.
				</li>
				<li>
					Paket atau kredit aktif setelah pembayaran dikonfirmasi berhasil oleh mitra pembayaran.
					Transaksi yang kedaluwarsa, dibatalkan, atau gagal tidak menambah kredit.
				</li>
				<li>
					Untuk melindungi pengguna, transaksi dapat melalui sistem deteksi penipuan (fraud
					detection). Transaksi yang terindikasi berisiko tinggi atau mencurigakan dapat
					ditolak, dibatalkan, atau ditahan sementara oleh Quly, DOIT, dan/atau mitra PJP hingga
					proses verifikasi selesai.
				</li>
				<li>
					Quly tidak menjamin ketersediaan setiap metode pembayaran dan tidak bertanggung jawab
					atas gangguan yang berasal dari sistem bank, mitra pembayaran, prinsipal pembayaran,
					atau jaringan pihak ketiga di luar kendali wajar Quly.
				</li>
			</ul>
			<p>
				Informasi mengenai layanan DOIT dapat dilihat di
				<a href="https://www.doit.id" target="_blank" rel="noreferrer" class={linkClass}>
					situs resmi DOIT <ExternalLink size={12} />
				</a>.
			</p>
		</div>
	</section>

	<section class="border-b border-slate-100 py-7">
		<h2 class="text-lg font-bold tracking-tight text-slate-950">
			4. Pengembalian Dana, Pembatalan &amp; Chargeback
		</h2>
		<div class="mt-3 space-y-3 text-sm leading-7 text-slate-600">
			<p>
				Saldo kredit dan paket yang telah aktif bersifat <strong>non-refundable</strong> dan tidak
				dapat diuangkan, dipindahtangankan, atau dikembalikan dalam bentuk uang tunai, kecuali
				diwajibkan oleh hukum yang berlaku atau dalam kondisi berikut:
			</p>
			<ul class="list-disc space-y-1.5 pl-5">
				<li>dana terpotong tetapi paket atau kredit tidak bertambah setelah diverifikasi;</li>
				<li>terjadi penagihan ganda (double charge) untuk transaksi yang sama;</li>
				<li>terdapat kesalahan perhitungan nominal dari sisi Quly.</li>
			</ul>
			<p>
				Permintaan pengembalian dana dapat diajukan melalui kanal pengaduan pada bagian
				Hubungi Kami dengan menyertakan email akun, waktu transaksi, nominal, dan bukti
				pembayaran. Pengembalian dana yang disetujui diproses melalui mitra pembayaran sesuai
				ketentuan dan waktu proses yang berlaku pada mitra tersebut.
			</p>
			<p>
				Apabila terjadi chargeback, pembatalan oleh mitra pembayaran, atau transaksi terbukti
				sebagai penipuan, Quly berhak membatalkan paket atau menarik kembali kredit yang berasal
				dari transaksi tersebut serta menangguhkan akun terkait.
			</p>
		</div>
	</section>

	<section class="border-b border-slate-100 py-7">
		<h2 class="text-lg font-bold tracking-tight text-slate-950">5. Larangan Penyalahgunaan</h2>
		<div class="mt-3 space-y-3 text-sm leading-7 text-slate-600">
			<p>Kamu dilarang menggunakan Quly untuk:</p>
			<ul class="list-disc space-y-1.5 pl-5">
				<li>mengirim spam atau email massal yang tidak relevan dan tidak diminta;</li>
				<li>melakukan penipuan, pemalsuan identitas, atau menyampaikan informasi yang menyesatkan;</li>
				<li>menyebarkan malware, virus, atau kode berbahaya lainnya;</li>
				<li>melanggar hukum yang berlaku, hak pihak lain, atau kebijakan penyedia email seperti Google Gmail;</li>
				<li>mengakali sistem kuota, kredit, keamanan, atau pembatasan layanan Quly;</li>
				<li>
					melakukan transaksi yang berkaitan dengan tindak pidana, termasuk namun tidak terbatas
					pada pencucian uang, pendanaan terorisme, perjudian, penipuan, korupsi, atau
					penyalahgunaan metode pembayaran milik orang lain;
				</li>
				<li>menjual kembali, menyewakan, atau membagikan akses akun dan kredit kepada pihak ketiga.</li>
			</ul>
			<p>
				Quly mematuhi ketentuan Bank Indonesia dan peraturan perundang-undangan terkait Anti
				Pencucian Uang dan Pencegahan Pendanaan Terorisme (APU PPT). Quly berhak meminta
				informasi tambahan, menolak transaksi, serta menangguhkan atau menghentikan akses akun
				yang melanggar ketentuan ini, dan dapat melaporkannya kepada pihak berwenang apabila
				diwajibkan oleh hukum.
			</p>
		</div>
	</section>

	<section class="border-b border-slate-100 py-7">
		<h2 class="text-lg font-bold tracking-tight text-slate-950">
			6. Batasan Tanggung Jawab (Disclaimer)
		</h2>
		<div class="mt-3 space-y-3 text-sm leading-7 text-slate-600">
			<p>
				Quly bertindak sebagai alat bantu efisiensi pengiriman lamaran dan pengelolaan proses
				karier. Quly tidak menjamin bahwa pengguna akan mendapatkan panggilan wawancara,
				respons dari perusahaan, atau pekerjaan.
			</p>
			<p>
				Kamu bertanggung jawab memeriksa kebenaran CV, email, subjek, isi pesan, alamat
				penerima, dan dokumen yang dikirim. Quly tidak bertanggung jawab atas keputusan
				perusahaan tujuan, gangguan layanan pihak ketiga, atau kerugian yang timbul dari
				informasi yang tidak akurat.
			</p>
		</div>
	</section>

	<section class="border-b border-slate-100 py-7">
		<h2 class="text-lg font-bold tracking-tight text-slate-950">7. Keadaan Memaksa (Force Majeure)</h2>
		<div class="mt-3 space-y-3 text-sm leading-7 text-slate-600">
			<p>
				Quly tidak bertanggung jawab atas keterlambatan atau kegagalan layanan yang disebabkan
				oleh keadaan di luar kendali wajar, termasuk bencana alam, kebakaran, huru-hara, perang,
				pemadaman listrik berkepanjangan, gangguan server atau jaringan telekomunikasi yang
				bukan akibat kelalaian Quly, kegagalan sistem perbankan atau mitra pembayaran, serta
				kebijakan pemerintah.
			</p>
			<p>
				Dalam keadaan tersebut, Quly akan berupaya memberikan informasi melalui kanal resmi dan
				memulihkan layanan secepat mungkin.
			</p>
		</div>
	</section>

	<section class="border-b border-slate-100 py-7">
		<h2 class="text-lg font-bold tracking-tight text-slate-950">8. Penangguhan &amp; Pengakhiran Layanan</h2>
		<div class="mt-3 space-y-3 text-sm leading-7 text-slate-600">
			<p>
				Kamu dapat berhenti menggunakan Quly kapan saja. Quly dapat menangguhkan atau mengakhiri
				akses akun apabila kamu melanggar Syarat &amp; Ketentuan ini, terdapat indikasi
				transaksi mencurigakan atau penipuan, terdapat permintaan dari otoritas yang berwenang,
				atau terdapat kebijakan pemerintah maupun Bank Indonesia yang mengharuskannya.
			</p>
			<p>
				Pengakhiran layanan tidak menghapus kewajiban yang telah timbul sebelumnya, termasuk
				kewajiban pembayaran atas transaksi yang telah berhasil.
			</p>
		</div>
	</section>

	<section class="border-b border-slate-100 py-7">
		<h2 class="text-lg font-bold tracking-tight text-slate-950">9. Hukum yang Berlaku &amp; Penyelesaian Sengketa</h2>
		<div class="mt-3 space-y-3 text-sm leading-7 text-slate-600">
			<p>
				Syarat &amp; Ketentuan ini tunduk pada dan ditafsirkan berdasarkan hukum Negara Republik
				Indonesia.
			</p>
			<p>
				Setiap perselisihan akan diselesaikan terlebih dahulu secara musyawarah untuk mufakat.
				Apabila tidak tercapai kesepakatan dalam waktu 30 (tiga puluh) hari kalender sejak
				perselisihan disampaikan, para pihak dapat menempuh penyelesaian melalui lembaga
				penyelesaian sengketa konsumen atau pengadilan yang berwenang sesuai peraturan
				perundang-undangan yang berlaku.
			</p>
		</div>
	</section>

	<section class="border-b border-slate-100 py-7">
		<h2 class="text-lg font-bold tracking-tight text-slate-950">10. Perubahan Ketentuan</h2>
		<div class="mt-3 space-y-3 text-sm leading-7 text-slate-600">
			<p>
				Quly berhak memperbarui Syarat &amp; Ketentuan ini sewaktu-waktu untuk menyesuaikan
				layanan, fitur, ketentuan mitra pembayaran, atau kewajiban hukum. Versi terbaru akan
				ditampilkan di halaman ini beserta tanggal pembaruannya.
			</p>
			<p>
				Apabila sebagian ketentuan dinyatakan tidak sah atau tidak dapat diberlakukan, ketentuan
				lainnya tetap berlaku. Penggunaan layanan Quly setelah pembaruan berlaku berarti kamu
				menyetujui ketentuan yang diperbarui.
			</p>
		</div>
	</section>

	<section class="py-7 last:pb-4">
		<h2 class="text-lg font-bold tracking-tight text-slate-950">11. Hubungi Kami &amp; Pengaduan</h2>
		<div class="mt-3 space-y-3 text-sm leading-7 text-slate-600">
			<p>
				Quly dioperasikan sebagai usaha perorangan yang berdomisili di Kudus, Jawa Tengah,
				Indonesia. Pertanyaan, pengaduan transaksi, atau permintaan pengembalian dana dapat
				disampaikan secara tertulis melalui:
			</p>
			<ul class="list-disc space-y-1.5 pl-5">
				<li>
					Email:
					<a href="mailto:adminquly51126@gmail.com" class={linkClass}>adminquly51126@gmail.com</a>
				</li>
				<li>
					WhatsApp:
					<a href="https://wa.me/628131894301" target="_blank" rel="noreferrer" class={linkClass}>
						08131894301 <ExternalLink size={12} />
					</a>
				</li>
				<li>Halaman <a href="/support" class={linkClass}>Bantuan</a> di situs Quly.</li>
			</ul>
			<p>
				Setiap pengaduan akan dicatat dan ditindaklanjuti. Untuk pengaduan terkait pembayaran,
				Quly akan berkoordinasi dengan mitra pembayaran sesuai prosedur penanganan pengaduan
				yang berlaku.
			</p>
		</div>
	</section>
</LegalPageShell>

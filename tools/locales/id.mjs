/**
 * The Indonesian translations.
 *
 * Each entry is `[message, description]`. A missing key falls back to the
 * English source at build time, so a partial file is still usable.
 */
export default {
    appName: ["Kintsugi", "Nama ekstensi ini."],
    appTagline: [
        "Ubah novel web mana pun menjadi buku yang layak disimpan.",
        "Deskripsi singkat ekstensi ini.",
    ],

    // --- Workbench ---
    workbenchTitle: ["Meja kerja", "Judul halaman utama."],
    workbenchStoryDetails: ["Detail cerita", "Judul panel metadata."],
    workbenchCover: ["Sampul", "Judul bagian sampul."],
    workbenchOptions: ["Pilihan", "Judul bagian opsi."],
    workbenchChapters: ["Bab", "Judul daftar bab."],
    workbenchChapterCount: [
        "$VISIBLE$ dari $TOTAL$",
        "Berapa banyak bab yang terlihat dari total yang ditemukan.",
    ],
    workbenchPack: ["Buat EPUB", "Tombol untuk menyusun buku."],
    workbenchCancel: ["Batal", "Tombol untuk menghentikan unduhan."],
    workbenchRetry: ["Coba lagi", "Tombol untuk memulai lagi unduhan yang gagal atau dibatalkan."],
    workbenchDismiss: ["Tutup", "Tombol untuk menyembunyikan status unduhan yang selesai."],
    workbenchSavedAs: ["Disimpan sebagai $FILE$ ($SIZE$)", "Ditampilkan setelah buku disimpan."],
    workbenchSelectAll: ["Pilih semua", "Tombol untuk memilih semua bab."],
    workbenchSelectNone: ["Batalkan semua", "Tombol untuk membatalkan pilihan semua bab."],
    workbenchInvert: ["Balik", "Tombol untuk membalik pilihan."],
    workbenchRanges: ["Rentang", "Tombol untuk memilih rentang bab."],
    workbenchRangeTitle: ["Pilih rentang", "Judul dialog rentang."],
    workbenchRangeFrom: ["Bab pertama", "Bab pertama dalam rentang."],
    workbenchRangeTo: ["Bab terakhir", "Bab terakhir dalam rentang."],
    workbenchRangeCount: ["$COUNT$ bab", "Berapa banyak bab yang ada dalam rentang."],
    workbenchRangeCountOne: [
        "$COUNT$ bab",
        "Berapa banyak bab yang ada dalam rentang, ketika hanya ada satu.",
    ],
    workbenchRangeSelect: ["Pilih rentang", "Memilih bab dalam rentang."],
    workbenchRangeDeselect: ["Batalkan rentang", "Membatalkan pilihan bab dalam rentang."],
    workbenchRangeInvalid: [
        "Masukkan nomor bab antara 1 dan $COUNT$.",
        "Ditampilkan saat rentang tidak dapat dipakai.",
    ],
    workbenchFilter: ["Saring", "Tombol untuk membuka penyaring."],
    workbenchSortLabel: ["Urutan bab", "Nama kendali yang mengurutkan daftar bab."],
    workbenchSortListed: ["Sesuai daftar", "Urutan seperti diberikan oleh situs."],
    workbenchSortNumber: ["Menurut nomor", "Urutan bab menurut nomornya."],
    workbenchSortTitle: ["Menurut judul", "Urutan bab menurut judulnya."],
    workbenchBusy: [
        "Sebuah buku sedang dibuat",
        "Alasan tombol Buat tidak tersedia saat unduhan berjalan.",
    ],
    workbenchNoChaptersSelected: [
        "Tidak ada bab yang dipilih",
        "Ditampilkan saat tidak ada yang dicentang.",
    ],
    workbenchWaitingForChapters: ["Mencari bab…", "Ditampilkan saat daftar bab sedang dimuat."],
    workbenchFieldTitle: ["Judul", "Judul cerita."],
    workbenchFieldAuthor: ["Penulis", "Penulis cerita."],
    workbenchFieldLanguage: ["Bahasa", "Bahasa cerita."],
    workbenchFieldFilename: ["Nama berkas", "Nama untuk menyimpan berkas EPUB."],
    workbenchResetFilename: ["Atur ulang", "Mengembalikan nama berkas ke bawaan."],
    workbenchRemoveCover: ["Hapus sampul", "Menghapus gambar sampul."],
    workbenchIncludeAuthorNotes: [
        "Sertakan catatan penulis",
        "Mempertahankan catatan di akhir bab.",
    ],
    workbenchIncludeTocPage: [
        "Sertakan daftar isi sebagai bab",
        "Menambahkan daftar isi sebagai satu bab.",
    ],
    workbenchOptionsHint: [
        "Ini berlaku untuk setiap buku yang Anda buat.",
        "Menjelaskan bahwa sakelar ini mengubah pengaturan.",
    ],
    workbenchMoreOptions: ["Pilihan lainnya", "Membuka halaman pengaturan lengkap."],
    workbenchCoverUrl: ["Alamat gambar sampul", "Alamat gambar sampul."],
    workbenchNoStoryHere: [
        "Tidak ada cerita di halaman ini",
        "Ditampilkan saat halaman ini bukan cerita.",
    ],
    workbenchNoStoryHint: [
        "Pastikan ini halaman daftar bab cerita, atau tunjukkan pada Kintsugi letak bab-babnya.",
        "Ditampilkan di bawah daftar bab yang kosong.",
    ],
    workbenchFieldUrl: ["Alamat cerita", "Kolom yang berisi alamat halaman cerita."],
    workbenchFieldUrlHint: ["Tempelkan alamat daftar bab.", "Petunjuk di bawah kolom alamat."],
    workbenchLoadStory: ["Muat", "Tombol untuk memuat cerita dari alamat tersebut."],
    workbenchUrlInvalid: [
        "Itu bukan alamat web.",
        "Ditampilkan ketika alamat tidak dapat dipakai.",
    ],
    accessTitle: ["Izinkan akses ke situs ini", "Judul permintaan akses."],
    accessText: [
        "Kintsugi hanya dapat membaca situs yang Anda izinkan. Halaman dibaca di mesin Anda, dan tidak ada yang dikirim ke mana pun.",
        "Penjelasan di bawah permintaan akses.",
    ],
    accessGrant: ["Izinkan akses", "Tombol yang meminta akses dari peramban."],
    accessDenied: [
        "Akses tidak diizinkan, jadi cerita tidak dapat dibaca.",
        "Ditampilkan ketika permintaan peramban ditolak.",
    ],
    accessGranted: [
        "Kintsugi sekarang bisa membaca situs ini.",
        "Ditampilkan setelah situs baru saja diizinkan.",
    ],

    // --- Chapter states ---
    chapterStateQueued: ["Antre", "Bab yang menunggu diambil."],
    chapterStateFetching: ["Mengambil", "Bab yang sedang diambil."],
    chapterStateLoaded: ["Dimuat", "Bab yang sudah dibaca."],
    chapterStateDownloaded: ["Terunduh", "Bab yang sudah ada di dalam buku."],
    chapterStateFailed: ["Gagal", "Bab yang tidak dapat dibaca."],
    chapterStateNotStarted: ["Belum dimulai", "Bab yang belum diambil."],

    // --- Progress phases ---
    phasePreparing: ["Menyiapkan", "Tahap pertama dari sebuah unduhan."],
    phaseFetchingChapters: ["Mengambil bab", "Tahap yang membaca bab-bab."],
    phaseDownloadingImages: ["Mengunduh gambar", "Tahap yang membaca gambar-gambar."],
    phaseBuildingEpub: ["Menyusun EPUB", "Tahap yang merakit buku."],
    phaseSaving: ["Menyimpan", "Tahap yang menulis berkas."],
    phaseComplete: ["Tersimpan", "Ditampilkan saat buku tersimpan."],
    phaseFailed: ["Gagal", "Ditampilkan saat unduhan gagal."],
    phaseCancelled: ["Dibatalkan", "Ditampilkan saat unduhan dihentikan."],

    // --- Popup ---
    popupOpenWorkbench: ["Buka meja kerja", "Tombol utama pada popup."],
    popupLibraryShort: ["Pustaka", "Label tombol pustaka pada popup."],
    popupWorkbenchShort: ["Meja kerja", "Label tombol meja kerja pada popup."],
    popupSettings: ["Pengaturan", "Tombol pengaturan pada popup."],
    popupNoStory: [
        "Tidak ada cerita terdeteksi di halaman ini.",
        "Ditampilkan saat halaman ini bukan cerita.",
    ],
    popupWelcome: [
        "Selamat datang di Kintsugi. Mari siapkan semuanya sebelum buku pertama Anda.",
        "Ditampilkan pada penggunaan pertama, sebelum panduan.",
    ],
    popupGetStarted: ["Siapkan Kintsugi", "Tombol popup yang membuka panduan."],
    popupSaved: ["Buku Anda sudah siap.", "Ditampilkan saat unduhan selesai."],
    popupTryAgain: ["Coba lagi", "Tombol coba lagi pada popup."],
    popupChecking: [
        "Sedang melihat halaman ini…",
        "Ditampilkan saat popup menunggu pekerja latar belakang.",
    ],
    popupUnsupportedHost: [
        "$HOST$ belum didukung.",
        "Ditampilkan saat tidak ada parser yang cocok dengan situs saat ini.",
    ],
    popupChapterCount: ["$COUNT$ bab", "Berapa banyak bab yang ditemukan popup."],
    popupChapterCountOne: [
        "$COUNT$ bab",
        "Berapa banyak bab yang ditemukan popup, ketika hanya ada satu.",
    ],

    // --- Options ---
    optionsAppearance: ["Tampilan", "Kelompok pengaturan tampilan."],
    optionsStory: ["Cerita", "Kelompok pengaturan cerita."],
    optionsEpub: ["EPUB", "Kelompok pengaturan EPUB."],
    optionsImages: ["Gambar", "Kelompok pengaturan gambar."],
    optionsBehaviour: ["Perilaku", "Kelompok pengaturan perilaku."],
    optionsAdvanced: ["Lanjutan", "Kelompok pengaturan lanjutan."],
    optionsTheme: ["Tema", "Pengaturan tema."],
    optionsAccent: ["Warna aksen", "Pengaturan warna aksen."],
    optionsDensity: ["Kepadatan", "Pengaturan kepadatan."],
    optionsThemeSystem: ["Sistem", "Pilihan tema sistem."],
    optionsThemeLight: ["Terang", "Pilihan tema terang."],
    optionsThemeDark: ["Gelap", "Pilihan tema gelap."],
    optionsAccentGold: ["Emas", "Pilihan aksen emas."],
    optionsAccentInk: ["Tinta", "Pilihan aksen tinta."],
    optionsAccentVerdigris: ["Verdigris", "Pilihan aksen verdigris."],
    optionsAccentPlum: ["Prem", "Pilihan aksen prem."],
    optionsDensityComfortable: ["Longgar", "Pilihan kepadatan longgar."],
    optionsDensityCompact: ["Padat", "Pilihan kepadatan padat."],
    optionsSearchSettings: ["Cari pengaturan", "Kotak pencarian pengaturan."],
    optionsSiteAccess: ["Akses situs", "Daftar situs yang boleh dibaca ekstensi."],
    optionsRevoke: ["Cabut akses", "Menghapus akses ke sebuah situs."],
    optionsRevokeAll: ["Cabut semua akses", "Menghapus akses ke semua situs."],
    optionsRevokeAllConfirm: [
        "Kintsugi tidak akan bisa membaca situs-situs ini sampai Anda mengizinkannya lagi satu per satu.",
        "Penjelasan di dialog yang mencabut akses ke semua situs.",
    ],
    optionsSiteAccessEmpty: [
        "Belum ada situs. Kintsugi bertanya saat Anda membuka cerita.",
        "Keadaan kosong daftar akses.",
    ],
    optionsSiteAccessHint: [
        "Kintsugi hanya dapat membaca situs yang tercantum di sini.",
        "Petunjuk di bawah judul akses.",
    ],
    optionsRevoked: ["Akses ke situs tersebut dicabut.", "Ditampilkan setelah akses dicabut."],
    optionsRevokedAll: [
        "Akses ke semua situs dicabut.",
        "Ditampilkan setelah semua akses dicabut.",
    ],
    optionsExportSettings: ["Ekspor pengaturan", "Menyimpan pengaturan ke berkas."],
    optionsImportSettings: ["Impor pengaturan", "Memuat pengaturan dari berkas."],
    optionsResetAll: [
        "Atur ulang semua pengaturan",
        "Mengembalikan setiap pengaturan ke nilai bawaan.",
    ],
    optionsExported: [
        "Pengaturan telah disimpan ke berkas.",
        "Ditampilkan setelah pengaturan diekspor.",
    ],
    optionsImported: [
        "Pengaturan telah dimuat dari berkas.",
        "Ditampilkan setelah pengaturan diimpor.",
    ],
    optionsImportInvalid: [
        "Berkas itu bukan berkas pengaturan Kintsugi.",
        "Ditampilkan ketika berkas yang diimpor tidak dapat dibaca.",
    ],
    optionsResetDone: [
        "Setiap pengaturan kembali ke nilai bawaannya.",
        "Ditampilkan setelah pengaturan diatur ulang.",
    ],
    optionsResetConfirm: [
        "Setiap pengaturan kembali ke nilai bawaannya. Pustaka dan situs tersimpan Anda tidak tersentuh.",
        "Penjelasan pada dialog atur ulang.",
    ],
    optionsResetConfirmAction: ["Atur ulang semua", "Tombol konfirmasi pada dialog atur ulang."],
    optionsPrivacyNote: [
        "Kintsugi tidak mengirim apa pun ke siapa pun. Setiap permintaan jaringan hanya menuju situs yang sedang Anda baca.",
        "Catatan di kaki pengaturan.",
    ],

    // --- Options: library ---
    optionsLibrary: ["Pustaka", "Tab pustaka dan buku-buku yang telah Anda buat."],
    optionsLibraryEmptyTitle: ["Pustaka Anda kosong.", "Judul pustaka yang kosong."],
    optionsLibraryEmptyText: [
        "Buku yang Anda buat disimpan di sini, sehingga Anda dapat memperbarui buku saat ada bab baru.",
        "Penjelasan untuk pustaka yang kosong.",
    ],
    optionsNoResults: [
        "Tidak ada yang cocok dengan pencarian itu.",
        "Ditampilkan saat pencarian pengaturan tidak menemukan hasil.",
    ],
    optionsNavLabel: ["Kelompok pengaturan", "Nama yang dapat diakses untuk navigasi pengaturan."],
    optionsLibraryMeta: ["$CHAPTERS$ bab · $SIZE$", "Baris metadata pada kartu pustaka."],
    optionsLibraryMetaOne: [
        "$CHAPTERS$ bab · $SIZE$",
        "Baris metadata pada kartu pustaka, ketika buku hanya memiliki satu bab.",
    ],
    optionsLibraryImport: [
        "Impor dari WebToEpub",
        "Tombol untuk mengimpor pustaka yang diekspor oleh WebToEpub 1.x.",
    ],
    optionsLibraryImported: [
        "$COUNT$ buku diimpor.",
        "Konfirmasi setelah mengimpor pustaka yang berisi beberapa buku.",
    ],
    optionsLibraryImportedOne: [
        "$COUNT$ buku diimpor.",
        "Konfirmasi setelah mengimpor pustaka yang berisi satu buku.",
    ],
    optionsLibraryTooLarge: [
        "Berkas itu terlalu besar untuk diimpor. Pustaka terbesar yang dapat dibaca Kintsugi adalah $SIZE$.",
        "Ditampilkan ketika pengguna memilih ekspor pustaka yang lebih besar dari yang dapat dibaca Kintsugi.",
    ],
    libraryRemove: ["Hapus", "Menghapus buku dari pustaka."],
    libraryRemoveTitle: ["Hapus buku ini dari pustaka?", "Judul dialog hapus."],
    libraryRemoveConfirm: [
        "EPUB yang Anda simpan tetap di tempatnya. Hanya entrinya di pustaka yang dihapus.",
        "Penjelasan di dialog hapus.",
    ],
    libraryRemoved: ["Dihapus dari pustaka.", "Konfirmasi setelah menghapus buku."],

    // --- Options: individual settings ---
    settingReduceMotion: ["Selalu kurangi gerakan", "Pengaturan pengurangan gerakan."],
    settingReduceMotionHint: [
        "Mematikan transisi meskipun sistem tidak memintanya.",
        "Penjelasan pengaturan pengurangan gerakan.",
    ],
    settingFilenameTemplate: ["Templat nama berkas", "Pengaturan templat nama berkas."],
    settingFilenameTemplateHint: [
        "{title} dan {author} akan diganti saat berkas disimpan.",
        "Penjelasan pengaturan templat nama berkas.",
    ],
    settingDefaultLanguage: ["Bahasa bawaan", "Pengaturan bahasa bawaan."],
    settingDefaultLanguageHint: [
        "Bahasa buku jika situsnya tidak menyebutkannya.",
        "Penjelasan pengaturan bahasa bawaan.",
    ],
    settingRemoveAuthorNotes: ["Hapus catatan penulis", "Pengaturan penghapusan catatan penulis."],
    settingRemoveAuthorNotesHint: [
        "Membuang catatan yang sering ditambahkan penulis di akhir bab.",
        "Penjelasan pengaturan penghapusan catatan penulis.",
    ],
    settingRemoveChapterNumbers: [
        "Hapus nomor bab dari judul",
        "Pengaturan penghapusan nomor bab.",
    ],
    settingRemoveChapterNumbersHint: [
        "Menghapus nomor yang situs tempatkan di awal judul bab.",
        "Penjelasan pengaturan penghapusan nomor bab.",
    ],
    settingIncludeTocPage: ["Sertakan daftar isi sebagai bab", "Pengaturan penyertaan daftar isi."],
    settingEpubVersion: ["Versi", "Pengaturan versi EPUB."],
    settingEpubVersionHint: [
        "Versi 3 adalah standar. Versi 2 untuk pembaca yang lebih lama.",
        "Penjelasan pengaturan versi EPUB.",
    ],
    settingAddInfoPage: ["Tambahkan halaman informasi", "Pengaturan halaman informasi."],
    settingAddInfoPageHint: [
        "Sebuah halaman berisi judul, penulis, dan sumber.",
        "Penjelasan pengaturan halaman informasi.",
    ],
    settingRemoveNextPrevLinks: [
        "Hapus tautan berikutnya dan sebelumnya",
        "Pengaturan penghapusan tautan navigasi bab.",
    ],
    settingIncludeSourceUrl: [
        "Sertakan URL sumber di setiap bab",
        "Pengaturan penyertaan URL sumber.",
    ],
    settingSkipImages: ["Lewati gambar sepenuhnya", "Pengaturan melewati gambar."],
    settingRemoveDuplicates: ["Hapus gambar duplikat", "Pengaturan penghapusan duplikat gambar."],
    settingPreferHighestResolution: [
        "Utamakan resolusi tertinggi",
        "Pengaturan pemilihan resolusi tertinggi.",
    ],
    settingUseSvg: ["Izinkan gambar SVG", "Pengaturan izin gambar SVG."],
    settingSkipFailedChapters: ["Lewati bab yang gagal", "Pengaturan melewati bab yang gagal."],
    settingSkipFailedChaptersHint: [
        "Bab yang gagal menjadi catatan di dalam buku, bukan menghentikan proses.",
        "Penjelasan pengaturan melewati bab yang gagal.",
    ],
    settingRetryOnEmptyPage: [
        "Coba lagi pada halaman kosong",
        "Pengaturan percobaan ulang pada halaman kosong.",
    ],
    settingEmptyPageIsError: [
        "Halaman kosong dianggap galat",
        "Pengaturan yang menjadikan halaman kosong sebagai galat.",
    ],
    settingEmptyPageIsErrorHint: [
        "Sebagian situs menjawab permintaan yang diblokir dengan halaman kosong. Jika opsi ini aktif, halaman tersebut dilaporkan sebagai kegagalan, bukan menjadi bab kosong.",
        "Penjelasan pengaturan yang menjadikan halaman kosong sebagai galat.",
    ],
    settingMinimumDelay: ["Jeda minimum antarpermintaan", "Pengaturan jeda minimum."],
    settingMinimumDelayHint: [
        "Dalam milidetik. Naikkan untuk situs yang membatasi permintaan secara ketat.",
        "Penjelasan pengaturan jeda minimum.",
    ],
    settingMaxChapters: ["Jumlah bab maksimum per buku", "Pengaturan jumlah bab maksimum."],
    settingDelayPerChapter: ["Jeda tambahan per bab", "Pengaturan jeda per bab."],
    settingDelayPerChapterHint: [
        "Dalam milidetik, di atas jeda minimum.",
        "Penjelasan pengaturan jeda per bab.",
    ],
    settingDiagnostics: ["Diagnostik pengembang", "Pengaturan diagnostik."],
    settingDiagnosticsHint: [
        "Mencatat lebih banyak detail ke konsol. Mati secara bawaan.",
        "Penjelasan pengaturan diagnostik.",
    ],

    // --- Onboarding ---
    onboardingWelcome: ["Selamat datang di Kintsugi", "Judul langkah pertama orientasi."],
    onboardingStep1: ["Langkah 1 dari 3", "Label langkah pertama orientasi."],
    onboardingStep2: ["Langkah 2 dari 3", "Label langkah kedua orientasi."],
    onboardingStep3: ["Langkah 3 dari 3", "Label langkah ketiga orientasi."],
    onboardingBack: ["Kembali", "Tombol untuk ke langkah sebelumnya."],
    onboardingFinish: ["Selesai", "Tombol untuk menyelesaikan orientasi."],
    onboardingSkip: ["Lewati", "Tombol untuk melewati orientasi."],
    onboardingNextSites: [
        "Berikutnya: situs yang didukung",
        "Dari langkah sambutan ke langkah situs.",
    ],
    onboardingNextLook: ["Berikutnya: pilih tampilan", "Dari langkah situs ke langkah tampilan."],
    onboardingWelcomeText: [
        "Ubah novel web mana pun menjadi buku yang layak disimpan. Arahkan ke daftar bab, dan Kintsugi akan menyusun EPUB yang rapi, lengkap dengan sampul dan daftar isi.",
        "Penjelasan langkah pertama orientasi.",
    ],
    onboardingWelcomeFootnote: [
        "Tanpa akun dan tanpa pelacakan. Kintsugi hanya terhubung ke situs yang Anda baca.",
        "Catatan kaki langkah pertama orientasi.",
    ],
    onboardingWhichSite: ["Situs mana yang sedang Anda baca?", "Judul langkah kedua orientasi."],
    onboardingWhichSiteText: [
        "Kintsugi mengenal ratusan situs. Buka salah satu, dan Kintsugi menawarkan untuk menyusun bukunya.",
        "Penjelasan langkah kedua orientasi.",
    ],
    onboardingWhichSiteFootnote: [
        "Tidak ada dalam daftar? Kintsugi tetap bisa membacanya setelah Anda menunjukkan letak bab-babnya.",
        "Catatan kaki langkah kedua orientasi.",
    ],
    onboardingMakeItYours: ["Jadikan milik Anda", "Judul langkah ketiga orientasi."],
    onboardingMakeItYoursText: [
        "Ini pratinjau langsung. Pilih apa yang Anda sukai.",
        "Penjelasan langkah ketiga orientasi.",
    ],

    // --- Errors ---
    errorGeneric: ["Terjadi kesalahan. Silakan coba lagi.", "Pesan kesalahan bawaan."],
    errorNetwork: ["Tidak dapat menghubungi situs.", "Kegagalan jaringan."],
    errorNoParser: [
        "Kintsugi belum mengenal situs ini.",
        "Tidak ada parser yang cocok dengan URL ini.",
    ],
    errorCancelled: ["Dibatalkan.", "Pengguna membatalkan operasi."],
    errorHttpStatus: ["Situs menjawab dengan galat.", "Server mengembalikan status galat HTTP."],
    errorRateLimited: [
        "Situs membatasi permintaan. Tunggu sebentar, lalu coba lagi.",
        "Server menjawab 429.",
    ],
    errorChallenge: [
        "Situs ingin memastikan bahwa Anda manusia. Buka halamannya, lalu coba lagi.",
        "Situs menampilkan pemeriksaan seperti captcha.",
    ],
    errorEmptyChapter: [
        "Bab ini kosong. Mungkin terkunci, atau situsnya berubah.",
        "Halaman bab tanpa teks.",
    ],
    errorStorageFull: [
        "Ruang tidak cukup untuk menyimpan buku ini.",
        "Penyimpanan peramban penuh.",
    ],
    errorPermission: ["Kintsugi tidak diizinkan membaca situs ini.", "Situs belum diizinkan."],
    errorBusy: [
        "Buku lain masih dibuat. Tunggu sampai selesai, atau batalkan.",
        "Unduhan kedua dimulai saat satu masih berjalan.",
    ],
    errorParse: ["Halaman tidak dapat dibaca.", "Halaman tidak dapat diurai."],

    // --- Filter ---
    filterSearch: ["Cari", "Kotak pencarian penyaring."],
    filterUseRegex: ["Gunakan ekspresi reguler", "Apakah pencarian memakai regex."],
    filterInclude: ["Sertakan", "Hanya bab yang cocok yang dipertahankan."],
    filterExclude: ["Kecualikan", "Bab yang cocok dihapus."],
    filterMatchCount: ["$COUNT$ cocok", "Berapa banyak bab yang cocok dengan penyaring."],
    filterClear: ["Bersihkan", "Mengosongkan penyaring."],
    filterNoMatches: [
        "Tidak ada bab yang cocok dengan filter ini",
        "Ditampilkan saat filter menyembunyikan semua bab.",
    ],
    filterClearAll: ["Hapus filter", "Menghapus filter agar semua bab tampil lagi."],
    optionsNumberRequired: [
        "Masukkan angka.",
        "Ditampilkan di bawah pengaturan angka yang dikosongkan.",
    ],
    filterApply: ["Terapkan", "Menerapkan penyaring."],
    filterInvalidPattern: ["Pola itu tidak valid.", "Ditampilkan saat regex gagal dikompilasi."],

    // --- Site selectors ---
    siteSelectorBannerTitle: [
        "Tidak ada parser untuk situs ini",
        "Judul banner yang tampil saat parser cadangan digunakan.",
    ],
    siteSelectorBannerText: [
        "Kintsugi sedang menebak letak ceritanya. Beri tahu sekali saja, dan Kintsugi akan mengingatnya.",
        "Penjelasan banner.",
    ],
    siteSelectorOpen: ["Atur situs ini", "Tombol yang membuka dialog selector situs."],
    siteSelectorDialogTitle: ["Selector situs", "Judul dialog selector situs."],
    siteSelectorIntro: [
        "Selector CSS ini memberi tahu Kintsugi di mana teks sebuah bab berada. Selector hanya diingat untuk situs ini.",
        "Pengantar dialog.",
    ],
    siteSelectorContent: ["Teks bab", "Label kolom selector konten."],
    siteSelectorContentHint: [
        "Elemen yang memuat teks bab, sebagai selector CSS.",
        "Petunjuk selector konten.",
    ],
    siteSelectorTitle: ["Judul bab", "Label kolom selector judul."],
    siteSelectorTitleHint: ["Elemen yang memuat judul bab. Opsional.", "Petunjuk selector judul."],
    siteSelectorRemove: ["Elemen yang dibuang", "Label kolom selector buang."],
    siteSelectorRemoveHint: [
        "Komentar, iklan, dan navigasi untuk dibuang. Opsional.",
        "Petunjuk selector buang.",
    ],
    siteSelectorSuggest: ["Usulkan", "Tombol yang meminta saran dari pemindai."],
    siteSelectorSuggested: [
        "Tebakan dari halaman. Uji dulu sebelum menyimpan.",
        "Ditampilkan setelah pemindai mengusulkan selector.",
    ],
    siteSelectorTest: ["Uji", "Tombol yang menguji selector terhadap halaman."],
    siteSelectorTestResult: [
        "Cocok dengan $CHARS$ karakter.",
        "Berapa banyak teks yang cocok dengan selector konten.",
    ],
    siteSelectorTestFailed: [
        "Selector itu tidak cocok dengan apa pun di halaman ini.",
        "Ditampilkan saat pengujian tidak menemukan apa pun.",
    ],
    siteSelectorInvalid: [
        "Itu bukan selector CSS yang valid.",
        "Ditampilkan saat selector gagal diurai.",
    ],
    siteSelectorSave: ["Simpan", "Menyimpan selector."],
    siteSelectorSaved: [
        "Tersimpan. Kintsugi akan memakai ini untuk situs ini mulai sekarang.",
        "Konfirmasi setelah menyimpan.",
    ],
    siteSelectorForget: ["Lupakan situs ini", "Menghapus selector yang tersimpan."],
    siteSelectorForgotten: [
        "Dilupakan. Kintsugi akan menebak lagi.",
        "Konfirmasi setelah melupakan.",
    ],
    siteSelectorList: ["Selector situs", "Bagian selector situs pada halaman opsi."],
    siteSelectorListEmpty: [
        "Belum ada situs yang diatur.",
        "Keadaan kosong pada daftar selector situs.",
    ],
    siteSelectorTocDetected: [
        "Halaman itu terlihat seperti daftar isi, bukan bab. Buka sebuah bab lalu coba lagi.",
        "Ditampilkan saat pemindai mengenali daftar isi.",
    ],
    commonClose: ["Tutup", "Label tombol yang menutup dialog."],
    commonDismiss: ["Tutup", "Label tombol yang menutup notifikasi."],
    commonLoading: ["Memuat…", "Saat halaman memuat."],
    siteSelectorSuggesting: ["Membaca halaman…", "Saat halaman diperiksa."],
    siteSelectorTesting: ["Mencoba selector di halaman…", "Saat selector diuji."],
    commonCancel: ["Batal", "Label tombol yang membatalkan sebuah tindakan."],
    workbenchSkipToChapters: ["Lompat ke daftar bab", "Tautan lompat ke daftar bab."],
    workbenchRenameChapter: ["Ubah judul bab", "Label untuk input ubah judul bab."],
    workbenchCoverNone: ["Tanpa sampul", "Lencana saat sampul belum diatur."],
    workbenchCoverSet: ["Sampul diatur", "Lencana saat sampul sudah diatur."],
    workbenchShortcuts: ["Pintasan keyboard", "Judul daftar pintasan keyboard."],
    shortcutPack: ["Buat EPUB", "Pintasan untuk membuat EPUB."],
    shortcutFocusUrl: ["Fokus ke alamat cerita", "Pintasan untuk kolom alamat."],
    shortcutFilter: ["Saring bab", "Pintasan untuk membuka dialog saring."],
    shortcutSelectAll: ["Pilih semua bab", "Pintasan untuk memilih semua bab."],
    shortcutSelectNone: ["Batal pilih semua bab", "Pintasan untuk mengosongkan pilihan."],
    shortcutInvert: ["Balik pilihan", "Pintasan untuk membalik pilihan bab."],
    shortcutMove: ["Berpindah antarbab", "Pintasan untuk tombol panah."],
    shortcutToggle: ["Ubah pilihan bab aktif", "Pintasan untuk tombol Spasi."],
    shortcutRename: ["Ubah judul bab", "Pintasan untuk tombol Enter."],
    shortcutJump: ["Bab pertama / terakhir", "Pintasan untuk Home dan End."],
    shortcutClose: ["Tutup dialog", "Pintasan untuk Escape."],
    shortcutSheet: ["Tampilkan pintasan keyboard", "Pintasan untuk ?."],
    onboardingSearchSites: ["Cari situs yang didukung", "Kolom pencarian situs di pengenalan."],
    onboardingSearchNoMatch: [
        "Tidak ada di daftar unggulan. Kintsugi mendukung ratusan situs dan memungkinkan Anda mengatur selector sendiri untuk situs lain.",
        "Ditampilkan saat pencarian situs tidak menemukan kecocokan.",
    ],
    workbenchQuickSearch: ["Cari bab cepat", "Kolom pencarian cepat di header bab."],
    workbenchSelectedCount: ["$SELECTED$ dipilih", "Jumlah bab yang sedang dipilih."],
    optionsNavSettings: ["Pengaturan", "Judul grup pengaturan di navigasi."],
    optionsNavWorkspace: ["Ruang kerja", "Judul grup ruang kerja di navigasi."],
    onboardingPillarSites: ["400+ situs novel", "Poin fakta pertama di halaman sambutan."],
    onboardingPillarLocal: ["Lokal, tanpa pelacakan", "Poin fakta kedua di halaman sambutan."],
    onboardingPillarEpub: ["EPUB 2 & 3 rapi", "Poin fakta ketiga di halaman sambutan."],
    onboardingPreviewTitle: ["The Wandering Inn", "Judul contoh pada pratinjau tampilan."],
    onboardingPreviewChapter1: ["Bab 1: Penjaga Penginapan", "Contoh bab pertama pada pratinjau."],
    onboardingPreviewChapter2: ["Bab 2: Jalan ke Selatan", "Contoh bab kedua pada pratinjau."],
};

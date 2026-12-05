// src/components/student/baca/PdfViewer.jsx
// Viewer PDF berbasis pdf.js (pin: pdfjs-dist@3.11.174). Halaman digambar lazy saat terlihat.
//
// Perbaikan:
//  1. Indikator halaman (mis. "29/31") dihitung dari posisi relatif terhadap area gulir
//     (bukan offsetTop, yang bergantung pada leluhur berposisi), ditambah aturan:
//     di dasar area -> halaman terakhir, di puncak -> halaman 1.
//  2. Posisi baca disimpan sebagai "jangkar" (nomor halaman + fraksi di dalam halaman).
//     Saat lebar halaman atau tinggi area berubah (layar penuh, zoom, ubah ukuran jendela),
//     posisi dikembalikan ke jangkar itu, sehingga pembaca tetap di halaman yang sama.
//  3. [DIPERBAIKI] useRef/useEffect untuk zoom Ctrl+roda sebelumnya tertulis DI DALAM
//     useEffect pemuat dokumen -> "Invalid hook call" -> halaman crash. Sekarang
//     `waktuRoda` dideklarasikan di badan komponen dan effect zoom-nya berdiri sendiri.
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import * as pdfjsLib from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.js?url";
import {
  unduhBlob,
  catatProgresBaca,
} from "../../../services/bacaMateriService.js";
import {
  ScrollDownIcon,
  MinusIcon,
  PlusIcon,
  ExpandIcon,
  CollapseIcon,
} from "./BacaIcons.jsx";

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

const ZOOM_MIN = 50;
const ZOOM_MAX = 200;
const ZOOM_STEP = 25;

// Lama jendela pemulihan posisi setelah layout berubah (ms). Selama jendela ini,
// tinggi halaman bisa masih berubah (kanvas baru selesai digambar), jadi posisi
// dikembalikan berulang ke jangkar.
const JENDELA_PEMULIHAN_MS = 800;

function Halaman({ doc, nomor, lebar, rasio, root }) {
  const wrap = useRef(null);
  const canvas = useRef(null);
  const [terlihat, setTerlihat] = useState(false);
  const [tinggi, setTinggi] = useState(Math.round(lebar * rasio));

  useEffect(() => {
    setTinggi(Math.round(lebar * rasio));
  }, [lebar, rasio]);

  useEffect(() => {
    const el = wrap.current;
    if (!el || !root.current) return undefined;
    const io = new IntersectionObserver(
      ([e]) => e.isIntersecting && setTerlihat(true),
      { root: root.current, rootMargin: "800px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [root]);

  useEffect(() => {
    if (!terlihat || !doc) return undefined;
    let batal = false;
    let task;
    (async () => {
      const page = await doc.getPage(nomor);
      if (batal) return;
      const dasar = page.getViewport({ scale: 1 });
      const skala = lebar / dasar.width;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vp = page.getViewport({ scale: skala * dpr });
      const c = canvas.current;
      if (!c) return;
      c.width = Math.floor(vp.width);
      c.height = Math.floor(vp.height);
      c.style.width = `${Math.floor(lebar)}px`;
      c.style.height = `${Math.floor(vp.height / dpr)}px`;
      setTinggi(Math.floor(vp.height / dpr));
      task = page.render({ canvasContext: c.getContext("2d"), viewport: vp });
      try {
        await task.promise;
      } catch {
        /* render dibatalkan saat zoom berubah */
      }
    })();
    return () => {
      batal = true;
      if (task) task.cancel();
    };
  }, [terlihat, doc, nomor, lebar]);

  return (
    <div
      ref={wrap}
      className="bm-page"
      data-page={nomor}
      style={{ width: lebar, height: tinggi }}
      aria-label={`Halaman ${nomor}`}
    >
      <canvas ref={canvas} />
    </div>
  );
}

export default function PdfViewer({ materiId, namaFile }) {
  const kartu = useRef(null);
  const area = useRef(null);
  const halamanWrap = useRef(null);
  const [doc, setDoc] = useState(null);
  const [total, setTotal] = useState(0);
  const [rasio, setRasio] = useState(1.414);
  const [halaman, setHalaman] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [lebarArea, setLebarArea] = useState(0);
  const [layarPenuh, setLayarPenuh] = useState(false);
  const [galat, setGalat] = useState("");
  const [memuat, setMemuat] = useState(true);

  // Posisi baca terakhir yang valid: halaman, fraksi di dalam halaman, dan apakah di dasar.
  const jangkar = useRef({ nomor: 1, fraksi: 0, diDasar: false });
  // Ukuran area saat jangkar terakhir diperbarui. Jika ukuran area berubah (layar penuh),
  // peristiwa scroll akibat penyesuaian browser tidak boleh menimpa jangkar.
  const ukuran = useRef({ w: 0, h: 0 });
  const memulihkan = useRef(false);
  const timerPulih = useRef(null);
  const rafScroll = useRef(0);
  // Waktu terakhir zoom lewat Ctrl + roda (untuk membatasi lompatan beruntun saat cubit)
  const waktuRoda = useRef(0);

  // Muat dokumen: file diambil dulu sebagai data (fetch), lalu diberikan ke pdf.js.
  // Cara ini sama dengan tombol Unduh dan tidak bergantung pada range-request.
  useEffect(() => {
    let batal = false;
    const ctrl = new AbortController();
    let task;
    setMemuat(true);
    setGalat("");
    (async () => {
      try {
        const { blob } = await unduhBlob(materiId, ctrl.signal);
        const data = await blob.arrayBuffer();
        task = pdfjsLib.getDocument({ data });
        const d = await task.promise;
        const p1 = await d.getPage(1);
        if (batal) return;
        const vp = p1.getViewport({ scale: 1 });
        setRasio(vp.height / vp.width);
        setTotal(d.numPages);
        setDoc(d);
        setHalaman(1);
        jangkar.current = { nomor: 1, fraksi: 0, diDasar: false };
        setMemuat(false);
      } catch (e) {
        if (batal) return;
        console.error("[PdfViewer] gagal memuat materi", materiId, e);
        setGalat(e?.message || "Tidak diketahui");
        setMemuat(false);
      }
    })();
    return () => {
      batal = true;
      ctrl.abort();
      if (task) task.destroy();
    };
  }, [materiId]);

  // Ctrl + roda/cubitan di atas dokumen = zoom viewer (tetap dalam batas), bukan zoom browser.
  // Memakai setZoom dengan fungsi (z => ...), jadi tidak bergantung pada nilai zoom lama.
  useEffect(() => {
    const el = area.current;
    if (!el) return undefined;

    const saatRoda = (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const sekarang = Date.now();
      if (sekarang - waktuRoda.current < 120) return; // cegah lompatan beruntun saat cubit
      waktuRoda.current = sekarang;
      const arah = e.deltaY < 0 ? 1 : -1;
      setZoom((z) =>
        Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z + arah * ZOOM_STEP)),
      );
    };

    // passive: false wajib agar preventDefault bekerja
    el.addEventListener("wheel", saatRoda, { passive: false });
    return () => el.removeEventListener("wheel", saatRoda);
  }, [doc]);

  // Ukur lebar area
  useEffect(() => {
    const el = area.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => setLebarArea(el.clientWidth));
    ro.observe(el);
    setLebarArea(el.clientWidth);
    return () => ro.disconnect();
  }, [doc]);

  useEffect(() => {
    const f = () => setLayarPenuh(document.fullscreenElement === kartu.current);
    document.addEventListener("fullscreenchange", f);
    return () => document.removeEventListener("fullscreenchange", f);
  }, []);

  // Lapor progres membaca: persen = halaman / total. Hanya dikirim saat naik, dengan jeda 1,5 dtk,
  // dan sisa yang tertunda dikirim saat halaman ditutup.
  const lapor = useRef({ tertinggi: 0, tertunda: null, timer: null });

  const kirimTertunda = useCallback(() => {
    const l = lapor.current;
    clearTimeout(l.timer);
    if (l.tertunda == null) return;
    const nilai = l.tertunda;
    l.tertunda = null;
    catatProgresBaca(materiId, nilai).catch(() => {});
  }, [materiId]);

  useEffect(() => {
    if (!total) return;
    const persen = Math.round((halaman / total) * 1000) / 10;
    const l = lapor.current;
    if (persen <= l.tertinggi) return;
    l.tertinggi = persen;
    l.tertunda = persen;
    clearTimeout(l.timer);
    l.timer = setTimeout(kirimTertunda, 1500);
  }, [halaman, total, kirimTertunda]);

  useEffect(
    () => () => {
      kirimTertunda();
      lapor.current = { tertinggi: 0, tertunda: null, timer: null };
    },
    [kirimTertunda],
  );

  const lebarFit =
    lebarArea >= 720 ? lebarArea * 0.67 : Math.max(lebarArea - 56, 120);
  const lebarHalaman = Math.round((lebarFit * zoom) / 100);

  // ---------------------------------------------------------------------------
  // Posisi baca
  // ---------------------------------------------------------------------------
  const catatUkuran = useCallback(() => {
    const el = area.current;
    if (el) ukuran.current = { w: el.clientWidth, h: el.clientHeight };
  }, []);

  // Membaca halaman yang sedang dibaca. Garis acuan = sepertiga dari atas area.
  // Semua posisi dihitung relatif terhadap area gulir, bukan lewat offsetTop.
  const bacaPosisi = useCallback(() => {
    const el = area.current;
    if (!el) return null;
    const daftar = el.querySelectorAll(".bm-page");
    if (!daftar.length) return null;

    const atasArea = el.getBoundingClientRect().top;
    const atasHalaman = (p) =>
      p.getBoundingClientRect().top - atasArea + el.scrollTop;
    const garis = el.scrollTop + el.clientHeight / 3;

    let idx = 0;
    for (let i = 0; i < daftar.length; i += 1) {
      if (atasHalaman(daftar[i]) <= garis) idx = i;
      else break;
    }

    // Di dasar area halaman terakhir pasti dianggap aktif (tanpa aturan ini, halaman
    // terakhir yang lebih pendek dari 2/3 tinggi area tidak akan pernah tercapai).
    const bisaGulir = el.scrollHeight > el.clientHeight + 2;
    const diDasar =
      bisaGulir && el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
    if (diDasar) idx = daftar.length - 1;
    else if (el.scrollTop <= 0) idx = 0;

    const p = daftar[idx];
    const fraksi = Math.min(
      1,
      Math.max(0, (garis - atasHalaman(p)) / (p.offsetHeight || 1)),
    );
    return { nomor: Number(p.dataset.page), fraksi, diDasar };
  }, []);

  const hitungHalaman = useCallback(() => {
    const el = area.current;
    if (!el) return;
    const stabil =
      !memulihkan.current &&
      el.clientWidth === ukuran.current.w &&
      el.clientHeight === ukuran.current.h;

    if (!stabil) {
      // Layout sedang berubah: pertahankan halaman terakhir, jangan timpa jangkar.
      setHalaman(jangkar.current.nomor);
      return;
    }
    const pos = bacaPosisi();
    if (!pos) return;
    jangkar.current = pos;
    setHalaman(pos.nomor);
  }, [bacaPosisi]);

  const onScrollArea = useCallback(() => {
    if (rafScroll.current) return;
    rafScroll.current = requestAnimationFrame(() => {
      rafScroll.current = 0;
      hitungHalaman();
    });
  }, [hitungHalaman]);

  // Mengembalikan gulir ke jangkar pada layout yang baru.
  const pulihkan = useCallback(() => {
    const el = area.current;
    if (!el) return;
    const { nomor, fraksi, diDasar } = jangkar.current;
    if (diDasar) {
      el.scrollTop = el.scrollHeight;
      return;
    }
    const p = el.querySelector(`.bm-page[data-page="${nomor}"]`);
    if (!p) return;
    const atas =
      p.getBoundingClientRect().top -
      el.getBoundingClientRect().top +
      el.scrollTop;
    el.scrollTop = Math.max(
      0,
      atas + fraksi * p.offsetHeight - el.clientHeight / 3,
    );
  }, []);

  const akhiriPemulihan = useCallback(() => {
    clearTimeout(timerPulih.current);
    memulihkan.current = false;
    catatUkuran();
    hitungHalaman();
  }, [catatUkuran, hitungHalaman]);

  const mulaiPemulihan = useCallback(() => {
    memulihkan.current = true;
    pulihkan();
    clearTimeout(timerPulih.current);
    timerPulih.current = setTimeout(akhiriPemulihan, JENDELA_PEMULIHAN_MS);
  }, [pulihkan, akhiriPemulihan]);

  // Lebar halaman atau mode layar penuh berubah -> kembalikan ke halaman yang sama.
  useLayoutEffect(() => {
    if (!doc) return;
    mulaiPemulihan();
  }, [doc, lebarHalaman, layarPenuh, mulaiPemulihan]);

  // Tinggi halaman bisa masih berubah sesaat setelah layout berubah (kanvas selesai
  // digambar). Selama jendela pemulihan, posisi dikembalikan lagi tiap tinggi isi berubah.
  const adaHalaman = Boolean(doc && lebarArea > 0);
  useEffect(() => {
    const el = halamanWrap.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => {
      if (memulihkan.current) pulihkan();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [adaHalaman, pulihkan]);

  // Pembaca mulai menggulir sendiri -> hentikan pemulihan otomatis.
  const hentikanPemulihan = useCallback(() => {
    if (memulihkan.current) akhiriPemulihan();
  }, [akhiriPemulihan]);

  useEffect(
    () => () => {
      clearTimeout(timerPulih.current);
      if (rafScroll.current) cancelAnimationFrame(rafScroll.current);
    },
    [],
  );

  // ---------------------------------------------------------------------------
  // Aksi toolbar
  // ---------------------------------------------------------------------------
  function ubahZoom(arah) {
    setZoom((z) =>
      Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z + arah * ZOOM_STEP)),
    );
  }

  function toggleLayarPenuh() {
    // Pastikan jangkar mencerminkan posisi sekarang sebelum layout berubah.
    hitungHalaman();
    try {
      if (document.fullscreenElement)
        document.exitFullscreen?.()?.catch?.(() => {});
      else kartu.current?.requestFullscreen?.()?.catch?.(() => {});
    } catch {
      /* browser menolak layar penuh */
    }
  }

  return (
    <section
      ref={kartu}
      className={`bm-viewer${layarPenuh ? " bm-viewer-penuh" : ""}`}
    >
      <div className="bm-toolbar">
        <div className="bm-toolbar-kiri">
          <ScrollDownIcon className="bm-toolbar-ikon" />
          <strong className="bm-halaman">
            {total ? `${halaman}/${total}` : "–"}
          </strong>
          <span className="bm-petunjuk">Gulir ke bawah untuk membaca</span>
        </div>
        <div className="bm-toolbar-kanan">
          <button
            type="button"
            className="bm-tool"
            onClick={() => ubahZoom(-1)}
            disabled={zoom <= ZOOM_MIN}
            aria-label="Perkecil"
          >
            <MinusIcon />
          </button>
          <span className="bm-zoom" aria-live="polite">
            {zoom}%
          </span>
          <button
            type="button"
            className="bm-tool"
            onClick={() => ubahZoom(1)}
            disabled={zoom >= ZOOM_MAX}
            aria-label="Perbesar"
          >
            <PlusIcon />
          </button>
          <button
            type="button"
            className="bm-tool"
            onClick={toggleLayarPenuh}
            aria-label={layarPenuh ? "Keluar layar penuh" : "Layar penuh"}
          >
            {layarPenuh ? <CollapseIcon /> : <ExpandIcon />}
          </button>
        </div>
      </div>

      <div
        className="bm-area"
        ref={area}
        onScroll={onScrollArea}
        onWheel={hentikanPemulihan}
        onTouchStart={hentikanPemulihan}
        onPointerDown={hentikanPemulihan}
        onKeyDown={hentikanPemulihan}
        tabIndex={0}
      >
        {memuat && <p className="bm-status">Memuat dokumen...</p>}
        {galat && (
          <p className="bm-status bm-status-gagal">
            Dokumen tidak dapat ditampilkan. Silakan unduh materi.
            <br />
            <small>({galat})</small>
          </p>
        )}
        {doc && lebarArea > 0 && (
          <div
            className="bm-pages"
            ref={halamanWrap}
            style={{ minWidth: lebarHalaman + 48 }}
          >
            {Array.from({ length: total }, (_, i) => (
              <Halaman
                key={i + 1}
                doc={doc}
                nomor={i + 1}
                lebar={lebarHalaman}
                rasio={rasio}
                root={area}
              />
            ))}
          </div>
        )}
      </div>

      <div className="bm-footer">{namaFile}</div>
    </section>
  );
}

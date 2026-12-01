import TidakDitemukan from "./components/common/TidakDitemukan.jsx";
export default function NotFoundPage() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
      <TidakDitemukan tujuan="/" label="Ke halaman utama" />
    </main>
  );
}
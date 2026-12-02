// Potong teks yang terlalu panjang menjadi "Teks yang panjang sekali..."
// Dihitung per karakter (aman untuk emoji), dipakai di pop up sukses.
export const MAKS_NAMA_SUKSES = 40;

export function potongNama(teks, maks = MAKS_NAMA_SUKSES) {
  const huruf = Array.from(String(teks || ""));
  return huruf.length > maks
    ? `${huruf.slice(0, maks).join("").trimEnd()}...`
    : huruf.join("");
}
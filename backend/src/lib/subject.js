// Setiap pemanggilan menunggu seluruh pengamat dalam transaksi pemanggil.
// Kesalahan diteruskan agar perubahan data dan pesan dibatalkan bersama.
export function createSubject() {
  const observers = new Set();
  return {
    subscribe(observer) {
      observers.add(observer);
      return () => observers.delete(observer);
    },
    async publish(q, payload) {
      for (const observer of [...observers]) await observer(q, payload);
    },
  };
}

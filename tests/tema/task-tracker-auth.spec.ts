// Sesiunea 15 – testele pornesc deja autentificate, din sesiunea salvată de auth.setup.ts.
// Aici nu te mai autentifici: auth.setup.ts rulează o singură dată, înaintea testelor.
// Completează TODO-urile 9–14. Șterge toate TODO-urile înainte de Submit!

// TODO 9: importă test și expect din '@playwright/test' (nu din auth.setup.ts)

test.describe('Contul meu – sesiune salvată (M15)', () => {
  // TODO 10: încarcă sesiunea salvată (storageState) pentru testele din acest grup

  test('contul se deschide direct, fără login', async ({ page }) => {
    // TODO 11: deschide /cont.html și verifică titlul „Contul meu” și emailul contului demo
  });

  test('deconectarea afectează doar testul curent', async ({ page }) => {
    // TODO 12: apasă „Deconectare” și verifică că ajungi pe pagina de login
  });
});

test.describe('Contul meu – fără sesiune (M15)', () => {
  // TODO 13: pornește FĂRĂ sesiune (storageState gol)

  test('pagina protejată cere autentificare', async ({ page }) => {
    // TODO 13: deschide /cont.html și verifică trimiterea la pagina de login
  });
});

// TODO 14: în acest fișier nu există login, pauze fixe sau verificări „fotografie”

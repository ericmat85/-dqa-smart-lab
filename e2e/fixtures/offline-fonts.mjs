export async function mockExternalFonts(page){
 await page.route('https://fonts.googleapis.com/**',route=>route.fulfill({contentType:'text/css',body:'/* Deterministic system-font fallback for local browser verification. */'}));
 await page.route('https://fonts.gstatic.com/**',route=>route.abort());
}

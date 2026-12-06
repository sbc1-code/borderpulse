import assert from 'node:assert/strict';

// If a blog post's page chunk cannot load (flaky network, or a search
// renderer that drops script requests), the reader must still get the
// article, not the "Something went wrong" screen.
export async function checkChunkFallback(context, baseUrl) {
  const posts = [
    { slug: 'medical-trip-to-juarez-from-el-paso',
      title: 'Dentist, pharmacy or doctor in Ciudad Juárez: crossing guide from El Paso',
      notice: "Part of this page didn't load. Reload to see the full page." },
    { slug: 'viaje-medico-a-juarez-desde-el-paso',
      title: 'Dentista, farmacia o médico en Ciudad Juárez: guía de cruce desde El Paso',
      notice: 'Parte de esta página no cargó. Recarga para ver la página completa.' },
  ];
  for (const post of posts) {
    const page = await context.newPage();
    page.setDefaultTimeout(8_000);
    let blocked = 0;
    await page.route(/\/assets\/BlogPost-[^/]+\.js(\?.*)?$/, (route) => {
      blocked += 1;
      return route.abort('failed');
    });
    try {
      await page.goto(new URL(`/blog/${post.slug}/`, baseUrl).href);
      const article = page.locator('article[data-prerender="blog-post"]');
      const status = page.getByRole('status').filter({ hasText: post.notice });
      await status.waitFor();
      assert.ok(blocked >= 2, `${post.slug}: chunk import should be retried once (saw ${blocked} request(s))`);
      assert.equal(await article.getAttribute('aria-hidden'), null, `${post.slug}: article must not stay aria-hidden`);
      assert.equal(await article.getAttribute('inert'), null, `${post.slug}: article must not stay inert`);
      const heading = article.getByRole('heading', { level: 1, name: post.title, exact: true });
      assert.ok(await heading.isVisible(), `${post.slug}: article heading must be visible`);
      const box = await heading.boundingBox();
      assert.ok(box && box.x >= 0 && box.width > 100, `${post.slug}: article must be on screen`);
      const body = await page.locator('body').innerText();
      assert.ok(!body.includes('Something went wrong'), `${post.slug}: error screen must not render`);
    } finally {
      await page.close();
    }
  }

  // Healthy load: once the MDX body renders, the offscreen prerendered article
  // is removed so the hydrated document contains a single <h1>.
  const healthyPage = await context.newPage();
  healthyPage.setDefaultTimeout(8_000);
  try {
    await healthyPage.goto(new URL(`/blog/${posts[0].slug}/`, baseUrl).href);
    await healthyPage.locator('#root article[lang="en"] .prose h2').first().waitFor();
    await healthyPage.waitForFunction(() => !document.querySelector('article[data-prerender="blog-post"]'));
    assert.equal(await healthyPage.locator('h1').count(), 1, 'hydrated blog post must have a single <h1>');
  } finally {
    await healthyPage.close();
  }
}

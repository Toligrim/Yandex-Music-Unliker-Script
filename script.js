(async () => {
  const state = window.__ymUnlikeAll = {
    stop: false,
    done: 0,
    seen: new Set(),
    passesWithoutProgress: 0
  };

  const sleep = ms => new Promise(r => setTimeout(r, ms));

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return s.display !== 'none' &&
           s.visibility !== 'hidden' &&
           r.width > 0 &&
           r.height > 0 &&
           r.bottom > 0 &&
           r.top < window.innerHeight;
  }

  function rows() {
    return [...document.querySelectorAll('div[data-index]')]
      .filter(isVisible)
      .sort((a, b) => Number(a.dataset.index) - Number(b.dataset.index));
  }

  function rowInfo(row) {
    const index = row.dataset.index ?? '?';
    const title =
      row.querySelector('a[href*="/track/"] span')?.textContent?.trim() || '';
    const artist =
      row.querySelector('a[href*="/artist/"] span')?.textContent?.trim() || '';
    return { index, title, artist };
  }

  function likeButton(row) {
    return row.querySelector('button[aria-label="Нравится"]');
  }

  async function processVisibleRows() {
    let changed = 0;
    const currentRows = rows();

    for (const row of currentRows) {
      if (state.stop) return changed;

      const info = rowInfo(row);
      const key = `${info.index}|${info.title}|${info.artist}`;

      if (state.seen.has(key)) continue;
      state.seen.add(key);

      const btn = likeButton(row);
      if (!btn) continue;

      const pressed = btn.getAttribute('aria-pressed') === 'true';
      if (!pressed) continue;

      row.scrollIntoView({ block: 'center' });
      await sleep(120);

      btn.click();
      state.done++;
      changed++;

      console.log(`Снят лайк [${info.index}] ${info.title} — ${info.artist} | всего: ${state.done}`);

      await sleep(220);
    }

    return changed;
  }

  async function scrollNext() {
    const currentRows = rows();
    if (!currentRows.length) {
      window.scrollBy(0, 700);
      await sleep(500);
      return;
    }

    const last = currentRows[currentRows.length - 1];
    last.scrollIntoView({ block: 'end' });
    await sleep(350);
    window.scrollBy(0, 500);
    await sleep(500);
  }

  async function run(limit = 50) {
    console.log('Старт unlike-all');

    while (!state.stop && state.done < limit) {
      const changed = await processVisibleRows();

      if (changed > 0) {
        state.passesWithoutProgress = 0;
      } else {
        state.passesWithoutProgress++;
        console.log(`На текущем экране новых лайкнутых треков не найдено (${state.passesWithoutProgress})`);
      }

      if (state.passesWithoutProgress >= 8) {
        console.log('Похоже, дошли до конца или новых треков больше нет');
        break;
      }

      await scrollNext();
    }

    console.log(`Готово. Снято лайков: ${state.done}`);
    console.log('Теперь обнови страницу: location.reload()');
  }

  run(50); // сначала тест
})();

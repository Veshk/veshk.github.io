(() => {
    const root = document.querySelector('.learning-home');
    const cards = [...(root?.querySelectorAll('.course-tile') || [])];
    if (cards.length < 7) return;
    const form = document.createElement('form');
    form.className = 'learning-search';
    form.setAttribute('role', 'search');
    form.innerHTML = '<label for="learning-search">Найти обучение</label><div class="learning-search-controls"><input id="learning-search" name="learning_search" type="search" maxlength="120" autocomplete="off" placeholder="Название курса или код группы…"><button type="reset" class="btn outline">Сбросить</button></div><p role="status" aria-live="polite" aria-atomic="true"></p>';
    root.querySelector('.page-heading').after(form);
    const input = form.querySelector('input');
    const status = form.querySelector('[role="status"]');
    const normalize = value => value.toLocaleLowerCase('ru').replace(/ё/g, 'е').trim();
    const items = cards.map(card => ({card, text: normalize(card.textContent)}));
    function apply(updateUrl = true) {
        const words = normalize(input.value).split(/\s+/).filter(Boolean);
        let count = 0;
        items.forEach(({card, text}) => {
            card.hidden = !words.every(word => text.includes(word));
            if (!card.hidden) count++;
        });
        status.textContent = count ? `Показано обучений: ${count} из ${cards.length}` : 'Ничего не найдено. Измените запрос или сбросьте поиск.';
        if (updateUrl) {
            const url = new URL(location.href);
            if (input.value.trim()) url.searchParams.set('learning_search', input.value.trim());
            else url.searchParams.delete('learning_search');
            history.replaceState(history.state, '', url);
        }
    }
    function restore() {
        input.value = (new URL(location.href).searchParams.get('learning_search') || '').slice(0, 120);
        apply(false);
    }
    form.addEventListener('submit', event => { event.preventDefault(); apply(); });
    input.addEventListener('input', () => apply());
    form.addEventListener('reset', event => { event.preventDefault(); input.value = ''; apply(); input.focus(); });
    window.addEventListener('pageshow', restore);
    window.addEventListener('popstate', restore);
    restore();
})();

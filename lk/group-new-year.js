(() => {
    const now = Date.now();
    if (now < Date.parse('2026-12-31T00:00:00+05:00') || now >= Date.parse('2027-01-11T00:00:00+05:00')) return;

    const menu = document.querySelector('.topbar .top-nav');
    if (!menu || document.querySelector('.group-new-year')) return;

    const greeting = document.createElement('span');
    greeting.className = 'group-new-year';
    greeting.textContent = 'С Новым годом!';
    menu.before(greeting);
})();

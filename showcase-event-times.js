(() => {
    'use strict';

    const key = 'academy-showcase-event-schedule-v1';
    const viewerZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const form = document.getElementById('demo-event-form');
    const timeFormat = { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' };
    const dateFormat = { year: 'numeric', month: 'short', day: 'numeric' };
    const format = (date, options) => date.toLocaleString(undefined, options);

    document.querySelectorAll('[data-demo-zone]').forEach(el => {
        el.textContent = 'Scheduled times shown in ' + viewerZone.replace(/_/g, ' ');
    });
    document.querySelectorAll('.local-time[data-utc], .local-datetime[data-utc], .local-date-part[data-utc]').forEach(el => {
        const date = new Date(el.dataset.utc);
        if (Number.isNaN(date.getTime())) return;
        const part = el.dataset.part;
        let options = el.classList.contains('local-time') ? timeFormat : { ...dateFormat, ...timeFormat };
        if (part) options = { [part]: part === 'day' ? '2-digit' : 'short' };
        el.textContent = format(date, options);
    });

    function zonedInstant(day, clock, zone) {
        const wall = Date.parse(day + 'T' + clock + ':00Z');
        const formatter = new Intl.DateTimeFormat('en-GB', {
            timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit',
            day: '2-digit', hour: '2-digit', minute: '2-digit'
        });
        function wallAt(instant) {
            const values = Object.fromEntries(formatter.formatToParts(instant).map(p => [p.type, p.value]));
            return Date.UTC(+values.year, +values.month - 1, +values.day, +values.hour, +values.minute);
        }
        // Adjacent days supply both offsets at a daylight-saving transition.
        const candidates = new Set();
        for (const shift of [-86400000, 0, 86400000]) {
            const sample = wall + shift;
            const instant = wall - (wallAt(sample) - sample);
            if (wallAt(instant) === wall) candidates.add(instant);
        }
        return candidates.size === 1 ? new Date([...candidates][0]) : null;
    }

    function example() {
        const day = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
        return { day, clock:'20:00', zone:'America/New_York' };
    }
    function isUpcoming(schedule) {
        if (!schedule.clock) {
            return schedule.day >= new Intl.DateTimeFormat('sv-SE', { timeZone:'America/New_York' }).format(new Date());
        }
        const instant = zonedInstant(schedule.day, schedule.clock, schedule.zone);
        return instant !== null && instant.getTime() + 3600000 > Date.now();
    }
    function load() {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            if (value && isUpcoming(value)) return value;
        } catch { /* Storage can be disabled in a private tab. */ }
        return example();
    }
    function render(schedule) {
        const timed = Boolean(schedule.clock);
        const date = timed ? zonedInstant(schedule.day, schedule.clock, schedule.zone) : new Date(schedule.day + 'T12:00:00Z');
        const options = timed ? {} : { timeZone:'UTC' };
        document.querySelector('[data-demo-month]').textContent = format(date, { ...options, month:'short' });
        document.querySelector('[data-demo-day]').textContent = format(date, { ...options, day:'numeric' });
        const time = document.querySelector('[data-demo-time]');
        time.dateTime = timed ? date.toISOString() : schedule.day;
        time.textContent = timed ? format(date, { ...dateFormat, ...timeFormat })
            : format(date, { ...options, ...dateFormat }) + ' · Time to be announced';
        if (form) {
            form.elements.date.value = schedule.day;
            form.elements.clock.value = schedule.clock;
            form.elements.zone.value = schedule.zone;
        }
    }

    render(load());
    function revealOrganizer() {
        if (form && location.hash === '#organizer-view') form.closest('details').open = true;
    }
    revealOrganizer();
    window.addEventListener('hashchange', revealOrganizer);
    window.addEventListener('storage', e => { if (e.key === key) render(load()); });
    if (form) form.addEventListener('submit', event => {
        event.preventDefault();
        const schedule = { day:form.elements.date.value, clock:form.elements.clock.value, zone:form.elements.zone.value };
        const status = form.querySelector('[role="status"]');
        if (schedule.clock && !zonedInstant(schedule.day, schedule.clock, schedule.zone)) {
            status.textContent = 'This time is skipped or occurs twice when clocks change. Choose another time or enter the exact time in UTC.';
            return;
        }
        if (!isUpcoming(schedule)) {
            status.textContent = 'Choose an upcoming date for the sample class.';
            return;
        }
        try { localStorage.setItem(key, JSON.stringify(schedule)); } catch { /* The open page still shows the sample. */ }
        render(schedule);
        status.textContent = 'Sample schedule updated.';
    });
})();

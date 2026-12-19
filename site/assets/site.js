const gallery = document.querySelector('[data-services]');

if (gallery) {
  const track = gallery.querySelector('.service-track');
  const cards = [...track.querySelectorAll('.service-card')];
  const triggers = cards.map(card => card.querySelector('[data-details]'));
  const panels = [...gallery.querySelectorAll('.service-detail')];
  const closeButtons = panels.map(panel => panel.querySelector('[data-close-details]'));
  const status = gallery.querySelector('.carousel-controls output');
  const [previous, next] = gallery.querySelectorAll('[data-direction]');
  const compact = matchMedia('(max-width: 720px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  gallery.classList.add('enhanced');
  triggers.forEach((trigger, index) => {
    trigger.setAttribute('aria-controls', panels[index].id);
    trigger.setAttribute('aria-expanded', 'false');
  });
  closeButtons.forEach(button => { button.hidden = false; });

  function currentCard() {
    const x = track.getBoundingClientRect().left;
    return cards.reduce((nearest, card, index) => (
      Math.abs(card.getBoundingClientRect().left - x) <
      Math.abs(cards[nearest].getBoundingClientRect().left - x) ? index : nearest
    ), 0);
  }

  function updateControls() {
    const index = compact.matches ? currentCard() : 0;
    status.value = `${index + 1} / ${cards.length}`;
    previous.disabled = index === 0;
    next.disabled = index === cards.length - 1;
  }

  function alignCard(index, smooth) {
    if (!compact.matches) return;
    const offset = cards[index].offsetLeft - cards[0].offsetLeft;
    track.scrollTo({ left: offset, behavior: smooth && !reducedMotion.matches ? 'smooth' : 'instant' });
  }

  function showDetail(index, focus = false) {
    panels.forEach((panel, i) => {
      panel.hidden = i !== index;
      triggers[i].setAttribute('aria-expanded', String(i === index));
    });
    if (index < 0) return;
    alignCard(index, false);
    if (focus) {
      panels[index].querySelector('[tabindex="-1"]').focus({ preventScroll: true });
      panels[index].scrollIntoView({ block: 'start' });
    }
  }

  function showFromHash(focus) {
    const id = location.hash.slice(1);
    showDetail(panels.findIndex(panel => panel.id === id), focus);
  }

  gallery.addEventListener('click', event => {
    const trigger = event.target.closest('[data-details]');
    if (trigger) {
      event.preventDefault();
      const index = triggers.indexOf(trigger);
      if (location.hash !== trigger.hash) history.pushState(null, '', trigger.hash);
      showDetail(index, true);
      return;
    }
    const close = event.target.closest('[data-close-details]');
    if (!close) return;
    const index = closeButtons.indexOf(close);
    if (location.hash) history.replaceState(null, '', location.href.split('#')[0]);
    showDetail(-1);
    triggers[index].focus();
  });

  previous.addEventListener('click', () => alignCard(Math.max(0, currentCard() - 1), true));
  next.addEventListener('click', () => alignCard(Math.min(cards.length - 1, currentCard() + 1), true));
  track.addEventListener('scroll', updateControls, { passive: true });
  compact.addEventListener('change', () => { showFromHash(false); updateControls(); });
  window.addEventListener('hashchange', () => showFromHash(Boolean(location.hash)));
  showFromHash(false);
  updateControls();
}

const reserve = document.getElementById('reserve-form');

if (reserve) {
  const daysOutput = document.getElementById('reserve-days');
  const note = document.getElementById('reserve-note');
  const names = ['cash', 'prepay', 'tax', 'salary', 'fixed'];
  const money = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
  const plural = new Intl.PluralRules('ru');

  function readAmounts() {
    return names.map(name => {
      const field = reserve.elements.namedItem(name);
      const raw = field.value.replace(/\s/g, '').replace(',', '.');
      const number = raw === '' ? 0 : /^\d+(?:\.\d{1,2})?$/.test(raw) ? Number(raw) : NaN;
      if (Number.isFinite(number) && number <= Number.MAX_SAFE_INTEGER / 100) return number;
      field.setAttribute('aria-invalid', 'true');
      return NaN;
    });
  }

  function calculate() {
    reserve.querySelectorAll('[aria-invalid]').forEach(field => field.removeAttribute('aria-invalid'));
    const [cash, prepay, tax, salary, fixed] = readAmounts();
    daysOutput.value = '—';
    if ([cash, prepay, tax, salary, fixed].some(Number.isNaN)) {
      note.textContent = 'Проверьте суммы. Введите положительное число или ноль, не больше двух знаков после запятой.';
      return;
    }
    if (fixed === 0) {
      note.textContent = 'Введите постоянные платежи за месяц, чтобы рассчитать запас в днях.';
      return;
    }
    const free = (Math.round(cash * 100) - Math.round(prepay * 100) -
      Math.round(tax * 100) - Math.round(salary * 100)) / 100;
    const days = Math.floor(Math.max(free, 0) * 30 / fixed);
    const dayUnit = { one: 'день', few: 'дня', many: 'дней', other: 'дня' }[plural.select(days)];
    daysOutput.value = `${money.format(days)} ${dayUnit}`;
    if (free < 0) note.textContent = `Уже учтённые обязательства превышают остаток на ${money.format(-free)} ₽.`;
    else if (free === 0) note.textContent = 'После учтённых обязательств свободных денег не остаётся.';
    else note.textContent = `Свободные деньги — ${money.format(free)} ₽. При текущих постоянных платежах это ${days > 0 ? 'приблизительный запас без новых поступлений' : 'меньше одного полного дня'}.`;
  }

  reserve.addEventListener('submit', event => { event.preventDefault(); calculate(); });
  reserve.addEventListener('input', calculate);
  reserve.querySelector('[data-example]').addEventListener('click', () => {
    const values = [1650000, 300000, 150000, 0, 900000];
    names.forEach((name, i) => { reserve.elements.namedItem(name).value = money.format(values[i]); });
    calculate();
  });
}

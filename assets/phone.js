/* One input contract for native forms, React widgets and the layout preview. */
(() => {
  'use strict';
  const phoneSelector = 'input[type="tel"][name="phone"]';
  const digitCount = value => value.replace(/\D/g, '').length;
  const complete = /^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/;

  function format(value) {
    const text = value.normalize('NFKC');
    const digits = text.replace(/\D/g, '');
    if (!digits) return { value: '', prefixDelta: 0 };

    const hasPlus = /^\D*\+/.test(text);
    const hasPrefix = /^[78]/.test(digits) && (hasPlus || digits.length !== 10);
    const national = (hasPrefix ? digits.slice(1) : digits).slice(0, 10);
    const [area, exchange, pair, end] = [national.slice(0, 3), national.slice(3, 6), national.slice(6, 8), national.slice(8)];
    let masked = '+7';
    if (area) masked += ' (' + area;
    if (exchange) masked += ') ' + exchange;
    if (pair) masked += '-' + pair;
    if (end) masked += '-' + end;
    return { value: masked, prefixDelta: hasPrefix ? 0 : 1 };
  }

  function caretAtDigit(value, digits) {
    if (digits <= 1) return Math.min(value.length, 2);
    for (let index = 0; index < value.length; index++) {
      if (/\d/.test(value[index]) && --digits === 0) return index + 1;
    }
    return value.length;
  }

  // Skip separators on deletion so they cannot trap the cursor in the mask.
  document.addEventListener('beforeinput', event => {
    const field = event.target;
    if (!field.matches?.(phoneSelector) || field.selectionStart !== field.selectionEnd) return;
    const position = field.selectionStart;
    if (event.inputType === 'deleteContentBackward' && position > 2) {
      let edge = position;
      while (edge > 2 && /\D/.test(field.value[edge - 1])) edge--;
      field.setSelectionRange(edge, edge);
    }
    if (event.inputType === 'deleteContentForward' && position >= 2) {
      let edge = position;
      while (edge < field.value.length && /\D/.test(field.value[edge])) edge++;
      field.setSelectionRange(edge, edge);
    }
  }, true);

  const setInputValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  function normalizeInput(event) {
    const field = event.target;
    if (!field.matches?.(phoneSelector) || event.isComposing) return;
    const raw = field.value;
    const start = field.selectionStart ?? raw.length;
    const { value, prefixDelta } = format(raw);
    if (value === raw) return;
    // Use the native setter so React observes the formatted value in onChange.
    setInputValue.call(field, value);
    const position = caretAtDigit(value, digitCount(raw.slice(0, start).normalize('NFKC')) + prefixDelta);
    field.setSelectionRange(position, position);
  }
  document.addEventListener('input', normalizeInput, true);
  document.addEventListener('change', normalizeInput, true);
  document.addEventListener('compositionend', normalizeInput, true);
  window.EspadaPhone = { complete: value => complete.test(value) };
})();

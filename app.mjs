import { review } from './engine.mjs';

const el = id => document.getElementById(id);
const form = el('inputs');
const format = n => n.toLocaleString('en-US', { maximumFractionDigits: 4, signDisplay: 'exceptZero' });
let report = '';

function render() {
  const input = Object.fromEntries(new FormData(form));
  el('results').hidden = true;
  el('fallback').hidden = true;
  el('fallback').value = '';
  el('copy').textContent = 'Copy review';
  el('message').textContent = '';
  report = '';
  try {
    const result = review(input);
    const { points, relative, pointsMin, pointsMax, reviewAt, provisional, caution } = result;
    el('points').textContent = format(points) + (Math.abs(points) === 1 ? ' point' : ' points');
    el('equation').textContent = input.test + '% test − ' + input.control + '% control';
    el('relative').textContent = relative === null ? 'Undefined at zero control' : format(relative) + '%';
    el('range').textContent = format(pointsMin) + ' to ' + format(pointsMax) + ' pp';
    el('window').textContent = provisional ? 'Provisional result' : '15-day window elapsed';
    el('date').textContent = 'Check the native report from ' + reviewAt.replace('T', ' ') + ' UTC.';
    el('caution').textContent = caution;
    report = [
      'Survey ended ' + input.end.replace('T', ' ') + ' UTC. Checked ' + input.asOf.replace('T', ' ') + ' UTC.',
      'Displayed rates, ' + el('equation').textContent + ' = ' + format(points) + ' percentage points.',
      'Relative change, ' + el('relative').textContent + '.',
      'Rounding range, ' + el('range').textContent + '. This range excludes sampling uncertainty.',
      el('window').textContent + '. ' + el('date').textContent,
      'Reported status, ' + input.status + '. ' + caution,
      'Use the platform report for adjusted estimates.'
    ].join('\n');
    el('results').hidden = false;
  } catch (error) {
    el('message').textContent = error.message;
  }
}

form.addEventListener('input', render);
form.addEventListener('change', render);
form.addEventListener('reset', () => setTimeout(render, 0));
form.addEventListener('submit', event => event.preventDefault());
el('copy').addEventListener('click', async () => {
  const snapshot = report;
  if (!snapshot) return;
  try {
    await navigator.clipboard.writeText(snapshot);
    if (snapshot === report) el('copy').textContent = 'Copied';
  } catch {
    if (snapshot !== report) return;
    el('fallback').value = snapshot;
    el('fallback').hidden = false;
    el('fallback').select();
  }
});
render();

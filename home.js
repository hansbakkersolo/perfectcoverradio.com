import { animateStudio } from './apcr-design/studio.js';

animateStudio(document.querySelector('.apcr-studio__motion'));

// Opens and closes the panels behind the buttons.
const byId = (id) => document.getElementById(id);

for (const button of document.querySelectorAll('[data-panel]')) {
  button.addEventListener('click', () => byId(button.dataset.panel).showModal());
}
for (const panel of document.querySelectorAll('dialog')) {
  // A click on the backdrop reports the dialog itself, outside its box.
  panel.addEventListener('click', (event) => {
    const box = panel.getBoundingClientRect();
    const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    if (event.target === panel && !inside) panel.close();
  });
}

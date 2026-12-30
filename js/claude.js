// Bouton « Demander à Claude »

// Demander à Claude : ouvre le projet FACILITATION et copie la phrase à coller. Seul le nom de l'équipe est repris
const phraseClaude = n =>
  n
    ? `Carte facilitation, ${n} : cherche les dernières nouvelles dans mes mails et mon agenda, puis propose un texte pour le journal.`
    : 'Carte facilitation : nouvelle sollicitation à créer. Cherche la demande dans mes mails, puis propose de quoi remplir la carte.';
document.addEventListener('click', ev => {
  const b = ev.target.closest?.('[data-cl]');
  if (b) {
    ev.stopPropagation();
    const t = phraseClaude(b.dataset.cl == 'eq' ? equipeCourante().nom : ''),
      u = window.FACONFIG?.claude || 'https://claude.ai';
    if (fenetre.open) fermeFenetre();
    fenetre.innerHTML = `<h2>Demander à Claude</h2
      ><p class="mute" id="cl-e">Phrase à coller dans Claude, puis à envoyer</p><p class="clq" id="cl-t">${echappe(t)}</p
      ><div class="cll"
        ><a class="btn go" href="${echappe(u.replace(/^https:/, 'claude:'))}">Ouvrir l'application Claude</a
        ><a class="btn" href="${echappe(u)}" target="_blank" rel="noopener">Ouvrir dans le navigateur</a
        ><button type="button" class="btn" data-clc>Copier la phrase</button
        ><button type="button" class="btn" data-x>Fermer</button></div
      >`;
    fenetre.showModal();
    copiePhraseClaude();
    return;
  }
  if (ev.target.closest?.('[data-clc],.cll a')) copiePhraseClaude();
});
const copiePhraseClaude = () => {
  const t = $('#cl-t')?.innerText,
    ok = () => {
      const z = $('#cl-e');
      if (z) z.textContent = "Phrase copiée : ouvrir Claude, la coller, puis l'envoyer";
    };
  if (t)
    navigator.clipboard
      ?.writeText(t)
      .then(ok)
      .catch(() => {
        const r = document.createRange();
        r.selectNodeContents($('#cl-t'));
        getSelection().removeAllRanges();
        getSelection().addRange(r);
        if (document.execCommand('copy')) ok();
      });
};

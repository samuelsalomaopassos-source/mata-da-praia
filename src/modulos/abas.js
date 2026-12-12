// Chaves que trocam a foto de uma cena do palco ("Na água" e "Na margem", nos lagos). A legenda troca junto.
export function iniciarAbas() {
  document.querySelectorAll('[data-abas]').forEach((grupo) => {
    const cena = document.querySelector(`.cena[data-cena="${grupo.dataset.abas}"]`);
    if (!cena) return;
    grupo.addEventListener('click', (e) => {
      const botao = e.target.closest('[data-aba]');
      if (!botao) return;
      const aba = botao.dataset.aba;
      grupo.querySelectorAll('[data-aba]').forEach((b) => b.setAttribute('aria-pressed', String(b === botao)));
      cena.querySelectorAll('.cena-aba').forEach((p) => p.classList.toggle('is-ativa', p.dataset.aba === aba));
      cena.querySelectorAll('[data-legenda]').forEach((s) => { s.hidden = s.dataset.legenda !== aba; });
    });
  });
}

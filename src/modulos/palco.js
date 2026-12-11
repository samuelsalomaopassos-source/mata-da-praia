// Palco dividido: cada bloco com data-palco-render escolhe o render da metade parada quando chega ao meio
// da tela. A troca é uma fusão lenta (--duracao-render, --curva-mare), feita no CSS.
// A trilha é a exceção: entra pela travessia do início e fica por baixo dos outros.
export function iniciarPalco({ ScrollTrigger }) {
  const figuras = [...document.querySelectorAll('.palco-render')];
  const ativar = (nome) => figuras.forEach((f) => f.classList.toggle('is-ativo', f.dataset.render === nome));

  // Num salto (âncora, tecla End) vários blocos mudam de uma vez: vale o que está ativo depois de todos,
  // e acima do primeiro bloco nenhum fica aceso (a trilha do início fica por baixo, sozinha).
  const blocos = [...document.querySelectorAll('[data-palco-render]')];
  const ativos = new Set();
  blocos.forEach((bloco) => {
    ScrollTrigger.create({
      trigger: bloco,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle: (st) => {
        if (st.isActive) ativos.add(bloco); else ativos.delete(bloco);
        const ativo = blocos.find((b) => ativos.has(b));
        ativar(ativo ? ativo.dataset.palcoRender : null);
      },
    });
  });
}

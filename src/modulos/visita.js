// "Conheça de perto": monta a mensagem do WhatsApp com nome, dia e período, mostra como ela vai e abre o
// WhatsApp. O que a pessoa preencheu fica guardado na sessão: se ela sair para o WhatsApp (ou atender uma
// ligação) e voltar, o formulário está como deixou.
const NUMERO = '5573998209084';
const CHAVE = 'mp-visita';
const DIAS = { sexta: 'na sexta', sabado: 'no sábado', domingo: 'no domingo' };
const PERIODOS = { manha: 'de manhã', tarde: 'à tarde' };

export function iniciarVisita() {
  // O link direto do WhatsApp também conta como pedido de visita.
  document.querySelectorAll('a[href^="https://wa.me/"]').forEach((a) => {
    a.addEventListener('click', () => document.dispatchEvent(new CustomEvent('agendar_visita', { detail: { origem: 'link' } })));
  });

  const form = document.querySelector('[data-visita]');
  if (!form) return;
  const nome = form.elements.nome;
  const data = form.elements.data;
  const campoData = form.querySelector('[data-campo-data]');
  const previa = form.querySelector('[data-previa]');
  const erroNome = form.querySelector('#v-nome-erro');
  const erroData = form.querySelector('#v-data-erro');

  // A data mínima é hoje.
  const hoje = new Date();
  data.min = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;

  function textoDia() {
    const dia = form.elements.dia.value;
    if (dia !== 'outro') return DIAS[dia];
    if (!data.value) return 'no dia …';
    const [, m, d] = data.value.split('-');
    return `no dia ${d}/${m}`;
  }
  function mensagem() {
    const quem = nome.value.trim() || '…';
    return `Olá, meu nome é ${quem} e quero agendar uma visita ao Mata da Praia ${textoDia()}, ${PERIODOS[form.elements.periodo.value]}. Vim pelo site.`;
  }
  function atualizar() {
    campoData.hidden = form.elements.dia.value !== 'outro';
    previa.textContent = mensagem();
  }
  function guardar() {
    try {
      sessionStorage.setItem(CHAVE, JSON.stringify({
        nome: nome.value, dia: form.elements.dia.value, data: data.value, periodo: form.elements.periodo.value,
      }));
    } catch (e) { /* sessão indisponível: segue sem guardar */ }
  }
  function restaurar() {
    try {
      const s = JSON.parse(sessionStorage.getItem(CHAVE) || 'null');
      if (!s) return;
      nome.value = s.nome || '';
      if (s.dia) form.querySelector(`input[name="dia"][value="${s.dia}"]`)?.click();
      // Quem volta dias depois não leva uma data que já passou.
      data.value = s.data && s.data >= data.min ? s.data : '';
      if (s.periodo) form.querySelector(`input[name="periodo"][value="${s.periodo}"]`)?.click();
    } catch (e) { /* nada guardado */ }
  }
  function mostrarErro(campo, erro, mostrar) {
    erro.hidden = !mostrar;
    campo.setAttribute('aria-invalid', String(mostrar));
  }

  restaurar();
  atualizar();
  form.addEventListener('input', () => {
    if (nome.value.trim()) mostrarErro(nome, erroNome, false);
    if (data.value) mostrarErro(data, erroData, false);
    atualizar();
    guardar();
  });
  form.addEventListener('change', () => { atualizar(); guardar(); });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!nome.value.trim()) {
      mostrarErro(nome, erroNome, true);
      nome.focus();
      return;
    }
    if (form.elements.dia.value === 'outro' && (!data.value || data.value < data.min)) {
      mostrarErro(data, erroData, true);
      data.focus();
      return;
    }
    const url = `https://wa.me/${NUMERO}?text=${encodeURIComponent(mensagem())}`;
    // Conversão para a medição (só conta se a pessoa aceitou os cookies; ver modulos/cookies.js).
    document.dispatchEvent(new CustomEvent('agendar_visita', { detail: { origem: 'formulario' } }));
    // Com "noopener" nas opções o window.open sempre devolve null, e o site também ia embora para o wa.me.
    // Abre em outra aba e corta o vínculo depois; se o navegador bloquear, segue na mesma aba.
    const aba = window.open(url, '_blank');
    if (aba) aba.opener = null;
    else location.href = url;
  });
}

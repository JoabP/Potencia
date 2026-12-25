/* =========================
   Sistema Potencia - Igreja
   Armazenamento Online (API)
   100% Flexbox | Mobile First
   ========================= */

const API_BASE = 'https://potencia.onrender.com'; // mesmo domínio (roda junto com o frontend)

const GRUPOS = {
  'crianca-1-5': 'Criança 1-5',
  'crianca-6-9': 'Criança 6-9',
  'crianca-10-12': 'Criança 10-12',
};

const ACTIVIDADES = [
  { label: 'Presença', valor: 2 },
  { label: 'Bíblia', valor: 2 },
  { label: 'Versículos', valor: 2 },
  { label: 'Atividades', valor: 8 },
  { label: 'Convidados', valor: 10 },
];

const NOME_SUPERADMIN = 'JOAB';

let sessionId = null;
let usuarioLogado = null;

/* ---------- Requisições API ---------- */
async function apiFetch(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  if (sessionId) headers['x-session-id'] = sessionId;

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

/* ---------- Sessão / Login ---------- */
async function verificarSessao() {
  const { ok, data } = await apiFetch('/api/sessao');
  if (ok && data.usuario) {
    usuarioLogado = data.usuario;
    sessionId = data.sessionId || sessionId;
    return usuarioLogado;
  }
  return null;
}

function ehSuperAdmin() {
  return usuarioLogado && usuarioLogado.nome === NOME_SUPERADMIN;
}

function ehAdmin() {
  return usuarioLogado && usuarioLogado.nivel === 'administrativo';
}

async function fazerLogin(nome) {
  const { ok, data } = await apiFetch('/api/login', {
    method: 'POST',
    body: JSON.stringify({ nome }),
  });
  if (ok && data.usuario) {
    usuarioLogado = data.usuario;
    sessionId = data.sessionId;
    return usuarioLogado;
  }
  throw new Error(data.erro || 'Erro ao fazer login');
}

function logout() {
  sessionId = null;
  usuarioLogado = null;
  location.href = 'index.html';
}

/* ---------- Logs ---------- */
async function log(acao, detalhe = '') {
  await apiFetch('/api/logs', {
    method: 'POST',
    body: JSON.stringify({
      usuario: usuarioLogado ? usuarioLogado.nome : 'Sistema',
      nivel: usuarioLogado ? usuarioLogado.nivel : '-',
      acao,
      detalhe,
    }),
  });
}

/* ---------- Voluntários ---------- */
async function getVoluntarios() {
  const { ok, data } = await apiFetch('/api/voluntarios');
  return ok ? data : [];
}

async function cadastrarVoluntarioAPI(nome, nivel) {
  const { ok, data } = await apiFetch('/api/voluntarios', {
    method: 'POST',
    body: JSON.stringify({ nome, nivel }),
  });
  if (!ok) throw new Error(data.erro || 'Erro ao cadastrar');
  return data;
}

async function excluirVoluntarioAPI(id) {
  const { ok } = await apiFetch(`/api/voluntarios/${id}`, { method: 'DELETE' });
  return ok;
}

/* ---------- Crianças ---------- */
async function loadCriancas(grupo) {
  const { ok, data } = await apiFetch(`/api/criancas/${grupo}`);
  return ok ? data : [];
}

async function salvarCriancaAPI(grupo, nome, idade) {
  const { ok, data } = await apiFetch('/api/criancas', {
    method: 'POST',
    body: JSON.stringify({ grupo, nome, idade }),
  });
  if (!ok) throw new Error(data.erro || 'Erro ao salvar criança');
  return data;
}

async function atualizarCriancaAPI(id, grupo, nome, idade, potenciaManha, potenciaNoite) {
  const { ok } = await apiFetch(`/api/criancas/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ grupo, nome, idade, potencia_manha: potenciaManha, potencia_noite: potenciaNoite }),
  });
  return ok;
}

async function excluirCriancaAPI(id) {
  const { ok } = await apiFetch(`/api/criancas/${id}`, { method: 'DELETE' });
  return ok;
}

/* ---------- Relatório ---------- */
async function getRelatorio() {
  const { ok, data } = await apiFetch('/api/relatorio');
  return ok ? data : { grupos: {}, totalCriancas: 0, totalPotencias: 0 };
}

/* ---------- Utilitários ---------- */
function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function escapeHtml(texto) {
  const div = document.createElement('div');
  div.textContent = texto;
  return div.innerHTML;
}

function totalGeral(crianca) {
  return (crianca.potencia_manha || 0) + (crianca.potencia_noite || 0);
}

/* ---------- Modais ---------- */
function abrirModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('open');
}

function fecharModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

/* ---------- Proteção de rotas ---------- */
async function requerLogin(apenasAdmin = false) {
  const u = await verificarSessao();
  if (!u) {
    location.href = 'index.html';
    return false;
  }
  if (apenasAdmin && !ehAdmin()) {
    alert('Acesso restrito a voluntários com nível Administrativo.');
    location.href = 'menu.html';
    return false;
  }
  return true;
}

/* ---------- Login (index.html) ---------- */
function iniciarLogin() {
  const form = document.getElementById('formLogin');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nome = document.getElementById('inputNome').value.trim();
    if (!nome) {
      alert('Informe o nome do voluntário.');
      return;
    }
    try {
      await fazerLogin(nome);
      await log('LOGIN', `Usuário ${usuarioLogado.nome} (${usuarioLogado.nivel}) entrou no sistema`);
      location.href = 'menu.html';
    } catch (err) {
      alert(err.message);
    }
  });
}

/* ---------- Menu ---------- */
async function iniciarMenu() {
  if (!(await requerLogin())) return;
  const v = usuarioLogado;
  const elNome = document.getElementById('userNome');
  const elNivel = document.getElementById('userNivel');
  if (elNome) elNome.textContent = v.nome;
  if (elNivel) elNivel.textContent = `Nível: ${v.nivel}`;

  const adminBtn = document.querySelector('.menu-btn-admin');
  if (adminBtn) {
    adminBtn.classList.toggle('hide-for-nao-admin', v.nivel !== 'administrativo');
  }
}

/* ---------- Página Crianças ---------- */
let grupoAtual = null;
let criancas = [];
let criancaAlvo = null;
let modoPontos = 'adicionar';

async function iniciarPaginaCriancas() {
  if (!(await requerLogin())) return;
  const v = usuarioLogado;
  const elNome = document.getElementById('userNome');
  const elNivel = document.getElementById('userNivel');
  if (elNome) elNome.textContent = v.nome;
  if (elNivel) elNivel.textContent = `Nível: ${v.nivel}`;

  grupoAtual = new URLSearchParams(window.location.search).get('grupo') || 'crianca-1-5';
  criancas = await loadCriancas(grupoAtual);

  const titulo = document.getElementById('grupoTitulo');
  if (titulo) titulo.textContent = GRUPOS[grupoAtual] || grupoAtual;

  // Preenche o select de idade conforme o grupo
  const selectIdade = document.getElementById('inputIdade');
  if (selectIdade) {
    const partes = grupoAtual.split('-');
    const min = parseInt(partes[1], 10);
    const max = parseInt(partes[2], 10);
    selectIdade.innerHTML = '';
    for (let i = min; i <= max; i++) {
      const opt = document.createElement('option');
      opt.value = i;
      opt.textContent = i;
      selectIdade.appendChild(opt);
    }
  }

  const btnAdd = document.getElementById('btnAddChild');
  if (btnAdd) {
    btnAdd.onclick = () => {
      document.getElementById('inputNome').value = '';
      document.getElementById('inputIdade').selectedIndex = 0;
      abrirModal('modalAddChild');
    };
  }

  const checkboxes = document.querySelectorAll('#modalPontos .activities input');
  checkboxes.forEach(cb => cb.addEventListener('change', atualizarValorModalPontos));

  const dh = document.getElementById('dataHoraAtual');
  if (dh) {
    const agora = new Date();
    dh.textContent = agora.toLocaleDateString('pt-BR') + ' - ' + agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  renderTabela();
}

function renderTabela() {
  const tbody = document.getElementById('tbodyCriancas');
  if (!tbody) return;
  tbody.innerHTML = '';

  criancas.forEach((c) => {
    const manha = c.potencia_manha || 0;
    const noite = c.potencia_noite || 0;
    const total = manha + noite;
    const tr = document.createElement('tr');

    const botoes = `
      <button class="btn btn-add" onclick="abrirPontos('${c.id}', 'adicionar')">Adicionar</button>
      <button class="btn btn-remove" onclick="abrirPontos('${c.id}', 'retirar')">Retirar</button>
    `;

    tr.innerHTML = `
      <td>${escapeHtml(c.nome)}</td>
      <td>${c.idade}</td>
      <td class="num-col">${manha}</td>
      <td class="num-col">${noite}</td>
      <td class="num-col total-col">${total}</td>
      <td class="actions">${botoes}</td>
    `;
    tbody.appendChild(tr);
  });
}

async function salvarCrianca() {
  const nome = document.getElementById('inputNome').value.trim();
  const idade = parseInt(document.getElementById('inputIdade').value, 10);
  if (!nome || !idade) {
    alert('Preencha NOME e IDADE.');
    return;
  }
  try {
    const nova = await salvarCriancaAPI(grupoAtual, nome, idade);
    criancas.push(nova);
    await log('CRIANCA_CADASTRADA', `${nome} (idade ${idade}) no grupo ${GRUPOS[grupoAtual]} por ${usuarioLogado.nome}`);
    fecharModal('modalAddChild');
    renderTabela();
  } catch (err) {
    alert(err.message);
  }
}

/* ---------- Potências ---------- */
function abrirPontos(id, modo) {
  const c = criancas.find(x => x.id === id);
  if (!c) return;
  criancaAlvo = id;
  modoPontos = modo;

  const modal = document.getElementById('modalPontos');
  const titulo = document.getElementById('modalPontosTitulo');
  const nomeEl = document.getElementById('modalPontosNome');
  const btn = document.getElementById('btnAplicarPontos');

  nomeEl.textContent = c.nome;

  const dh = document.getElementById('dataHoraAtual');
  if (dh) {
    const agora = new Date();
    dh.textContent = agora.toLocaleDateString('pt-BR') + ' - ' + agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  if (modo === 'adicionar') {
    titulo.textContent = 'Adicionar Potências';
    btn.className = 'btn btn-primary btn-block';
    btn.textContent = 'Aplicar';
  } else {
    titulo.textContent = 'Retirar Potências';
    btn.className = 'btn btn-danger btn-block';
    btn.textContent = 'Retirar';
  }

  document.querySelectorAll('#modalPontos .activities input').forEach(cb => cb.checked = false);
  document.querySelector('#modalPontos input[name="turno"][value="manha"]').checked = true;
  atualizarValorModalPontos();
  abrirModal('modalPontos');
}

function atualizarValorModalPontos() {
  let soma = 0;
  document.querySelectorAll('#modalPontos .activities input:checked').forEach(cb => {
    soma += parseInt(cb.value, 10);
  });
  const el = document.getElementById('valorPontos');
  if (el) el.textContent = soma;
}

async function aplicarPontos() {
  if (!criancaAlvo) return;
  const turnoEls = document.querySelectorAll('#modalPontos input[name="turno"]');
  let turno = 'manha';
  turnoEls.forEach(r => { if (r.checked) turno = r.value; });

  let delta = 0;
  const selecionadas = [];
  document.querySelectorAll('#modalPontos .activities input:checked').forEach(cb => {
    delta += parseInt(cb.value, 10);
    const lbl = cb.parentElement;
    selecionadas.push(lbl ? lbl.textContent.trim().replace(/^\d+\s*/, '') : cb.value);
  });

  if (delta === 0) {
    alert('Selecione ao menos uma atividade.');
    return;
  }

  const sinal = modoPontos === 'retirar' ? -1 : 1;
  delta = delta * sinal;

  const c = criancas.find(x => x.id === criancaAlvo);
  if (!c) return;

  if (turno === 'manha') {
    c.potencia_manha = Math.max(0, (c.potencia_manha || 0) + delta);
  } else {
    c.potencia_noite = Math.max(0, (c.potencia_noite || 0) + delta);
  }

  try {
    await atualizarCriancaAPI(c.id, c.grupo || grupoAtual, c.nome, c.idade, c.potencia_manha, c.potencia_noite);
    // Atualiza localmente
    const idx = criancas.findIndex(x => x.id === c.id);
    if (idx !== -1) criancas[idx] = { ...criancas[idx], potencia_manha: c.potencia_manha, potencia_noite: c.potencia_noite };

    const v = usuarioLogado;
    await log(
      modoPontos === 'adicionar' ? 'POTENCIA_ADICIONADA' : 'POTENCIA_RETIRADA',
      `Criança: ${c.nome} | Turno: ${turno} | Atividades: ${selecionadas.join(', ')} | Valor: ${delta > 0 ? '+' : ''}${delta} | Por: ${v.nome}`
    );

    fecharModal('modalPontos');
    criancaAlvo = null;
    renderTabela();
  } catch (err) {
    alert('Erro ao salvar potências: ' + err.message);
  }
}

/* ---------- Administrativo ---------- */
async function iniciarAdmin() {
  if (!(await requerLogin(true))) return;
  const v = usuarioLogado;
  const elNome = document.getElementById('userNome');
  const elNivel = document.getElementById('userNivel');
  if (elNome) elNome.textContent = v.nome;
  if (elNivel) elNivel.textContent = `Nível: ${v.nivel}`;

  await renderRelatorioGeral();
  await renderVoluntarios();
  await renderLogs();

  const formVol = document.getElementById('formNovoVoluntario');
  if (formVol) {
    formVol.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nome = document.getElementById('volNome').value.trim();
      const nivel = document.getElementById('volNivel').value;
      if (!nome) {
        alert('Informe o nome.');
        return;
      }
      try {
        await cadastrarVoluntarioAPI(nome, nivel);
        document.getElementById('volNome').value = '';
        await log('VOLUNTARIO_CADASTRADO', `${nome} (${nivel}) cadastrado por ${v.nome}`);
        await renderVoluntarios();
      } catch (err) {
        alert(err.message);
      }
    });
  }
}

async function renderRelatorioGeral() {
  const container = document.getElementById('relatorioGeral');
  const totCriancas = document.getElementById('totCriancas');
  const totPotencias = document.getElementById('totPotencias');
  if (!container) return;
  container.innerHTML = '';

  const data = await getRelatorio();
  const grupos = data.grupos || {};
  let totalCriancas = data.totalCriancas || 0;
  let totalPotencias = data.totalPotencias || 0;
  const admin = ehSuperAdmin();

  Object.keys(GRUPOS).forEach(grupo => {
    const info = grupos[grupo] || { criancas: [], somaGrupo: 0 };
    const lista = info.criancas || [];
    let somaGrupo = info.somaGrupo || 0;

    const secao = document.createElement('div');
    secao.className = 'grupo-secao';

    const tituloGrupo = document.createElement('div');
    tituloGrupo.className = 'grupo-titulo';
    tituloGrupo.innerHTML = `${GRUPOS[grupo]}`;
    secao.appendChild(tituloGrupo);

    if (lista.length === 0) {
      const vazio = document.createElement('div');
      vazio.className = 'rel-item vazio';
      vazio.textContent = 'Nenhuma criança cadastrada neste grupo.';
      secao.appendChild(vazio);
    } else {
      const tabela = document.createElement('table');
      tabela.className = 'rel-tabela';
      const thead = document.createElement('thead');
      const colAcoes = admin ? '<th>Ações</th>' : '';
      thead.innerHTML = `<tr><th>Nome</th><th class="num-col">Idade</th><th class="num-col total-col">Total Potências</th>${colAcoes}</tr>`;
      tabela.appendChild(thead);
      const tbody = document.createElement('tbody');

      lista.forEach(c => {
        const t = totalGeral(c);
        const btnEditar = admin
          ? `<button class="btn btn-add btn-small" onclick="editarCrianca('${c.id}')">Editar</button>`
          : '';

        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${escapeHtml(c.nome)}</td>
          <td class="num-col">${c.idade}</td>
          <td class="num-col total-col">${t}</td>
          ${admin ? `<td class="actions" style="justify-content:center;">${btnEditar}</td>` : ''}
        `;
        tbody.appendChild(tr);
      });

      tabela.appendChild(tbody);
      secao.appendChild(tabela);

      const linhaTotalGrupo = document.createElement('div');
      linhaTotalGrupo.className = 'grupo-total';
      linhaTotalGrupo.textContent = `Total do grupo: ${somaGrupo} potencias`;
      secao.appendChild(linhaTotalGrupo);
    }

    container.appendChild(secao);
  });

  if (totCriancas) totCriancas.textContent = totalCriancas;
  if (totPotencias) totPotencias.textContent = totalPotencias;
}

async function editarCrianca(id) {
  if (!ehSuperAdmin()) {
    alert('Somente o administrador pode editar.');
    return;
  }

  // Busca a criança em todos os grupos
  let encontrada = null;
  let grupoOrigem = null;
  for (const g of Object.keys(GRUPOS)) {
    const lista = await loadCriancas(g);
    const c = lista.find(x => x.id === id);
    if (c) {
      encontrada = c;
      grupoOrigem = g;
      break;
    }
  }

  if (!encontrada) return;

  document.getElementById('editNome').value = encontrada.nome;

  const selectGrupo = document.getElementById('editGrupo');
  selectGrupo.innerHTML = '';
  Object.keys(GRUPOS).forEach(g => {
    const opt = document.createElement('option');
    opt.value = g;
    opt.textContent = GRUPOS[g];
    if (g === grupoOrigem) opt.selected = true;
    selectGrupo.appendChild(opt);
  });

  const selectIdade = document.getElementById('editIdade');
  selectIdade.innerHTML = '';
  for (let i = 1; i <= 12; i++) {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = i;
    if (i === encontrada.idade) opt.selected = true;
    selectIdade.appendChild(opt);
  }

  document.getElementById('modalEditar').dataset.id = id;
  document.getElementById('modalEditar').dataset.grupoOrigem = grupoOrigem;

  abrirModal('modalEditar');
}

async function salvarEdicao() {
  if (!ehSuperAdmin()) return;

  const id = document.getElementById('modalEditar').dataset.id;
  const grupoOrigem = document.getElementById('modalEditar').dataset.grupoOrigem;
  const novoGrupo = document.getElementById('editGrupo').value;
  const novaIdade = parseInt(document.getElementById('editIdade').value, 10);

  // Busca a criança atualizada no grupo origem
  const listaOrigem = await loadCriancas(grupoOrigem);
  const criança = listaOrigem.find(x => x.id === id);
  if (!criança) {
    fecharModal('modalEditar');
    return;
  }

  criança.idade = novaIdade;

  try {
    await atualizarCriancaAPI(criança.id, novoGrupo, criança.nome, novaIdade, criança.potencia_manha || 0, criança.potencia_noite || 0);

    const v = usuarioLogado;
    await log('CRIANCA_EDITADA', `${criança.nome} movida/editada: ${GRUPOS[grupoOrigem]} → ${GRUPOS[novoGrupo]}, idade ${novaIdade} por ${v.nome}`);

    fecharModal('modalEditar');
    await renderRelatorioGeral();
  } catch (err) {
    alert('Erro ao editar: ' + err.message);
  }
}

async function renderVoluntarios() {
  const lista = document.getElementById('listaVoluntarios');
  if (!lista) return;
  lista.innerHTML = '';
  const vols = await getVoluntarios();

  vols.forEach(v => {
    const item = document.createElement('div');
    item.className = 'vol-item';
    const podeExcluir = ehSuperAdmin() && v.id !== (usuarioLogado ? usuarioLogado.id : '');
    const excluirBtn = podeExcluir
      ? `<button class="btn btn-delete btn-small" onclick="excluirVoluntario('${v.id}')">Excluir</button>`
      : '';
    item.innerHTML = `
      <div>
        <strong>${escapeHtml(v.nome)}</strong>
        <span class="nivel">${v.nivel}</span>
      </div>
      ${excluirBtn}
    `;
    lista.appendChild(item);
  });
}

async function excluirVoluntario(id) {
  if (!ehSuperAdmin()) {
    alert('Somente o superadministrador pode excluir voluntários.');
    return;
  }
  if (!confirm('Excluir este voluntário?')) return;
  try {
    await excluirVoluntarioAPI(id);
    await log('VOLUNTARIO_EXCLUIDO', `Voluntário id ${id} excluído por ${usuarioLogado.nome}`);
    await renderVoluntarios();
  } catch (err) {
    alert('Erro ao excluir: ' + err.message);
  }
}

async function renderLogs() {
  const lista = document.getElementById('listaLogs');
  if (!lista) return;
  lista.innerHTML = '';
  const { ok, data } = await apiFetch('/api/logs');
  if (!ok) return;
  const logs = data || [];
  logs.forEach(l => {
    const item = document.createElement('div');
    item.className = 'log-item';
    const dataFmt = new Date(l.data_hora).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    item.innerHTML = `
      <span><span class="acao">${l.acao}</span>${l.detalhe ? ' - ' + l.detalhe : ''}</span>
      <span>${dataFmt}</span>
    `;
    lista.appendChild(item);
  });
}

async function gerarPDF() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  const corPrimaria = [30, 58, 138];
  const corPrimariaClara = [235, 246, 255];
  const corTextoEscuro = [17, 24, 39];

  const margemLateral = 20;
  const larguraConteudo = 210 - margemLateral * 2;
  const centroPagina = 210 / 2;

  doc.setFontSize(18);
  doc.setTextColor(...corPrimaria);
  doc.text('Relatório Geral - Sistema Potencia', centroPagina, 18, { align: 'center' });

  const data = await getRelatorio();
  const grupos = data.grupos || {};
  let totalGeralGeral = 0;
  let totalCriancasGeral = 0;

  const listaGrupos = Object.keys(GRUPOS);
  listaGrupos.forEach((grupo, idx) => {
    const info = grupos[grupo] || { criancas: [], somaGrupo: 0 };
    const lista = info.criancas || [];
    if (idx > 0) {
      doc.addPage();
    }
    let y = 34;

    doc.setFillColor(...corPrimaria);
    doc.roundedRect(margemLateral, y - 6, larguraConteudo, 10, 2, 2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.text(GRUPOS[grupo], centroPagina, y + 2, { align: 'center' });
    doc.setFont(undefined, 'normal');
    y += 18;

    doc.setFillColor(...corPrimariaClara);
    doc.roundedRect(margemLateral, y - 4, larguraConteudo, 10, 2, 2, 'F');
    doc.setTextColor(...corTextoEscuro);
    doc.setFontSize(10);
    doc.setFont(undefined, 'bold');
    doc.text('Nome', margemLateral + 10, y + 4);
    doc.text('Idade', centroPagina, y + 4, { align: 'center' });
    doc.text('Total Potências', margemLateral + larguraConteudo - 10, y + 4, { align: 'right' });
    doc.setFont(undefined, 'normal');
    y += 12;

    let somaGrupo = 0;
    lista.forEach((c, i) => {
      const t = totalGeral(c);
      somaGrupo += t;
      totalCriancasGeral += 1;
      totalGeralGeral += t;

      if (i % 2 === 0) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margemLateral, y - 5, larguraConteudo, 9, 'F');
      } else {
        doc.setFillColor(255, 255, 255);
        doc.rect(margemLateral, y - 5, larguraConteudo, 9, 'F');
      }

      doc.setTextColor(...corTextoEscuro);
      doc.setFontSize(10);
      doc.text(escapeHtml(c.nome), margemLateral + 10, y + 4);
      doc.text(String(c.idade), centroPagina, y + 4, { align: 'center' });
      doc.text(String(t), margemLateral + larguraConteudo - 10, y + 4, { align: 'right' });

      y += 10;
    });

    y += 6;
    doc.setFillColor(...corPrimariaClara);
    doc.roundedRect(margemLateral, y - 5, larguraConteudo, 10, 2, 2, 'F');
    doc.setTextColor(...corPrimaria);
    doc.setFontSize(11);
    doc.setFont(undefined, 'bold');
    doc.text(`Total do grupo: ${somaGrupo} potencias`, centroPagina, y + 4, { align: 'center' });
    doc.setFont(undefined, 'normal');
    y += 18;
  });

  doc.addPage();
  doc.setFillColor(...corPrimaria);
  doc.roundedRect(margemLateral, 30, larguraConteudo, 40, 3, 3, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(17);
  doc.setFont(undefined, 'bold');
  doc.text('Totais Gerais', centroPagina, 44, { align: 'center' });
  doc.setFontSize(12);
  doc.setFont(undefined, 'normal');
  doc.text(`Total de crianças cadastradas: ${totalCriancasGeral}`, centroPagina, 56, { align: 'center' });
  doc.text(`Soma total de potências: ${totalGeralGeral}`, centroPagina, 68, { align: 'center' });

  doc.save('relatorio-potencia.pdf');
  await log('RELATORIO_PDF', 'PDF gerado');
}

/* ---------- Inicialização ---------- */
document.addEventListener('DOMContentLoaded', async () => {
  const path = window.location.pathname;

  // Verifica sessão existente em páginas que exigem login
  if (path.includes('menu.html') || path.includes('criancas.html') || path.includes('admin.html')) {
    await verificarSessao();
  }

  if (path.includes('index.html') || path === '/' || path.endsWith('/')) {
    iniciarLogin();
  } else if (path.includes('menu.html')) {
    iniciarMenu();
  } else if (path.includes('criancas.html')) {
    iniciarPaginaCriancas();
  } else if (path.includes('admin.html')) {
    iniciarAdmin();
  }
});

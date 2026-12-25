const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const db = new sqlite3.Database('./database.sqlite');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// Inicializar tabelas
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS voluntarios (
    id TEXT PRIMARY KEY,
    nome TEXT NOT NULL UNIQUE,
    nivel TEXT NOT NULL DEFAULT 'todos'
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS criancas (
    id TEXT PRIMARY KEY,
    grupo TEXT NOT NULL,
    nome TEXT NOT NULL,
    idade INTEGER NOT NULL,
    potencia_manha INTEGER DEFAULT 0,
    potencia_noite INTEGER DEFAULT 0
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS logs (
    id TEXT PRIMARY KEY,
    usuario TEXT,
    nivel TEXT,
    acao TEXT,
    detalhe TEXT,
    data_hora TEXT
  )`);
});

// Helper para gerar ID
function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ===== VOLUNTÁRIOS =====
app.get('/api/voluntarios', (req, res) => {
  db.all('SELECT * FROM voluntarios ORDER BY nome', [], (err, rows) => {
    if (err) return res.status(500).json({ erro: err.message });
    res.json(rows);
  });
});

app.post('/api/voluntarios', (req, res) => {
  const { nome, nivel } = req.body;
  if (!nome) return res.status(400).json({ erro: 'Nome obrigatório' });
  const id = novoId();
  db.run('INSERT INTO voluntarios (id, nome, nivel) VALUES (?, ?, ?)', [id, nome, nivel || 'todos'], function(err) {
    if (err) return res.status(400).json({ erro: 'Nome já cadastrado' });
    res.json({ id, nome, nivel });
  });
});

app.delete('/api/voluntarios/:id', (req, res) => {
  db.run('DELETE FROM voluntarios WHERE id = ?', [req.params.id], function(err) {
    if (err) return res.status(500).json({ erro: err.message });
    res.json({ deletado: this.changes > 0 });
  });
});

// ===== CRIANÇAS =====
app.get('/api/criancas/:grupo', (req, res) => {
  db.all('SELECT * FROM criancas WHERE grupo = ? ORDER BY nome', [req.params.grupo], (err, rows) => {
    if (err) return res.status(500).json({ erro: err.message });
    res.json(rows);
  });
});

app.post('/api/criancas', (req, res) => {
  const { grupo, nome, idade } = req.body;
  if (!grupo || !nome || idade == null) return res.status(400).json({ erro: 'Dados incompletos' });
  const id = novoId();
  db.run(
    'INSERT INTO criancas (id, grupo, nome, idade, potencia_manha, potencia_noite) VALUES (?, ?, ?, ?, 0, 0)',
    [grupo, nome, idade],
    function(err) {
      if (err) return res.status(500).json({ erro: err.message });
      res.json({ id, grupo, nome, idade, potencia_manha: 0, potencia_noite: 0 });
    }
  );
});

app.put('/api/criancas/:id', (req, res) => {
  const { grupo, nome, idade, potencia_manha, potencia_noite } = req.body;
  db.run(
    'UPDATE criancas SET grupo = ?, nome = ?, idade = ?, potencia_manha = ?, potencia_noite = ? WHERE id = ?',
    [grupo, nome, idade, potencia_manha, potencia_noite, req.params.id],
    function(err) {
      if (err) return res.status(500).json({ erro: err.message });
      if (this.changes === 0) return res.status(404).json({ erro: 'Criança não encontrada' });
      res.json({ atualizado: true });
    }
  );
});

app.delete('/api/criancas/:id', (req, res) => {
  db.run('DELETE FROM criancas WHERE id = ?', [req.params.id], function(err) {
    if (err) return res.status(500).json({ erro: err.message });
    res.json({ deletado: this.changes > 0 });
  });
});

// ===== LOGIN / SESSÃO (em memória simples) =====
const sessoes = {}; // id da sessão -> voluntário

app.post('/api/login', (req, res) => {
  const { nome } = req.body;
  if (!nome) return res.status(400).json({ erro: 'Nome obrigatório' });
  db.get('SELECT * FROM voluntarios WHERE nome = ?', [nome], (err, row) => {
    if (err) return res.status(500).json({ erro: err.message });
    if (!row) return res.status(401).json({ erro: 'Voluntário não cadastrado' });
    const sessionId = novoId();
    sessoes[sessionId] = row;
    res.json({ sessionId, usuario: row });
  });
});

app.post('/api/logout', (req, res) => {
  const { sessionId } = req.body;
  if (sessionId && sessoes[sessionId]) delete sessoes[sessionId];
  res.json({ ok: true });
});

app.get('/api/sessao', (req, res) => {
  const sessionId = req.headers['x-session-id'];
  if (sessionId && sessoes[sessionId]) {
    res.json({ usuario: sessoes[sessionId] });
  } else {
    res.status(401).json({ erro: 'Não autenticado' });
  }
});

function verificarSessao(req, res, next) {
  const sessionId = req.headers['x-session-id'];
  if (!sessionId || !sessoes[sessionId]) {
    return res.status(401).json({ erro: 'Não autenticado' });
  }
  req.usuario = sessoes[sessionId];
  next();
}

function verificarAdmin(req, res, next) {
  if (!req.usuario || req.usuario.nome !== 'JOAB') {
    return res.status(403).json({ erro: 'Acesso restrito ao administrador' });
  }
  next();
}

// ===== LOGS =====
app.post('/api/logs', (req, res) => {
  const { usuario, nivel, acao, detalhe } = req.body;
  const id = novoId();
  db.run(
    'INSERT INTO logs (id, usuario, nivel, acao, detalhe, data_hora) VALUES (?, ?, ?, ?, ?, ?)',
    [id, usuario, nivel, acao, detalhe, new Date().toISOString()],
    function(err) {
      if (err) return res.status(500).json({ erro: err.message });
      res.json({ id });
    }
  );
});

app.get('/api/logs', verificarSessao, (req, res) => {
  db.all('SELECT * FROM logs ORDER BY data_hora DESC LIMIT 50', [], (err, rows) => {
    if (err) return res.status(500).json({ erro: err.message });
    res.json(rows);
  });
});

// ===== RELATÓRIO =====
app.get('/api/relatorio', (req, res) => {
  const grupos = ['crianca-1-5', 'crianca-6-9', 'crianca-10-12'];
  const resultado = {};
  let totalCriancas = 0;
  let totalPotencias = 0;

  const promises = grupos.map(grupo => {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM criancas WHERE grupo = ? ORDER BY nome', [grupo], (err, rows) => {
        if (err) return reject(err);
        let somaGrupo = 0;
        rows.forEach(c => {
          const t = (c.potencia_manha || 0) + (c.potencia_noite || 0);
          somaGrupo += t;
          totalCriancas += 1;
          totalPotencias += t;
        });
        resultado[grupo] = { criancas: rows, somaGrupo };
        resolve();
      });
    });
  });

  Promise.all(promises).then(() => {
    res.json({ grupos: resultado, totalCriancas, totalPotencias });
  }).catch(err => res.status(500).json({ erro: err.message }));
});

// Inicializar superadmin JOAB se não existir
db.get("SELECT * FROM voluntarios WHERE nome = 'JOAB'", [], (err, row) => {
  if (err) {
    console.error(err);
    return;
  }
  if (!row) {
    db.run("INSERT INTO voluntarios (id, nome, nivel) VALUES (?, 'JOAB', 'administrativo')", [novoId()], (err) => {
      if (err) console.error(err);
      else console.log('Superadmin JOAB criado automaticamente');
    });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
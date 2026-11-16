/*!
 * Crydan — Proteção anti-spam (frontend)
 * 1) Limite de 5 cliques por segundo em qualquer botão
 * 2) Limite de mensagens (DMs, grupos e canais) antes mesmo de chegar ao servidor
 * O backend (triggers no Supabase) continua sendo a proteção real.
 */
(function () {
  'use strict';
  if (window.__crydanAntiSpam) return;
  window.__crydanAntiSpam = true;

  /* ================= CONFIG ================= */
  var CLIQUES_MAX = 5;          // cliques permitidos...
  var CLIQUES_JANELA = 1000;    // ...por este tempo (ms)
  var CLIQUES_BLOQUEIO = 3000;  // quanto tempo os cliques ficam travados (ms)

  var MSG_MAX = 5;              // mensagens permitidas...
  var MSG_JANELA = 5000;        // ...por este tempo (ms)
  var MSG_BLOQUEIO = 8000;      // quanto tempo o envio fica travado (ms)

  var TEXTO_CLIQUES = 'Calma aí, que rapidez! Isso é muito clique por segundo kkkkkk';
  var TEXTO_MENSAGENS = 'Para de spammar mensagem\nDerruba nosso servidor não kkkkkk';
  var TEXTO_POSTS = 'Calma aí! Você está publicando rápido demais.\nTente de novo em alguns segundos.';
  var TEXTO_BOTAO = 'Vou ficar quietinho, desculpa.';

  var TABELAS_MSG = /\/rest\/v1\/(messages|private_messages|group_messages|channel_messages)(\?|$)/;
  var TABELAS_POST = /\/rest\/v1\/(posts|post_comments)(\?|$)/;

  /* ================= AVISO (overlay) ================= */
  function injetarEstilo() {
    if (document.getElementById('cn-spam-style')) return;
    var st = document.createElement('style');
    st.id = 'cn-spam-style';
    st.textContent =
      '#cn-spam-overlay{position:fixed;inset:0;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;z-index:2147483647;padding:16px;font-family:inherit}' +
      '#cn-spam-overlay .cn-box{background:var(--bg-card,#1b1b24);color:var(--text,#fff);padding:26px 22px;border-radius:14px;max-width:360px;width:100%;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.08)}' +
      '#cn-spam-overlay .cn-txt{white-space:pre-line;margin:0 0 18px;font-size:1.05rem;line-height:1.45;font-weight:600}' +
      '#cn-spam-overlay .cn-ok{background:var(--gold,#c9a227);color:#111;border:0;padding:11px 20px;border-radius:9px;font-weight:700;font-size:.95rem;cursor:pointer;font-family:inherit}' +
      '#cn-spam-overlay .cn-ok:hover{filter:brightness(1.1)}';
    (document.head || document.documentElement).appendChild(st);
  }

  function aviso(texto) {
    if (document.getElementById('cn-spam-overlay')) return;
    var montar = function () {
      injetarEstilo();
      var ov = document.createElement('div');
      ov.id = 'cn-spam-overlay';
      ov.setAttribute('role', 'alertdialog');
      ov.setAttribute('aria-modal', 'true');
      var box = document.createElement('div');
      box.className = 'cn-box';
      var p = document.createElement('p');
      p.className = 'cn-txt';
      p.textContent = texto;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cn-ok';
      b.textContent = TEXTO_BOTAO;
      b.addEventListener('click', function () { ov.remove(); });
      box.appendChild(p);
      box.appendChild(b);
      ov.appendChild(box);
      document.body.appendChild(ov);
      b.focus();
    };
    if (document.body) montar();
    else document.addEventListener('DOMContentLoaded', montar);
  }

  /* ================= 1) LIMITE DE CLIQUES ================= */
  var cliques = [];
  var cliquesBloqueadoAte = 0;
  var avisoCliqueMostrado = false;

  var SELETOR_CLICAVEL =
    'button,[role="button"],input[type="button"],input[type="submit"],[onclick],.btn,[class*="btn"]';

  window.addEventListener('click', function (e) {
    var alvo = e.target && e.target.closest ? e.target : null;
    if (!alvo) return;
    if (alvo.closest('#cn-spam-overlay')) return;          // não limita o próprio aviso
    if (alvo.closest('[data-sem-limite]')) return;         // exceção opcional (ex.: minigames de clicar rápido)
    if (!alvo.closest(SELETOR_CLICAVEL)) return;

    // cliques falsos disparados por script (element.click()) não passam
    if (e.isTrusted === false) {
      e.stopImmediatePropagation();
      e.preventDefault();
      return;
    }

    var agora = Date.now();
    if (agora < cliquesBloqueadoAte) {
      e.stopImmediatePropagation();
      e.preventDefault();
      return;
    }

    cliques = cliques.filter(function (t) { return agora - t < CLIQUES_JANELA; });
    cliques.push(agora);

    if (cliques.length > CLIQUES_MAX) {
      e.stopImmediatePropagation();
      e.preventDefault();
      cliquesBloqueadoAte = agora + CLIQUES_BLOQUEIO;
      cliques = [];
      aviso(TEXTO_CLIQUES);
    }
  }, true); // captura: roda antes de qualquer handler dos botões

  /* ================= 2) LIMITE DE MENSAGENS (intercepta chamadas ao Supabase) ================= */
  var historicoMsg = {};   // por tabela
  var msgBloqueadoAte = {};

  function respostaErro(codigo) {
    return new Response(
      JSON.stringify({ code: 'P0001', details: null, hint: null, message: codigo }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  var fetchOriginal = window.fetch;
  if (typeof fetchOriginal === 'function') {
    window.fetch = function (input, init) {
      var url = '';
      var metodo = 'GET';
      try {
        url = typeof input === 'string' ? input : (input && input.url) || String(input);
        metodo = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      } catch (_) { /* ignora */ }

      if (metodo !== 'POST') return fetchOriginal.apply(this, arguments);

      var mMsg = url.match(TABELAS_MSG);
      var mPost = !mMsg && url.match(TABELAS_POST);
      if (!mMsg && !mPost) return fetchOriginal.apply(this, arguments);

      var tabela = (mMsg || mPost)[1];
      var ehMsg = !!mMsg;

      // --- trava local antes de chamar o servidor (só mensagens) ---
      if (ehMsg) {
        var agora = Date.now();
        if (agora < (msgBloqueadoAte[tabela] || 0)) {
          aviso(TEXTO_MENSAGENS);
          return Promise.resolve(respostaErro('RATE_LIMIT_MENSAGENS'));
        }
        var h = (historicoMsg[tabela] || []).filter(function (t) { return agora - t < MSG_JANELA; });
        h.push(agora);
        historicoMsg[tabela] = h;
        if (h.length > MSG_MAX) {
          msgBloqueadoAte[tabela] = agora + MSG_BLOQUEIO;
          historicoMsg[tabela] = [];
          aviso(TEXTO_MENSAGENS);
          return Promise.resolve(respostaErro('RATE_LIMIT_MENSAGENS'));
        }
      }

      // --- se o servidor recusar por limite, mostra o aviso também ---
      return fetchOriginal.apply(this, arguments).then(function (resp) {
        if (resp && resp.status === 400) {
          resp.clone().text().then(function (txt) {
            if (txt.indexOf('RATE_LIMIT_MENSAGENS') !== -1) {
              msgBloqueadoAte[tabela] = Date.now() + MSG_BLOQUEIO;
              aviso(TEXTO_MENSAGENS);
            } else if (txt.indexOf('RATE_LIMIT_POSTS') !== -1) {
              aviso(TEXTO_POSTS);
            }
          }).catch(function () { /* ignora */ });
        }
        return resp;
      });
    };
  }

  /* ================= 3) REDE DE SEGURANÇA =================
   * Se o app exibir o erro cru do servidor (ex.: "Não foi possível enviar: RATE_LIMIT_MENSAGENS"),
   * esconde esse aviso e mostra o nosso. Funciona mesmo se este script carregar depois do Supabase. */
  function vigiarErros() {
    var obs = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var add = muts[i].addedNodes;
        for (var j = 0; j < add.length; j++) {
          var n = add[j];
          var el = n.nodeType === 3 ? n.parentNode : (n.nodeType === 1 ? n : null);
          if (!el || (el.closest && el.closest('#cn-spam-overlay'))) continue;
          var txt = el.textContent || '';
          if (txt.length > 300) continue;   // ignora contêineres grandes (listas de chat etc.)
          if (txt.indexOf('RATE_LIMIT_MENSAGENS') !== -1) {
            el.style.display = 'none';
            aviso(TEXTO_MENSAGENS);
          } else if (txt.indexOf('RATE_LIMIT_POSTS') !== -1) {
            el.style.display = 'none';
            aviso(TEXTO_POSTS);
          }
        }
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) vigiarErros();
  else document.addEventListener('DOMContentLoaded', vigiarErros);
})();

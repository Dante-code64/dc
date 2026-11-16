/*!
 * Crydan — Landing pública
 * Aparece só para visitantes sem sessão. Não altera o app, a autenticação nem o Supabase.
 * Atalho para ver o app direto: adicione ?app=1 na URL.
 */
(function () {
  'use strict';

  /* ---- Quando NÃO mostrar: logado, retorno de login social/recuperação de senha, ?app=1 ---- */
  try { if (localStorage.getItem('sb-mkwqkedrnmzhyrpwzpse-auth-token')) return; } catch (e) {}
  if (/access_token|type=recovery|error_description/.test(location.hash)) return;
  if (/[?&](code|app)=/.test(location.search)) return;

  var HTML =
    '<header class="nv"><button class="lg" data-go="top">⚔ <span>CRYDAN</span></button>' +
    '<nav><button class="lk" data-go="sobre">Conheça</button><button class="lk" data-go="com">Comunidade</button>' +
    '<button class="lk" data-go="rpg">RPG</button><button class="lk" data-go="gui">Guildas</button>' +
    '<button class="lk" data-go="eco">Economia</button></nav>' +
    '<div class="na"><button class="cb gh" data-a="login">Entrar</button><button class="cb" data-a="cad">Criar conta</button></div></header>' +

    /* HERO */
    '<section class="hero" id="cl-top"><i class="orb o1"></i><i class="orb o2"></i><div class="w hg">' +
    '<div class="rv"><span class="tg">RPG medieval social</span>' +
    '<h1>Seu reino. <em>Seus amigos.</em> Sua lenda.</h1>' +
    '<p class="hp">O Crydan reúne RPG, economia, guildas e rede social em um só lugar. Crie seu personagem, forme sua irmandade e escreva sua história junto com a comunidade.</p>' +
    '<div class="ca"><button class="cb big" data-a="cad">Criar minha conta</button><button class="cb gh big" data-a="login">Já tenho conta</button></div></div>' +
    '<div class="vis rv"><div class="win"><div class="wb"><i></i><i></i><i></i><span>Crydan — prévia ilustrativa</span></div>' +
    '<div class="wc"><div class="sd"><b>⚔️</b><b>🛡️</b><b>💰</b><b>💬</b></div><div class="mn">' +
    '<div class="pr"><div class="av">⚔️</div><div><strong>Aventureiro</strong><small>Nível 1 · Guerreiro</small></div></div>' +
    '<div class="bar">HP<u style="--v:100%"></u></div><div class="bar">Mana<u style="--v:75%"></u></div>' +
    '<div class="bar">Stamina<u style="--v:80%"></u></div><div class="bar">XP<u style="--v:35%"></u></div></div></div></div>' +
    '<div class="fl f1">💬 Bora pra guilda?</div><div class="fl f2">✦ Cry recebidos</div><div class="fl f3">🛡️ Convite de guilda</div></div>' +
    '</div></section>' +

    /* CONHEÇA */
    '<section class="sec" id="cl-sobre"><div class="w ct rv"><span class="eb">Conheça o Crydan</span>' +
    '<h2>Uma comunidade digital com cara de reino.</h2>' +
    '<p>O Crydan é um RPG medieval feito para jogar com os amigos. Aqui você evolui seu personagem, constrói sua riqueza, conversa, publica e faz parte de algo maior, tudo com conta real e seu progresso salvo.</p>' +
    '<div class="chips"><span>⚔️ RPG</span><span>💬 Social</span><span>💰 Economia</span><span>🛡️ Guildas</span><span>🎮 Jogos</span><span>🤖 IA Companheira</span></div></div></section>' +

    /* COMUNIDADE */
    '<section class="sec dk" id="cl-com"><div class="w row"><div class="rv"><span class="eb">Comunidade</span>' +
    '<h2>Gente de verdade, dentro do jogo.</h2><p>Faça amizades, converse em grupos e comunidades e mostre quem você é com um perfil que é a sua cara.</p>' +
    '<ul class="ul"><li>Conversas, comunidades e grupos</li><li>Amigos, solicitações e casamento</li><li>Publicações com fotos e vídeos</li><li>Perfil com banner animado e molduras de avatar</li></ul></div>' +
    '<div class="vis rv"><div class="pn"><div class="msg"><small>Lyra</small>Vamos fazer a missão da guilda hoje?</div>' +
    '<div class="msg me"><small>Você</small>Bora! Já estou no mapa 🗺️</div><div class="msg"><small>Dorian</small>Guardem um lugar pra mim ⚔️</div>' +
    '<div class="fr"><i></i><i></i><i></i><span>+ amigos online</span></div></div></div></div></section>' +

    /* RPG */
    '<section class="sec" id="cl-rpg"><div class="w row r"><div class="vis rv"><div class="pn"><div class="pr"><div class="av">⚔️</div><div><strong>Seu personagem</strong><small>Classe · Nível · Atributos</small></div></div>' +
    '<div class="at"><div class="bar">Força<u style="--v:70%"></u></div><div class="bar">Destreza<u style="--v:55%"></u></div><div class="bar">Intelig.<u style="--v:40%"></u></div>' +
    '<div class="bar">Vitalid.<u style="--v:65%"></u></div><div class="bar">Sabedor.<u style="--v:50%"></u></div></div></div></div>' +
    '<div class="rv"><span class="eb">RPG</span><h2>Evolua. Batalhe. Conquiste.</h2><p>Escolha sua classe, distribua atributos e cresça a cada desafio. Existe sempre uma próxima batalha esperando por você.</p>' +
    '<ul class="ul"><li>Batalhas contra monstros e arena PvP</li><li>Missões, chefes de masmorra e mapa do reino</li><li>Coleta: mineração, pesca, caça e ervas</li><li>Nível, XP, conquistas e ranking global</li></ul></div></div></section>' +

    /* GUILDAS */
    '<section class="sec dk" id="cl-gui"><div class="w row"><div class="rv"><span class="eb">Guildas</span><h2>Sua irmandade começa aqui.</h2>' +
    '<p>Funde uma guilda, convide jogadores e construa uma comunidade com identidade própria, do jeito que você imaginar.</p>' +
    '<ul class="ul"><li>Tag, emblema, descrição e categoria</li><li>Aberta, por solicitação ou só por convite</li><li>Nível mínimo, ranking, XP e honra</li><li>Criação revisada pela administração</li></ul></div>' +
    '<div class="vis rv"><div class="pn"><div class="gd"><div class="em">🛡️</div><div><strong>[TAG] Sua Guilda</strong><br><small>Irmandade · Aberta</small></div></div>' +
    '<div class="kv"><div><b>1</b><small>Nível</small></div><div><b>20</b><small>Membros</small></div><div><b>0</b><small>Honra</small></div></div></div></div></div></section>' +

    /* ECONOMIA */
    '<section class="sec" id="cl-eco"><div class="w row r"><div class="vis rv"><div class="pn"><div class="wl"><div><small>Carteira</small><b>✦ 1.250</b></div><div><small>Banco</small><b>✦ 8.400</b></div></div>' +
    '<div class="tx"><span>Salário</span><em>+ ✦ 120</em></div><div class="tx"><span>PIX recebido</span><em>+ ✦ 50</em></div><div class="tx"><span>Compra no mercado</span><em>- ✦ 30</em></div></div></div>' +
    '<div class="rv"><span class="eb">Economia</span><h2>Construa sua fortuna.</h2><p>Uma economia viva com a moeda ✦ Cry: trabalhe, invista e gerencie seu patrimônio como quiser.</p>' +
    '<ul class="ul"><li>Carteira, banco, extrato e transferências entre jogadores</li><li>Empregos, casas e empresas</li><li>Mercado de itens e consumíveis</li><li>Recompensas, missões e convite de amigos</li></ul></div></div></section>' +

    /* EXPERIÊNCIA */
    '<section class="sec dk" id="cl-exp"><div class="w"><div class="ct rv"><span class="eb">Experiência</span><h2>Tudo em um só lugar.</h2>' +
    '<p>Jogos, música, IA Companheira e muito mais, junto com tudo que você já viu.</p></div>' +
    '<div class="xp"><div class="pn rv"><h3>⚔️ Arena de Batalha</h3><div class="bar">HP<u style="--v:80%"></u></div><div class="bar">Mana<u style="--v:60%"></u></div><p class="nt">Enfrente monstros e ganhe recompensas</p></div>' +
    '<div class="pn rv"><h3>🎮 Central de Jogos</h3><div class="chips" style="margin:0"><span>Xadrez</span><span>Termo</span><span>Damas</span><span>2048</span></div><p class="nt">Jogue sozinho ou com amigos</p></div>' +
    '<div class="pn rv"><h3>🤖 IA Companheira</h3><div class="msg">Olá! Qual será nossa próxima aventura?</div><p class="nt">Crie a sua, com nome e personalidade</p></div></div></div></section>' +

    /* CHAMADA FINAL + RODAPÉ */
    '<section class="sec"><div class="fin rv"><h2>Sua lenda começa agora.</h2><p>Crie sua conta, monte seu personagem e entre para a comunidade do Crydan.</p>' +
    '<div class="ca"><button class="cb big" data-a="cad">Criar minha conta</button><button class="cb gh big" data-a="login">Entrar</button></div></div>' +
    '<footer class="ft"><div class="w"><div class="fg"><div><strong class="lg">⚔ <span>CRYDAN</span></strong><p>RPG medieval social: batalhas, economia, guildas e comunidade.</p></div>' +
    '<div class="fc"><div><b>Explorar</b><button data-go="sobre">Conheça</button><button data-go="rpg">RPG</button><button data-go="gui">Guildas</button><button data-go="eco">Economia</button></div>' +
    '<div><b>Conta</b><button data-a="login">Entrar</button><button data-a="cad">Criar conta</button></div>' +
    '<div><b>Legal</b><a href="/terms.html">Termos de uso</a><a href="/privacy.html">Privacidade</a></div></div></div>' +
    '<p class="cp">© 2026 Crydan. Imagens desta página são ilustrativas.</p></div></footer></section>';

  var root = document.createElement('div');
  root.id = 'cn-landing';
  root.innerHTML = HTML;
  document.body.appendChild(root);

  /* ---- Entrar / Criar conta: levam aos fluxos reais já existentes no app ---- */
  function abrir(modo) {
    root.classList.add('out');
    setTimeout(function () { root.remove(); }, 320);
    if (modo !== 'cad') return;
    var tent = 0;
    var t = setInterval(function () {
      var link = [].slice.call(document.querySelectorAll('a,button,span')).filter(function (x) {
        return /clique aqui/i.test(x.textContent) && x.children.length === 0 &&
          /n[ãa]o tem conta/i.test((x.parentNode && x.parentNode.textContent) || '');
      })[0];
      if (link || ++tent > 25) {
        clearInterval(t);
        if (link) { link.setAttribute('data-sem-limite', ''); link.click(); }
      }
    }, 150);
  }

  root.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a],[data-go]');
    if (!b) return;
    if (b.dataset.a) return abrir(b.dataset.a);
    var alvo = b.dataset.go === 'top' ? root.querySelector('#cl-top') : root.querySelector('#cl-' + b.dataset.go);
    if (alvo) alvo.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ---- Animações: entrada ao rolar + parallax discreto ---- */
  var itens = root.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { root: root, threshold: 0.12 });
    itens.forEach(function (el) { io.observe(el); });
  } else {
    itens.forEach(function (el) { el.classList.add('in'); });
  }

  var hero = root.querySelector('.hero'), tick = false;
  root.addEventListener('scroll', function () {
    if (tick) return;
    tick = true;
    requestAnimationFrame(function () {
      hero.style.setProperty('--y', Math.min(root.scrollTop, 900) * 0.15);
      tick = false;
    });
  }, { passive: true });
})();

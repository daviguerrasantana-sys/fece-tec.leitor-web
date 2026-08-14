const btnLer = document.getElementById('btnLer');
const btnParar = document.getElementById('btnParar');
const urlInput = document.getElementById('urlInput');
const arquivoInput = document.getElementById('arquivoInput');
const nomeArquivoSelecionado = document.getElementById('nomeArquivoSelecionado');
const labelArquivo = document.querySelector('.btn-arquivo');
const resultado = document.getElementById('resultado');

// --- 1. FUNÇÃO DE VOZ ---
function falar(texto, interromper = true) {
    if (interromper) {
        window.speechSynthesis.cancel(); 
    }
    const fala = new SpeechSynthesisUtterance(texto);
    fala.lang = 'pt-BR';
    fala.rate = 1.0;
    window.speechSynthesis.speak(fala);
}

// --- 2. ANÚNCIO DE VOZ AO PASSAR O MOUSE / FOCO ---
function adicionarAnuncioVoz(elemento, textoParaFalar) {
    elemento.addEventListener('mouseenter', () => falar(textoParaFalar, true));
    elemento.addEventListener('focus', () => falar(textoParaFalar, true));
}

adicionarAnuncioVoz(urlInput, "Campo de texto: Cole o link do site aqui.");
adicionarAnuncioVoz(btnLer, "Botão: Ler conteúdo em voz alta.");
adicionarAnuncioVoz(btnParar, "Botão: Parar leitura.");
adicionarAnuncioVoz(labelArquivo, "Botão: Escolher arquivo HTML do seu computador.");

// --- 3. BOTÃO PARAR ---
btnParar.addEventListener('click', () => {
    window.speechSynthesis.cancel();
    falar("Leitura interrompida.");
});

// --- 4. APENAS REGISTRA O ARQUIVO ESCOLHIDO ---
const btnRemoverArquivo = document.getElementById('btnRemoverArquivo');

// Função extra para anunciar o botão de remover
adicionarAnuncioVoz(btnRemoverArquivo, "Botão: Remover o arquivo selecionado e voltar a usar link.");

// --- NOVA FUNÇÃO: O QUE ACONTECE AO ESCOLHER ARQUIVO ---
arquivoInput.addEventListener('change', function(evento) {
    const arquivo = evento.target.files[0];
    if (arquivo) {
        nomeArquivoSelecionado.textContent = `Arquivo: ${arquivo.name}`;
        falar(`Arquivo ${arquivo.name} selecionado. Clique no botão Ler em Voz Alta para iniciar.`);
        urlInput.value = ""; // Limpa o link
        btnRemoverArquivo.style.display = 'inline-block'; // Mostra o botão de remover
    } else {
        nomeArquivoSelecionado.textContent = "Nenhum arquivo selecionado";
        btnRemoverArquivo.style.display = 'none'; // Esconde o botão
    }
});

// --- NOVA FUNÇÃO: BOTÃO DE REMOVER ARQUIVO ---
btnRemoverArquivo.addEventListener('click', () => {
    arquivoInput.value = ""; // Apaga o arquivo da memória
    nomeArquivoSelecionado.textContent = "Nenhum arquivo selecionado";
    btnRemoverArquivo.style.display = 'none'; // Esconde o botão novamente
    falar("Arquivo removido. Você pode colar um link agora.");
});

// --- NOVA FUNÇÃO: SE DIGITAR LINK, REMOVE O ARQUIVO AUTOMATICAMENTE ---
urlInput.addEventListener('input', () => {
    // Se o usuário digitou ou colou algo no campo de link
    if (urlInput.value.trim() !== "") {
        arquivoInput.value = ""; // Apaga o arquivo da memória
        nomeArquivoSelecionado.textContent = "Nenhum arquivo selecionado";
        btnRemoverArquivo.style.display = 'none'; // Esconde o botão
    }
});
arquivoInput.addEventListener('change', function(evento) {
    const arquivo = evento.target.files[0];
    if (arquivo) {
        nomeArquivoSelecionado.textContent = `Arquivo: ${arquivo.name}`;
        falar(`Arquivo ${arquivo.name} selecionado. Clique no botão Ler em Voz Alta para iniciar.`);
        urlInput.value = ""; // Limpa o link se o usuário escolher um arquivo para evitar confusão
    } else {
        nomeArquivoSelecionado.textContent = "Nenhum arquivo selecionado";
    }
});

// --- 5. BOTÃO LER (AGORA LÊ ARQUIVO OU LINK) ---
btnLer.addEventListener('click', async () => {
    const link = urlInput.value.trim();
    const arquivo = arquivoInput.files[0];

    // Verifica primeiro se tem um arquivo selecionado
    if (arquivo) {
        falar(`Iniciando a leitura do arquivo ${arquivo.name}.`);
        resultado.innerHTML = "<p>Processando o arquivo do seu computador...</p>";

        const leitor = new FileReader();
        leitor.onload = function(e) {
            const conteudoHtml = e.target.result;
            const parser = new DOMParser();
            const siteDocumento = parser.parseFromString(conteudoHtml, "text/html");
            processarEAnunciarConteudo(siteDocumento);
        };
        leitor.readAsText(arquivo);
        return; // Para a execução aqui, já que achou o arquivo
    }

    // Se não tem arquivo, verifica se tem link
    if (link) {
        falar("Buscando a página na internet. Aguarde um momento.");
        resultado.innerHTML = "<p>Carregando conteúdo...</p>";

        try {
            // Usando um proxy para evitar problemas de CORS
            const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(link)}`;
            const resposta = await fetch(proxyUrl);
            const dados = await resposta.json();

            const parser = new DOMParser();
            const siteDocumento = parser.parseFromString(dados.contents, "text/html");
            processarEAnunciarConteudo(siteDocumento);
        } catch (erro) {
            console.error(erro);
            falar("Ocorreu um erro ao tentar acessar este link.");
            resultado.innerHTML = "<p>Erro ao carregar a página. Verifique se o link está correto.</p>";
        }
        return; // Para a execução aqui
    }

    // Se não tem nem arquivo nem link
    falar("Por favor, cole um link ou escolha um arquivo primeiro.");
    resultado.innerHTML = "<p>Por favor, forneça um link ou arquivo.</p>";
});

// --- 6. EXTRAÇÃO E LEITURA (O MOTOR) ---
function processarEAnunciarConteudo(docHTML) {
    const elementosUteis = docHTML.querySelectorAll('h1, h2, h3, p, button, img');
    
    resultado.innerHTML = "";
    let textoCompletoParaLer = "";

    elementosUteis.forEach(elemento => {
        let textoDoElemento = "";
        let avisoTipo = "";

        if (elemento.tagName.match(/^H[1-6]$/)) {
            avisoTipo = "Título: ";
            textoDoElemento = elemento.innerText.trim();
        } else if (elemento.tagName === 'P') {
            textoDoElemento = elemento.innerText.trim();
        } else if (elemento.tagName === 'BUTTON') {
            avisoTipo = "Botão: ";
            textoDoElemento = elemento.innerText.trim() || "Botão sem nome";
        } else if (elemento.tagName === 'IMG') {
            avisoTipo = "Imagem: ";
            textoDoElemento = elemento.alt.trim() || "Imagem sem descrição";
        }

        if (textoDoElemento !== "") {
            const frase = `${avisoTipo}${textoDoElemento}`;
            textoCompletoParaLer += frase + ". ";
            resultado.innerHTML += `<p><span class="tag-aviso">${avisoTipo}</span> ${textoDoElemento}</p>`;
        }
    });

    if (textoCompletoParaLer === "") {
        falar("Não encontrei texto legível.");
        resultado.innerHTML = "<p>Nenhum conteúdo útil encontrado.</p>";
    } else {
        falar("Leitura iniciada.", false);
        falar(textoCompletoParaLer, false);
    }
}
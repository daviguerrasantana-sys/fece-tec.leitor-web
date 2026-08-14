const btnLer = document.getElementById('btnLer');
const btnParar = document.getElementById('btnParar');
const urlInput = document.getElementById('urlInput');
const resultado = document.getElementById('resultado');

// Função para falar o texto
function falar(texto) {
    // Cancela qualquer fala anterior
    window.speechSynthesis.cancel(); 
    
    const fala = new SpeechSynthesisUtterance(texto);
    fala.lang = 'pt-BR'; // Define o idioma para Português do Brasil
    fala.rate = 1.0;     // Velocidade da voz
    window.speechSynthesis.speak(fala);
}

// Botão para parar a leitura
btnParar.addEventListener('click', () => {
    window.speechSynthesis.cancel();
    falar("Leitura interrompida.");
});

// Ação principal de buscar e ler a página
btnLer.addEventListener('click', async () => {
    const link = urlInput.value.trim();

    if (!link) {
        falar("Por favor, cole um link no campo de texto.");
        resultado.innerHTML = "<p>Por favor, cole um link primeiro.</p>";
        return;
    }

    falar("Buscando a página. Aguarde um momento.");
    resultado.innerHTML = "<p>Carregando conteúdo...</p>";

    try {
        // Usando o AllOrigins como "Proxy" para burlar o bloqueio de CORS
        const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(link)}`;
        const resposta = await fetch(proxyUrl);
        const dados = await resposta.json();

        // Transforma o texto recebido em elementos HTML (DOM)
        const parser = new DOMParser();
        const siteDocumento = parser.parseFromString(dados.contents, "text/html");

        // Busca apenas elementos úteis: Títulos, Parágrafos, Botões e Imagens
        const elementosUteis = siteDocumento.querySelectorAll('h1, h2, h3, p, button, img');
        
        resultado.innerHTML = ""; // Limpa a tela
        let textoCompletoParaLer = "";

        elementosUteis.forEach(elemento => {
            let textoDoElemento = "";
            let avisoTipo = "";

            // Identifica o que é o elemento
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

            // Se o elemento não estiver vazio, adicionamos na lista de leitura
            if (textoDoElemento !== "") {
                const frase = `${avisoTipo}${textoDoElemento}`;
                textoCompletoParaLer += frase + ". ";

                // Mostra na tela também
                resultado.innerHTML += `<p><span class="tag-aviso">${avisoTipo}</span> ${textoDoElemento}</p>`;
            }
        });

        if (textoCompletoParaLer === "") {
            falar("Não encontrei texto legível nesta página.");
            resultado.innerHTML = "<p>Nenhum conteúdo útil encontrado.</p>";
        } else {
            falar("Leitura iniciada.");
            falar(textoCompletoParaLer);
        }

    } catch (erro) {
        console.error(erro);
        falar("Ocorreu um erro ao tentar acessar este link.");
        resultado.innerHTML = "<p>Erro ao carregar a página. Verifique se o link está correto.</p>";
    }
});
const arquivoInput = document.getElementById('arquivoInput');

// Quando o usuário escolher um arquivo, este código roda
arquivoInput.addEventListener('change', function(evento) {
    const arquivo = evento.target.files[0]; // Pega o arquivo selecionado

    if (arquivo) {
        falar("Lendo arquivo local.");
        resultado.innerHTML = "<p>Processando o arquivo do seu computador...</p>";

        const leitor = new FileReader();

        // O que fazer quando o leitor terminar de carregar o arquivo
        leitor.onload = function(e) {
            const conteudoHtml = e.target.result; // O texto puro do seu arquivo .html

            // Transforma o texto em HTML (igual fizemos com o site online)
            const parser = new DOMParser();
            const siteDocumento = parser.parseFromString(conteudoHtml, "text/html");

            // Busca os elementos úteis
            const elementosUteis = siteDocumento.querySelectorAll('h1, h2, h3, p, button, img');
            
            resultado.innerHTML = ""; // Limpa a tela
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
                falar("Não encontrei texto legível neste arquivo.");
            } else {
                falar("Leitura iniciada.");
                falar(textoCompletoParaLer);
            }
        };

        // Manda o leitor ler o arquivo como texto
        leitor.readAsText(arquivo);
    }
});

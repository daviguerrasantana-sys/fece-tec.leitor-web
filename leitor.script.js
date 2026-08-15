const btnLer = document.getElementById('btnLer');
const btnParar = document.getElementById('btnParar');
const urlInput = document.getElementById('urlInput');
const arquivoInput = document.getElementById('arquivoInput');
const nomeArquivoSelecionado = document.getElementById('nomeArquivoSelecionado');
const labelArquivo = document.querySelector('.btn-arquivo');
const btnRemoverArquivo = document.getElementById('btnRemoverArquivo');
const resultado = document.getElementById('resultado');

// Configuração obrigatória da biblioteca PDF.js
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

// --- FUNÇÕES DE VOZ E ACESSIBILIDADE ---
function falar(texto, interromper = true) {
    if (interromper) window.speechSynthesis.cancel(); 
    const fala = new SpeechSynthesisUtterance(texto);
    fala.lang = 'pt-BR';
    fala.rate = 1.0;
    window.speechSynthesis.speak(fala);
}

function adicionarAnuncioVoz(elemento, textoParaFalar) {
    elemento.addEventListener('mouseenter', () => falar(textoParaFalar, true));
    elemento.addEventListener('focus', () => falar(textoParaFalar, true));
}

adicionarAnuncioVoz(urlInput, "Campo de texto: Cole o link do site aqui.");
adicionarAnuncioVoz(btnLer, "Botão: Ler conteúdo em voz alta.");
adicionarAnuncioVoz(btnParar, "Botão: Parar leitura.");
adicionarAnuncioVoz(labelArquivo, "Botão: Escolher arquivo do computador.");
adicionarAnuncioVoz(btnRemoverArquivo, "Botão: Remover o arquivo selecionado.");

btnParar.addEventListener('click', () => {
    window.speechSynthesis.cancel();
    falar("Leitura interrompida.");
});

// --- GERENCIAMENTO DO ARQUIVO ---
arquivoInput.addEventListener('change', function(evento) {
    const arquivo = evento.target.files[0];
    if (arquivo) {
        nomeArquivoSelecionado.textContent = `Arquivo: ${arquivo.name}`;
        falar(`Arquivo ${arquivo.name} selecionado. Clique em Ler em Voz Alta.`);
        urlInput.value = ""; 
        btnRemoverArquivo.style.display = 'inline-block';
    } else {
        nomeArquivoSelecionado.textContent = "Nenhum arquivo selecionado";
        btnRemoverArquivo.style.display = 'none';
    }
});

btnRemoverArquivo.addEventListener('click', () => {
    arquivoInput.value = ""; 
    nomeArquivoSelecionado.textContent = "Nenhum arquivo selecionado";
    btnRemoverArquivo.style.display = 'none';
    falar("Arquivo removido.");
});

urlInput.addEventListener('input', () => {
    if (urlInput.value.trim() !== "") {
        arquivoInput.value = ""; 
        nomeArquivoSelecionado.textContent = "Nenhum arquivo selecionado";
        btnRemoverArquivo.style.display = 'none';
    }
});

// --- MOTOR PRINCIPAL DE LEITURA ---
btnLer.addEventListener('click', async () => {
    const link = urlInput.value.trim();
    const arquivo = arquivoInput.files[0];

    // 1. SE TIVER UM ARQUIVO SELECIONADO
    if (arquivo) {
        falar(`Iniciando a leitura do arquivo.`);
        resultado.innerHTML = "<p>Processando documento...</p>";
        
        const extensao = arquivo.name.split('.').pop().toLowerCase();
        const leitor = new FileReader();

        if (extensao === 'html') {
            leitor.onload = e => processarHTML(e.target.result);
            leitor.readAsText(arquivo);
        } 
        else if (extensao === 'txt') {
            leitor.onload = e => lerTextoBruto(e.target.result);
            leitor.readAsText(arquivo);
        } 
        else if (extensao === 'docx') {
            leitor.onload = function(e) {
                mammoth.extractRawText({arrayBuffer: e.target.result})
                    .then(result => lerTextoBruto(result.value))
                    .catch(err => {
                        console.error(err);
                        falar("Erro ao ler o documento do Word.");
                    });
            };
            leitor.readAsArrayBuffer(arquivo);
        } 
        else if (extensao === 'pdf') {
            leitor.onload = async function(e) {
                try {
                    const pdf = await pdfjsLib.getDocument(e.target.result).promise;
                    let textoCompleto = "";
                    for (let i = 1; i <= pdf.numPages; i++) {
                        const pagina = await pdf.getPage(i);
                        const conteudo = await pagina.getTextContent();
                        textoCompleto += conteudo.items.map(item => item.str).join(" ") + " ";
                    }
                    lerTextoBruto(textoCompleto);
                } catch (err) {
                    console.error(err);
                    falar("Erro ao ler o PDF.");
                }
            };
            leitor.readAsArrayBuffer(arquivo);
        } else {
            falar("Formato de arquivo não suportado.");
            resultado.innerHTML = "<p>Por favor, envie HTML, TXT, PDF ou DOCX.</p>";
        }
        return;
    }

    // 2. SE TIVER UM LINK
    if (link) {
        falar("Buscando a página na internet.");
        resultado.innerHTML = "<p>Carregando conteúdo...</p>";
        try {
            const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(link)}`;
            const resposta = await fetch(proxyUrl);
            const dados = await resposta.json();
            processarHTML(dados.contents);
        } catch (erro) {
            console.error(erro);
            falar("Ocorreu um erro ao tentar acessar o link.");
            resultado.innerHTML = "<p>Erro ao carregar a página.</p>";
        }
        return;
    }

    falar("Por favor, cole um link ou escolha um arquivo primeiro.");
});

// --- FUNÇÕES AUXILIARES DE EXTRAÇÃO DE TEXTO ---

// Processa HTML (Sites ou arquivos locais HTML)
function processarHTML(conteudoHtml) {
    const parser = new DOMParser();
    const siteDocumento = parser.parseFromString(conteudoHtml, "text/html");
    const elementosUteis = siteDocumento.querySelectorAll('h1, h2, h3, p, button, img');
    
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
            textoCompletoParaLer += `${avisoTipo}${textoDoElemento}. `;
            resultado.innerHTML += `<p><span class="tag-aviso">${avisoTipo}</span> ${textoDoElemento}</p>`;
        }
    });

    if (textoCompletoParaLer === "") {
        falar("Não encontrei texto legível.");
    } else {
        falar("Leitura iniciada.", false);
        falar(textoCompletoParaLer, false);
    }
}

// Processa Texto Bruto (PDFs, Word, TXT)
function lerTextoBruto(texto) {
    // Remove múltiplos espaços vazios que costumam vir em PDFs
    const textoLimpo = texto.replace(/\s+/g, ' ').trim();
    
    if (textoLimpo === "") {
        falar("O documento parece estar vazio ou não contém texto legível.");
        resultado.innerHTML = "<p>Nenhum texto encontrado no documento.</p>";
        return;
    }
    
    resultado.innerHTML = `<p>${textoLimpo}</p>`;
    falar("Leitura do documento iniciada.", false);
    falar(textoLimpo, false);
}
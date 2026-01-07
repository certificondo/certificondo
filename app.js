let documents = [];
let activeTab = 'TODOS';
let envios = [];
let adminViewActive = false;

const documentForm = document.getElementById('documentForm');
const cartorioForm = document.getElementById('cartorioForm');
const documentsList = document.getElementById('documentsList');
const documentCount = document.getElementById('documentCount');
const submitSection = document.getElementById('submitSection');
const adminSection = document.getElementById('adminSection');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modalTitle');
const modalMessage = document.getElementById('modalMessage');
const devolutivaModal = document.getElementById('devolutivaModal');
const devolutivaForm = document.getElementById('devolutivaForm');

const fileInputs = {
    'EDITAL': document.getElementById('arquivoEdital'),
    'ATA': document.getElementById('arquivoAta'),
    'LISTA_PRESENCA': document.getElementById('arquivoListaPresenca'),
    'PROTOCOLO_ASSINATURA': document.getElementById('arquivoProtocolo'),
    'OUTROS': document.getElementById('arquivoOutros')
};

const fileLabels = {
    'EDITAL': document.getElementById('labelEdital'),
    'ATA': document.getElementById('labelAta'),
    'LISTA_PRESENCA': document.getElementById('labelListaPresenca'),
    'PROTOCOLO_ASSINATURA': document.getElementById('labelProtocolo'),
    'OUTROS': document.getElementById('labelOutros')
};

Object.keys(fileInputs).forEach(tipo => {
    const input = fileInputs[tipo];
    const label = fileLabels[tipo];
    
    input.addEventListener('change', (e) => {
        const fileName = e.target.files[0]?.name;
        if (fileName) {
            label.textContent = fileName.length > 25 ? fileName.substring(0, 25) + '...' : fileName;
            label.parentElement.classList.add('selected');
        } else {
            label.textContent = 'Selecionar Arquivo';
            label.parentElement.classList.remove('selected');
        }
    });
});

const tabButtons = document.querySelectorAll('.tab-button');
tabButtons.forEach(button => {
    button.addEventListener('click', () => {
        tabButtons.forEach(btn => btn.classList.remove('active'));
        button.classList.add('active');
        activeTab = button.dataset.tab;
        updateDocumentsList();
    });
});

documentForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const condominioNome = document.getElementById('condominioNome').value;
    const dataDocumento = document.getElementById('dataDocumento').value;
    const observacoes = document.getElementById('observacoes').value;
    
    let addedCount = 0;
    
    Object.keys(fileInputs).forEach(tipo => {
        const input = fileInputs[tipo];
        const arquivo = input.files[0];
        
        if (arquivo) {
            const documento = {
                id: Date.now() + addedCount,
                condominioNome,
                tipoDocumento: tipo,
                dataDocumento,
                observacoes,
                arquivo: {
                    nome: arquivo.name,
                    tamanho: formatFileSize(arquivo.size),
                    tipo: arquivo.type
                },
                dataAdicao: new Date().toLocaleString('pt-BR')
            };
            
            documents.push(documento);
            addedCount++;
        }
    });
    
    if (addedCount === 0) {
        showModal('Atenção', 'Por favor, selecione pelo menos um arquivo.');
        return;
    }
    
    updateDocumentsList();
    documentForm.reset();
    
    Object.keys(fileLabels).forEach(tipo => {
        fileLabels[tipo].textContent = 'Selecionar Arquivo';
        fileLabels[tipo].parentElement.classList.remove('selected');
    });
    
    showModal('Documentos Adicionados!', `${addedCount} documento(s) foram adicionados com sucesso.`);
    
    if (documents.length > 0) {
        submitSection.style.display = 'block';
    }
});

cartorioForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const cartorioNome = document.getElementById('cartorioNome').value;
    const cartorioEmail = document.getElementById('cartorioEmail').value;
    const solicitante = document.getElementById('solicitante').value;
    const emailSolicitante = document.getElementById('emailSolicitante').value;
    const mensagemAdicional = document.getElementById('mensagemAdicional').value;
    
    const envio = {
        id: Date.now(),
        cartorio: {
            nome: cartorioNome,
            email: cartorioEmail
        },
        solicitante: {
            nome: solicitante,
            email: emailSolicitante
        },
        mensagemAdicional,
        documentos: [...documents],
        dataEnvio: new Date().toLocaleString('pt-BR'),
        status: 'pendente',
        devolutiva: null
    };
    
    envios.push(envio);
    localStorage.setItem('certificondo_envios', JSON.stringify(envios));
    
    console.log('Dados do envio:', envio);
    
    showModal(
        'Envio Realizado com Sucesso!',
        `${documents.length} documento(s) foram enviados para ${cartorioNome}. O solicitante ${solicitante} será notificado em ${emailSolicitante}.`
    );
    
    documents = [];
    updateDocumentsList();
    cartorioForm.reset();
    submitSection.style.display = 'none';
    adminSection.style.display = 'block';
    updateEnviosList();
});

function updateDocumentsList() {
    documentCount.textContent = `${documents.length} documento${documents.length !== 1 ? 's' : ''}`;
    
    updateTabBadges();
    
    const filteredDocuments = activeTab === 'TODOS' 
        ? documents 
        : documents.filter(doc => doc.tipoDocumento === activeTab);
    
    if (filteredDocuments.length === 0) {
        const emptyMessage = activeTab === 'TODOS' 
            ? 'Nenhum documento adicionado' 
            : `Nenhum documento do tipo "${getTipoDocumentoLabel(activeTab)}"`;
        
        documentsList.innerHTML = `
            <div class="empty-state">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                </svg>
                <p>${emptyMessage}</p>
            </div>
        `;
        
        if (documents.length === 0) {
            submitSection.style.display = 'none';
        }
        return;
    }
    
    documentsList.innerHTML = filteredDocuments.map(doc => `
        <div class="document-item">
            <div class="document-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                </svg>
            </div>
            <div class="document-info">
                <h3>${doc.arquivo.nome}</h3>
                <div class="document-meta">
                    <span class="document-type">${getTipoDocumentoLabel(doc.tipoDocumento)}</span>
                    <span>${doc.condominioNome}</span>
                    <span>${formatDate(doc.dataDocumento)}</span>
                    <span>${doc.arquivo.tamanho}</span>
                </div>
                ${doc.observacoes ? `<p style="margin-top: 8px; font-size: 0.875rem; color: var(--text-secondary);">${doc.observacoes}</p>` : ''}
            </div>
            <button class="btn-remove" onclick="removeDocument(${doc.id})">Remover</button>
        </div>
    `).join('');
}

function updateTabBadges() {
    const counts = {
        'TODOS': documents.length,
        'EDITAL': documents.filter(doc => doc.tipoDocumento === 'EDITAL').length,
        'ATA': documents.filter(doc => doc.tipoDocumento === 'ATA').length,
        'LISTA_PRESENCA': documents.filter(doc => doc.tipoDocumento === 'LISTA_PRESENCA').length,
        'PROTOCOLO_ASSINATURA': documents.filter(doc => doc.tipoDocumento === 'PROTOCOLO_ASSINATURA').length,
        'OUTROS': documents.filter(doc => doc.tipoDocumento === 'OUTROS').length
    };
    
    Object.keys(counts).forEach(tipo => {
        const badge = document.getElementById(`badge-${tipo}`);
        if (badge) {
            badge.textContent = counts[tipo];
        }
    });
}

function removeDocument(id) {
    documents = documents.filter(doc => doc.id !== id);
    updateDocumentsList();
    showModal('Documento Removido', 'O documento foi removido da lista.');
}

function getTipoDocumentoLabel(tipo) {
    const labels = {
        'EDITAL': 'EDITAL',
        'ATA': 'ATA',
        'LISTA_PRESENCA': 'Lista de Presença',
        'PROTOCOLO_ASSINATURA': 'Protocolo de Assinaturas',
        'OUTROS': 'Outros'
    };
    return labels[tipo] || tipo;
}

function formatDate(dateString) {
    const date = new Date(dateString + 'T00:00:00');
    return date.toLocaleDateString('pt-BR');
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

function showModal(title, message) {
    modalTitle.textContent = title;
    modalMessage.textContent = message;
    modal.classList.add('show');
}

function closeModal() {
    modal.classList.remove('show');
}

modal.addEventListener('click', (e) => {
    if (e.target === modal) {
        closeModal();
    }
});

function loadEnvios() {
    const saved = localStorage.getItem('certificondo_envios');
    if (saved) {
        envios = JSON.parse(saved);
        if (envios.length > 0) {
            adminSection.style.display = 'block';
            updateEnviosList();
        }
    }
}

function updateEnviosList() {
    const enviosList = document.getElementById('enviosList');
    
    if (envios.length === 0) {
        enviosList.innerHTML = `
            <div class="empty-state">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                </svg>
                <p>Nenhum envio registrado</p>
            </div>
        `;
        return;
    }
    
    enviosList.innerHTML = envios.map(envio => {
        const statusClass = envio.status === 'concluido' ? 'concluido' : 'pendente';
        const statusText = envio.status === 'concluido' ? 'Concluído' : 'Pendente';
        
        return `
            <div class="envio-card">
                <div class="envio-card-header">
                    <div class="envio-info">
                        <h3>${envio.solicitante.nome} - ${envio.cartorio.nome}</h3>
                        <div class="envio-meta">
                            <span>📧 ${envio.solicitante.email}</span>
                            <span>📅 ${envio.dataEnvio}</span>
                            <span class="envio-status ${statusClass}">${statusText}</span>
                        </div>
                    </div>
                    ${envio.status === 'pendente' ? `
                        <button class="btn-devolutiva" onclick="openDevolutivaModal(${envio.id})">
                            Registrar Devolutiva
                        </button>
                    ` : ''}
                </div>
                
                <div class="envio-documentos">
                    <p>📄 Documentos enviados (${envio.documentos.length}):</p>
                    <ul>
                        ${envio.documentos.map(doc => `
                            <li>• ${getTipoDocumentoLabel(doc.tipoDocumento)} - ${doc.arquivo.nome}</li>
                        `).join('')}
                    </ul>
                </div>
                
                ${envio.devolutiva ? `
                    <div class="devolutiva-info">
                        <h4>✅ Devolutiva Registrada</h4>
                        <p><strong>Status:</strong> ${getStatusLabel(envio.devolutiva.status)}</p>
                        ${envio.devolutiva.numeroRegistro ? `<p><strong>Nº Registro:</strong> ${envio.devolutiva.numeroRegistro}</p>` : ''}
                        <p><strong>Observações:</strong> ${envio.devolutiva.observacoes}</p>
                        <p><strong>Data:</strong> ${envio.devolutiva.dataDevolutiva}</p>
                        ${envio.devolutiva.arquivos.length > 0 ? `
                            <p><strong>Arquivos anexados:</strong> ${envio.devolutiva.arquivos.length} arquivo(s)</p>
                        ` : ''}
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');
}

function getStatusLabel(status) {
    const labels = {
        'registrado': 'Documentos Registrados com Sucesso',
        'pendente': 'Pendente de Correção',
        'devolvido': 'Devolvido com Observações'
    };
    return labels[status] || status;
}

function toggleAdminView() {
    adminViewActive = !adminViewActive;
    const toggleText = document.getElementById('adminToggleText');
    
    if (adminViewActive) {
        adminSection.style.display = 'block';
        toggleText.textContent = 'Ocultar Área Administrativa';
    } else {
        adminSection.style.display = 'none';
        toggleText.textContent = 'Ver Envios Pendentes';
    }
}

function openDevolutivaModal(envioId) {
    document.getElementById('envioId').value = envioId;
    devolutivaModal.classList.add('show');
}

function closeDevolutivaModal() {
    devolutivaModal.classList.remove('show');
    devolutivaForm.reset();
}

devolutivaForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const envioId = parseInt(document.getElementById('envioId').value);
    const statusRegistro = document.getElementById('statusRegistro').value;
    const numeroRegistro = document.getElementById('numeroRegistro').value;
    const observacoesDevolutiva = document.getElementById('observacoesDevolutiva').value;
    const arquivosRegistrados = document.getElementById('arquivosRegistrados').files;
    
    const arquivos = [];
    for (let i = 0; i < arquivosRegistrados.length; i++) {
        arquivos.push({
            nome: arquivosRegistrados[i].name,
            tamanho: formatFileSize(arquivosRegistrados[i].size)
        });
    }
    
    const envioIndex = envios.findIndex(e => e.id === envioId);
    if (envioIndex !== -1) {
        envios[envioIndex].devolutiva = {
            status: statusRegistro,
            numeroRegistro,
            observacoes: observacoesDevolutiva,
            arquivos,
            dataDevolutiva: new Date().toLocaleString('pt-BR')
        };
        envios[envioIndex].status = 'concluido';
        
        localStorage.setItem('certificondo_envios', JSON.stringify(envios));
        
        const emailData = {
            destinatario: envios[envioIndex].solicitante.email,
            assunto: `Devolutiva - ${envios[envioIndex].cartorio.nome}`,
            mensagem: `
                Olá ${envios[envioIndex].solicitante.nome},
                
                Sua solicitação de registro no ${envios[envioIndex].cartorio.nome} foi processada.
                
                Status: ${getStatusLabel(statusRegistro)}
                ${numeroRegistro ? `Número do Registro: ${numeroRegistro}` : ''}
                
                Observações:
                ${observacoesDevolutiva}
                
                ${arquivos.length > 0 ? `Documentos anexados: ${arquivos.length} arquivo(s)` : ''}
                
                Data da devolutiva: ${new Date().toLocaleString('pt-BR')}
                
                Atenciosamente,
                Certificondo
            `
        };
        
        console.log('Email que seria enviado:', emailData);
        
        showModal(
            'Devolutiva Registrada!',
            `A devolutiva foi registrada e um email de notificação será enviado para ${envios[envioIndex].solicitante.email}.`
        );
        
        closeDevolutivaModal();
        updateEnviosList();
    }
});

devolutivaModal.addEventListener('click', (e) => {
    if (e.target === devolutivaModal) {
        closeDevolutivaModal();
    }
});

loadEnvios();

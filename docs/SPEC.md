# AzulNota — Especificação Canônica

## Missão
Sistema web de emissão de Notas Fiscais (NF-e Produto e NFS-e Serviço) e gestão financeira integrada (Contas a Receber), inspirado no Conta Azul, com visualização/impressão de DANFE, exportação de XML fiscal e fluxo completo de Rascunho → Autorizada → Cancelada.

## Requisitos (`REQ-*`)
- `REQ-01` **Painel Fiscal & Financeiro:** KPIs de faturamento emitido, notas autorizadas, tributos estimados, gráfico mensal (6 meses) e acesso rápido às últimas notas e vencimentos.
- `REQ-02` **Emissão de NF-e e NFS-e:** Wizard/formulário com seleção de tipo (NF-e 55 / NFS-e), tomador/destinatário, itens de catálogo com cálculo automático de descontos e tributos (ICMS, ISS, PIS, COFINS), condição de pagamento e opção de salvar rascunho ou emitir.
- `REQ-03` **Motor Fiscal & Documentos:** Geração de Chave de Acesso (44 dígitos com dígito verificador Módulo 11), protocolo de autorização simulado, DANFE imprimível (modal + `@media print`) e download de XML NF-e/NFS-e estruturado.
- `REQ-04` **Cancelamento SEFAZ:** Cancelamento de nota autorizada exigindo justificativa mínima de 15 caracteres, atualizando o status da nota e cancelando títulos em aberto vinculados.
- `REQ-05` **Cadastros & Financeiro Integrado:** CRUD de Clientes (validação CPF/CNPJ), CRUD de Produtos/Serviços (NCM, CFOP, LC 116, alíquota), Contas a Receber com baixa de pagamento e Configurações da Empresa Emitente.
- `REQ-06` **Deploy Render API:** Aplicação Node.js + Express servindo API `/api/*` e frontend compilado `dist/`, publicada no Render (`talix080@gmail.com`) via REST API.

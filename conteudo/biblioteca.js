/* =========================================================
   Biblioteca de resumos, separada por termo
   ---------------------------------------------------------
   Cada termo tem suas disciplinas; cada disciplina tem uma lista de
   temas. Cada tema tem um arquivo próprio em
   conteudo/<disciplina>/<tema>.js com o resumo e as questões; ele só
   é baixado quando o aluno abre o tema.

   curto = nome que aparece no cartão do mapa (o nome completo aparece ao abrir).
   Tema ainda não escrito: deixe sem "pronto" (aparece como "em breve").
   Novos temas (os temas exatos de cada aula) entram na lista "temas".
   O app abre no termo "padrao" até o aluno escolher outro.
   ========================================================= */
window.PULSO_BIBLIOTECA = {
  padrao: '4',
  termos: [
    {
      id: '3', nome: '3º termo',
      disciplinas: [
        { id: 'patologia-geral-1', nome: 'Patologia Geral I', curto: 'Patologia I', icone: '🔬',
          temas: [{ id: 'resumo-geral', titulo: 'Patologia Geral I — resumo geral', pronto: true }] },
        { id: 'farmacologia-1', nome: 'Farmacologia I', curto: 'Farmacologia I', icone: '💊',
          temas: [{ id: 'resumo-geral', titulo: 'Farmacologia I — resumo geral', pronto: true }] },
        { id: 'fisiologia-3', nome: 'Fisiologia III', curto: 'Fisiologia III', icone: '🫀',
          temas: [{ id: 'resumo-geral', titulo: 'Fisiologia III — resumo geral', pronto: true }] },
        { id: 'saude-trabalhador', nome: 'Saúde do Trabalhador', curto: 'Saúde do Trabalhador', icone: '👷',
          temas: [{ id: 'resumo-geral', titulo: 'Saúde do Trabalhador — resumo geral', pronto: true }] },
        { id: 'anatomia-3', nome: 'Anatomia III', curto: 'Anatomia III', icone: '🧠',
          temas: [{ id: 'resumo-geral', titulo: 'Anatomia III — resumo geral', pronto: true }] },
        { id: 'mbe-1', nome: 'Met. Científica – Medicina Baseada em Evidências I', curto: 'MBE I', icone: '📑',
          temas: [{ id: 'resumo-geral', titulo: 'Metodologia Científica e MBE I — resumo geral', pronto: true }] },
        { id: 'papp-ap-3', nome: 'Prog. de Aprendizagem Progressiva à Prática – Atenção Primária III', curto: 'Atenção Primária III', icone: '🏥',
          temas: [{ id: 'resumo-geral', titulo: 'Atenção Primária III — resumo geral', pronto: true }] },
        { id: 'ppm-3', nome: 'Programa de Prática Médica III', curto: 'Prática Médica III', icone: '🩺',
          temas: [{ id: 'resumo-geral', titulo: 'Prática Médica III — resumo geral', pronto: true }] }
      ]
    },
    {
      id: '4', nome: '4º termo',
      disciplinas: [
        { id: 'patologia-geral-2', nome: 'Patologia Geral II', curto: 'Patologia II', icone: '🔬',
          temas: [{ id: 'resumo-geral', titulo: 'Patologia Geral II — resumo geral', pronto: true }] },
        { id: 'imunologia', nome: 'Imunologia', curto: 'Imunologia', icone: '🛡️',
          temas: [{ id: 'resumo-geral', titulo: 'Imunologia — resumo geral', pronto: true }] },
        { id: 'microbiologia', nome: 'Microbiologia', curto: 'Microbiologia', icone: '🦠',
          temas: [{ id: 'resumo-geral', titulo: 'Microbiologia — resumo geral', pronto: true }] },
        { id: 'parasitologia', nome: 'Parasitologia', curto: 'Parasitologia', icone: '🪱',
          temas: [{ id: 'resumo-geral', titulo: 'Parasitologia — resumo geral', pronto: true }] },
        { id: 'farmacologia-2', nome: 'Farmacologia II', curto: 'Farmacologia II', icone: '💊',
          temas: [{ id: 'resumo-geral', titulo: 'Farmacologia II — resumo geral', pronto: true }] },
        { id: 'epidemiologia', nome: 'Epidemiologia', curto: 'Epidemiologia', icone: '📊',
          temas: [{ id: 'resumo-geral', titulo: 'Epidemiologia — resumo geral', pronto: true }] },
        { id: 'mbe-2', nome: 'Met. Científica – Medicina Baseada em Evidências II', curto: 'MBE II', icone: '📑',
          temas: [{ id: 'resumo-geral', titulo: 'Medicina Baseada em Evidências II — resumo geral', pronto: true }] },
        { id: 'papp-ap-4', nome: 'Prog. de Aprendizagem Progressiva à Prática – Atenção Primária IV', curto: 'Atenção Primária IV', icone: '🏥',
          temas: [{ id: 'resumo-geral', titulo: 'Atenção Primária à Saúde — resumo geral', pronto: true }] },
        { id: 'ppm-4', nome: 'Programa de Prática Médica IV', curto: 'Prática Médica IV', icone: '🩺',
          temas: [{ id: 'resumo-geral', titulo: 'Prática Médica: semiologia — resumo geral', pronto: true }] }
      ]
    }
  ]
};

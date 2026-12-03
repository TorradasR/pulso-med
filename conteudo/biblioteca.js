/* =========================================================
   Biblioteca de resumos (4º termo)
   ---------------------------------------------------------
   Cada disciplina tem uma lista de temas. Cada tema tem um arquivo
   próprio em conteudo/<disciplina>/<tema>.js com o resumo e as
   questões; ele só é baixado quando o aluno abre o tema.

   Tema ainda não escrito: deixe sem "pronto" (aparece como "em breve").
   Novos temas (os temas exatos de cada aula) entram na lista "temas".
   ========================================================= */
window.PULSO_BIBLIOTECA = {
  disciplinas: [
    { id: 'patologia-geral-2', nome: 'Patologia Geral II', icone: '🔬',
      temas: [{ id: 'resumo-geral', titulo: 'Patologia Geral II — resumo geral', pronto: true }] },
    { id: 'imunologia', nome: 'Imunologia', icone: '🛡️',
      temas: [{ id: 'resumo-geral', titulo: 'Imunologia — resumo geral', pronto: true }] },
    { id: 'microbiologia', nome: 'Microbiologia', icone: '🦠',
      temas: [{ id: 'resumo-geral', titulo: 'Microbiologia — resumo geral', pronto: true }] },
    { id: 'parasitologia', nome: 'Parasitologia', icone: '🪱',
      temas: [{ id: 'resumo-geral', titulo: 'Parasitologia — resumo geral', pronto: true }] },
    { id: 'farmacologia-2', nome: 'Farmacologia II', icone: '💊',
      temas: [{ id: 'resumo-geral', titulo: 'Farmacologia II — resumo geral', pronto: true }] },
    { id: 'epidemiologia', nome: 'Epidemiologia', icone: '📊',
      temas: [{ id: 'resumo-geral', titulo: 'Epidemiologia — resumo geral', pronto: true }] },
    { id: 'mbe-2', nome: 'Met. Científica – Medicina Baseada em Evidências II', icone: '📑',
      temas: [{ id: 'resumo-geral', titulo: 'Medicina Baseada em Evidências II — resumo geral', pronto: true }] },
    { id: 'papp-ap-4', nome: 'Prog. de Aprendizagem Progressiva à Prática – Atenção Primária IV', icone: '🏥',
      temas: [{ id: 'resumo-geral', titulo: 'Atenção Primária à Saúde — resumo geral', pronto: true }] },
    { id: 'ppm-4', nome: 'Programa de Prática Médica IV', icone: '🩺',
      temas: [{ id: 'resumo-geral', titulo: 'Prática Médica: semiologia — resumo geral', pronto: true }] }
  ]
};

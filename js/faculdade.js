/* =========================================================
   Calendário oficial da faculdade (fixo para todos os alunos)
   ---------------------------------------------------------
   Aparece no calendário de todo mundo com o selo 🏛️ e não pode
   ser apagado pelo aluno. Para atualizar: edite este arquivo e
   publique de novo (todos recebem na próxima vez que abrirem).

   Datas no formato 'AAAA-MM-DD'. Campos de cada evento:
     data        dia do evento (obrigatório)
     ate         último dia, para eventos de vários dias (opcional)
     tipo        'prova' | 'repositiva' | 'exame' | 'trabalho' | 'seminario'
                 | 'feriado' | 'recesso' | 'evento'
                 (só 'prova' liga o modo intensivo)
     titulo      ex.: 'P1 de Farmacologia'
     disciplina  ex.: 'Farmacologia II' (liga a prova aos resumos da matéria;
                 sem disciplina = semana de provas de todas as matérias)
     hora        ex.: '08:00' (opcional)
     obs         sala, conteúdo cobrado etc. (opcional)

   Fonte: Calendário Medicina 2027_1 — 1º ao 7º termo — Guarujá
   (versão provisória: ainda falta a data do Intercampi).
   ========================================================= */
window.PULSO_FACULDADE = {
  nome: 'Medicina · Guarujá',
  periodo: '4º termo · 2027/1',
  fonte: 'Calendário 2027_1 (versão provisória — falta a data do Intercampi)',

  // Meses que o calendário do app mostra (o calendário oficial vai de janeiro a junho de 2027)
  inicio: '2027-01',
  fim: '2027-06',

  // Matriz curricular do 4º termo
  disciplinas: [
    'Patologia Geral II',
    'Imunologia',
    'Microbiologia',
    'Parasitologia',
    'Farmacologia II',
    'Epidemiologia',
    'Met. Científica – Medicina Baseada em Evidências II',
    'Prog. de Aprendizagem Progressiva à Prática – Atenção Primária IV',
    'Programa de Prática Médica IV'
  ],

  eventos: [
    { data: '2027-01-20', tipo: 'evento', titulo: 'Retorno docente' },
    { data: '2027-02-08', ate: '2027-02-10', tipo: 'feriado', titulo: 'Carnaval' },
    { data: '2027-02-11', tipo: 'evento', titulo: 'Retorno das aulas' },
    { data: '2027-02-27', tipo: 'evento', titulo: 'Comunidade com Dignidade – Pedreira' },
    { data: '2027-03-08', ate: '2027-03-12', tipo: 'evento', titulo: 'Semana Integradora' },
    { data: '2027-03-20', tipo: 'evento', titulo: 'Simpósio das Ligas Acadêmicas' },
    { data: '2027-03-26', ate: '2027-03-27', tipo: 'feriado', titulo: 'Sexta-feira Santa' },
    { data: '2027-04-05', ate: '2027-04-16', tipo: 'prova', titulo: 'Provas A1', obs: 'Semana de provas de todas as disciplinas. Adicione o dia de cada matéria no seu calendário.' },
    { data: '2027-04-21', tipo: 'feriado', titulo: 'Tiradentes' },
    { data: '2027-04-24', tipo: 'evento', titulo: 'Comunidade com Dignidade – Perequê' },
    { data: '2027-05-01', tipo: 'feriado', titulo: 'Dia do Trabalhador' },
    { data: '2027-05-10', ate: '2027-05-14', tipo: 'evento', titulo: 'Semana Integradora' },
    { data: '2027-05-27', ate: '2027-05-29', tipo: 'feriado', titulo: 'Corpus Christi' },
    { data: '2027-05-31', ate: '2027-06-11', tipo: 'prova', titulo: 'Provas A2', obs: 'Semana de provas de todas as disciplinas. Adicione o dia de cada matéria no seu calendário.' },
    { data: '2027-06-14', ate: '2027-06-18', tipo: 'repositiva', titulo: 'Provas repositivas' },
    { data: '2027-06-19', ate: '2027-06-25', tipo: 'exame', titulo: 'Exames A1 e A2' },
    { data: '2027-06-26', tipo: 'evento', titulo: 'Comunidade com Dignidade – Santa Cruz' },
    { data: '2027-06-28', ate: '2027-06-29', tipo: 'evento', titulo: 'Conselho de Classe' },
    { data: '2027-06-30', tipo: 'feriado', titulo: 'Feriado municipal – Guarujá' }
  ]
};

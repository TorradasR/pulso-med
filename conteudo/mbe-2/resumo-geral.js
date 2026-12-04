(window.PULSO_TEMAS = window.PULSO_TEMAS || {})['mbe-2/resumo-geral'] = {
  titulo: 'Medicina Baseada em Evidências II — resumo geral',
  resumo: `# Medicina Baseada em Evidências II — resumo geral

> 🎯 **Em uma frase:** MBE é juntar **a melhor evidência disponível** + **a experiência clínica** + **os valores e preferências do paciente** — e saber **ler criticamente** um artigo para decidir se ele muda a sua conduta.

## 1. Os 5 passos da MBE

1. **Perguntar** — transformar a dúvida clínica numa pergunta estruturada (**PICO**).
2. **Buscar** — nas bases certas (**PubMed/MEDLINE**, **Cochrane Library**, LILACS/BVS, Embase; fontes pré-avaliadas: diretrizes, UpToDate, DynaMed).
3. **Avaliar criticamente** — validade, resultados e aplicabilidade.
4. **Aplicar** — integrar ao paciente concreto.
5. **Avaliar o desempenho** — rever o resultado e o processo.

### Pergunta PICO
- **P**aciente/população — quem? (ex.: adultos com hipertensão estágio 1)
- **I**ntervenção — o quê? (ex.: caminhada 150 min/semana)
- **C**omparação — contra o quê? (ex.: orientação usual)
- **O**utcome/desfecho — o que importa? (ex.: redução da PA, eventos cardiovasculares)
- Variações: **PICOT** (tempo), **PICOS** (tipo de estudo); para diagnóstico/prognóstico usa-se **PIRO/PECO** (exposição).
- Na busca: **descritores** (**MeSH**, **DeCS**) combinados com operadores **booleanos** — **AND** (restringe: os dois termos), **OR** (amplia: sinônimos), **NOT** (exclui).

## 2. Tipos de pergunta e o melhor desenho

| Pergunta | Melhor desenho primário |
|---|---|
| **Terapia/prevenção** | **ensaio clínico randomizado (ECR)** |
| **Diagnóstico** | estudo **transversal** comparando o teste com o **padrão-ouro**, aplicado a todos, de forma **cega** |
| **Prognóstico** | **coorte** (início da doença, seguimento completo) |
| **Etiologia/dano** | coorte ou **caso-controle** (ECR raramente é ético para expor ao dano) |
| **Frequência** | transversal |

## 3. Hierarquia (pirâmide) da evidência

Do topo para a base:
1. **Revisão sistemática com metanálise** de ECRs
2. **Ensaio clínico randomizado** bem conduzido
3. **Coorte**
4. **Caso-controle**
5. Série de casos / relato de caso
6. Opinião de especialista, estudos em animais e in vitro

- A pirâmide é um **guia**, não dogma: um ECR mal feito vale menos que uma coorte excelente — por isso existe o **GRADE**.

## 4. Ensaio clínico randomizado — validade interna

- **Randomização:** distribui **ao acaso** os fatores de confusão **conhecidos e desconhecidos** entre os grupos. Verifique a **Tabela 1** (grupos semelhantes no início).
- **Sigilo da alocação (allocation concealment):** quem recruta não sabe para qual grupo vai o próximo paciente → evita viés de **seleção**. Diferente de cegamento!
- **Cegamento (mascaramento):** paciente, equipe, avaliador do desfecho, analista. **Duplo-cego** = paciente e investigador. Evita viés de **aferição** e de desempenho; essencial em desfechos **subjetivos** (dor).
- **Análise por intenção de tratar (ITT):** analisa cada paciente **no grupo em que foi randomizado**, mesmo se não aderiu → **preserva a randomização** e é mais conservadora. **Por protocolo:** só quem seguiu o tratamento (útil em estudos de **não inferioridade**, junto com a ITT).
- **Perdas de seguimento:** > 20% ameaçam a validade.
- **Interrupção precoce por benefício** tende a **superestimar** o efeito.
- **Fases do estudo clínico:** **I** (segurança, dose; poucos voluntários, muitas vezes sadios), **II** (eficácia preliminar e dose), **III** (ECR grande, comparativo → registro), **IV** (**pós-comercialização**: farmacovigilância, efeitos raros).
- **Superioridade × não inferioridade × equivalência:** não inferioridade mostra que a nova droga **não é pior** que o padrão além de uma **margem** pré-definida (útil quando ela é mais barata, segura ou cômoda).

## 5. Desfechos

- **Desfecho clinicamente relevante (duro):** morte, infarto, AVC, hospitalização, qualidade de vida — o que importa ao paciente.
- **Desfecho substituto (intermediário):** PA, colesterol, HbA1c, carga viral — mais rápido e barato, mas **nem sempre** se traduz em benefício real (ex.: antiarrítmicos que suprimiam extrassístoles pós-IAM **aumentaram** a mortalidade no estudo CAST).
- **Desfecho composto:** soma vários (ex.: morte + IAM + AVC) → ganha poder, mas cuidado se o efeito vem só do componente **menos grave**.

## 6. Medidas de efeito e estatística

- **RR, RRR, RAR, NNT, NNH:** com risco de 10% no controle e 8% no tratado → RR 0,8; RRR 20%; **RAR 2%**; **NNT 50**. Se o efeito adverso ocorre em 4% × 1% → aumento absoluto 3% → **NNH ≈ 33**.
- **Sempre prefira o absoluto ao relativo** na decisão: RRR de 50% pode significar 2% → 1% (NNT 100) ou 40% → 20% (NNT 5).
- **Valor de p:** probabilidade de observar um resultado **igual ou mais extremo** **se a hipótese nula fosse verdadeira**. **p < 0,05** = "estatisticamente significativo" — **não** mede o **tamanho** nem a **importância clínica** do efeito.
- **Intervalo de confiança (IC 95%):** faixa de valores plausíveis para o efeito verdadeiro.
  - Para **RR/OR**, se o IC **cruza o 1** → não significativo.
  - Para **diferença de médias/RAR**, se cruza o **0** → não significativo.
  - IC **estreito** = estimativa **precisa** (amostra grande).
- **Erros:**

| | H0 verdadeira (sem efeito) | H0 falsa (há efeito) |
|---|---|---|
| Rejeito H0 | **erro tipo I (α)** — falso positivo | acerto (**poder = 1 − β**) |
| Não rejeito H0 | acerto | **erro tipo II (β)** — falso negativo |

- **Poder estatístico** (geralmente 80–90%) depende do **tamanho da amostra**, do tamanho do efeito e da variabilidade. Estudo **pequeno e "negativo"** pode ser só **falta de poder** (erro tipo II).
- **Múltiplas comparações/análises de subgrupo** ↑ chance de erro tipo I → subgrupos geram hipóteses, não conclusões.
- **Significância estatística ≠ relevância clínica.**

## 7. Revisão sistemática e metanálise

- **Revisão sistemática:** pergunta definida, **busca ampla e reprodutível** em várias bases, critérios de inclusão explícitos, **avaliação do risco de viés** de cada estudo (ferramenta RoB da Cochrane), dois revisores independentes. Roteiro de relato: **PRISMA**.
- **Metanálise:** combinação **estatística** dos resultados → apresentada no **gráfico de floresta (forest plot)**: cada estudo é um quadrado (tamanho = peso) com seu IC; o **losango** é o efeito combinado; a **linha vertical** é a de nulidade (1 para RR/OR).
- **Heterogeneidade:** estudos diferentes demais entre si → avaliada por **I²** (> 50% = substancial) e teste Q; modelo de **efeitos aleatórios** quando há heterogeneidade.
- **Viés de publicação:** estudos "positivos" são mais publicados → avaliado pelo **gráfico de funil (funnel plot)** **assimétrico**.
- "Lixo entra, lixo sai": metanálise de estudos ruins continua ruim.

## 8. GRADE e testes diagnósticos na MBE

- **GRADE** classifica a **certeza da evidência** em **alta, moderada, baixa ou muito baixa**.
  - ECRs começam como **alta**; observacionais como **baixa**.
  - **Rebaixam:** risco de viés, **inconsistência**, **evidência indireta**, **imprecisão**, viés de publicação.
  - **Elevam** (observacionais): efeito de grande magnitude, gradiente dose-resposta, confundidores que só reduziriam o efeito.
  - A **força da recomendação** (forte × fraca/condicional) considera também balanço benefício/dano, valores, custos.
- **Razão de verossimilhança (likelihood ratio):**
  - **RV+** = sensibilidade / (1 − especificidade); **RV−** = (1 − sensibilidade) / especificidade.
  - RV+ **> 10** e RV− **< 0,1** mudam muito a probabilidade; RV ~1 não muda nada.
  - Usa-se com a **probabilidade pré-teste** (prevalência ou suspeita clínica) para obter a **pós-teste** (nomograma de **Fagan**), via chances: chance pós = chance pré × RV.
- **Viés de verificação:** só quem teve teste positivo fez o padrão-ouro → superestima a sensibilidade. **Viés de espectro:** testar só casos graves versus sadios saudáveis.

## 9. Leitura crítica e conflitos

- Três perguntas para qualquer artigo: **Os resultados são válidos? Quais são os resultados? Eles se aplicam ao meu paciente?**
- **Validade externa (generalização):** os pacientes do estudo se parecem com o meu? (critérios de exclusão muito restritivos, idosos excluídos, outro sistema de saúde.)
- **Checklists de relato:** **CONSORT** (ECR), **STROBE** (observacionais), **PRISMA** (revisões), **STARD** (diagnóstico).
- **Conflitos de interesse** e **financiamento** devem ser declarados; ensaios devem ser **registrados previamente** (ClinicalTrials.gov, ReBEC) — reduz troca de desfecho e publicação seletiva.
- **Ética em pesquisa no Brasil:** sistema **CEP/CONEP**, **TCLE** (termo de consentimento livre e esclarecido), **Resolução CNS 466/2012**.

## 🧠 Dicas de memorização

- **PICO:** "Paciente, Intervenção, Comparação, O desfecho".
- **AND aperta, OR abre, NOT tira.**
- **Erro tipo I = "Inventou" efeito (falso positivo); tipo II = "Ignorou" efeito (falso negativo).**
- **IC de razão cruza o 1, IC de diferença cruza o 0 → não significativo.**
- **GRADE desce com "RIIIP":** **R**isco de viés, **I**nconsistência, **I**ndireta, **I**mprecisão, **P**ublicação.
- **Funil torto = viés de publicação; floresta = resultado da metanálise.**

## ⚠️ Pegadinhas de prova

- **Sigilo da alocação não é cegamento**: o primeiro protege a randomização; o segundo protege a aferição.
- **p < 0,05 não significa 95% de chance de o tratamento funcionar**, nem que o efeito é grande.
- **Estudo pequeno sem diferença significativa pode ter erro tipo II** (falta de poder), e não "provar" que não há efeito.
- **ITT preserva a randomização**; a análise por protocolo tende a superestimar o benefício em estudos de superioridade.
- **Melhorar um desfecho substituto não garante benefício em desfecho duro.**
- **RRR grande com risco basal baixo dá NNT alto** — olhe sempre o absoluto.

## ✅ Checklist do que você precisa saber

- [ ] Os 5 passos da MBE e montar uma pergunta PICO
- [ ] Operadores booleanos e bases de busca
- [ ] Melhor desenho para cada tipo de pergunta e a pirâmide de evidência
- [ ] Randomização, sigilo da alocação, cegamento, ITT e fases dos estudos
- [ ] Desfechos duros, substitutos e compostos
- [ ] RRR × RAR, NNT e NNH; valor de p, IC 95%, erros tipo I e II, poder
- [ ] Ler um forest plot e um funnel plot; heterogeneidade
- [ ] GRADE: o que rebaixa e o que eleva a certeza
- [ ] Razões de verossimilhança e probabilidade pré/pós-teste
`,
  questoes: [
    { enunciado: 'Em um ensaio clínico, a análise por intenção de tratar consiste em:', alternativas: ['Analisar apenas os pacientes que completaram o tratamento', 'Analisar cada paciente no grupo para o qual foi randomizado, independentemente da adesão', 'Excluir os pacientes com efeitos adversos', 'Reagrupar os pacientes de acordo com o tratamento efetivamente recebido'], correta: 1, explicacao: 'A ITT mantém cada paciente no grupo original, preservando os benefícios da randomização.' },
    { enunciado: 'Um ensaio mostrou RR = 0,85 com IC 95% de 0,70 a 1,05 para mortalidade. A interpretação correta é:', alternativas: ['Redução significativa de 15% na mortalidade', 'O resultado não é estatisticamente significativo, pois o IC inclui o 1', 'O tratamento aumenta a mortalidade', 'O estudo prova que o tratamento não tem efeito'], correta: 1, explicacao: 'Para razões, IC que cruza o 1 indica ausência de significância; isso não prova ausência de efeito, pois pode faltar poder.' },
    { enunciado: 'O erro tipo II (β) em um estudo consiste em:', alternativas: ['Concluir que há diferença quando ela não existe', 'Não detectar uma diferença que realmente existe', 'Randomizar de forma inadequada', 'Perder pacientes no seguimento'], correta: 1, explicacao: 'O erro tipo II é um falso negativo; sua chance diminui com o aumento do poder estatístico, por exemplo com amostras maiores.' },
    { enunciado: 'O sigilo da alocação em um ensaio clínico tem como principal objetivo evitar:', alternativas: ['Viés de aferição do desfecho', 'Viés de seleção na inclusão dos pacientes nos grupos', 'Viés de publicação', 'Perdas de seguimento'], correta: 1, explicacao: 'Se quem recruta sabe o próximo grupo, pode direcionar pacientes; o sigilo protege a randomização contra esse viés de seleção.' },
    { enunciado: 'Num gráfico de funil (funnel plot) de uma metanálise, a assimetria sugere principalmente:', alternativas: ['Alta precisão dos estudos', 'Viés de publicação', 'Ausência de heterogeneidade', 'Erro de randomização'], correta: 1, explicacao: 'A falta de estudos pequenos com resultados negativos deixa o funil assimétrico, sugerindo viés de publicação.' },
    { enunciado: 'Pelo sistema GRADE, a certeza da evidência proveniente de ensaios clínicos randomizados pode ser rebaixada por:', alternativas: ['Grande magnitude de efeito', 'Gradiente dose-resposta', 'Imprecisão e inconsistência entre os estudos', 'Amostra muito grande'], correta: 2, explicacao: 'Risco de viés, inconsistência, evidência indireta, imprecisão e viés de publicação rebaixam a certeza; as demais alternativas podem elevá-la.' },
    { enunciado: 'A melhor fonte primária de evidência para responder a uma pergunta sobre prognóstico é:', alternativas: ['Estudo de coorte', 'Estudo caso-controle', 'Relato de caso', 'Estudo ecológico'], correta: 0, explicacao: 'O prognóstico é avaliado acompanhando pacientes desde o início da doença, o que é feito por estudos de coorte.' },
    { enunciado: 'Um teste tem sensibilidade de 90% e especificidade de 90%. Sua razão de verossimilhança positiva é:', alternativas: ['0,11', '1', '9', '90'], correta: 2, explicacao: 'RV+ = sensibilidade / (1 − especificidade) = 0,9 / 0,1 = 9.' },
    { enunciado: 'Na busca de artigos, para ampliar os resultados incluindo sinônimos de um mesmo conceito, usa-se o operador:', alternativas: ['AND', 'OR', 'NOT', 'NEAR'], correta: 1, explicacao: 'OR soma resultados com qualquer um dos termos, ampliando a busca; AND restringe e NOT exclui.' },
    { enunciado: 'Uma droga reduziu a pressão arterial de forma significativa, mas aumentou a mortalidade em estudo posterior. Esse exemplo ilustra:', alternativas: ['A superioridade dos desfechos substitutos', 'O risco de basear decisões apenas em desfechos substitutos', 'Erro tipo II', 'Viés de publicação'], correta: 1, explicacao: 'Melhorar um marcador intermediário não garante benefício em desfechos clinicamente relevantes como a mortalidade.' }
  ],
  // Modo intensivo: casos clínicos mais difíceis, 5 alternativas
  desafio: [
    { enunciado: 'Um ensaio clínico mostra que um novo anticoagulante reduz o AVC de 4% para 3% em um ano. O número necessário para tratar (NNT) é:', alternativas: ['25', '100', '33', '4', '1'], correta: 1, explicacao: 'Redução absoluta do risco = 4% - 3% = 1% = 0,01. NNT = 1 / 0,01 = 100 pacientes tratados por 1 ano para evitar 1 AVC. A redução relativa (25%) parece maior, mas o NNT mostra o tamanho real do benefício.' },
    { enunciado: 'Em um ensaio randomizado, 20% dos pacientes do grupo intervenção abandonaram o tratamento e passaram a usar o tratamento do controle. Para preservar os benefícios da randomização, a análise principal deve ser:', alternativas: ['Por protocolo, excluindo quem abandonou', 'Por intenção de tratar, analisando cada um no grupo para o qual foi sorteado', 'Por tratamento efetivamente recebido', 'Apenas com os pacientes que completaram o estudo', 'Uma nova randomização dos que abandonaram'], correta: 1, explicacao: 'A análise por intenção de tratar mantém os grupos como foram randomizados e preserva o equilíbrio dos fatores prognósticos. Excluir quem abandonou cria viés.' },
    { enunciado: 'Uma metanálise de 12 ensaios mostra alta heterogeneidade (I² = 80%). A interpretação correta é:', alternativas: ['Os estudos são muito parecidos e o resultado combinado é muito confiável', 'Há grande variação entre os resultados dos estudos além do acaso, e o efeito combinado deve ser interpretado com cautela, buscando as causas', 'A heterogeneidade alta prova que o tratamento funciona', 'Indica viés de publicação obrigatoriamente', 'Deve-se usar sempre o modelo de efeitos fixos'], correta: 1, explicacao: 'I² alto significa que boa parte da variação vem de diferenças reais entre os estudos (populações, doses, desenhos). Deve-se investigar (subgrupos, metarregressão) e usar efeitos aleatórios com cautela. Viés de publicação é avaliado no gráfico de funil.' },
    { enunciado: 'Um ensaio sobre um novo remédio para insuficiência cardíaca usa como desfecho principal a queda do BNP, e não mortalidade ou internação. Esse tipo de desfecho é chamado:', alternativas: ['Desfecho duro (clinicamente relevante)', 'Desfecho substituto (intermediário)', 'Desfecho composto', 'Desfecho centrado no paciente', 'Desfecho de segurança'], correta: 1, explicacao: 'Desfecho substituto é um marcador (exame, nível sérico) que se espera ligar ao desfecho clínico, mas pode não refletir benefício real. Desfechos duros são morte, infarto, internação.' },
    { enunciado: 'Em um ensaio clínico, o grupo que recebeu o novo remédio foi escolhido pelos médicos, que deram a droga aos pacientes menos graves. O principal problema e a forma de evitá-lo são:', alternativas: ['Viés de aferição, evitado pelo cegamento dos avaliadores', 'Viés de seleção (alocação), evitado com randomização e sigilo da alocação', 'Confusão residual, evitada aumentando a amostra', 'Viés de publicação, evitado registrando o estudo', 'Efeito placebo, evitado com grupo controle sem tratamento'], correta: 1, explicacao: 'Se o médico escolhe quem recebe a droga, os grupos ficam diferentes desde o início (viés de alocação). Randomização com sigilo da alocação impede essa escolha.' },
    { enunciado: 'Um estudo conclui que não há diferença entre dois tratamentos (p = 0,20), mas teve apenas 40 pacientes. A crítica mais adequada é:', alternativas: ['Houve erro tipo I', 'O estudo pode ter baixo poder e um erro tipo II, ou seja, não detectar uma diferença real', 'O resultado prova que os tratamentos são equivalentes', 'O valor de p mostra que o tratamento é inútil', 'O estudo deveria ter usado p < 0,20'], correta: 1, explicacao: 'Ausência de evidência não é evidência de ausência. Amostra pequena tem pouco poder, e o risco é o erro tipo II (falso negativo). O intervalo de confiança largo mostraria a incerteza.' },
    { enunciado: 'Ao avaliar a certeza da evidência pelo sistema GRADE, um conjunto de ensaios randomizados começa como alta certeza. Qual fator REBAIXA essa certeza?', alternativas: ['Efeito muito grande', 'Gradiente dose-resposta', 'Imprecisão, com intervalos de confiança largos', 'Todos os vieses plausíveis reduziriam o efeito observado', 'Randomização adequada'], correta: 2, explicacao: 'No GRADE rebaixam: risco de viés, inconsistência, evidência indireta, imprecisão e viés de publicação. Efeito grande, dose-resposta e confusão que reduziria o efeito podem elevar a certeza de estudos observacionais.' },
    { enunciado: 'Para responder à pergunta sobre o prognóstico de pacientes após um primeiro AVC, o desenho mais adequado é:', alternativas: ['Ensaio clínico randomizado', 'Coorte', 'Caso-controle', 'Estudo transversal', 'Relato de caso'], correta: 1, explicacao: 'Prognóstico se responde com coorte: acompanhar pacientes a partir de um ponto comum (o primeiro AVC) e observar desfechos. Terapia se responde com ensaio clínico; diagnóstico, com estudo transversal comparando com padrão de referência.' },
    { enunciado: 'Um teste diagnóstico tem razão de verossimilhança positiva (RV+) de 10. Sobre isso, é correto:', alternativas: ['O teste é inútil', 'Um resultado positivo aumenta bastante a probabilidade de doença em relação à probabilidade pré-teste', 'Significa que o VPP é 10%', 'Indica especificidade de 10%', 'Só pode ser aplicado com prevalência de 10%'], correta: 1, explicacao: 'RV+ = sensibilidade / (1 - especificidade). Valores acima de 10 aumentam muito a probabilidade pós-teste. A RV não depende da prevalência, diferente do valor preditivo.' },
    { enunciado: 'Um ensaio é interrompido precocemente porque, na análise interina, o benefício foi muito grande. O cuidado na interpretação é:', alternativas: ['Estudos interrompidos cedo por benefício tendem a superestimar o tamanho do efeito', 'Interrupção precoce elimina qualquer viés', 'O efeito observado é sempre menor que o real', 'Torna o estudo uma coorte', 'Indica que não houve randomização'], correta: 0, explicacao: 'Estudos interrompidos precocemente por benefício costumam exagerar o efeito (o resultado foi visto num momento de flutuação favorável). Devem ser lidos com cautela, sobretudo com poucos eventos.' }
  ]
};

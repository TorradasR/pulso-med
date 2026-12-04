(window.PULSO_TEMAS = window.PULSO_TEMAS || {})['epidemiologia/resumo-geral'] = {
  titulo: 'Epidemiologia — resumo geral',
  resumo: `# Epidemiologia — resumo geral

> 🎯 **Em uma frase:** epidemiologia é **contar doença em populações** (quanto, onde, quando, em quem) e **comparar grupos** para descobrir causas e avaliar intervenções — tudo depende de escolher o **numerador** e o **denominador** certos.

## 1. Medidas de frequência

Pensa numa banheira: a **incidência** é a **torneira** (casos novos entrando), a **prevalência** é a **água acumulada** (todos os casos existentes) e o ralo são a **cura e o óbito**.

- **Incidência** = casos **novos** / população **em risco** no período. Mede **risco** e é a medida usada para estudar **causas**.
  - **Incidência cumulativa** (proporção, ex.: 2% em 1 ano) × **densidade de incidência** (casos / **pessoa-tempo**, ex.: 5 por 1.000 pessoas-ano).
- **Prevalência** = casos **existentes** (novos + antigos) / população total num momento (pontual) ou período. Mede **carga de doença** → **planejamento de serviços**.
- **Relação:** **P ≈ I × D** (D = duração média). Uma doença crônica com tratamento que **prolonga a vida sem curar** (ex.: antirretroviral no HIV, insulina) **aumenta a prevalência**; uma cura rápida ou alta letalidade **diminui**.

## 2. Indicadores de saúde

| Indicador | Cálculo | Observação |
|---|---|---|
| **Mortalidade geral** | óbitos / população × 1.000 | influenciada pela **estrutura etária** → padronizar por idade para comparar |
| **Mortalidade infantil** | óbitos < 1 ano / **nascidos vivos** × 1.000 | sensível às condições de vida; **neonatal** (0–27 dias: precoce 0–6, tardia 7–27) e **pós-neonatal** (28 dias–1 ano) |
| **Mortalidade materna (razão)** | óbitos maternos / **nascidos vivos** × 100.000 | até **42 dias** após o fim da gestação, por causa ligada à gestação |
| **Letalidade** | óbitos pela doença / **casos** da doença × 100 | mede **gravidade** da doença |
| **Mortalidade específica** | óbitos pela causa / **população** | mede o **impacto** na população |
| **Swaroop-Uemura** | óbitos ≥ 50 anos / total de óbitos × 100 | quanto maior, **melhor** o nível de saúde |
| **Curva de Nelson de Moraes** | mortalidade proporcional por faixa etária | **J** = nível de saúde elevado; **U** = regular; **L** = baixo; **N invertido** = muito baixo |
| **Esperança de vida** | anos que se espera viver ao nascer | — |
| **DALY / AVAI** | anos perdidos por morte precoce + vividos com incapacidade | carga global de doença |

- **Mortalidade × letalidade:** raiva tem letalidade ~100% mas mortalidade baixíssima; a pergunta "**dos doentes**, quantos morrem?" é letalidade.
- **Morbidade** = adoecimento (incidência, prevalência).

## 3. Transição demográfica e epidemiológica

- **Transição demográfica:** queda da mortalidade → depois queda da natalidade → **envelhecimento** (pirâmide com base estreita e topo alargado).
- **Transição epidemiológica:** de doenças **infecciosas** para **crônicas não transmissíveis** (cardiovasculares, câncer, diabetes) e causas externas.
- O Brasil vive uma **tripla carga de doenças** (modelo **polarizado/prolongado**): infecciosas que persistem ou reemergem (dengue, TB, sífilis) + crônicas + **causas externas** (violência, trânsito).

## 4. Processo epidêmico e vigilância

- **Endemia:** ocorrência **dentro do esperado** e estável numa região.
- **Epidemia:** casos **acima do esperado** (acima do **limite superior do diagrama de controle**, média ± 1,96 DP).
- **Surto:** epidemia **localizada**, em grupo restrito ou com fonte comum (ex.: intoxicação numa festa).
- **Pandemia:** epidemia em **vários países/continentes**.
- **Curva epidêmica:** **fonte comum pontual** → subida e descida rápidas (pico único, todos expostos ao mesmo tempo); **propagada** (pessoa a pessoa) → várias ondas em intervalos de incubação.
- **Cadeia de transmissão:** agente → reservatório → porta de saída → modo de transmissão → porta de entrada → **hospedeiro suscetível**. **Período de incubação** (infecção → sintomas) × **período de latência** (infecção → infectividade).
- **R0 (número básico de reprodução):** quantos casos um caso gera numa população totalmente suscetível. R > 1 → epidemia cresce. **Imunidade de rebanho:** fração necessária ≈ **1 − 1/R0**.
- **Vigilância epidemiológica:** coleta, análise e **ação** — "informação para ação". **Notificação compulsória** (Portaria de Consolidação; Lista Nacional): **imediata (até 24 h)** — ex.: sarampo, cólera, raiva humana, febre amarela, óbito por dengue — ou **semanal** — ex.: tuberculose, hanseníase, sífilis, HIV. Basta a **suspeita** para notificar; qualquer profissional de saúde é obrigado.
- **Sistemas:** **SINAN** (agravos de notificação), **SIM** (mortalidade — declaração de óbito), **SINASC** (nascidos vivos — DNV), **SIH** (internações), **SI-PNI** (imunizações).

## 5. Desenhos de estudo

| Estudo | Lógica | Medida típica | Pontos fortes | Limitações |
|---|---|---|---|---|
| **Ecológico** | unidade = **população** | correlação | barato, dados secundários | **falácia ecológica** (não vale para o indivíduo) |
| **Transversal** | exposição e doença **no mesmo momento** ("fotografia") | **prevalência**, razão de prevalências | rápido, barato | não estabelece **temporalidade**; viés de sobrevivência |
| **Caso-controle** | parte da **doença** e olha **para trás** a exposição | **odds ratio (OR)** | **doenças raras**, longa latência, vários fatores de exposição | **viés de memória**, seleção de controles; não calcula incidência |
| **Coorte** | parte da **exposição** e acompanha **para frente** | **risco relativo (RR)**, incidência | **temporalidade**, várias doenças da mesma exposição; boa para **exposições raras** | caro, longo, **perdas de seguimento** |
| **Ensaio clínico randomizado** | o pesquisador **aloca** a intervenção ao acaso | RR, RRA, **NNT** | **randomização controla confundidores conhecidos e desconhecidos** | caro; questões éticas; validade externa |

- **Observacionais:** ecológico, transversal, caso-controle, coorte. **Experimental (intervenção):** ensaio clínico.
- **Coorte retrospectiva (histórica):** usa registros do passado, mas a lógica continua exposição → desfecho.

## 6. Medidas de associação e de impacto

Tabela 2×2: **a** (exposto doente), **b** (exposto não doente), **c** (não exposto doente), **d** (não exposto não doente).

- **Risco relativo (RR)** = [a/(a+b)] / [c/(c+d)]. RR = 1 → sem associação; > 1 → fator de **risco**; < 1 → fator de **proteção**.
- **Odds ratio (OR)** = **(a × d) / (b × c)**. Aproxima o RR quando a doença é **rara**.
- **Risco atribuível (RA)** = incidência nos expostos − incidência nos não expostos (quanto do risco se deve à exposição).
- **Redução absoluta do risco (RAR)** = risco no controle − risco no tratado. **NNT = 1 / RAR** (quantos tratar para evitar **1** desfecho).
- **Redução relativa do risco (RRR)** = 1 − RR (parece sempre "maior" — a indústria adora divulgá-la).

**Exemplo:** evento em 10% no placebo e 6% no tratamento → RR = 0,6; RRR = 40%; RAR = 4%; **NNT = 25**.

## 7. Testes diagnósticos

| | Doente | Não doente |
|---|---|---|
| **Teste +** | VP (a) | FP (b) |
| **Teste −** | FN (c) | VN (d) |

- **Sensibilidade** = VP / (VP + FN) — capacidade de detectar **doentes**. Teste sensível **negativo** **exclui** a doença (**SnNout**). Ideal para **rastreamento**.
- **Especificidade** = VN / (VN + FP) — capacidade de identificar **sadios**. Teste específico **positivo** **confirma** (**SpPin**). Ideal para **confirmação**.
- **VPP** = VP / (VP + FP) e **VPN** = VN / (VN + FN) — **dependem da prevalência**: ↑ prevalência → ↑ VPP e ↓ VPN. Sensibilidade e especificidade **não** dependem da prevalência.
- **Ponto de corte:** baixar o limiar → ↑ sensibilidade e ↓ especificidade (e vice-versa). **Curva ROC:** sensibilidade × (1 − especificidade); quanto maior a área sob a curva, melhor o teste.
- **Testes em série** (todos devem ser +) → ↑ especificidade; **em paralelo** (basta um +) → ↑ sensibilidade.

## 8. Vieses e confusão

- **Viés de seleção:** grupos comparados diferem na forma como foram escolhidos (ex.: **efeito do trabalhador sadio**, voluntários, controles hospitalares).
- **Viés de informação/aferição:** erro na medida da exposição ou do desfecho — **viés de memória** (caso-controle), viés do entrevistador.
- **Confundimento (confusão):** um terceiro fator associado **à exposição e ao desfecho**, que não está no caminho causal (ex.: café e câncer de pulmão confundido pelo **tabagismo**). Controle: **randomização**, restrição, **pareamento**, estratificação, análise multivariada.
- **Viés de tempo de antecipação (lead-time)** e **de duração (length-time)** em rastreamentos: parecem aumentar a sobrevida sem mudar a evolução.
- **Critérios de causalidade de Bradford Hill:** força, consistência, especificidade, **temporalidade** (o único **obrigatório**), gradiente biológico (dose-resposta), plausibilidade, coerência, experimento, analogia.

## 🧠 Dicas de memorização

- **Banheira:** incidência = torneira; prevalência = água; cura e morte = ralo.
- **SnNout / SpPin:** **S**e**n**sível **N**egativo exclui (out); e**Sp**ecífico **P**ositivo confirma (in).
- **Caso-controle "anda de ré"** (da doença para a exposição) → OR; **coorte "anda para frente"** → RR.
- **NNT = 1 / RAR** (sempre em proporção: 4% = 0,04 → 25).
- **Letalidade pergunta aos doentes; mortalidade pergunta à população.**

## ⚠️ Pegadinhas de prova

- **Tratamento que prolonga a vida sem curar aumenta a prevalência**, não a incidência.
- **VPP e VPN mudam com a prevalência**; sensibilidade e especificidade não (são propriedades do teste).
- **Estudo transversal não prova causalidade** — não se sabe o que veio primeiro.
- **Caso-controle não calcula incidência nem RR direto**; calcula OR.
- **Mortalidade infantil usa nascidos vivos no denominador**, não população.
- **Notificação se faz na suspeita**, sem esperar confirmação laboratorial.

## ✅ Checklist do que você precisa saber

- [ ] Incidência × prevalência e a relação P ≈ I × D
- [ ] Calcular mortalidade infantil, materna, letalidade; Swaroop-Uemura e Nelson de Moraes
- [ ] Transição demográfica/epidemiológica e tripla carga no Brasil
- [ ] Endemia, epidemia, surto, pandemia; curva epidêmica; R0
- [ ] Notificação compulsória (imediata × semanal) e sistemas SINAN, SIM, SINASC
- [ ] Desenhos de estudo com vantagens e limitações
- [ ] Calcular RR, OR, RA, RRR, RAR e NNT
- [ ] Sensibilidade, especificidade, VPP, VPN e efeito da prevalência
- [ ] Vieses, confundimento e critérios de Bradford Hill
`,
  questoes: [
    { enunciado: 'A introdução de um tratamento que prolonga a sobrevida de pacientes com uma doença crônica, sem curá-la, tende a:', alternativas: ['Reduzir a incidência', 'Aumentar a prevalência', 'Reduzir a prevalência', 'Aumentar a incidência'], correta: 1, explicacao: 'Como P ≈ I × D, aumentar a duração da doença sem mudar a incidência faz a prevalência subir.' },
    { enunciado: 'Num município houve 40 óbitos de menores de 1 ano e 3.200 nascidos vivos no ano. A taxa de mortalidade infantil é:', alternativas: ['1,25 por 1.000 nascidos vivos', '12,5 por 1.000 nascidos vivos', '125 por 1.000 nascidos vivos', '40 por 1.000 habitantes'], correta: 1, explicacao: '40 dividido por 3.200, multiplicado por 1.000, resulta em 12,5 por 1.000 nascidos vivos.' },
    { enunciado: 'Para estudar fatores associados a uma doença rara, o desenho mais eficiente é:', alternativas: ['Coorte prospectiva', 'Caso-controle', 'Ensaio clínico randomizado', 'Estudo ecológico'], correta: 1, explicacao: 'O caso-controle parte de pessoas já doentes, sendo eficiente para doenças raras; a medida de associação é a odds ratio.' },
    { enunciado: 'Num ensaio clínico, o desfecho ocorreu em 20% do grupo placebo e em 15% do grupo tratado. O NNT é:', alternativas: ['5', '15', '20', '25'], correta: 2, explicacao: 'A redução absoluta do risco é 20% menos 15%, ou seja 5% (0,05); o NNT é 1/0,05 = 20.' },
    { enunciado: 'Um teste com sensibilidade muito alta, quando negativo:', alternativas: ['Confirma a doença', 'Praticamente exclui a doença', 'Tem valor preditivo positivo máximo', 'Não tem utilidade no rastreamento'], correta: 1, explicacao: 'Pela regra SnNout, teste muito sensível com resultado negativo afasta a doença; por isso é usado em rastreamento.' },
    { enunciado: 'O mesmo teste diagnóstico é aplicado em uma população com prevalência maior da doença. Espera-se:', alternativas: ['Aumento da sensibilidade', 'Aumento do valor preditivo positivo', 'Aumento da especificidade', 'Aumento do valor preditivo negativo'], correta: 1, explicacao: 'Os valores preditivos dependem da prevalência: com mais doentes, o VPP aumenta e o VPN diminui; sensibilidade e especificidade não mudam.' },
    { enunciado: 'Num estudo, o consumo de café se associou a câncer de pulmão, mas a associação desapareceu ao ajustar para o tabagismo. O tabagismo atuou como:', alternativas: ['Viés de memória', 'Fator de confusão', 'Modificador de efeito', 'Viés de seleção'], correta: 1, explicacao: 'O tabagismo se associa ao café e ao câncer de pulmão, sem estar no caminho causal entre eles: é um fator de confusão.' },
    { enunciado: 'Dos pacientes internados com uma doença, 30% morreram. Esse indicador é a:', alternativas: ['Mortalidade específica', 'Letalidade', 'Mortalidade proporcional', 'Prevalência'], correta: 1, explicacao: 'Letalidade é a proporção de óbitos entre os doentes e mede a gravidade da doença.' },
    { enunciado: 'Entre os critérios de causalidade de Bradford Hill, o único considerado indispensável é:', alternativas: ['Força da associação', 'Gradiente dose-resposta', 'Temporalidade', 'Especificidade'], correta: 2, explicacao: 'A causa precisa preceder o efeito; sem temporalidade não há causalidade.' },
    { enunciado: 'Um estudo que mede, ao mesmo tempo, a exposição e a presença da doença em uma amostra da população é do tipo:', alternativas: ['Coorte', 'Caso-controle', 'Transversal', 'Ensaio clínico'], correta: 2, explicacao: 'O estudo transversal é uma fotografia num momento: estima prevalência, mas não estabelece temporalidade.' }
  ],
  // Modo intensivo: casos clínicos mais difíceis, 5 alternativas
  desafio: [
    { enunciado: 'Um novo tratamento reduz a mortalidade de uma doença crônica, mas não a cura. Se nada mais mudar, com o tempo é esperado:', alternativas: ['Queda da prevalência e da incidência', 'Aumento da prevalência, sem mudança da incidência', 'Aumento da incidência', 'Queda da prevalência, com incidência estável', 'Nenhuma mudança em prevalência ou incidência'], correta: 1, explicacao: 'Prevalência é aproximadamente incidência vezes duração. Tratamento que prolonga a vida sem curar aumenta a duração e, portanto, a prevalência. A incidência (casos novos) não muda.' },
    { enunciado: 'Um teste para uma doença tem sensibilidade de 90% e especificidade de 90%. Aplicado em uma população com prevalência de 1%, o valor preditivo positivo será aproximadamente:', alternativas: ['90%', '50%', '8%', '99%', '1%'], correta: 2, explicacao: 'Em 1.000 pessoas: 10 doentes (9 positivos verdadeiros) e 990 sadios (99 falsos positivos). VPP = 9 / (9 + 99), cerca de 8%. Com prevalência baixa, o VPP despenca mesmo com bom teste.' },
    { enunciado: 'Em um estudo de caso-controle sobre câncer de pulmão, os casos lembram melhor das exposições passadas a produtos químicos do que os controles. Esse viés é chamado:', alternativas: ['Viés de seleção', 'Viés de memória (recordação)', 'Viés de sobrevivência', 'Viés de tempo de antecipação', 'Fator de confusão'], correta: 1, explicacao: 'Viés de memória é típico do caso-controle: quem tem a doença investiga mais o passado e relata mais exposições, inflando a associação.' },
    { enunciado: 'Um estudo mostra associação entre consumo de café e infarto. Ao estratificar pelos fumantes, a associação desaparece em cada estrato. O tabagismo atuou como:', alternativas: ['Modificador de efeito', 'Fator de confusão', 'Variável intermediária na cadeia causal', 'Viés de informação', 'Viés de aferição'], correta: 1, explicacao: 'Confusão: o tabagismo se associa ao café e causa infarto independentemente dele. Ao estratificar, a associação some. Se a associação fosse diferente entre os estratos, seria modificação de efeito.' },
    { enunciado: 'Em uma coorte, a incidência de doença foi de 30 por 1.000 entre expostos e 10 por 1.000 entre não expostos. O risco relativo e a fração atribuível nos expostos são:', alternativas: ['RR = 2 e fração atribuível de 50%', 'RR = 3 e fração atribuível de 67%', 'RR = 3 e fração atribuível de 33%', 'RR = 20 e fração atribuível de 20%', 'RR = 0,33 e fração atribuível de 67%'], correta: 1, explicacao: 'RR = 30 / 10 = 3. Fração atribuível nos expostos = (RR - 1) / RR = 2 / 3, cerca de 67%: dois terços dos casos nos expostos se devem à exposição.' },
    { enunciado: 'Um programa de rastreamento detecta câncer mais cedo, e a sobrevida a partir do diagnóstico aumenta, mas a idade de morte não muda. Esse fenômeno é chamado:', alternativas: ['Viés de duração (length bias)', 'Viés de tempo de antecipação (lead time bias)', 'Sobrediagnóstico', 'Viés de seleção do voluntário saudável', 'Efeito Hawthorne'], correta: 1, explicacao: 'Lead time bias: o diagnóstico é antecipado, a sobrevida contada do diagnóstico parece maior, mas a morte ocorre na mesma época. Por isso o desfecho ideal do rastreamento é a mortalidade.' },
    { enunciado: 'Para estudar fatores de risco de uma doença rara, com recursos limitados e rapidez, o desenho mais adequado é:', alternativas: ['Coorte prospectiva', 'Ensaio clínico randomizado', 'Caso-controle', 'Estudo ecológico', 'Série de casos'], correta: 2, explicacao: 'Para doenças raras o caso-controle é o mais eficiente: parte dos doentes e compara exposições com controles. A medida de associação é a razão de chances (odds ratio).' },
    { enunciado: 'A razão de mortalidade materna em um município saltou após a implantação de comitês de investigação de óbitos. A explicação mais provável é:', alternativas: ['Piora real da assistência obstétrica', 'Melhora da qualidade da informação, reduzindo a subnotificação de mortes maternas', 'Aumento da natalidade', 'Erro de cálculo do indicador', 'Queda da mortalidade infantil'], correta: 1, explicacao: 'Comitês de mortalidade investigam óbitos de mulheres em idade fértil e reclassificam mortes antes mal declaradas. O indicador sobe por melhor registro, não por piora real.' },
    { enunciado: 'Sobre a curva epidêmica de um surto de intoxicação alimentar após uma festa, com todos os casos surgindo em poucas horas e um único pico, é correto:', alternativas: ['Sugere fonte propagada, com transmissão de pessoa a pessoa', 'Sugere fonte comum pontual, com exposição única', 'Sugere endemia', 'Indica transmissão por vetor', 'Indica fonte comum contínua, com exposição por semanas'], correta: 1, explicacao: 'Curva com pico único e casos dentro de um período de incubação indica fonte comum pontual (todos expostos ao mesmo tempo). Fonte propagada mostra picos sucessivos espaçados.' },
    { enunciado: 'Em um teste diagnóstico, ao baixar o ponto de corte para considerar positivo (tornar o teste mais fácil de dar positivo), espera-se:', alternativas: ['Aumento da especificidade e queda da sensibilidade', 'Aumento da sensibilidade e queda da especificidade', 'Aumento das duas', 'Queda das duas', 'Nenhuma mudança, pois dependem só da prevalência'], correta: 1, explicacao: 'Ponto de corte mais permissivo capta mais doentes (sensibilidade sobe), mas também mais sadios positivos (especificidade cai). A curva ROC mostra essa troca. Sensibilidade e especificidade não dependem da prevalência; os valores preditivos sim.' }
  ]
};

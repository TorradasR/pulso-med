(window.PULSO_TEMAS = window.PULSO_TEMAS || {})['imunologia/resumo-geral'] = {
  titulo: 'Imunologia — resumo geral',
  resumo: `# Imunologia — resumo geral

> 🎯 **Em uma frase:** o sistema imune é um exército em duas ondas — a **inata** chega em minutos e não aprende; a **adaptativa** demora dias, é específica e guarda **memória**.

## 1. Organização do sistema imune

Pensa num condomínio: a **portaria** (barreiras) barra quase todo mundo, os **seguranças de ronda** (imunidade inata) resolvem o grosso, e a **polícia investigativa** (adaptativa) é chamada para os casos difíceis — e fica com a ficha do criminoso.

- **Órgãos linfoides primários:** **medula óssea** (origem de todas as células e maturação do **linfócito B**) e **timo** (maturação do **linfócito T**).
- **Órgãos linfoides secundários:** **linfonodos**, **baço** (filtra o sangue; asplenia → risco de germes encapsulados), **MALT** (placas de Peyer, tonsilas). É onde o linfócito encontra o antígeno.
- **Hematopoese:** precursor **mieloide** → neutrófilos, monócitos/macrófagos, eosinófilos, basófilos, mastócitos, células dendríticas; precursor **linfoide** → linfócitos T, B e **NK**.

| | Inata | Adaptativa |
|---|---|---|
| Tempo de resposta | minutos a horas | dias (5–7 na primária) |
| Especificidade | padrões (PAMPs/DAMPs) | epítopos específicos |
| Receptores | codificados na linhagem germinativa (TLR, NLR) | rearranjo gênico (TCR, BCR) |
| Memória | não (exceto "imunidade treinada") | sim |
| Células | neutrófilos, macrófagos, NK, dendríticas, mastócitos | linfócitos T e B |

## 2. Imunidade inata

- **Barreiras:** pele, muco, cílios, pH gástrico, lisozima, defensinas, microbiota.
- **Reconhecimento:** receptores de reconhecimento de padrão (**PRRs**) leem **PAMPs** (LPS, flagelina, RNA viral) e **DAMPs** (moléculas de células lesadas). Exemplos: **TLR4 → LPS**, TLR3/7/8 → RNA viral, TLR9 → DNA CpG; **inflamassoma NLRP3** → ativa caspase-1 → **IL-1β** e IL-18.
- **Fagócitos:** **neutrófilo** = primeiro a chegar (infecção aguda, pus); **macrófago** = fagocita, apresenta antígeno e orquestra (IL-1, **IL-6**, **TNF-α**, IL-12).
- **Células NK:** matam células que **perderam o MHC I** (vírus e tumores fazem isso para fugir do T CD8) — lógica do "missing self". Também fazem **ADCC** via receptor Fc (CD16).
- **Inflamação aguda:** vasodilatação, aumento da permeabilidade, migração leucocitária (rolamento por **selectinas** → adesão firme por **integrinas** → diapedese → quimiotaxia por **IL-8/CXCL8**, C5a, LTB4).
- **Citocinas da fase aguda:** **IL-1, IL-6 e TNF-α** → febre (prostaglandina E2 no hipotálamo), **proteínas de fase aguda** hepáticas (PCR, fibrinogênio, amiloide A sérico — a IL-6 é a principal indutora).
- **Interferons tipo I (α/β):** estado antiviral nas células vizinhas.

### Sistema complemento

Três vias que convergem na **C3 convertase**:
- **Clássica:** C1q liga **anticorpo** (IgM > IgG) ligado ao antígeno.
- **Lectinas:** MBL liga manose da superfície microbiana.
- **Alternativa:** ativação espontânea de C3 na superfície do micróbio (amplificação).

Funções (memorize "**OIL**"):
- **O**psonização → **C3b**.
- **I**nflamação → **C3a e C5a** (anafilatoxinas; C5a também é quimiotático).
- **L**ise → **MAC (C5b–C9)**.

Clínica: deficiência de **C5–C9** → infecções recorrentes por **Neisseria**; deficiência de **inibidor de C1 (C1-INH)** → **angioedema hereditário** (excesso de **bradicinina**, não responde a anti-histamínico); deficiência de **C3** → infecções piogênicas graves; deficiência de **C2/C4** e **C1q** → associação com **LES**.

## 3. Apresentação de antígeno e MHC

O MHC é a "vitrine" da célula: mostra pedaços de proteína para o linfócito T conferir.

| | MHC classe I | MHC classe II |
|---|---|---|
| Onde existe | todas as células nucleadas | APCs: dendríticas, macrófagos, linfócitos B |
| Origem do peptídeo | **endógena** (citosol, vírus) via proteassoma e **TAP** | **exógena** (fagocitada) via endossomo; cadeia invariante/CLIP |
| Apresenta para | **T CD8** (citotóxico) | **T CD4** (auxiliar) |
| Regra do 8 | 1 × 8 = 8 | 2 × 4 = 8 |

- **Célula dendrítica** = melhor APC: capta antígeno no tecido, migra ao linfonodo e ativa o **T virgem**.
- **Apresentação cruzada:** dendríticas colocam antígeno exógeno no MHC I → ativam CD8 contra vírus que não infectam a APC.
- No humano, MHC = **HLA** (cromossomo 6). Importante em transplante e em associações de doença (ex.: **HLA-B27** e espondiloartrites).

## 4. Linfócitos T

- **Maturação no timo:** **seleção positiva** no córtex (sobrevive quem reconhece o MHC próprio) e **seleção negativa** na medula (morre quem reage forte ao próprio — mediada pelo **AIRE**). Defeito no AIRE → **APECED** (autoimunidade poliendócrina).
- **Ativação exige 2 sinais:** (1) **TCR + MHC/peptídeo**; (2) coestimulação **CD28 (T) – B7/CD80-86 (APC)**. Sinal 1 sem sinal 2 → **anergia** (tolerância).
- **Freios:** **CTLA-4** e **PD-1** — alvos dos inibidores de checkpoint usados em câncer.
- **Subtipos de CD4:**

| Subtipo | Induzido por | Produz | Função |
|---|---|---|---|
| **Th1** | IL-12, IFN-γ | **IFN-γ**, IL-2 | ativa macrófago; patógenos intracelulares (TB) |
| **Th2** | IL-4 | **IL-4, IL-5, IL-13** | IgE, eosinófilos; helmintos e alergia |
| **Th17** | TGF-β + IL-6 | **IL-17**, IL-22 | neutrófilos; fungos e bactérias extracelulares |
| **Treg** | TGF-β, IL-2 | **IL-10, TGF-β** | tolerância; marcador **FOXP3** (defeito → IPEX) |
| **Tfh** | IL-6, IL-21 | IL-21 | ajuda o B no centro germinativo |

- **T CD8 citotóxico:** mata a célula infectada por **perforina + granzimas** e via **Fas–FasL** (apoptose).

## 5. Linfócitos B e anticorpos

- **Estrutura do anticorpo:** 2 cadeias pesadas + 2 leves; **Fab** liga o antígeno, **Fc** define a função (ligar complemento, receptores Fc).
- **Antígenos T-dependentes** (proteínas) → troca de classe, maturação de afinidade e memória no **centro germinativo** (enzima **AID**; **CD40–CD40L** é essencial). **T-independentes** (polissacarídeos) → principalmente IgM, pouca memória (por isso vacina **conjugada** em criança < 2 anos).

| Classe | Destaque |
|---|---|
| **IgM** | primeira na resposta primária; **pentâmero**; melhor ativadora do complemento |
| **IgG** | mais abundante; **atravessa a placenta**; opsoniza; resposta secundária; 4 subclasses |
| **IgA** | mucosas, lágrima, leite (**dímero** com componente secretor) |
| **IgE** | liga **mastócitos e basófilos** (FcεRI); alergia e helmintos |
| **IgD** | receptor do B virgem |

- **Resposta primária × secundária:** a secundária é mais rápida, maior, de **IgG** e de maior afinidade — é a base das doses de reforço das vacinas.
- **Sorologia:** IgM positiva = infecção recente/aguda; IgG = infecção passada ou imunidade.

## 6. Hipersensibilidades (Gell e Coombs)

| Tipo | Mecanismo | Tempo | Exemplos |
|---|---|---|---|
| **I – imediata** | **IgE** + mastócito → histamina, leucotrienos | minutos | anafilaxia, rinite, asma alérgica, urticária |
| **II – citotóxica** | **IgG/IgM contra antígeno de célula/tecido** | horas–dias | anemia hemolítica autoimune, reação transfusional ABO, eritroblastose fetal, Goodpasture, **Graves** e **miastenia** (anticorpo contra receptor) |
| **III – imunocomplexos** | complexos Ag–Ac depositam em vasos/rins → complemento | dias–semanas | **LES**, glomerulonefrite pós-estreptocócica, doença do soro, reação de **Arthus** |
| **IV – tardia** | **linfócitos T** (sem anticorpo) | 48–72 h | **PPD**, dermatite de contato (níquel, hera), granulomas (TB), rejeição crônica |

Mnemônico **ACID**: **A**nafilática (I), **C**itotóxica (II), **I**munocomplexos (III), **D**elayed/tardia (IV).

Anafilaxia: tratamento de escolha é **adrenalina IM** (coxa, 0,01 mg/kg, máx. 0,5 mg no adulto); anti-histamínico e corticoide são adjuvantes.

## 7. Tolerância, autoimunidade, imunodeficiências, transplante e vacinas

- **Tolerância central** (timo/medula) + **periférica** (anergia, Treg, deleção). Autoimunidade = falha de tolerância + predisposição genética (HLA) + gatilho ambiental (mimetismo molecular, ex.: febre reumática após estreptococo).
- **Imunodeficiências primárias — padrão da infecção indica o defeito:**
  - **Anticorpos (B):** infecções sinopulmonares por **bactérias encapsuladas** após 6 meses (quando a IgG materna acaba). Ex.: **agamaglobulinemia de Bruton** (BTK, ligada ao X, sem linfócitos B), **deficiência de IgA** (a mais comum; risco de anafilaxia em transfusão).
  - **T/combinada:** vírus, fungos, oportunistas, desde o nascimento. Ex.: **SCID**, **DiGeorge** (deleção 22q11: aplasia tímica, hipocalcemia, cardiopatia — "CATCH-22").
  - **Fagócito:** **doença granulomatosa crônica** (NADPH oxidase; infecções por catalase-positivos — *S. aureus*, *Aspergillus*; teste da di-hidrorrodamina).
  - **Complemento:** visto acima (Neisseria, angioedema).
- **Imunodeficiência secundária:** **HIV** (destrói CD4), desnutrição, quimioterapia, corticoide, diabetes.
- **Rejeição de transplante:** **hiperaguda** (minutos; anticorpos pré-formados — ABO/HLA), **aguda** (semanas–meses; linfócitos T; reversível com imunossupressão), **crônica** (anos; fibrose e arteriopatia). **Doença do enxerto contra o hospedeiro:** T do doador ataca o receptor (pele, fígado, intestino) — típica do transplante de medula.
- **Imunização:** **ativa** (vacina; memória, demora) × **passiva** (soro/imunoglobulina; imediata, sem memória). **Vivas atenuadas** (BCG, tríplice viral, febre amarela, varicela) são contraindicadas em imunodeprimidos e gestantes.

## 🧠 Dicas de memorização

- **"Regra do 8":** MHC I × CD8 = 8; MHC II × CD4 = 8.
- **"OIL" do complemento:** Opsoniza (C3b), Inflama (C3a/C5a), Lisa (MAC).
- **"ACID"** para hipersensibilidades I–IV.
- **IgM é a "Mamãe" (primeira a chegar); IgG é a que "Gesta" (atravessa a placenta).**
- **Th2 = "Too many worms and allergies"** (IL-4, IL-5, IgE, eosinófilos).
- **NK mata quem "esqueceu o crachá"** (perdeu o MHC I).

## ⚠️ Pegadinhas de prova

- **Graves e miastenia gravis são hipersensibilidade tipo II**, não III (anticorpo contra receptor, sem destruir a célula).
- **Dermatite de contato é tipo IV** (T), embora pareça "alergia" — não envolve IgE.
- **Angioedema hereditário não responde a anti-histamínico** (é bradicinina, por falta de C1-INH).
- **IgA secretora é dímero; IgM circulante é pentâmero.** Só a **IgG** atravessa a placenta.
- **Recém-nascido com IgM específica alta** sugere infecção congênita (IgM não vem da mãe).
- **PPD positivo é resposta T de memória**, não prova de doença ativa.

## ✅ Checklist do que você precisa saber

- [ ] Diferenciar imunidade inata e adaptativa (tempo, receptores, memória)
- [ ] Vias e funções do complemento e as deficiências clássicas
- [ ] MHC I × MHC II: origem do peptídeo e para quem apresentam
- [ ] Os 2 sinais de ativação do T e os subtipos Th1/Th2/Th17/Treg
- [ ] Classes de imunoglobulinas e resposta primária × secundária
- [ ] Hipersensibilidades I a IV com exemplos
- [ ] Padrões de imunodeficiência pelo tipo de infecção
- [ ] Tipos de rejeição e vacinas vivas × inativadas
`,
  questoes: [
    { enunciado: 'Criança de 9 meses apresenta pneumonias e otites de repetição por bactérias encapsuladas desde os 6 meses. A citometria mostra ausência de linfócitos B circulantes. Qual o diagnóstico mais provável?', alternativas: ['Síndrome de DiGeorge', 'Agamaglobulinemia ligada ao X (Bruton)', 'Doença granulomatosa crônica', 'Deficiência de C5–C9'], correta: 1, explicacao: 'Infecções por encapsuladas após o fim da IgG materna e ausência de linfócitos B apontam para Bruton (defeito na BTK).' },
    { enunciado: 'Um peptídeo derivado de proteína viral sintetizada no citosol de um hepatócito infectado será apresentado:', alternativas: ['No MHC II para linfócitos T CD4', 'No MHC I para linfócitos T CD8', 'No MHC II para linfócitos B', 'Diretamente às células NK pelo TCR'], correta: 1, explicacao: 'Antígenos endógenos (citosólicos) são processados no proteassoma, transportados pela TAP e apresentados no MHC I ao T CD8.' },
    { enunciado: 'Paciente apresenta edema de face e lábios recorrente, sem urticária, que não melhora com anti-histamínico. Há casos semelhantes na família. O mediador principal do quadro é:', alternativas: ['Histamina', 'Leucotrieno C4', 'Bradicinina', 'IgE específica'], correta: 2, explicacao: 'No angioedema hereditário falta o inibidor de C1, com excesso de bradicinina; por isso anti-histamínicos não funcionam.' },
    { enunciado: 'A doença de Graves é classificada como reação de hipersensibilidade:', alternativas: ['Tipo I', 'Tipo II', 'Tipo III', 'Tipo IV'], correta: 1, explicacao: 'Anticorpos contra o receptor de TSH (antígeno fixo na célula) caracterizam a hipersensibilidade tipo II, na forma estimuladora.' },
    { enunciado: 'Qual citocina é a principal indutora da síntese hepática de proteína C reativa?', alternativas: ['IL-4', 'IL-6', 'IL-10', 'IFN-γ'], correta: 1, explicacao: 'A IL-6 é a grande indutora das proteínas de fase aguda pelo fígado, como PCR e fibrinogênio.' },
    { enunciado: 'Sobre as imunoglobulinas, assinale a correta:', alternativas: ['A IgM atravessa a placenta e protege o recém-nascido', 'A IgA secretora é um pentâmero presente no leite', 'A IgG predomina na resposta secundária e atravessa a placenta', 'A IgE é a principal ativadora da via clássica do complemento'], correta: 2, explicacao: 'A IgG é a classe da resposta secundária e a única que atravessa a placenta.' },
    { enunciado: 'Paciente com infecções de repetição por Neisseria meningitidis deve ser investigado para deficiência de:', alternativas: ['Componentes terminais do complemento (C5–C9)', 'NADPH oxidase', 'IgA', 'Inibidor de C1'], correta: 0, explicacao: 'Sem o complexo de ataque à membrana (C5b–C9), a lise de Neisseria falha e as infecções se repetem.' },
    { enunciado: 'A reação ao teste tuberculínico (PPD), com induração após 48–72 horas, é mediada principalmente por:', alternativas: ['IgE ligada a mastócitos', 'Imunocomplexos depositados', 'Linfócitos T de memória (hipersensibilidade tipo IV)', 'Anticorpos IgG citotóxicos'], correta: 2, explicacao: 'O PPD é o exemplo clássico de hipersensibilidade tardia (tipo IV), mediada por linfócitos T.' },
    { enunciado: 'A ativação completa de um linfócito T virgem exige, além do reconhecimento TCR–MHC/peptídeo, o segundo sinal dado pela interação:', alternativas: ['CTLA-4 com PD-L1', 'CD28 com B7 (CD80/CD86)', 'CD40 com IgM', 'FasL com Fas'], correta: 1, explicacao: 'A coestimulação CD28–B7 é o segundo sinal; sem ela o T entra em anergia.' },
    { enunciado: 'Qual vacina é contraindicada em paciente com imunodeficiência grave?', alternativas: ['Hepatite B recombinante', 'Influenza inativada', 'Tríplice viral (sarampo, caxumba e rubéola)', 'Toxoide tetânico'], correta: 2, explicacao: 'A tríplice viral é de vírus vivos atenuados e pode causar doença em imunodeprimidos graves.' }
  ],
  // Modo intensivo: casos clínicos mais difíceis, 5 alternativas
  desafio: [
    { enunciado: 'Menino de 8 meses com otites e pneumonias de repetição por pneumococo e Haemophilus desde os 6 meses. Tem amígdalas e linfonodos quase ausentes. Imunoglobulinas séricas muito baixas em todas as classes e linfócitos B CD19 praticamente ausentes no sangue; linfócitos T normais. O defeito mais provável está em:', alternativas: ['Ligante de CD40 (CD40L) no linfócito T', 'Tirosina-quinase de Bruton (BTK)', 'Cadeia gama comum do receptor de IL-2', 'Adenosina deaminase', 'Componente C3 do complemento'], correta: 1, explicacao: 'Agamaglobulinemia ligada ao X: a falta de BTK bloqueia a maturação do pré-B, então quase não há linfócitos B nem tecido linfoide. Começa após os 6 meses, quando a IgG materna acaba. CD40L dá hiper-IgM com B presente; gama comum e ADA dão imunodeficiência combinada grave (T também cai).' },
    { enunciado: 'Criança com abscessos hepáticos e pulmonares por Staphylococcus aureus e Aspergillus, com granulomas na biópsia. Neutrófilos em número normal. O teste da di-hidrorrodamina (DHR) mostra ausência de explosão respiratória. Qual micro-organismo, entre os abaixo, tende a ser MENOS problemático para esse paciente?', alternativas: ['Serratia marcescens', 'Burkholderia cepacia', 'Nocardia', 'Streptococcus pneumoniae', 'Aspergillus fumigatus'], correta: 3, explicacao: 'Na doença granulomatosa crônica falta NADPH oxidase. Germes catalase-positivos destroem o próprio peróxido e escapam. O pneumococo é catalase-negativo: o H2O2 que ele produz é aproveitado pelo neutrófilo, então ele costuma ser controlado.' },
    { enunciado: 'Mulher de 34 anos recebe transfusão de concentrado de hemácias e, em poucos minutos, apresenta broncoespasmo, hipotensão e urticária, sem febre nem hemólise. Ela tem histórico de giardíase e infecções respiratórias leves. Exame que mais provavelmente explica o quadro:', alternativas: ['Teste de Coombs direto positivo', 'IgA sérica indetectável com anticorpos anti-IgA', 'Deficiência de C1-inibidor', 'Contagem de CD4 abaixo de 200', 'Anticorpos anti-HLA classe I no receptor'], correta: 1, explicacao: 'Deficiência seletiva de IgA: o paciente pode ter anti-IgA, e a IgA do doador desencadeia anafilaxia. Giardíase e infecções de mucosa reforçam. Hemoderivados devem ser lavados ou de doador deficiente de IgA.' },
    { enunciado: 'Paciente com lúpus em atividade apresenta proteinúria, consumo de C3 e C4 e lesões de vasculite. O mecanismo imunológico central da nefrite e da vasculite nesse caso é o mesmo que ocorre em:', alternativas: ['Anemia hemolítica autoimune', 'Miastenia gravis', 'Doença do soro após antiveneno heterólogo', 'Dermatite de contato por níquel', 'Rinite alérgica sazonal'], correta: 2, explicacao: 'Nefrite lúpica e vasculite são hipersensibilidade tipo III (imunocomplexos que se depositam e consomem complemento). A doença do soro é o protótipo do tipo III. Anemia hemolítica e miastenia são tipo II; níquel é tipo IV; rinite é tipo I.' },
    { enunciado: 'Receptor de transplante renal de doador vivo, compatível no sistema ABO, apresenta anúria e rim cianótico ainda na sala cirúrgica, minutos após a reperfusão. A medida que teria evitado o quadro é:', alternativas: ['Aumentar a dose de tacrolimo antes da cirurgia', 'Realizar a prova cruzada (crossmatch) contra linfócitos do doador', 'Usar corticoide em pulso no pós-operatório', 'Profilaxia com ganciclovir para citomegalovírus', 'Biópsia do enxerto no primeiro dia'], correta: 1, explicacao: 'Rejeição hiperaguda: anticorpos pré-formados (anti-HLA) do receptor atacam o endotélio do enxerto em minutos. É prevenida pela prova cruzada antes do transplante; imunossupressão depois não reverte.' },
    { enunciado: 'Homem de 40 anos tem fraqueza muscular que piora ao longo do dia e ptose palpebral. A doença é mediada por anticorpos contra o receptor de acetilcolina. Na mesma categoria de mecanismo (hipersensibilidade tipo II que altera função de receptor, e não destrói a célula) está:', alternativas: ['Doença de Graves', 'Síndrome de Goodpasture', 'Febre reumática', 'Glomerulonefrite pós-estreptocócica', 'Tireoidite de Hashimoto mediada por T CD8'], correta: 0, explicacao: 'Miastenia (anticorpo bloqueia o receptor) e Graves (anticorpo estimula o receptor de TSH) são tipo II funcionais, sem destruição celular. Goodpasture e febre reumática são tipo II com dano; pós-estreptocócica é tipo III.' },
    { enunciado: 'Lactente com eczema grave, plaquetas pequenas e em número baixo, sangramentos e infecções por germes encapsulados. Em relação aos níveis de imunoglobulinas, o padrão mais esperado é:', alternativas: ['IgM alta, IgG e IgA baixas', 'IgM baixa, IgE e IgA elevadas', 'Todas as classes ausentes', 'IgG e IgM normais, IgA ausente', 'IgE baixa e IgG muito elevada'], correta: 1, explicacao: 'Síndrome de Wiskott-Aldrich (tríade eczema, trombocitopenia com plaquetas pequenas e infecções). Clássico: IgM baixa (resposta ruim a polissacarídeos) com IgA e IgE altas.' },
    { enunciado: 'Paciente com artrite reumatoide vai iniciar infliximabe (anti-TNF). O exame que deve ser feito antes, por causa do principal risco infeccioso desse tratamento, é:', alternativas: ['Sorologia para toxoplasmose', 'Prova tuberculínica (PPD) ou IGRA e radiografia de tórax', 'Dosagem de IgE total', 'Teste de função de neutrófilos (DHR)', 'Contagem de linfócitos CD19'], correta: 1, explicacao: 'O TNF é essencial para manter o granuloma que contém o bacilo da tuberculose. Bloqueá-lo reativa TB latente, por isso se rastreia com PPD ou IGRA e raio X, e se trata a infecção latente antes.' },
    { enunciado: 'Em um paciente com HIV, a queda progressiva de linfócitos T CD4 compromete a defesa contra o Mycobacterium tuberculosis principalmente porque falta:', alternativas: ['IL-4 para troca de classe para IgE', 'IFN-gama do perfil Th1 para ativar macrófagos', 'IL-17 para recrutar eosinófilos', 'Anticorpos IgA neutralizantes nas mucosas', 'Complemento para formar o complexo de ataque à membrana'], correta: 1, explicacao: 'A micobactéria vive dentro do macrófago. O Th1 libera IFN-gama, que ativa o macrófago a matar o bacilo e a formar granuloma. Sem CD4 suficiente, a TB se dissemina.' },
    { enunciado: 'Durante o recrutamento de leucócitos, um paciente com infecções bacterianas graves, sem pus, e queda tardia do coto umbilical tem neutrofilia acentuada no sangue. A etapa que está falhando é:', alternativas: ['Rolamento mediado por selectinas', 'Adesão firme mediada por integrinas beta-2 (CD18)', 'Fagocitose mediada por receptor Fc', 'Explosão respiratória pela NADPH oxidase', 'Fusão do fagossomo com o lisossomo'], correta: 1, explicacao: 'Deficiência de adesão leucocitária tipo 1: sem CD18, o neutrófilo não adere firme ao endotélio nem sai do vaso. Por isso há muitos neutrófilos no sangue, mas não há pus no tecido, e o coto umbilical cai tarde.' }
  ]
};

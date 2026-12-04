# Psychometric scoring for a short, multidimensional, scenario-based diagnostic (El Cáliz de Skills): Q-matrix/CDM, SJT keys, polytomous/MIRT, ipsativity, reliability, uncertainty, reproducibility

Method note. Bibliographic metadata (title, authors, journal, volume/pages, year) of every DOI below was checked against the Crossref API (https://api.crossref.org) and abstracts against OpenAlex (https://api.openalex.org) on 2026-12-04. Where a claim comes from an abstract only, it says so. Full texts of several paywalled papers (Weng et al. 2018, Bergman et al. 2006, Whetzel et al. 2020, Haberman 2008, Sinharay 2010) were NOT accessible (HTTP 403), so claims about their internal results are limited to abstracts and are flagged "por confirmar". Three citations in the commissioning brief had wrong venues/DOIs and are corrected here: Weng et al. 2018 is in *Journal of Vocational Behavior* (not J. Applied Psychology); Sinharay 2010 is *J. Educational Measurement* 47(2), 150-174; Baron 1996 is *J. Occupational and Organizational Psychology* 69(1), 49-56.

Labels: "Cited Findings" = what a source states. "Inferences" = my own reasoning/arithmetic (with assumptions). All numerical tables in Inferences are mine, not from any source.

---

## 1. Q-matrix and cognitive diagnostic models (DINA, G-DINA): sample size, feasibility with no pilot and n = 10-40, and a lightweight alternative

### Takeaway
Parametric CDMs (DINA, G-DINA and relatives) are not feasible for this project: the simulation literature points to several hundred respondents as a floor (≥500 in the most relevant recent study; <200 "poor"), and even then profile-level classification accuracy was modest. The defensible approach is to keep the Q-matrix idea (option x competency weights) as a fixed, expert-specified scoring matrix, accumulate evidence deterministically/Bayesian-ly, and, if wanted, use nonparametric classification (NPC/GNPC) that is designed for classroom-size samples.

### Cited Findings
- G-DINA (de la Torre 2011) generalizes DINA; in saturated form it is equivalent to other general CDMs, and constrained versions give DINA, DINO etc.; it includes item-by-item estimation and Wald-test model comparison — [de la Torre 2011, Psychometrika 76(2):179-199](https://doi.org/10.1007/s11336-011-9207-7) (abstract).
- Sen & Cohen (2021) simulated C-RUM, DINA, DINO and reduced LCDM with N = 50, 100, 200, 300, 400, 500, 1,000, 5,000; 3 or 5 attributes; 12, 24, 36 items; 100 replications. They state conditions with N < 200 "showed poor results" and conclude that "sample sizes should be at least 500" for precise estimates for the four models studied. Classification accuracy stayed below 90% even at N = 5,000; mean accuracy across conditions was 66.35% (DINO), 63.16% (DINA), 57.54% (LCDM-reduced), 52.82% (C-RUM). G-DINA itself was not simulated (only discussed in the literature review) — [Sen & Cohen 2021, Front. Psychol. 11:621251](https://doi.org/10.3389/fpsyg.2020.621251) (read from full text).
- Same paper, citing Sessoms & Henson (2018): 61% of published DCM studies used N > 1,000 and 31% used 1,000-2,000; studies with N = 44 (Jang et al. 2015) and N = 96 (Im & Yin 2009) reported low or negative item discrimination — [Sen & Cohen 2021](https://doi.org/10.3389/fpsyg.2020.621251) (secondary citation of Sessoms & Henson; original por confirmar).
- de la Torre, Hong & Deng (2010): in DINA simulations, larger samples reduce variability and (somewhat) bias of item parameters; lower guessing/slip gives better classification; with indefinite latent-class structure, empirical Bayes with an unstructured prior was most robust — [JEM 47(2):227-249](https://doi.org/10.1111/j.1745-3984.2010.00110.x) (abstract).
- Q-matrix misspecification biases parameters and misclassifies attribute classes: slip overestimated when attributes are deleted, guessing overestimated when attributes added (DINA, 4 attributes, one entry changed per item) — [Rupp & Templin 2008, EPM 68(1):78-96](https://doi.org/10.1177/0013164407301545) (abstract).
- Q-matrix design matters: classification accuracy, reliability and convergence improve when the Q-matrix contains "isolated information" about each attribute (i.e., items measuring single attributes) — [Madison & Bradshaw 2015, EPM 75(3):491-511](https://doi.org/10.1177/0013164414539162) (abstract).
- Q-matrix estimation from data is possible but requires response data and is theoretically developed for DINA/DINO identifiability — [Chen, Liu, Xu & Ying 2015, JASA 110(510):850-866](https://doi.org/10.1080/01621459.2014.934827) (abstract).
- Nonparametric classification: Chiu & Douglas (2013) NPC method (classification by proximity to ideal response patterns) — [J. Classification 30(2):225-250](https://doi.org/10.1007/s00357-013-9132-9) (metadata verified; abstract not retrieved). Chiu, Sun & Bian (2018) state that parametric CDM fitting works for hundreds/thousands of examinees, that classroom-size samples are too small for reliable item-parameter and class-membership estimation, and that their GNPC method "outperforms the general CDMs when samples are small" — [Psychometrika 83(2):355-375](https://doi.org/10.1007/s11336-017-9595-4) (abstract).
- Nonparametric classification has been extended to multiple-choice items whose distractors carry their own attribute vectors, explicitly aimed at "small-sample settings like classrooms"; it notes that EM/MCMC parametric routines cannot guarantee stable estimates with insufficient samples — [Wang, Chiu & Köhn 2022, JEBS 48(2):189-219](https://doi.org/10.3102/10769986221133088) (abstract). Software: [NPCDTools (CRAN, 2024)](https://doi.org/10.32614/cran.package.npcdtools).
- Junker & Sijtsma (2001) note that "simple data summaries" can inform presence/absence of attributes when full computational estimation is not available — [APM 25(3):258-272](https://doi.org/10.1177/01466210122032064) (abstract).
- Tatsuoka's rule-space approach is the origin of the Q-matrix/attribute-pattern idea in educational diagnosis — [Tatsuoka 1983, JEM 20(4):345-354](https://doi.org/10.1111/j.1745-3984.1983.tb00212.x) (metadata only; abstract not available). The book-length reference for DCMs is Rupp, Templin & Henson (2010), *Diagnostic Measurement*, Guilford Press (existence confirmed through reviews, e.g. [Svetina 2011, JEM](https://doi.org/10.1111/j.1745-3984.2011.00141.x)); chapter-level claims por confirmar.
- Reliability of DCM examinee classifications must be assessed with DCM-specific indices — [Templin & Bradshaw 2013, J. Classification 30(2):251-275](https://doi.org/10.1007/s00357-013-9129-4) (metadata only).

### Inferences
- With n ≈ 10-40, a 14-decision test and 7 competencies (2^7 = 128 possible profiles if attributes were binary), a CDM would be estimated from far fewer respondents than the 200-500 floor that simulations show. Even a constrained DINA has ≥2 parameters per item; G-DINA's saturated form has more parameters per item as attributes per item increase (de la Torre 2011), and the Q-matrix here is dense (each option has weights over up to 7 competencies), which Madison & Bradshaw (2015) and Rupp & Templin (2008) suggest hurts classification. Conclusion: do not fit DINA/G-DINA.
- Also conceptually mismatched: CDMs classify binary mastery/non-mastery per attribute; the target is a 5-level ordinal placement per competency plus an orientation signal, with expert-assigned (not estimated) weights. A DCM is not the natural model even with large data.
- Lightweight alternative that preserves the Q-matrix idea (my proposal, not from a single source): treat the option x competency weight matrix W (with level L_o in 1-5 per option) as a fixed scoring specification; the evidence for competency j is the weighted set {(w_oj, L_o)} across the person's chosen options; summarise with a weighted mean level and total weight (effective observations), then apply shrinkage (see Q6). This is the "item x attribute weight" half of a Q-matrix without the latent-class estimation; it is what NPC does in spirit (compare to ideal response patterns) without needing data. If a data-based check is wanted at n≥~100-200, NPC/GNPC (Chiu et al.) is the documented small-sample route.
- The Q-matrix still should be audited for design properties the CDM literature flags as harmful (dense rows, no "isolated" single-competency evidence): ensure each competency has several options/items where it is the dominant or sole weight (Madison & Bradshaw 2015).

### Gaps
- No source found giving a minimum N for G-DINA specifically; Sen & Cohen did not simulate it. A common claim of "~1,000+" for G-DINA came only from an AI-search summary of an arXiv simulation setting (N = 500/1,000 for DINA, 1,000/2,000 for G-DINA) that I did not read — por confirmar (check arXiv 2006.15409 and 2104.02143 listed by the search).
- No verified simulation of CDMs with polytomous 5-level mastery and dense Q-matrices at N < 50.
- Sessoms & Henson (2018) original not read.

---

## 2. SJT scoring methods: expert/consensus keys, empirical keying, distance scoring, best-worst, partial credit; number of SMEs and agreement indices

### Takeaway
There is no consensus on a single best SJT scoring method; the evidence supports expert/consensus keys with within-person standardization (controlling elevation/scatter) and dropping or special-treating mid-mean items, and shows that scoring choices move reliability and validity materially. For keys, no authoritative minimum number of SMEs was found; the best verified guidance is the Standards' requirement to document expert selection/procedures, plus evidence that ~30-40 crowd raters approximate SME keys. Empirical keying is not feasible here (no criterion data, n tiny).

### Cited Findings
- Bergman, Drasgow, Donovan, Henning & Juraska (2006) review SJT scoring strategies, state that consensus has not been reached on the best way to score SJTs or other instruments without a single demonstrably correct answer, and demonstrate 11 different keys for a video-based SJT to show how to evaluate key quality — [IJSA 14(3):223-235](https://doi.org/10.1111/j.1468-2389.2006.00345.x) (abstract; also [Illinois profile](https://experts.illinois.edu/en/publications/scoring-situational-judgment-tests-once-you-get-the-data-your-tro/)). Which key performed best: por confirmar (full text not accessed).
- McDaniel, Psotka, Legree, Yost & Weekley (2011): two adjustments to common SJT scoring — (1) for Likert SJTs, control for elevation and scatter (Cronbach & Gleser 1953), which improves item validity, reduces White-Black mean differences and removes score gains from avoiding extreme responses; (2) item validity has a U-shaped relation to item means (also for best/worst-response SJTs), so drop mid-range-mean items, which can shorten the SJT "sometimes dramatically" without necessarily harming validity — [J. Applied Psychology 96(2):327-336](https://doi.org/10.1037/a0021983) (abstract). Cronbach & Gleser 1953 profile-similarity framework: [Psychological Bulletin 50(6):456-473](https://doi.org/10.1037/h0057173) (metadata only).
- Weng, Yang, Lievens & McDaniel (2018) compared five consensus scoring methods (raw, standardized, dichotomous, mode, proportion) and integrated methods on one SJT: raw consensus scoring gave the lowest scale validity and was associated with extreme-response tendency; mid-range items had adequate validity only under mode consensus — [J. Vocational Behavior 104:199-209](https://doi.org/10.1016/j.jvb.2017.11.005) (via abstract/search summary; full text not accessed; this is the J. Vocational Behavior paper, not JAP).
- De Leng et al. (2017) compared 28 scoring methods for a rating SJT in 931 medical-school applicants: internal-consistency reliability ranged from .33 to .73 depending on scoring method; the way of controlling for systematic error (e.g., standardization) was the most influential method aspect — [De Leng, Stegers-Jager, Husbands, Dowell, Born & Themmen, Adv. Health Sci. Educ. 22(2):243-265 (online 2016)](https://doi.org/10.1007/s10459-016-9720-7) (abstract; Crossref-verified metadata).
- Expert vs crowd keys: for three SJTs, crowdsourced keys converged with SME keys (r = .88-.94 between keys); individual rater vs SME classification consistency was 61% (Medical), 80% (Military), 85% (Communication); the crowd average outperformed nearly all individual raters; "as few as 30-40 raters" gave adequate estimates of SME judgment for most items — [Brown, Grossenbacher, Martin-Raugh & Kochert 2021, IJSA 29(3-4):467-482](https://doi.org/10.1111/ijsa.12353) (abstract). They also note that SME definition is ambiguous and that convenience SME samples are common.
- Response instructions matter: knowledge instructions correlate more with cognitive ability, behavioural-tendency instructions more with personality — [McDaniel, Hartman, Whetzel & Grubb 2007, Personnel Psychology 60(1):63-91](https://doi.org/10.1111/j.1744-6570.2007.00065.x) (abstract). SJT constructs most often assessed are leadership and interpersonal skills; construct-matched criteria improve validity — [Christian, Edwards & Bradley 2010, Personnel Psychology 63(1):83-117](https://doi.org/10.1111/j.1744-6570.2009.01163.x) (abstract).
- Whetzel, Sullivan & McCloy (2020) is a best-practice review that covers scoring options "including key stretching and within-person standardization" and reliability, validity, faking, coaching — [Personnel Assessment and Decisions 6(1)](https://doi.org/10.25035/pad.2020.01.001) (abstract; page: [BGSU ScholarWorks](https://scholarworks.bgsu.edu/pad/vol6/iss1/1/)); no reliability numbers or SME counts retrievable from the page.
- Legree and colleagues' consensus-based/profile-similarity scoring (distance of an examinee's rating profile from the expert/consensus profile): [Legree, Kilcullen, Psotka, Putka & Graves 2010, "Scoring SJTs using profile similarity metrics"](https://doi.org/10.21236/ada530091) (ARI report; existence verified); [Legree et al. 2014, Intelligence 47:159-174](https://doi.org/10.1016/j.intell.2014.09.005) (profile similarity metrics for rating-based tests, MSCEIT reanalyses); and [Legree, Psotka, Tremble & Bourne 2005, consensus-based measurement](https://doi.org/10.1037/e500172012-001). Abstracts not retrieved: claims about their findings are por confirmar.
- Agreement indices: LeBreton & Senter (2008) give a Q&A tutorial on interrater reliability (IRR) and interrater agreement (IRA) indices (e.g., rwg, ICC) — [Organizational Research Methods 11(4):815-852](https://doi.org/10.1177/1094428106296642) (abstract). The ".70" rule-of-thumb for rwg/ICC could NOT be verified in this source from accessible text; a review notes that practical rwg cutoffs depend on assumptions ([O'Neill 2017 table](https://pmc.ncbi.nlm.nih.gov/articles/PMC5427087/table/T1)).
- Delphi consensus thresholds are heterogeneous; a systematic review recommends methodological criteria for reporting Delphi studies — [Diamond et al. 2014, J. Clin. Epidemiol. 67(4):401-409](https://doi.org/10.1016/j.jclinepi.2013.12.002) (metadata verified; the commonly quoted 75% median threshold is por confirmar).
- Standard 1.9 (AERA/APA/NCME 2014): when validation rests on opinions of expert judges, procedures for selecting them and eliciting judgments must be fully described, including qualifications, training/instructions, and whether judgments were independent — [Standards 2014 (open access PDF)](https://www.testingstandards.net/uploads/7/6/6/4/76643089/9780935302356.pdf), Ch. 1.
- Item-level SJT keying with best-worst or partial credit: the verified sources above cover Likert-rating and best/worst formats only through abstracts; no source retrieved gave explicit partial-credit weights for best-worst.

### Inferences
- The project's keying by expert judgment (option -> weight vector + level 1-5) is a "rational/expert key" in Bergman et al.'s taxonomy. Empirical keying needs criterion data and a large sample; with n = 10-40 it is not an option and risks capitalizing on chance (inference).
- Because the format is "select an option" (not rate each option), elevation/scatter standardization (McDaniel 2011) is not directly applicable per se; the relevant lessons are (a) response style should not drive scores (no "extreme-response" artefact when picking one option) and (b) mid-difficulty/ambiguous options (those where SME keys disagree) add little validity — so prune or down-weight options where SME level ratings disagree.
- Suggested SME protocol (my recommendation, grounded in Standards 1.9 and the crowd-key result): ≥5-7 independent SMEs per competency domain (practical lower bound; no source gives a verified minimum), independently rate each option's (a) competency weights and (b) level; compute agreement per option (e.g., ICC for level, rwg or % exact/±1-level agreement) and flag options with low agreement for a consensus round; document who the experts are. The 30-40 figure from Brown et al. refers to crowd raters approximating SMEs, not to SMEs themselves.
- Mark all numeric SME thresholds as "team decision", not "literature-mandated".

### Gaps
- No verified authoritative number for minimum SMEs or agreement cut-offs (rwg ≥ .70, ICC thresholds) for SJT keys; Weng et al., Bergman et al., Whetzel et al. full texts not accessible (403). To check: Whetzel et al. 2020 sections on scoring/key development; Sullivan, Whetzel & McCloy 2019 HumRRO/AFRL report (DTIC AD1082358, 403 when fetched); Weng et al. 2018 (consensus-scoring comparison details).
- Legree et al. details (profile similarity; number of experts) not verified.
- Best-worst partial-credit scoring weights: not verified in any accessible source.

---

## 3. Partial-credit / polytomous models, nominal response, and within-item multidimensionality: implications for option-level weight vectors

### Takeaway
The IRT family offers principled analogues of the option-level weight vector (Bock's nominal model for option-specific parameters; Masters' PCM for ordered categories; MRCML/MIRT for items loading on several dimensions), but all need data far beyond n = 10-40. They serve here as conceptual justification and as a calibration target for later, not as the first scoring engine.

### Cited Findings
- Bock (1972) nominal response model: multivariate logistic model for items scored in ≥2 nominal categories; "two item parameters for each response alternative" and recovery of information from "wrong" responses; multiple-category scoring was substantially more precise than dichotomous scoring for examinees below median ability, about equal above — [Psychometrika 37(1):29-51](https://doi.org/10.1007/BF02291411) (abstract).
- Masters (1982) partial credit model: unidimensional model for responses in two or more ordered categories, with number/structure of categories free to vary by item — [Psychometrika 47(2):149-174](https://doi.org/10.1007/BF02296272) (abstract).
- Adams, Wilson & Wang (1997) MRCMLM: multidimensional Rasch-type model that generalizes to the multidimensional case a wide class of Rasch models, including Masters' partial credit model — [Applied Psychological Measurement 21(1):1-23](https://doi.org/10.1177/0146621697211001) (abstract). The abstract does not use the term "within-item multidimensionality" explicitly; that this is the model's design-matrix capability is my reading — por confirmar in the full text.
- Reckase (2009) *Multidimensional Item Response Theory* (Springer): book chapters on MIRT models exist ([ch. 4](https://doi.org/10.1007/978-0-387-89976-3_4)); content-level claims not verified here.
- Haberman & Sinharay (2010): MIRT-based subscores were "slightly more accurate" than CTT-based subscore estimates across operational datasets — [Psychometrika 75(2):209-227](https://doi.org/10.1007/s11336-010-9158-4) (abstract).
- Nonparametric classification can accommodate multiple-choice items whose distractors have their own attribute vectors (not nested in the key) — [Wang, Chiu & Köhn 2022](https://doi.org/10.3102/10769986221133088) (abstract) — conceptually the closest published analogue to option-level weight vectors.

### Inferences
- Option-level vectors (7 weights + level) are formally a within-item multidimensional, nominal-response specification: each option has its own "loading" pattern. Bock's model would estimate those parameters from data; here they are fixed by SMEs, which is a legitimate "informative prior/fixed-parameter scoring" use but is NOT a fitted model, so no model-based standard errors exist.
- PCM/GPCM apply only where options are ordered by quality within the same lens. Across lenses (orientation), options are nominal, not ordered. So level evidence should be modelled/computed conditionally on the lens the option belongs to (within-lens ordering), and orientation as a separate nominal-choice summary (see Q4).
- Calibration to real data later (n in the hundreds+) could fit an MIRT/MRCML with the SME weights as the fixed design matrix; this is the principled upgrade path. Sample-size requirements for MIRT/MRCML at this complexity: not verified (see Gaps).

### Gaps
- No verified minimum-sample guidance for NRM/PCM/MIRT/MRCML with within-item dimensionality; Reckase 2009 chapters not read.
- Adams et al. 1997 full text not accessed (confirm "within-item" treatment).

---

## 4. Ipsative and forced-choice data: why lens-choice frequencies cannot be read as proficiency; reporting orientation separately from level

### Takeaway
Scores built from "which option/lens I picked" are ipsative or partially ipsative: they only convey relative standing within the person, distort profiles/correlations, and make between-person comparison invalid. Orientation should be reported as a descriptive, within-person preference profile; level should come only from the quality (level) of choices, with explicit "insufficient evidence" when a competency was not exercised.

### Cited Findings
- If forced-choice (multidimensional) questionnaires are scored classically, they yield ipsative data in which all individuals share a common total; consequences listed: distorted individual profiles (impossible to be high/low on all scales), distorted construct validity (covariances among scales sum to zero), criterion validity (validity coefficients sum to zero), and reliability estimates — [Brown & Maydeu-Olivares 2013, Psychological Methods 18(1):36-52](https://doi.org/10.1037/a0030641) (abstract).
- Thurstonian IRT models allow scoring forced-choice data free of ipsativity problems when recommended design guidelines are met (blocks of any size, any number of traits); estimable in Mplus — [Brown & Maydeu-Olivares 2011, EPM 71(3):460-502](https://doi.org/10.1177/0013164410375112) (abstract); [Brown & Maydeu-Olivares 2012, Behav. Res. Methods 44(4):1135-1147](https://doi.org/10.3758/s13428-012-0217-x) (metadata only).
- Baron (1996): standard psychometric analyses are inappropriate for ipsative data "with small numbers of scales, or sets of scales with strong positive intercorrelations"; for larger sets (N ≈ 30 scales) with low average intercorrelations, results can be robust for reliability analysis but not for factor analysis; forced-choice formats can control response biases — [JOOP 69(1):49-56](https://doi.org/10.1111/j.2044-8325.1996.tb00599.x) (abstract).
- Hicks (1970) is the classic analysis of properties of ipsative, normative and forced-choice normative measures — [Psychological Bulletin 74(3):167-184](https://doi.org/10.1037/h0029780) (metadata only; no abstract available; specifics por confirmar).
- Standard 1.14 (2014): when interpretation of subscores, score differences or profiles is suggested, rationale and evidence must be provided; the distinctiveness and reliability of separate scores should be demonstrated — [Standards 2014](https://www.testingstandards.net/uploads/7/6/6/4/76643089/9780935302356.pdf), Ch. 1.

### Inferences
- In El Cáliz, a person's count of choices in lens A is (partially) ipsative because choosing an A-option excludes B-options within that decision; with 7 lenses and 14 decisions (≪ 30 scales; Baron's caveat for small numbers of scales), lens frequencies should only be shown descriptively ("you tended to look first at …"), never ranked against others or equated with competency.
- Design implication: separate the two signals structurally. (1) Orientation = distribution of lens choices across decisions (a within-person proportion; report with "this describes your approach, not your level"). (2) Level = the 1-5 level evidenced by chosen options, aggregated per competency using only decisions where that competency has non-trivial weight, and where possible from decisions in which the lens is set by the scenario (options that all share a lens and differ in quality) — so level is not confounded with having picked that lens. Add at least 1-2 such "within-lens" decisions per competency if feasible (design suggestion).
- A competency never chosen is "no evidence", not "low level" (missing-not-at-random). Report evidence count next to each level.
- Thurstonian IRT is the principled route to normative scores from forced choice but requires block design and data (not feasible at n = 10-40); not needed because the instrument does not claim normative trait scores.

### Gaps
- Hicks 1970 and Baron 1996 full texts not accessed beyond abstract/metadata.
- No source on "partial ipsativity" arising specifically from tagged-option SJT designs (this is my terminology).

---

## 5. Reliability with 14 decisions over 7 dimensions: typical SJT reliabilities, Spearman-Brown, SEM, subscore added value; realistic estimates and minimum observations per competency

### Takeaway
SJT scores typically show low internal consistency (mean alpha ≈ .46 in one meta-analytic synthesis; .33-.73 depending on scoring). Given that, 2-4 observations per competency yield reliabilities of roughly .2-.5 under plausible assumptions, uncertainty of about ±1 level (95%) on the raw 5-level scale, and subscores that usually do NOT add value over a total unless true competency scores are only weakly correlated. Treat output as an "orientative" 3-band indication with a confidence indicator, not a 5-level classification. No literature source gives a verified numeric minimum of observations per competency; my computed benchmark is ≥4-6 observations for a coarse band with caveats.

### Cited Findings
- Meta-analytic reliability generalization of SJT scores (Kasten & Freund 2016): reliability is "typically rather low and below recommended levels for high-stakes applications"; SJT and study characteristics influence reliability — [Eur. J. Psychological Assessment 32(3):230-240](https://doi.org/10.1027/1015-5759/a000250) (abstract; the pooled alpha value is por confirmar — not in abstract).
- Catano, Brochu & Lamerson (2012): weighted mean alpha from 56 coefficients = .46; Alpha is considered inappropriate for heterogeneous SJT items; in Study 1, test-retest r = .82 vs alpha = .46; in Study 2 (HR professionals; most/least-likely instructions), test-retest r = .66 vs alpha .43 (Time 1) / .61 (Time 2) — [IJSA 20(3):333-346](https://doi.org/10.1111/j.1468-2389.2012.00604.x) (abstract).
- De Leng et al. (2016 online / 2017 print): internal consistency .33-.73 across 28 scoring methods, explained as dependence of alpha on total-score variance — [DOI](https://doi.org/10.1007/s10459-016-9720-7) (abstract).
- Spearman-Brown formula (Spearman 1910; Brown 1910): reliability of a test lengthened by factor n is ρ_n = nρ1/(1+(n−1)ρ1); valid only if added items are parallel — [arXiv 2308.13811](https://arxiv.org/pdf/2308.13811); [Sage Encyclopedia of Research Design entry](https://sk.sagepub.com/ency/edvol/embed/the-sage-encyclopedia-of-research-design-2e/chpt/spearman-brown-prophecy-formula); original papers: [Spearman 1910](https://doi.org/10.1111/j.2044-8295.1910.tb00206.x), [Brown 1910](https://doi.org/10.1111/j.2044-8295.1910.tb00207.x) (metadata).
- The Standards define SEM as an average indicator of score precision (large SEM = low reliability/precision), and require reliability/precision for each interpreted subscore; Standard 2.3: reporting only total-score reliability is "not sufficient" when subscores are interpreted; Standard 2.14: report conditional SEMs where possible; Standard 2.19: describe the method and sample for reliability analyses — [Standards 2014](https://www.testingstandards.net/uploads/7/6/6/4/76643089/9780935302356.pdf), Ch. 2 and Glossary.
- Subscore added value: Haberman (2008) proposes mean-squared-error guidelines to decide whether subscores are worth reporting versus total-score-based estimates and combined estimates — [JEBS 33(2):204-229](https://doi.org/10.3102/1076998607302636) (abstract). Sinharay (2010): subscores must satisfy "strict standards of reliability and correlation" to have added value; weighted averages of subscore and total (augmented subscores) added value more often — [JEM 47(2):150-174](https://doi.org/10.1111/j.1745-3984.2010.00106.x) (abstract; also [ETS Research Report Series 2010(2) version](https://doi.org/10.1002/j.2333-8504.2010.tb02223.x), abstract). Sinharay, Puhan & Haberman (2011): subscores "have to be based on a sufficient number of items and have to be sufficiently distinct from each other", and several operational subscores lacked adequate quality — [EM:IP 30(3):29-40](https://doi.org/10.1111/j.1745-3992.2011.00208.x) (abstract). Feinberg & Wainer (2014): a simple linear equation decides whether a subscore is worth reporting (too unreliable, or no information beyond the total) — [EM:IP 33(3):55-56](https://doi.org/10.1111/emip.12035) (abstract; the equation itself por confirmar). MIRT-based subscores were slightly more accurate than CTT ones — [Haberman & Sinharay 2010](https://doi.org/10.1007/s11336-010-9158-4) (abstract). Wainer et al. (2001) augmented scores "borrowing strength" for small numbers of items — [Test Scoring chapter](https://doi.org/10.4324/9781410604729-16) (title/metadata only).
- Standard 1.15: when interpretation of small subsets of items is suggested, rationale and evidence are required; reports should discourage overinterpretation of information "subject to considerable error" — [Standards 2014](https://www.testingstandards.net/uploads/7/6/6/4/76643089/9780935302356.pdf), Ch. 1.

### Inferences (with arithmetic and assumptions)
Assumptions: (A1) a single observation (one decision's evidence on one competency) has reliability r1; items behave as parallel for Spearman-Brown (optimistic); (A2) published SJT alphas of ~.46 for whole tests of unknown length imply low per-item reliability: a = .46 with k items gives r1 = a/(k−(k−1)a): k=10 → .078; 15 → .054; 20 → .041; 30 → .028. For a deliberately multi-skill SJT, r1 of .05-.20 is plausible; I use r1 = .10, .20, .30 as low/mid/optimistic (r1 = .30 would be unusually high for an SJT).

Spearman-Brown reliability of an m-observation competency score (ρ_m = m r1/(1+(m−1) r1)):

| r1 | m=2 | m=3 | m=4 | m=6 | m=8 | m=14 | m=20 |
|---|---|---|---|---|---|---|---|
| .05 | .10 | .14 | .17 | .24 | .30 | .42 | .51 |
| .10 | .18 | .25 | .31 | .40 | .47 | .61 | .69 |
| .15 | .26 | .35 | .41 | .51 | .59 | .71 | .78 |
| .20 | .33 | .43 | .50 | .60 | .67 | .78 | .83 |
| .30 | .46 | .56 | .63 | .72 | .77 | .86 | .90 |

Observations needed for target reliability R: m = R(1−r1)/(r1(1−R)). For R = .50 / .70 / .80: r1 = .10 → 9 / 21 / 36; r1 = .20 → 4 / 9.3 / 16; r1 = .30 → 2.3 / 5.4 / 9.3; r1 = .05 → 19 / 44 / 76.

Realistic estimate for the design (3 observations per competency): reliability ≈ .25 (r1 .10) to .43 (r1 .20), up to .56 only with an optimistic r1 = .30; with 4: .31-.50 (-.63 optimistic). Pooling all 14 decisions as one general score (if one overall "level" were reported): ρ_14 = .61 (r1 .10) to .78 (r1 .20).

SEM on the 5-level scale. Assumptions: per-decision observed SD of evidenced level s = 1.1 levels (my assumption); true-score variance = r1·s²; error variance = (1−r1)·s². Standard CTT: SEM of a mean of m observations = s·√((1−r1)/m). Results: m=3 → SEM ≈ .60 (r1 .10), .57 (.20), .53 (.30) levels; i.e., raw 95% interval ≈ ±1.0 to ±1.2 levels, a span of about 2-2.4 levels of a 5-level scale. m=4: ±.9 to ±1.0; m=6: ±.74 to ±.84. So a single point level from 3 observations is not credible; ±1 level is the realistic band.

Kelley regressed estimate (weight = reliability on the observed mean, remainder on the group mean) — standard textbook form; the proportion-score form π̂ = (1−ρ²)µ + ρ²x is quoted in [Brennan, CASMA Technical Report 5](https://education.uiowa.edu/sites/education.uiowa.edu/files/2022-10/casma-technical-report-5.pdf) and [arXiv 2404.16709](https://arxiv.org/pdf/2404.16709) (which of the two states it: por confirmar; Kelley 1947 original not accessed). With m=3 the weight on the person's own mean is .25-.43 (up to .56), so 57-75% of a Kelley-regressed estimate is the group mean: estimates collapse toward the average, standard error of estimate ≈ .30-.40 levels under my assumed small true SD (τ = √r1·s = .35-.60 levels). Implication: with so few observations the estimate mostly reflects the prior, not the person.

Subscore added value (Haberman 2008 logic; formal definition from memory — verify: a subscore is worth reporting if the reliability of the observed subscore (PRMSEs) exceeds the proportional reduction in MSE obtained from predicting the true subscore from the observed total (PRMSEx)). My simulation under simplified assumptions (7 competencies, m parallel observations each, within-competency item reliability r1, true-score correlation ρ between competencies): the subscore adds value only if ρ is lowish. Examples (s = PRMSEs, x = PRMSEx, * = subscore wins): r1 = .20, m=3: ρ = .3 → s .43 / x .27 *; ρ = .5 → .43 / .43 (tie); ρ = .7 → .43 / .59 (total wins). r1 = .10, m=3: ρ = .3 → .25 / .19 *; ρ = .5 → .25 / .33 (total wins). r1 = .30, m=3: ρ = .5 → .56 / .48 *; ρ = .7 → .56 / .65 (total wins). Caveat: Haberman's analysis needs real data to estimate ρ and reliabilities; here, orientation differences might produce low or even negative between-competency covariances (ipsativity), which would favour subscores but for the wrong reason. The mechanics agree with Sinharay (2010) and Sinharay et al. (2011): short, correlated subscores usually lack added value.

Precision of reliability estimates at n = 10-40: the standard error of a correlation near r = .3 is ≈ (1−r²)/√(n−1): .30 (n=10), .17 (n=30), .15 (n=40). So no reliability or discrimination coefficient estimated from the pilot team will be informative.

Minimum observations for a coarse/orientative band: the literature I could verify (Sinharay et al. 2011; Haberman 2008) gives qualitative guidance only ("sufficient number of items", "strict standards"), not a number. From my arithmetic: for a 3-band classification (low/mid/high, ± .5 level resolution) one needs a reliability of at least ~.5, i.e., ≥4 observations if r1 ≈ .20 and ≥9 if r1 ≈ .10. So 3 observations per competency is the minimum to show anything; 4-6 observations is a better practical target; with 3 the output must be explicitly "orientative", Bayesian-shrunk, with an evidence/confidence indicator.

### Gaps
- Kasten & Freund (2016) pooled alpha and moderator values not in the abstract; not read. The literature's "typical per-item SJT reliability" r1 was not found; r1 values above are assumptions.
- Feinberg & Wainer (2014) equation and Haberman (2008) PRMSE formulas were not read (paywalled); the PRMSE definition above is from memory and must be checked before it is quoted.
- No empirical reliability data for multidimensional-tagged SJTs of ~14 items; pilot data are the only way to estimate r1.
- No verified literature statement on a minimum number of observations for coarse diagnostic bands in short SJTs.

---

## 6. Uncertainty with few observations: Bayesian shrinkage, beta-binomial/empirical Bayes, Kelley, confidence indicators, reporting uncertain profiles

### Takeaway
With 2-4 observations per competency, report shrunk estimates with credible intervals and a plain-language confidence indicator, coarsen the reported scale (bands), and never present point levels as precise. The Standards and DCM reporting literature support disclosing precision and discouraging overinterpretation.

### Cited Findings
- Empirical Bayes/Stein shrinkage is the standard formal basis for pulling noisy small-sample estimates toward the group mean — [Efron & Morris 1975, JASA 70(350):311-319](https://doi.org/10.1080/01621459.1975.10479864) (metadata only; content por confirmar).
- Kelley's regressed-score estimate weights observed score by reliability and the mean by (1−reliability) — see sources in Q5. Augmented subscores ("borrowing strength" across subscores) are the classic multi-score extension — [Wainer et al. 2001](https://doi.org/10.4324/9781410604729-16) (metadata); added-value results in [Sinharay 2010](https://doi.org/10.1111/j.1745-3984.2010.00106.x) (abstract). For DINA, empirical Bayes with an unstructured prior was most robust for classification — [de la Torre, Hong & Deng 2010](https://doi.org/10.1111/j.1745-3984.2010.00110.x) (abstract).
- Classification-based diagnostic results are probabilistic, and practitioners disagree on how to interpret them; developers must settle accurate psychometric interpretations before building reports — [Bradshaw & Levy 2019, EM:IP 38(2):79-88](https://doi.org/10.1111/emip.12247) (abstract). Score-report frameworks for diagnostic assessments (information design + reporting guidelines) — [Roberts & Gierl 2010, EM:IP 29(3):25-38](https://doi.org/10.1111/j.1745-3992.2010.00181.x) (abstract); audience-analysis for interactive score reports — [Zapata-Rivera & Katz 2014, Assessment in Education 21(4):442-463](https://doi.org/10.1080/0969594x.2014.936357) (metadata only).
- Standard 6.10: interpretations should explain in simple language what scores represent, their precision/reliability and intended use; Standard 1.15 comment: reports should discourage overinterpretation of information subject to considerable error; Standard 6.12: do not report scores for individuals without evidence supporting intended interpretations — [Standards 2014](https://www.testingstandards.net/uploads/7/6/6/4/76643089/9780935302356.pdf), Chs. 1 and 6.

### Inferences (my own arithmetic)
- Beta-binomial illustration (count "solid" decisions x out of m evidence points; prior Beta(a,b); posterior Beta(a+x, b+m−x)); 80% credible intervals computed numerically by me:

| evidence | prior | posterior mean | 80% interval |
|---|---|---|---|
| 3/3 | Beta(1,1) | .80 | .56-.97 |
| 3/3 | Beta(2,2) | .71 | .49-.91 |
| 2/3 | Beta(2,2) | .57 | .33-.80 |
| 1/3 | Beta(2,2) | .43 | .20-.67 |
| 0/3 | Beta(2,2) | .29 | .09-.51 |
| 3/6 | Beta(2,2) | .50 | .30-.70 |
| 4/6 | Beta(2,2) | .60 | .40-.79 |

  Even a perfect 3/3 leaves an 80% interval ≈ .5-.9. The intervals for adjacent outcomes (2/3 vs 3/3) overlap heavily, which quantifies why 3 observations support at most 3 coarse bands.
- Practical recommendation: a normal/ordinal Bayesian update per competency on the 1-5 scale, with prior mean = a fixed anchor (e.g., 3) or the cohort mean once n is available, and prior SD set by assumption until pilot data exist (sensitivity-check .5-1.0); report posterior band (e.g., "Level 2-3, confidence low/medium/high") where the confidence indicator is a function of effective observations (sum of weights) and posterior width. Use the Standards' wording: describe precision in plain language.
- Reporting guideline (inference): report a band (≈ ±1 level), the number of evidence points, and an explicit "not enough evidence" state below a threshold (e.g., effective weight < ~2); show overlapping bands rather than a single level; accompany with orientation separately (Q4). Avoid rank-ordering competencies within a person using differences smaller than the bands.

### Gaps
- No source found for a validated "confidence indicator" for ≤4-observation diagnostic profiles; the suggested effective-observation rule is a design proposal to be checked with pilot data.
- Efron & Morris 1975 and Kelley 1947 contents not read; Zapata-Rivera & Katz 2014 abstract not retrieved.

---

## 7. Reproducibility and transparency: a pure function from response log to scores, and testing-standards guidance on documenting scoring rules

### Takeaway
The Standards (2014) require that scoring protocols be established and documented (as simple as an answer key; algorithmic scoring's accuracy and process should be documented), that the rationale for score interpretation and its reliability be documented, and that expert-judgment procedures be fully described. A deterministic, versioned, open scoring function with its key and test vectors satisfies the intent.

### Cited Findings
- Standard 6.8: those responsible for scoring should establish scoring protocols; a protocol "may be as simple as an answer key"; when complex responses are scored by computer the accuracy of the algorithm and processes should be documented; where items are reused across administrations, programs should monitor consistency of scoring — [Standards 2014 (open-access PDF)](https://www.testingstandards.net/uploads/7/6/6/4/76643089/9780935302356.pdf), Ch. 6.
- Standard 7.1: the rationale for a test, recommended uses, support for such uses, and information that assists score interpretation should be documented; cautions against reasonably anticipated misuses should be specified — [Standards 2014](https://www.testingstandards.net/uploads/7/6/6/4/76643089/9780935302356.pdf), Ch. 7.
- Standard 1.9 (judges' procedures), 1.14-1.15 (subscore/profile interpretations), 2.3/2.14/2.19 (reliability, conditional SEM, methods and sample reporting), 6.10/6.12 (reporting): see Q2, Q4-Q6.

### Inferences
- Reproducible scoring design (my recommendation): (1) scoring = pure function score(response_log, key_version, params) -> {orientation, level_posterior_per_competency, evidence_counts, flags}; no randomness, no clock, no external state; fixed floating-point order of operations; (2) the key (options x weight vector x level), priors, thresholds and report-band mapping are versioned data files with a hash recorded in every result; (3) golden test vectors (synthetic response logs covering edge cases: all same lens, missing evidence, ties, perfect/worst paths) shipped with unit tests; (4) a human-readable scoring specification with equations and the list of assumptions, plus an SME-procedure record (who, qualification, independence, agreement statistics) per Standard 1.9; (5) a "known limitations" statement per Standards 7.1 and 1.15 (developmental use only; not for selection/high-stakes; bands not points).
- Because the system is "selection-only" but low-stakes/developmental, the Standards' demands scale with stakes (Standard 6.12 and 7.1 comments); use the lighter documentation, but keep the full spec versioned so that later validation work can reuse it.

### Gaps
- No ISO/AERA guidance found specifically about "open-source scoring code"; Standards statements above are general. Chapter 6 comment text beyond what is quoted was not read in full.
- No source examined on psychometric software reproducibility practices (e.g., containerization); not needed for the recommendation.

---

## 8. Recommended overall approach for this context (synthesis of the findings above)

### Takeaway
Use a fixed, expert-keyed option x competency weight matrix with level (1-5), accumulate evidence per competency by weighted Bayesian/Kelley-style shrinkage, report level as a band with an evidence/confidence indicator, and report orientation as a separate descriptive within-person profile. Plan a later calibration only when n reaches the hundreds.

### Cited Findings
- (Supporting sources are cited in Q1-Q7; no new claims here.) Key anchors: CDM floor of ≥500 and sub-200 poor (Sen & Cohen 2021, https://doi.org/10.3389/fpsyg.2020.621251); nonparametric classification for small samples (Chiu, Sun & Bian 2018, https://doi.org/10.1007/s11336-017-9595-4); SJT alpha ≈ .46 (Catano et al. 2012, https://doi.org/10.1111/j.1468-2389.2012.00604.x); subscore quality requirements (Sinharay 2010, https://doi.org/10.1111/j.1745-3984.2010.00106.x; Sinharay et al. 2011, https://doi.org/10.1111/j.1745-3992.2011.00208.x); ipsativity (Brown & Maydeu-Olivares 2013, https://doi.org/10.1037/a0030641); Standards 2014 (https://www.testingstandards.net/uploads/7/6/6/4/76643089/9780935302356.pdf).

### Inferences
Proposed scoring pipeline (my design, to be reviewed by the team):
1. Key: for each option o, vector w_o over 7 competencies (non-negative, e.g., primary = 1, secondary ≤ .5) and level L_o in 1-5; SMEs rate independently, agreement computed per option, low-agreement options revised or dropped (Standard 1.9).
2. Orientation: per person, normalized share of lens choices across decisions (within-person; descriptive; excluded from level).
3. Level evidence: for competency j, evidence points e_k = (w_kj, L_k) from chosen options; effective observations n_j = Σ w_kj; weighted mean L̄_j.
4. Shrinkage: posterior mean = (n_j/σ² · L̄_j + μ0/τ0²)/(n_j/σ² + 1/τ0²) with prior (μ0, τ0) and error σ set by assumption (sensitivity analysis), posterior SD = (n_j/σ² + 1/τ0²)^(-1/2). Equivalent in spirit to Kelley's estimate.
5. Reporting: band (posterior mean ± about 1 SD, rounded to adjacent levels), "evidence" icon (n_j and posterior width), "insufficient evidence" if n_j < ~2, and a note that single-competency differences smaller than the band are not interpretable.
6. Target evidence: ≥3 observations per competency is a minimum for a very coarse reading; 4-6 is preferable (Q5 arithmetic).
7. Pilot use: use the n = 10-40 team data only for descriptive checks (option-selection frequencies, SME-vs-team agreement, distribution of n_j); do not estimate reliability or fit models. After ≥200-500 sessions, consider NPC/GNPC or MIRT/MRCML calibration (the CDM floor of ≥500 is from Sen & Cohen 2021, simpler IRT floors not verified).
8. Documentation: pure function, versioned key, test vectors (Q7).

### Gaps
- All numerical reliability values rest on assumed r1; only pilot or later data can replace them.
- No empirical evidence found for this exact design (7 competencies, 14 decisions, orientation vs level); recommendation is an inference from adjacent literatures.

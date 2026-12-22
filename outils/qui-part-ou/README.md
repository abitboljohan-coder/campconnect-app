# « Qui part où ? » (test, pas en ligne)
Un vacancier choisit son camping et sa semaine de 2027 et voit combien de familles y seront. But : vérifier la demande avant de démarcher.
Règle d'arrêt : moins de 100 familles inscrites en 3 semaines.

- `index.html` : la page. `const API = null` = aperçu, rien n'est enregistré.
- `base.sql` : tables et fonctions, testées sur une base locale, **non appliquées en production**.
- `campings.py` : recrée `campings.json` et `campings.sql` depuis le fichier officiel d'Atout France.

Avant la mise en ligne (accord de Johan) : appliquer `base.sql` puis `campings.sql`, activer le ménage automatique, brancher l'email « une autre famille s'est ajoutée », faire confirmer les adresses, compléter la page de confidentialité, renseigner `API`.
Ne citer à un gérant que des inscriptions confirmées.

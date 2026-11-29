# Père Noël Secret

Tirage au sort du Père Noël Secret pour la famille, hébergé sur GitHub Pages.

## Fonctionnement

1. **L'organisateur** ouvre le site, ajoute les prénoms et les exclusions
   (« Alice ne doit pas offrir à Bob », dans un sens ou dans les deux), puis lance le tirage.
2. Le site donne **un seul lien**, à envoyer à toute la famille.
3. **Chaque participant** ouvre le lien, choisit son prénom dans la liste, confirme,
   et découvre à qui il offre un cadeau.

Règles du tirage : personne ne tombe sur soi-même, les exclusions sont respectées,
et il n'y a pas d'échange mutuel (si A offre à B, B n'offre pas à A). Il faut donc
au moins 3 participants. Si les exclusions rendent le tirage impossible, le site le dit.

### Bon à savoir

- **Pas de serveur.** Le résultat du tirage est contenu dans le lien lui-même
  (après le `#`, une partie qui n'est jamais envoyée au serveur).
- **Ce n'est pas un coffre-fort.** Le lien est encodé pour ne pas être lisible d'un coup d'œil,
  mais quelqu'un qui choisit le prénom d'un autre verra son résultat. On fait confiance à la famille.
- **Relancer le tirage donne un nouveau lien.** L'ancien continue de fonctionner :
  n'envoyer que le dernier.
- Les prénoms, les exclusions et le dernier lien sont enregistrés dans le navigateur de
  l'organisateur, pour pouvoir renvoyer le lien ou réutiliser la liste l'année suivante.

## Développement

Aucune dépendance ni étape de build : HTML, CSS et JavaScript (modules ES).

```sh
# Tests de l'algorithme de tirage et du format du lien (Node 20+)
npm test

# Aperçu local (les modules ES ne fonctionnent pas en file://)
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

| Fichier | Rôle |
| --- | --- |
| `js/draw.js` | Algorithme de tirage (recherche exhaustive, donc « impossible » est fiable) |
| `js/link.js` | Encodage du tirage dans le lien partagé |
| `js/organizer.js` | Page de l'organisateur |
| `js/participant.js` | Page du participant (étiquette qui se retourne) |
| `js/storage.js` | Sauvegarde de la configuration dans le navigateur |

## Déploiement

GitHub Pages, branche `main`, dossier racine. Le site est servi tel quel ;
le fichier `.nojekyll` désactive le traitement Jekyll.

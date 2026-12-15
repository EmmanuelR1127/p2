# Guide de mise en ligne

## Partie 1 : obtenir l'URL publique (GitHub Pages, 5 minutes)

1. Déposer le code dans le dépôt `p2` (voir le `README`).
2. Sur GitHub : **Settings, Pages**, rubrique *Build and deployment*, **Source : GitHub Actions**.
3. Aller dans l'onglet **Actions** : le workflow *CI/CD* démarre à chaque push sur `main`.
4. Quand tout est vert, le job *Publier sur GitHub Pages* affiche l'URL du jeu :
   `https://<ton-compte-en-minuscules>.github.io/p2/`

Si le workflow ne publie pas, vérifier que l'option *Source* de l'étape 2 est bien sur **GitHub Actions** (et non « Deploy from a branch »).

## Partie 2 (optionnelle) : déployer le conteneur sur une VM Azure

Elle montre la chaîne complète Docker, registre, serveur. Elle coûte quelques euros par mois : arrêter la VM après la démonstration.

### Créer la VM

Dans Azure Cloud Shell (ou `az` en local) :

```bash
az group create -n rg-guitar -l francecentral
az vm create -g rg-guitar -n vm-guitar \
  --image Ubuntu2204 --size Standard_B1s \
  --admin-username azureuser --generate-ssh-keys \
  --public-ip-address-dns-name guitar-runner-CHOISIS-UN-SUFFIXE
az vm open-port -g rg-guitar -n vm-guitar --port 80
```

L'adresse publique sera `guitar-runner-CHOISIS-UN-SUFFIXE.francecentral.cloudapp.azure.com`.

### Installer Docker sur la VM

```bash
ssh azureuser@guitar-runner-CHOISIS-UN-SUFFIXE.francecentral.cloudapp.azure.com
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker azureuser
exit
```

### Donner l'accès au pipeline

Sur GitHub : **Settings, Secrets and variables, Actions**.

| Type | Nom | Valeur |
|---|---|---|
| Secret | `VM_HOST` | l'adresse publique de la VM |
| Secret | `VM_USER` | `azureuser` |
| Secret | `VM_SSH_KEY` | le contenu de la clé privée (`cat ~/.ssh/id_rsa` sur la machine où `az vm create` a été lancé) |
| Variable | `DEPLOY_VM` | `true` |

À chaque push sur `main`, le job *Déployer sur la VM Azure* récupère l'image sur GHCR et relance le conteneur. Le jeu répond alors sur `http://<adresse-de-la-vm>/`.

### Maîtriser le coût

```bash
az vm auto-shutdown -g rg-guitar -n vm-guitar --time 1700   # extinction à 18h (heure de Paris en hiver)
az vm deallocate -g rg-guitar -n vm-guitar                  # arrêt : plus de facturation du calcul
az vm start -g rg-guitar -n vm-guitar                       # redémarrage
az group delete -n rg-guitar --yes                          # tout supprimer après la démo
```

Une VM éteinte depuis le système reste facturée : il faut la **désallouer**. Quand la VM est arrêtée, le déploiement du pipeline échoue (la partie GitHub Pages reste disponible).

## Sécurité

- Aucun secret dans le code : tout est dans les secrets GitHub.
- Ne laisser ouvert sur la VM que le port 80 (le jeu) et le port 22 (SSH, pour le déploiement).
- L'image ne contient que des fichiers publics : le dépôt et l'image peuvent être publics sans risque.
- En production réelle, on utiliserait HTTPS (par exemple avec Caddy) et un registre privé.

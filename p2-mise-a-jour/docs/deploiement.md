# Guide de mise en ligne

Deux hébergements sont alimentés par le même pipeline (`.github/workflows/ci-cd.yml`) :

| Hébergement | URL | Rôle |
|---|---|---|
| GitHub Pages | `https://emmanuelr1127.github.io/p2/` | URL de secours, toujours disponible |
| VM Azure | `http://guitar-runner-er.westeurope.cloudapp.azure.com/` | conteneur Docker déployé par le pipeline |

## Partie 1 : GitHub Pages

1. Déposer le code dans le dépôt `p2`.
2. Sur GitHub : **Settings, Pages**, rubrique *Build and deployment*, **Source : GitHub Actions**.
3. Onglet **Actions** : le workflow *CI/CD* démarre à chaque push sur `main`.
4. Quand le job *Publier sur GitHub Pages* est vert, l'URL ci-dessus répond.

## Partie 2 : VM Azure

Configuration utilisée :

| Élément | Valeur |
|---|---|
| Groupe de ressources | `rg-guitar-er` |
| Nom de la VM | `vm-guitar` |
| Image | Ubuntu 22.04 |
| Taille | `Standard_B2ats_v2` |
| Région | `westeurope` |
| Adresse | `guitar-runner-er.westeurope.cloudapp.azure.com` |
| Utilisateur | `azureuser` |

### 1. Créer la VM

```bash
az group create -n rg-guitar-er -l westeurope
az vm create -g rg-guitar-er -n vm-guitar \
  --image Ubuntu2204 --size Standard_B2ats_v2 \
  --admin-username azureuser --generate-ssh-keys \
  --public-ip-address-dns-name guitar-runner-er
az vm open-port -g rg-guitar-er -n vm-guitar --port 80
```

Vérifier l'adresse :

```bash
az vm show -d -g rg-guitar-er -n vm-guitar --query "{ip:publicIps, fqdn:fqdns}" -o table
```

Si le nom DNS est déjà pris dans la région, ajouter des chiffres (par exemple `guitar-runner-er1127`) et adapter les adresses partout.

### 2. Installer Docker sur la VM

```bash
ssh azureuser@guitar-runner-er.westeurope.cloudapp.azure.com
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker azureuser
exit
```

Vérification (doit afficher un tableau vide, sans erreur) :

```bash
ssh azureuser@guitar-runner-er.westeurope.cloudapp.azure.com docker ps
```

### 3. Créer une clé SSH dédiée au pipeline

On n'envoie jamais sa clé personnelle à GitHub : on crée une clé qui ne sert qu'à ce déploiement.

```bash
ssh-keygen -t ed25519 -f ~/.ssh/guitar_deploy -N "" -C "github-actions-guitar"
cat ~/.ssh/guitar_deploy.pub | ssh azureuser@guitar-runner-er.westeurope.cloudapp.azure.com 'cat >> ~/.ssh/authorized_keys'
ssh -i ~/.ssh/guitar_deploy azureuser@guitar-runner-er.westeurope.cloudapp.azure.com docker ps
```

### 4. Donner l'accès au pipeline

Sur GitHub : **Settings, Secrets and variables, Actions**.

| Type | Nom | Valeur |
|---|---|---|
| Secret | `VM_HOST` | `guitar-runner-er.westeurope.cloudapp.azure.com` |
| Secret | `VM_USER` | `azureuser` |
| Secret | `VM_SSH_KEY` | le contenu **complet** de `~/.ssh/guitar_deploy` (de `-----BEGIN` à `-----END` inclus), jamais le fichier `.pub` |
| Variable | `DEPLOY_VM` | `true` |

À chaque push sur `main`, le job *Déployer sur la VM Azure* récupère l'image sur GHCR et relance le conteneur.

### Problèmes courants

| Message dans les logs | Cause et correction |
|---|---|
| `ssh: no key found` | `VM_SSH_KEY` est vide ou mal collé : recoller la clé privée complète |
| `unable to authenticate` | la clé publique n'est pas dans `authorized_keys` de la VM : refaire l'étape 3 |
| `i/o timeout` ou `connection refused` | la VM est éteinte, ou le port 22 est fermé |
| job « skipped » | la variable `DEPLOY_VM` est absente ou n'a pas la valeur exacte `true` (elle va dans *Variables*, pas *Secrets*) |

## Maîtriser le coût

```bash
az vm auto-shutdown -g rg-guitar-er -n vm-guitar --time 1700   # extinction à 18h, heure de Paris en hiver (17h UTC)
az vm deallocate -g rg-guitar-er -n vm-guitar                  # arrêt : plus de facturation du calcul
az vm start -g rg-guitar-er -n vm-guitar                       # redémarrage
az group delete -n rg-guitar-er --yes                          # tout supprimer après la démonstration
```

Une VM éteinte depuis le système reste facturée : il faut la **désallouer**. Quand la VM est arrêtée, le déploiement du pipeline échoue, mais GitHub Pages reste à jour.

## Sécurité

- Aucun secret dans le code : tout est dans les secrets GitHub.
- Clé SSH dédiée au pipeline, distincte de la clé personnelle.
- Seuls les ports 80 (le jeu) et 22 (SSH, pour le déploiement) sont ouverts sur la VM.
- L'image ne contient que des fichiers publics : le dépôt et l'image peuvent être publics sans risque.
- En production réelle, on utiliserait HTTPS (par exemple avec Caddy) et un registre privé.

# Installation et Configuration du Broker MQTT

Ce guide explique comment installer et configurer Mosquitto, le broker MQTT pour CloudCode.

## 📦 Installation de Mosquitto

✅ **Mosquitto est maintenant installé !**

Mosquitto a été installé via Homebrew avec succès. Le système est maintenant prêt à être utilisé.

## 🚀 Démarrage du Système Complet

**Tout démarre automatiquement avec une seule commande !**

### Démarrage Automatique

```bash
cd /Users/fareskerkeni/Desktop/claude_code
npm run dev
```

Cette commande unique démarre **automatiquement** :
1. ✅ **Mosquitto MQTT Broker** - Port 1883
2. ✅ **Script Python** - Authentification et provisionnement automatique
3. ✅ **Serveur Next.js** - http://localhost:3000

Vous devriez voir dans le terminal :
```
> cloud-code@0.1.0 dev
> npm run start-mosquitto & npm run mqtt-broker & next dev

✅ Mosquitto démarré en arrière-plan
✅ Broker MQTT Legend'AIR initialisé
📊 Supabase: Connecté
✅ Broker MQTT démarré
📡 En écoute sur les topics MQTT...
▲ Next.js 15.0.0
- Local: http://localhost:3000
```

### Test avec un Appareil Simulé

Dans un **deuxième terminal**, lancez l'appareil de test :

```bash
cd /Users/fareskerkeni/Desktop/claude_code/mqtt-broker
python3 test_device.py
```

## 🔄 Architecture du Système

```
┌─────────────────────┐
│  Appareil Legend'AIR│
│  (test_device.py)   │
└──────────┬──────────┘
           │ MQTT
           │ publish: v1/devices/test/connect
           │          v1/devices/test/telemetry
           ▼
┌─────────────────────┐
│ Mosquitto MQTT      │◄─── Port 1883
│ (start_mosquitto.sh)│
└──────────┬──────────┘
           │ MQTT
           │ subscribe to all topics
           ▼
┌─────────────────────┐
│ Script Python       │
│ (broker.py)         │
│  - Authentification │
│  - Provisionnement  │
│  - Validation       │
└──────────┬──────────┘
           │ HTTPS
           │ Supabase Client
           ▼
┌─────────────────────┐
│ Supabase Database   │
│  - devices          │
│  - device_telemetry │
│  - device_lifecycle │
└─────────────────────┘
```

## 🧪 Test de l'Auto-Provisioning

1. **Vérifiez que l'appareil "test" n'existe pas** dans votre base de données

2. **Démarrez les 3 terminaux** comme expliqué ci-dessus

3. **Observez les logs** :

**Terminal 1 (Mosquitto)** :
```
Client test_test connected
```

**Terminal 2 (Script Python)** :
```
📨 Message MQTT reçu
   Topic: v1/devices/test/connect
   Appareil: test
⚠️  Appareil test inconnu - Provisionnement automatique...
✅ Appareil test créé avec ID: xxxxxxxx
🟢 Appareil test connecté
📊 Télémétrie reçue de test
```

**Terminal 3 (Appareil de test)** :
```
✅ Connecté au broker MQTT
🎉 APPAREIL AUTHENTIFIÉ !
   Device ID: xxxxxxxx
📤 ENVOI TÉLÉMÉTRIE #1
```

4. **Vérifiez dans CloudCode** (http://localhost:3002) :
   - Allez dans **Appareils** → **Liste des appareils**
   - L'appareil **"test"** devrait apparaître avec le statut 🟢 **Online**
   - Cliquez dessus pour voir les données de télémétrie en temps réel

## ⚙️ Configuration Mosquitto

Le script `start_mosquitto.sh` crée automatiquement une configuration simple :

```conf
listener 1883
allow_anonymous true
```

Pour la **production**, vous devriez activer l'authentification :

```conf
listener 1883
allow_anonymous false
password_file /path/to/password/file
```

Créer un utilisateur :
```bash
mosquitto_passwd -c /path/to/password/file username
```

## 🐛 Dépannage

### Mosquitto ne démarre pas

**Erreur** : `Address already in use`

**Solution** : Un autre processus utilise le port 1883
```bash
# Trouver le processus
lsof -i :1883

# Tuer le processus
kill -9 <PID>
```

### Le script Python ne se connecte pas

**Erreur** : `[Errno 61] Connection refused`

**Cause** : Mosquitto n'est pas démarré

**Solution** : Démarrez Mosquitto d'abord (Terminal 1)

### L'appareil de test ne se connecte pas

**Vérifier** :
1. Mosquitto est démarré (Terminal 1)
2. Le script Python est démarré (Terminal 2)
3. Les logs du script Python montrent "📡 En écoute sur les topics MQTT..."

### L'appareil n'apparaît pas dans CloudCode

**Vérifier** :
1. Les credentials Supabase sont corrects dans `mqtt-broker/.env`
2. Le script Python affiche "📊 Supabase: Connecté"
3. Les logs montrent "✅ Appareil test créé"
4. Actualisez la page CloudCode (F5)

## 📊 Surveillance en Temps Réel

### Écouter tous les messages MQTT

Dans un terminal supplémentaire :
```bash
mosquitto_sub -h localhost -p 1883 -t "#" -v
```

### Publier un message de test

```bash
mosquitto_pub -h localhost -p 1883 -t "v1/devices/test/connect" -m '{"model":"Legend'\''AIR V1.0"}'
```

## 🔒 Sécurité pour la Production

### 1. Activer TLS/SSL

Générer des certificats :
```bash
# Certificat CA
openssl req -new -x509 -days 365 -extensions v3_ca -keyout ca.key -out ca.crt

# Certificat serveur
openssl genrsa -out server.key 2048
openssl req -new -out server.csr -key server.key
openssl x509 -req -in server.csr -CA ca.crt -CAkey ca.key -CAcreateserial -out server.crt -days 365
```

Configuration Mosquitto avec TLS :
```conf
listener 8883
cafile /path/to/ca.crt
certfile /path/to/server.crt
keyfile /path/to/server.key
require_certificate false
```

### 2. Authentification par Username/Password

```bash
# Créer un fichier de mots de passe
mosquitto_passwd -c /etc/mosquitto/passwd device_user

# Dans mosquitto.conf
password_file /etc/mosquitto/passwd
allow_anonymous false
```

### 3. ACL (Access Control List)

Créer `/etc/mosquitto/acl` :
```
# Autoriser seulement les topics de l'appareil
user device_user
topic write v1/devices/+/connect
topic write v1/devices/+/telemetry
topic write v1/devices/+/disconnect
topic read v1/devices/+/+/ack
```

Dans `mosquitto.conf` :
```conf
acl_file /etc/mosquitto/acl
```

## 🚀 Démarrage Automatique au Boot

### macOS avec Homebrew

```bash
# Activer le service
brew services start mosquitto

# Vérifier le statut
brew services list | grep mosquitto

# Arrêter le service
brew services stop mosquitto
```

### Configuration automatique

Pour démarrer tout automatiquement, ajoutez à votre `~/.zshrc` ou `~/.bashrc` :
```bash
# Alias pour démarrer CloudCode
alias cloudcode-start='cd ~/Desktop/claude_code && npm run dev'
```

## 📝 Logs

### Logs Mosquitto

```bash
tail -f /opt/homebrew/var/log/mosquitto/mosquitto.log
```

### Logs Script Python

Les logs apparaissent directement dans le terminal 2.

## 🔄 Prochaines Étapes

Une fois que tout fonctionne :

1. ✅ Tester avec l'appareil "test"
2. ✅ Vérifier que les données apparaissent dans CloudCode
3. ⏳ Configurer un vrai appareil Legend'AIR (voir [DEVICE_CONFIGURATION.md](DEVICE_CONFIGURATION.md))
4. ⏳ Activer la sécurité (TLS + authentification)
5. ⏳ Déployer en production

## 💡 Astuces

- **Tester rapidement** : Utilisez `mosquitto_pub` et `mosquitto_sub` pour déboguer
- **Logs verbeux** : Ajoutez `-v` à la commande mosquitto pour plus de détails
- **Plusieurs appareils** : Lancez plusieurs instances de `test_device.py` avec des noms différents

## 📚 Ressources

- [Documentation Mosquitto](https://mosquitto.org/documentation/)
- [MQTT Protocol Spec](https://mqtt.org/mqtt-specification/)
- [Paho MQTT Python](https://www.eclipse.org/paho/index.php?page=clients/python/docs/index.php)
